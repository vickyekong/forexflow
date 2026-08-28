"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Zap, Shield, BarChart3, ArrowRight, CheckCircle2, LineChart, Github } from "lucide-react";
import { Button } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";

const features = [
  { icon: Zap, title: "AI Signals", desc: "Multi-factor analysis across FX pairs and equities" },
  { icon: LineChart, title: "Auto Execution", desc: "Paper, demo, and live routing with smart order logic" },
  { icon: BarChart3, title: "Backtesting", desc: "Sharpe, drawdown, and equity curve replay" },
  { icon: Shield, title: "Risk Controls", desc: "Position limits, drawdown caps, emergency halt" },
];

const plans = [
  { name: "Starter", price: "$29", features: ["5 pairs", "Hourly signals", "Paper trading", "Email alerts"] },
  { name: "Pro", price: "$79", features: ["All pairs", "Real-time signals", "Auto-trading", "Telegram + Email", "Backtesting"], popular: true },
  { name: "Enterprise", price: "$199", features: ["Everything in Pro", "Multi-account", "Copy trading", "API access", "Priority support"] },
];

export default function LandingPage() {
  return (
    <div className="fintech-shell min-h-screen bg-background">
      <nav className="relative z-10 mx-auto flex max-w-6xl items-center justify-between border-b border-border px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-purple/40 bg-accent-muted font-mono text-sm font-bold text-lilac">
            TF
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight text-foreground">Trigga FX</span>
            <p className="text-[10px] uppercase tracking-widest text-muted">Trading Terminal</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <a
            href="https://github.com/vickyekong/forexflow"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
          >
            <Github className="h-4 w-4" />
            GitHub
          </a>
          <Link href="/login" className="text-sm text-muted hover:text-foreground">Sign In</Link>
          <Link href="/onboarding">
            <Button>Get Started <ArrowRight className="h-4 w-4" /></Button>
          </Link>
        </div>
      </nav>

      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-20 pt-16">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-lilac">Institutional-grade FX intelligence</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-6xl">
            Execute with precision.
            <span className="block text-muted">Signals, risk, and automation in one terminal.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base text-muted">
            Trigga FX delivers AI-driven trade signals, automated execution, and real-time market data — built for serious traders.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/onboarding">
              <Button size="lg">Start Free Trial <ArrowRight className="h-4 w-4" /></Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="secondary" size="lg">Open Demo Terminal</Button>
            </Link>
          </div>
        </motion.div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-lg border border-border bg-card p-5"
            >
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface text-blue">
                <f.icon className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-6 py-12">
        <h2 className="mb-8 text-sm font-medium uppercase tracking-[0.15em] text-muted">Pricing</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                "rounded-lg border p-6",
                plan.popular ? "border-purple/40 bg-accent-muted" : "border-border bg-card"
              )}
            >
              {plan.popular && (
                <span className="mb-4 inline-block rounded border border-purple/30 bg-background px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-lilac">
                  Recommended
                </span>
              )}
              <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
              <p className="mt-2">
                <span className="font-mono text-3xl font-semibold text-foreground">{plan.price}</span>
                <span className="text-muted">/mo</span>
              </p>
              <ul className="mt-6 space-y-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-muted">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> {f}
                  </li>
                ))}
              </ul>
              <Link href="/onboarding" className="mt-8 block">
                <Button variant={plan.popular ? "primary" : "secondary"} className="w-full">
                  Get Started
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="relative z-10 border-t border-border py-6 text-center text-xs text-muted">
        &copy; 2026 Trigga FX. All rights reserved.
        {" · "}
        <a href="https://github.com/vickyekong/forexflow" target="_blank" rel="noreferrer" className="hover:text-foreground">
          github.com/vickyekong/forexflow
        </a>
      </footer>
    </div>
  );
}