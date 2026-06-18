"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Bot, Zap, Shield, BarChart3, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/glass-card";

const features = [
  { icon: Zap, title: "AI Signal Generation", desc: "Multi-factor analysis for forex pairs and stocks" },
  { icon: Bot, title: "Automated Trading", desc: "Paper, demo, and live execution with smart order management" },
  { icon: BarChart3, title: "Backtesting Engine", desc: "Historical replay with Sharpe ratio, drawdown, and equity curves" },
  { icon: Shield, title: "Risk Management", desc: "Drawdown limits, position sizing, emergency shutdown" },
];

const plans = [
  { name: "Starter", price: "$29", features: ["5 pairs", "Hourly signals", "Paper trading", "Email alerts"] },
  { name: "Pro", price: "$79", features: ["All pairs", "Real-time signals", "Auto-trading", "Telegram + Email", "Backtesting"], popular: true },
  { name: "Enterprise", price: "$199", features: ["Everything in Pro", "Multi-account", "Copy trading", "API access", "Priority support"] },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/30 via-zinc-950 to-zinc-950" />

      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold text-white">ForexFlow</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-sm text-zinc-400 hover:text-white">Sign In</Link>
          <Link href="/onboarding">
            <Button>Get Started <ArrowRight className="h-4 w-4" /></Button>
          </Link>
        </div>
      </nav>

      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-24 pt-20 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-medium text-indigo-300">
            AI-Powered Forex Intelligence
          </span>
          <h1 className="mt-6 text-5xl font-bold tracking-tight text-white sm:text-7xl">
            Trade Smarter with{" "}
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              AI Signals
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-zinc-400">
            Professional-grade trading platform for forex and stocks — AI signal generation,
            automated execution, backtesting, and real-time market analysis.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Link href="/onboarding">
              <Button size="lg">Start Free Trial <ArrowRight className="h-4 w-4" /></Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="secondary" size="lg">View Demo Dashboard</Button>
            </Link>
          </div>
        </motion.div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-6 py-20">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
                <f.icon className="h-5 w-5 text-indigo-400" />
              </div>
              <h3 className="font-semibold text-white">{f.title}</h3>
              <p className="mt-2 text-sm text-zinc-400">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-6 py-20">
        <h2 className="mb-12 text-center text-3xl font-bold text-white">Simple Pricing</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl border p-8 backdrop-blur-xl ${
                plan.popular ? "border-indigo-500/50 bg-indigo-500/5" : "border-white/10 bg-white/5"
              }`}
            >
              {plan.popular && (
                <span className="mb-4 inline-block rounded-full bg-indigo-500 px-3 py-1 text-xs font-medium text-white">
                  Most Popular
                </span>
              )}
              <h3 className="text-xl font-bold text-white">{plan.name}</h3>
              <p className="mt-2">
                <span className="text-4xl font-bold text-white">{plan.price}</span>
                <span className="text-zinc-500">/mo</span>
              </p>
              <ul className="mt-6 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-zinc-300">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" /> {f}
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

      <footer className="relative z-10 border-t border-white/5 py-8 text-center text-sm text-zinc-500">
        &copy; 2026 ForexFlow. All rights reserved.
      </footer>
    </div>
  );
}
