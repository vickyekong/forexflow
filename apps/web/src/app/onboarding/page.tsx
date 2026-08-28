"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";
import { completeOnboarding, fetchMe, isAuthenticated, registerAccount } from "@/lib/market-api";

const steps = [
  { title: "Account", desc: "Create your Trigga FX login" },
  { title: "Experience", desc: "Your trading background" },
  { title: "Preferences", desc: "Pairs and risk tolerance" },
  { title: "Connect", desc: "Start on paper, then add a broker" },
];

const inputClass =
  "w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent/50 focus:outline-none";

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [risk, setRisk] = useState(1);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) return;
    fetchMe()
      .then(() => {
        window.location.replace("/dashboard");
      })
      .catch(() => undefined);
  }, []);

  const launch = async () => {
    setSaving(true);
    setError("");
    try {
      await registerAccount(email, password, fullName);
      await completeOnboarding(risk);
      window.location.href = "/dashboard";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create account");
    } finally {
      setSaving(false);
    }
  };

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

        <div className="mt-6 space-y-3">
          {step === 0 && (
            <>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className={inputClass} />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className={inputClass} />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (8+ characters)" className={inputClass} />
            </>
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
                    <span key={p} className="rounded border border-purple/30 bg-accent-muted px-3 py-1 font-mono text-xs text-lilac">{p}</span>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted">Risk per trade {risk}%</label>
                <input type="range" min="0.5" max="3" step="0.5" value={risk} onChange={(e) => setRisk(Number(e.target.value))} className="mt-2 w-full accent-purple" />
              </div>
            </div>
          )}
          {step === 3 && (
            <label className="flex cursor-pointer items-center gap-3 rounded-md border border-purple/40 bg-accent-muted px-4 py-4 text-sm text-foreground">
              <input type="radio" name="mode" defaultChecked className="accent-purple-500" />
              <div>
                <p className="font-medium">Paper Trading</p>
                <p className="text-xs text-muted">Virtual funds with live risk checks. Connect a broker later in Vault.</p>
              </div>
            </label>
          )}
        </div>

        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

        <div className="mt-8 flex justify-between">
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" /> Back</Button>
          ) : (
            <Link href="/login" className="text-sm text-muted hover:text-foreground">Sign in instead</Link>
          )}
          {step < steps.length - 1 ? (
            <Button
              onClick={() => {
                if (step === 0 && (!fullName || !email || password.length < 8)) {
                  setError("Name, email, and a password of 8+ characters are required.");
                  return;
                }
                setError("");
                setStep(step + 1);
              }}
            >
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={launch} disabled={saving}>
              {saving ? "Creating account…" : "Launch Terminal"} <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
