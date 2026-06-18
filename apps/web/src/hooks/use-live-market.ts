"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { demoMarket, demoStocks } from "@/lib/api";
import { fetchPublicForex, fetchPublicStocks, type MarketOverviewItem } from "@/lib/market-api";
import { WS_URL } from "@/lib/constants";

const POLL_INTERVAL = 15000;

function applyTick(items: MarketOverviewItem[], tick: MarketOverviewItem): MarketOverviewItem[] {
  const idx = items.findIndex((i) => i.symbol === tick.symbol);
  if (idx === -1) return items;
  const updated = [...items];
  updated[idx] = { ...updated[idx], ...tick };
  return updated;
}

export function useLiveMarket() {
  const [forex, setForex] = useState<MarketOverviewItem[]>(demoMarket);
  const [stocks, setStocks] = useState<MarketOverviewItem[]>(demoStocks);
  const [connected, setConnected] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [fx, st] = await Promise.all([fetchPublicForex(), fetchPublicStocks()]);
      setForex(fx);
      setStocks(st);
      setLastUpdated(new Date());
      setError(null);
    } catch {
      setError("Using cached data — API unavailable");
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => setConnected(true);
      ws.onclose = () => setConnected(false);
      ws.onerror = () => setConnected(false);

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "tick" && msg.data) {
            const tick = msg.data as MarketOverviewItem & { asset_class: string };
            if (tick.asset_class === "stock") {
              setStocks((prev) => applyTick(prev, tick));
            } else {
              setForex((prev) => applyTick(prev, tick));
            }
            setLastUpdated(new Date());
          }
        } catch {
          /* ignore */
        }
      };
    } catch {
      setConnected(false);
    }

    return () => {
      ws?.close();
    };
  }, []);

  return { forex, stocks, connected, lastUpdated, error, refresh };
}
