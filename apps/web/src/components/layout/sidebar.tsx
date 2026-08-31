"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard, TrendingUp, Zap, BarChart3, Shield,
  BookOpen, Settings, Calendar, Users, CreditCard,
  Moon, Sun, ChevronLeft, Activity, Webhook, KeyRound, LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/theme-provider";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { clearToken } from "@/lib/api";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/signals", label: "AI Signals", icon: Zap },
  { href: "/dashboard/trades", label: "Trades", icon: TrendingUp },
  { href: "/dashboard/backtest", label: "Backtesting", icon: BarChart3 },
  { href: "/dashboard/risk", label: "Risk Monitor", icon: Shield },
  { href: "/dashboard/journal", label: "Trade Journal", icon: BookOpen },
  { href: "/dashboard/calendar", label: "Economic Calendar", icon: Calendar },
  { href: "/dashboard/analytics", label: "Analytics", icon: Activity },
  { href: "/dashboard/marketplace", label: "Strategy Market", icon: Users },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
  { href: "/dashboard/webhooks", label: "Webhooks", icon: Webhook },
  { href: "/dashboard/vault", label: "Vault", icon: KeyRound },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm";
  return (
    <div className={cn("flex shrink-0 items-center justify-center rounded-md border border-purple/40 bg-accent-muted font-mono font-bold text-lilac", box)}>
      TF
    </div>
  );
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 248 }}
      className="fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-border bg-card"
    >
      <div className="flex h-14 items-center gap-3 border-b border-border px-4">
        <BrandMark />
        {!collapsed && (
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-foreground">Trigga FX</h1>
            <p className="text-[10px] uppercase tracking-widest text-muted">Trading Terminal</p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "border-l-2 border-purple bg-accent-muted pl-[10px] text-lilac"
                  : "border-l-2 border-transparent text-muted hover:bg-surface hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-0.5 border-t border-border p-2">
        <button
          onClick={() => {
            clearToken();
            window.location.href = "/login";
          }}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface hover:text-foreground"
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Sign out</span>}
        </button>
        <button
          onClick={toggleTheme}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface hover:text-foreground"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {!collapsed && <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
        </button>
        <button
          onClick={onToggle}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted hover:bg-surface hover:text-foreground"
        >
          <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </motion.aside>
  );
}

export function TopBar() {
  const [name, setName] = useState("Trader");
  const [initials, setInitials] = useState("TF");

  useEffect(() => {
    import("@/lib/market-api").then(({ fetchMe }) => {
      fetchMe()
        .then((user) => {
          const display = user.full_name || user.email.split("@")[0];
          setName(display);
          setInitials(display.slice(0, 2).toUpperCase());
        })
        .catch(() => undefined);
    });
  }, []);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur-sm">
      <div>
        <h2 className="text-sm font-semibold tracking-tight text-foreground">Dashboard</h2>
        <p className="text-[11px] uppercase tracking-wider text-muted">Live FX & equities</p>
      </div>
      <div className="flex items-center gap-3">
        <NotificationBell />
        <div className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-muted font-mono text-[10px] font-bold text-lilac">
            {initials}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-medium text-foreground">{name}</p>
            <p className="text-[10px] text-muted">Paper</p>
          </div>
        </div>
      </div>
    </header>
  );
}
