"use client";

import { useEffect, useState } from "react";
import { ApiError, clearToken } from "@/lib/api";
import { fetchMe, isAuthenticated } from "@/lib/market-api";

export function useRequireAuth() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!isAuthenticated()) {
        window.location.replace("/login");
        return;
      }
      try {
        await fetchMe();
        if (!cancelled) setReady(true);
      } catch (error) {
        const unauthorized = error instanceof ApiError && (error.status === 401 || error.status === 403);
        if (unauthorized) {
          clearToken();
          window.location.replace("/login");
          return;
        }
        if (!cancelled) setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return ready;
}
