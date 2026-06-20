"use client";

import { useState, useRef, useEffect } from "react";
import { Bell, Check, Wifi, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/components/providers/notification-provider";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/glass-card";

export function NotificationBell() {
  const { notifications, unreadCount, authenticated, loginDemo, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded-md border border-border bg-surface p-2.5 text-muted hover:border-purple/30 hover:text-lilac"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-purple text-[10px] text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <GlassCard className="absolute right-0 top-12 z-50 w-96 overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="text-sm font-semibold text-foreground">Notifications</h3>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="flex items-center gap-1 text-xs text-lilac hover:text-blue">
                <Check className="h-3 w-3" /> Mark all read
              </button>
            )}
          </div>

          {!authenticated ? (
            <div className="p-6 text-center">
              <p className="text-sm text-zinc-400">Sign in to receive signal and trade alerts</p>
              <Button size="sm" className="mt-3" onClick={() => loginDemo().then(() => setOpen(false))}>
                Enable Demo Notifications
              </Button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-6 text-center text-sm text-zinc-500">No notifications yet</div>
          ) : (
            <div className="max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => !n.is_read && markRead(n.id)}
                  className={cn(
                    "w-full border-b border-border px-4 py-3 text-left transition-colors hover:bg-surface",
                    !n.is_read && "bg-purple/5"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">{n.title}</p>
                    {!n.is_read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue" />}
                  </div>
                  {n.body && <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{n.body}</p>}
                  <p className="mt-1 text-[10px] text-zinc-600">
                    {new Date(n.sent_at).toLocaleString()}
                  </p>
                </button>
              ))}
            </div>
          )}
        </GlassCard>
      )}
    </div>
  );
}

export function LiveDataIndicator({ connected, lastUpdated }: { connected: boolean; lastUpdated: Date | null }) {
  return (
    <div className="flex items-center gap-2 text-xs text-zinc-500">
      {connected ? (
        <Wifi className="h-3.5 w-3.5 text-emerald-400" />
      ) : (
        <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      )}
      <span>{connected ? "Live" : "Polling"}</span>
      {lastUpdated && (
        <span className="hidden sm:inline">· Updated {lastUpdated.toLocaleTimeString()}</span>
      )}
    </div>
  );
}
