"use client";

import { useEffect, useState } from "react";

export function useJoinOrigin(): string {
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    const here = window.location.origin;
    const host = window.location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1") {
      setOrigin(here);
      return;
    }
    let live = true;
    fetch("/api/origin")
      .then((response) => response.json())
      .then((data: { origin?: string }) => {
        if (live) setOrigin(data.origin || here);
      })
      .catch(() => {
        if (live) setOrigin(here);
      });
    return () => {
      live = false;
    };
  }, []);

  return origin;
}
