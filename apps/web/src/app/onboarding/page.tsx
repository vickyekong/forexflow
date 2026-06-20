"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";

const steps = [
  { title: "Welcome", desc: "Set up your trading profile" },
  { title: "Experience", desc: "Your trading background" },
  { title: "Preferences", desc: "Pairs and risk tolerance" },
  { title: "Connect", desc: "Broker or paper trading" },
];

const inputClass =
  "w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent/50 focus:outline-none";

export default function OnboardingPage() {
  const [step, setStep] = useState(0);

  return (
    <div className="fintech-shell flex min-h-screen items-center justify-center bg-background p-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-lg rounded-lg border border-border bg-card p-8"
      >
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-purple/40 bg-accent-muted font-mono text-sm font-bold text-lilac">
            TF
          </div>
          <div>
            <h1 className="text-base font-semibold text-foreground">Trigga FX Setup</h1>
            <p className="text-[10px] uppercase tracking-widest text-muted">Step {step + 1} of {steps.length}</p>
          </div>
        </div>

        <div className="mb-6 flex gap-1">
          {steps.map((_, i) => (
            <div key={i} className={cn("h-0.5 flex-1", i <= step ? "bg-gradient-to-r from-purple to-blue" : "bg-border")} />
          ))}
        </div>

        <h2 className="text-lg font-semibold text-foreground">{steps[step].title}</h2>
        <p className="mt-1 text-sm text-muted">{steps[step].desc}</p>

        <div className="mt-6">
          {step === 0 && (
            <input placeholder="Full name" className={inputClass} />
          )}
          {step === 1 && (
            <div className="space-y-2">
              {["Beginner (< 1 year)", "Intermediate (1-3 years)", "Advanced (3+ years)"].map((l) => (
                <label key={l} className="flex cursor-pointer items-center gap-3 rounded-md border border-border bg-surface px-4 py-3 text-sm text-foreground hover:border-purple/40">
                  <input type="radio" name="exp" className="accent-purple-500" /> {l}
                </label>
              ))}
            </div>
          )}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted">Preferred Pairs</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {["EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD"].map((p) => (
                    <span key={p} className="cursor-pointer rounded border border-purple/30 bg-accent-muted px-3 py-1 font-mono text-xs text-lilac">{p}</span>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted">Risk Tolerance</label>
                <input type="range" min="0.5" max="3" step="0.5" defaultValue="1" className="mt-2 w-full accent-purple" />
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-3 rounded-md border border-purple/40 bg-accent-muted px-4 py-4 text-sm text-foreground">
                <input type="radio" name="mode" defaultChecked className="accent-purple-500" />
                <div><p className="font-medium">Paper Trading</p><p className="text-xs text-muted">Practice with virtual funds (recommended)</p></div>
              </label>
              <label className="flex cursor-pointer items-center gap-3 rounded-md border border-border bg-surface px-4 py-4 text-sm text-muted">
                <input type="radio" name="mode" className="accent-purple-500" />
                <div><p className="font-medium text-foreground">Connect Broker</p><p className="text-xs text-muted">OANDA, MT5, or custom API</p></div>
              </label>
            </div>
          )}
        </div>

        <div className="mt-8 flex justify-between">
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" /> Back</Button>
          ) : <div />}
          {step < steps.length - 1 ? (
            <Button onClick={() => setStep(step + 1)}>Continue <ArrowRight className="h-4 w-4" /></Button>
          ) : (
            <Link href="/dashboard"><Button>Launch Terminal <ArrowRight className="h-4 w-4" /></Button></Link>
          )}
        </div>
      </motion.div>
    </div>
  );
}
