"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from "react";
import {
  demoLogin,
  fetchNotifications,
  fetchUnreadCount,
  isAuthenticated,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from "@/lib/market-api";
import { getToken } from "@/lib/api";
import { WS_URL } from "@/lib/constants";

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  authenticated: boolean;
  loginDemo: () => Promise<void>;
  refresh: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  pushLocal: (n: AppNotification) => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [authenticated, setAuthenticated] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  const refresh = useCallback(async () => {
    if (!isAuthenticated()) {
      setAuthenticated(false);
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    setAuthenticated(true);
    try {
      const [items, count] = await Promise.all([fetchNotifications(), fetchUnreadCount()]);
      setNotifications(items);
      setUnreadCount(count);
    } catch {
      /* API may be offline */
    }
  }, []);

  const loginDemo = useCallback(async () => {
    await demoLogin();
    setAuthenticated(true);
    await refresh();
  }, [refresh]);

  const markRead = useCallback(async (id: string) => {
    if (!isAuthenticated()) return;
    await markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    if (!isAuthenticated()) return;
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  }, []);

  const pushLocal = useCallback((n: AppNotification) => {
    setNotifications((prev) => [n, ...prev].slice(0, 50));
    if (!n.is_read) setUnreadCount((c) => c + 1);
  }, []);

  useEffect(() => {
    setAuthenticated(isAuthenticated());
    refresh();
  }, [refresh]);

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    const ws = new WebSocket(`${WS_URL}?token=${token}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "notification" && msg.data) {
          const n: AppNotification = {
            id: msg.data.id,
            channel: "web",
            title: msg.data.title,
            body: msg.data.body,
            payload: msg.data.payload,
            is_read: false,
            sent_at: msg.data.sent_at || new Date().toISOString(),
          };
          pushLocal(n);
        }
      } catch {
        /* ignore */
      }
    };

    return () => ws.close();
  }, [authenticated, pushLocal]);

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, authenticated, loginDemo, refresh, markRead, markAllRead, pushLocal }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationProvider");
  return ctx;
}
