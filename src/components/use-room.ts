"use client";

import type { RoomPeek, RoomView } from "@/lib/types";
import { useCallback, useEffect, useState } from "react";

export function useLiveRoom(code: string, token: string | null) {
  const [view, setView] = useState<RoomView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const adopt = useCallback((next: RoomView) => {
    setView((current) => (!current || next.revision >= current.revision ? next : current));
  }, []);

  useEffect(() => {
    if (!token) return;
    let stopped = false;

    const pull = async () => {
      try {
        const response = await fetch(`/api/rooms/${code}?token=${encodeURIComponent(token)}`, { cache: "no-store" });
        const data = (await response.json()) as RoomView & { error?: string };
        if (stopped) return;
        if (!response.ok) {
          setError(data.error ?? "Няма връзка.");
          return;
        }
        setError(null);
        adopt(data);
      } catch {
        if (!stopped) setError("Няма връзка със стаята.");
      }
    };

    void pull();
    const source = new EventSource(`/api/rooms/${code}/stream?token=${encodeURIComponent(token)}`);
    source.onopen = () => setConnected(true);
    source.onmessage = (event) => {
      const data = JSON.parse(event.data) as RoomView & { error?: string };
      if (data.error) {
        setError(data.error);
        return;
      }
      setError(null);
      adopt(data);
    };
    source.onerror = () => setConnected(false);
    const poll = setInterval(() => void pull(), 3000);

    return () => {
      stopped = true;
      source.close();
      clearInterval(poll);
    };
  }, [adopt, code, token]);

  async function act(body: Record<string, unknown>, asToken?: string) {
    const used = asToken ?? token;
    const response = await fetch(`/api/rooms/${code}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: used, ...body }),
    });
    const data = (await response.json()) as { view?: RoomView; error?: string; playerToken?: string };
    if (!response.ok || !data.view) throw new Error(data.error ?? "Не стана.");
    if (asToken && token && asToken !== token) {
      const again = await fetch(`/api/rooms/${code}?token=${encodeURIComponent(token)}`, { cache: "no-store" });
      const fresh = (await again.json()) as RoomView & { error?: string };
      if (!again.ok) throw new Error(fresh.error ?? "Не стана.");
      adopt(fresh);
    } else {
      adopt(data.view);
    }
    setError(null);
    return data;
  }

  return { view, error, connected, act, setView };
}

export function usePeek(code: string, enabled: boolean) {
  const [peek, setPeek] = useState<RoomPeek | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    const pull = async () => {
      const response = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
      const data = (await response.json()) as RoomPeek & { error?: string };
      if (stopped) return;
      if (!response.ok || data.kind !== "peek") {
        setError(data.error ?? "Няма такава стая.");
        return;
      }
      setPeek(data);
    };
    void pull();
    const poll = setInterval(() => void pull(), 2500);
    return () => {
      stopped = true;
      clearInterval(poll);
    };
  }, [code, enabled]);

  return { peek, error };
}
