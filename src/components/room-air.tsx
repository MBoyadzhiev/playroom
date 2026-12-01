"use client";

import type { GameId } from "@/lib/games";
import { useEffect } from "react";

function clearRoomAir() {
  for (const name of [...document.body.classList]) {
    if (name.startsWith("room-")) document.body.classList.remove(name);
  }
}

export function useRoomAir(game: GameId | null) {
  useEffect(() => {
    clearRoomAir();
    if (game && game !== "impostor") document.body.classList.add(`room-${game}`);
    return clearRoomAir;
  }, [game]);
}
