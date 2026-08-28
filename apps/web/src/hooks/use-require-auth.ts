"use client";

import { useEffect, useState } from "react";
import { isAuthenticated } from "@/lib/market-api";

export function useRequireAuth() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      window.location.replace("/login");
      return;
    }
    setReady(true);
  }, []);

  return ready;
}
