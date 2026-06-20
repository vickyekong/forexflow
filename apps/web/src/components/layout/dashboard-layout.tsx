"use client";

import { useState } from "react";
import { Sidebar, TopBar } from "@/components/layout/sidebar";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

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
