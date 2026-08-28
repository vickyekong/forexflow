"""API key and broker credential vault."""

import hashlib
import secrets
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.schemas import BrokerResponse, VaultKeyCreate, VaultKeyResponse
from app.models.user import ApiKey, BrokerAccount, User

router = APIRouter(prefix="/vault", tags=["Vault"])

DEFAULT_BROKERS = [
    ("oanda", "OANDA practice", True),
    ("mt5", "MetaTrader 5", True),
    ("binance", "Binance spot", False),
]


def _hash_secret(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def _mask(value: str | None) -> str:
    if not value:
        return "Not linked"
    if len(value) <= 4:
        return "****"
    return f"****{value[-4:]}"


async def _ensure_brokers(db: AsyncSession, user_id: UUID) -> None:
    result = await db.execute(select(BrokerAccount).where(BrokerAccount.user_id == user_id))
    if result.scalars().first():
        return
    for provider, label, is_demo in DEFAULT_BROKERS:
        db.add(
            BrokerAccount(
                user_id=user_id,
                provider=provider,
                label=label,
                is_demo=is_demo,
                is_active=False,
            )
        )
    await db.flush()


@router.get("/keys", response_model=list[VaultKeyResponse])
async def list_keys(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ApiKey).where(ApiKey.user_id == user.id).order_by(ApiKey.created_at.desc())
    )
    keys = result.scalars().all()
    return [
        VaultKeyResponse(
            id=k.id,
            name=k.name,
            prefix=k.key_prefix,
            permissions=list(k.permissions or []),
            status="active" if k.is_active else "revoked",
            last_used_at=k.last_used_at,
            created_at=k.created_at,
        )
        for k in keys
    ]


@router.post("/keys", response_model=VaultKeyResponse)
async def mint_key(
    data: VaultKeyCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    plaintext = f"tf_live_{secrets.token_hex(16)}"
    key = ApiKey(
        user_id=user.id,
        name=data.name.strip() or "API key",
        key_hash=_hash_secret(plaintext),
        key_prefix=plaintext[:8],
        permissions=[data.permission],
        is_active=True,
    )
    db.add(key)
    await db.flush()
    return VaultKeyResponse(
        id=key.id,
        name=key.name,
        prefix=key.key_prefix,
        permissions=list(key.permissions or []),
        status="active",
        last_used_at=None,
        created_at=key.created_at,
        plaintext=plaintext,
    )


@router.delete("/keys/{key_id}", response_model=VaultKeyResponse)
async def revoke_key(
    key_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(ApiKey).where(ApiKey.id == key_id, ApiKey.user_id == user.id))
    key = result.scalar_one_or_none()
    if not key:
        raise HTTPException(status_code=404, detail="Key not found")
    key.is_active = False
    await db.flush()
    return VaultKeyResponse(
        id=key.id,
        name=key.name,
        prefix=key.key_prefix,
        permissions=list(key.permissions or []),
        status="revoked",
        last_used_at=key.last_used_at,
        created_at=key.created_at,
    )


@router.get("/brokers", response_model=list[BrokerResponse])
async def list_brokers(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    await _ensure_brokers(db, user.id)
    result = await db.execute(select(BrokerAccount).where(BrokerAccount.user_id == user.id))
    brokers = result.scalars().all()
    return [
        BrokerResponse(
            id=b.id,
            provider=b.provider,
            label=b.label,
            account_mask=_mask(b.account_id) if b.is_active else "Not linked",
            status="connected" if b.is_active else "disconnected",
            is_demo=b.is_demo,
            last_sync_at=b.last_sync_at,
        )
        for b in brokers
    ]


@router.post("/brokers/{broker_id}/toggle", response_model=BrokerResponse)
async def toggle_broker(
    broker_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(BrokerAccount).where(BrokerAccount.id == broker_id, BrokerAccount.user_id == user.id)
    )
    broker = result.scalar_one_or_none()
    if not broker:
        raise HTTPException(status_code=404, detail="Broker not found")
    broker.is_active = not broker.is_active
    if broker.is_active:
        broker.account_id = broker.account_id or secrets.token_hex(4)
        broker.last_sync_at = datetime.now(timezone.utc)
        broker.credentials_encrypted = secrets.token_bytes(32)
    else:
        broker.account_id = None
        broker.last_sync_at = None
        broker.credentials_encrypted = None
    await db.flush()
    return BrokerResponse(
        id=broker.id,
        provider=broker.provider,
        label=broker.label,
        account_mask=_mask(broker.account_id) if broker.is_active else "Not linked",
        status="connected" if broker.is_active else "disconnected",
        is_demo=broker.is_demo,
        last_sync_at=broker.last_sync_at,
    )
