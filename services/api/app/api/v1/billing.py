"""Stripe subscription billing routes."""

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.schemas import SubscriptionResponse
from app.models.user import Subscription, User

router = APIRouter(prefix="/billing", tags=["Billing"])
settings = get_settings()


@router.get("/subscription", response_model=SubscriptionResponse)
async def get_subscription(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Subscription).where(Subscription.user_id == user.id))
    sub = result.scalars().first()
    if not sub:
        return SubscriptionResponse(tier="free", status="trialing", billing_configured=bool(settings.stripe_secret_key))
    return SubscriptionResponse(
        tier=sub.tier,
        status=sub.status,
        current_period_end=sub.current_period_end,
        billing_configured=bool(settings.stripe_secret_key),
    )


@router.post("/checkout")
async def create_checkout(
    tier: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if tier not in ("starter", "pro", "enterprise"):
        raise HTTPException(status_code=400, detail=f"Invalid tier: {tier}")

    result = await db.execute(select(Subscription).where(Subscription.user_id == user.id))
    sub = result.scalars().first()
    if not sub:
        sub = Subscription(user_id=user.id, tier="free", status="trialing")
        db.add(sub)
        await db.flush()

    if not settings.stripe_secret_key:
        sub.tier = tier
        sub.status = "active"
        await db.flush()
        return {"checkout_url": None, "tier": tier, "status": "active"}

    import stripe
    stripe.api_key = settings.stripe_secret_key

    price_map = {
        "starter": settings.stripe_price_starter,
        "pro": settings.stripe_price_pro,
        "enterprise": settings.stripe_price_enterprise,
    }
    price_id = price_map.get(tier)
    if not price_id:
        raise HTTPException(status_code=400, detail=f"Invalid tier: {tier}")

    result = await db.execute(select(Subscription).where(Subscription.user_id == user.id))
    sub = result.scalars().first()

    customer_id = sub.stripe_customer_id if sub else None
    if not customer_id:
        customer = stripe.Customer.create(email=user.email, metadata={"user_id": str(user.id)})
        customer_id = customer.id
        if sub:
            sub.stripe_customer_id = customer_id
        else:
            sub = Subscription(user_id=user.id, stripe_customer_id=customer_id)
            db.add(sub)
        await db.flush()

    session = stripe.checkout.Session.create(
        customer=customer_id,
        mode="subscription",
        line_items=[{"price": price_id, "quantity": 1}],
        success_url=f"{settings.app_url}/dashboard/billing?success=true",
        cancel_url=f"{settings.app_url}/dashboard/billing?canceled=true",
    )
    return {"checkout_url": session.url}


@router.post("/webhook")
async def stripe_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    import stripe
    stripe.api_key = settings.stripe_secret_key
    payload = await request.body()
    sig = request.headers.get("stripe-signature", "")

    try:
        event = stripe.Webhook.construct_event(payload, sig, settings.stripe_webhook_secret)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    if event["type"] == "customer.subscription.updated":
        sub_data = event["data"]["object"]
        result = await db.execute(
            select(Subscription).where(Subscription.stripe_subscription_id == sub_data["id"])
        )
        sub = result.scalar_one_or_none()
        if sub:
            mapped = {
                "active": "active",
                "past_due": "past_due",
                "canceled": "canceled",
                "cancelled": "canceled",
                "trialing": "trialing",
                "unpaid": "past_due",
                "incomplete": "trialing",
                "incomplete_expired": "canceled",
                "paused": "canceled",
            }.get(str(sub_data.get("status") or ""))
            if mapped:
                sub.status = mapped
            await db.flush()

    return {"status": "ok"}
