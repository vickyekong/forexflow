"use client";

import { useState } from "react";
import { Sidebar, TopBar } from "@/components/layout/sidebar";
import { useRequireAuth } from "@/hooks/use-require-auth";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ready = useRequireAuth();
  const [collapsed, setCollapsed] = useState(false);

  if (!ready) {
    return (
      <div className="fintech-shell flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        Checking session…
      </div>
    );
  }

  return (
    <div className="fintech-shell min-h-screen bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <div
        className="relative transition-all duration-300"
        style={{ marginLeft: collapsed ? 72 : 248 }}
      >
        <TopBar />
        <main className="p-5">{children}</main>
      </div>
    </div>
  );
}
