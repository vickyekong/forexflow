"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/glass-card";
import { demoLogin, fetchMe, isAuthenticated, loginAccount } from "@/lib/market-api";

const inputClass =
  "mt-1 w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent/50 focus:outline-none";

function safeNextPath(raw: string | null): string {
  if (!raw) return "/dashboard";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return "/dashboard";
  if (!raw.startsWith("/dashboard")) return "/dashboard";
  return raw;
}

function LoginForm() {
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) {
      setChecking(false);
      return;
    }
    fetchMe()
      .then(() => {
        window.location.replace(nextPath);
      })
      .catch(() => {
        setChecking(false);
      });
  }, [nextPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await loginAccount(email, password);
      window.location.href = nextPath;
    } catch {
      setError("Login failed. Try demo access below.");
    }
  };

  const handleDemo = async () => {
    try {
      await demoLogin();
      window.location.href = nextPath;
    } catch {
      setError("Demo login failed — is the API running?");
    }
  };

  if (checking) {
    return (
      <div className="fintech-shell flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        Checking session…
      </div>
    );
  }

  return (
    <div className="fintech-shell flex min-h-screen items-center justify-center bg-background p-6">
      <div className="relative w-full max-w-md rounded-lg border border-border bg-card p-8">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-md border border-purple/40 bg-accent-muted font-mono text-sm font-bold text-lilac">
            TF
          </div>
          <h1 className="text-xl font-semibold text-foreground">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Access your Trigga FX terminal</p>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@example.com" />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} placeholder="••••••••" />
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button type="submit" className="w-full">Sign In <ArrowRight className="h-4 w-4" /></Button>
        </form>
        <Button variant="secondary" className="mt-3 w-full" onClick={handleDemo}>
          Continue with Demo Account
        </Button>
        <p className="mt-6 text-center text-sm text-muted">
          No account? <Link href="/onboarding" className="text-lilac hover:underline">Start free trial</Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="fintech-shell flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Checking session…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
