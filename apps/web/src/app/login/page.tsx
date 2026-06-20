"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/glass-card";
import { demoLogin } from "@/lib/market-api";
import { setToken } from "@/lib/api";
import { API_BASE } from "@/lib/constants";

const inputClass =
  "mt-1 w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent/50 focus:outline-none";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error("Invalid credentials");
      const data = await res.json();
      setToken(data.access_token);
      window.location.href = "/dashboard";
    } catch {
      setError("Login failed. Try demo access below.");
    }
  };

  const handleDemo = async () => {
    try {
      await demoLogin();
      window.location.href = "/dashboard";
    } catch {
      setError("Demo login failed — is the API running?");
    }
  };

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
