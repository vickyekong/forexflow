"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard, TrendingUp, Zap, BarChart3, Shield,
  BookOpen, Settings, Calendar, Users, CreditCard,
  Moon, Sun, ChevronLeft, Activity, Bot,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/theme-provider";
import { NotificationBell } from "@/components/notifications/notification-bell";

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
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 260 }}
      className="fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-border bg-background/80 backdrop-blur-2xl"
    >
      <div className="flex h-16 items-center gap-3 border-b border-border px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
          <Bot className="h-5 w-5 text-white" />
        </div>
        {!collapsed && (
          <div>
            <h1 className="text-sm font-bold text-foreground">ForexFlow</h1>
            <p className="text-[10px] text-zinc-500">AI Trading Platform</p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200",
                active
                  ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 shadow-sm"
                  : "text-muted hover:bg-surface hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-border p-3">
        <button
          onClick={toggleTheme}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-surface"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {!collapsed && <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
        </button>
        <button
          onClick={onToggle}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-surface"
        >
          <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </motion.aside>
  );
}

export function TopBar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/60 px-6 backdrop-blur-xl">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Dashboard</h2>
        <p className="text-xs text-muted">Real-time forex & stock intelligence</p>
      </div>
      <div className="flex items-center gap-3">
        <NotificationBell />
        <div className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2">
          <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500" />
          <div className="hidden sm:block">
            <p className="text-xs font-medium text-foreground">Demo Trader</p>
            <p className="text-[10px] text-zinc-500">Pro Plan</p>
          </div>
        </div>
      </div>
    </header>
  );
}
