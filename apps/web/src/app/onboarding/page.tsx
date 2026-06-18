"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Bot, ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/glass-card";

const steps = [
  { title: "Welcome", desc: "Let's set up your trading profile" },
  { title: "Experience", desc: "Tell us about your trading experience" },
  { title: "Preferences", desc: "Choose your preferred pairs and risk level" },
  { title: "Connect", desc: "Connect broker or start with paper trading" },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-zinc-950 to-zinc-950" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl"
      >
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">ForexFlow Setup</h1>
            <p className="text-xs text-zinc-500">Step {step + 1} of {steps.length}</p>
          </div>
        </div>

        <div className="mb-6 flex gap-2">
          {steps.map((_, i) => (
            <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-indigo-500" : "bg-white/10"}`} />
          ))}
        </div>

        <h2 className="text-xl font-semibold text-white">{steps[step].title}</h2>
        <p className="mt-1 text-sm text-zinc-400">{steps[step].desc}</p>

        <div className="mt-6">
          {step === 0 && (
            <input placeholder="Full name" className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-zinc-600" />
          )}
          {step === 1 && (
            <div className="space-y-2">
              {["Beginner (< 1 year)", "Intermediate (1-3 years)", "Advanced (3+ years)"].map((l) => (
                <label key={l} className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 hover:border-indigo-500/30">
                  <input type="radio" name="exp" className="accent-indigo-500" /> {l}
                </label>
              ))}
            </div>
          )}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-zinc-500">Preferred Pairs</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {["EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD"].map((p) => (
                    <span key={p} className="cursor-pointer rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-300">{p}</span>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-zinc-500">Risk Tolerance</label>
                <input type="range" min="0.5" max="3" step="0.5" defaultValue="1" className="mt-2 w-full accent-indigo-500" />
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-4 text-sm text-white">
                <input type="radio" name="mode" defaultChecked className="accent-indigo-500" />
                <div><p className="font-medium">Paper Trading</p><p className="text-xs text-zinc-400">Practice with virtual funds (recommended)</p></div>
              </label>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-zinc-300">
                <input type="radio" name="mode" className="accent-indigo-500" />
                <div><p className="font-medium">Connect Broker</p><p className="text-xs text-zinc-500">OANDA, MT5, or custom API</p></div>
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
            <Link href="/dashboard"><Button>Launch Dashboard <ArrowRight className="h-4 w-4" /></Button></Link>
          )}
        </div>
      </motion.div>
    </div>
  );
}
