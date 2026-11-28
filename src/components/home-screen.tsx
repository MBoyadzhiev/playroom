"use client";

import { GameGroups } from "@/components/game-groups";
import { BigButton } from "@/components/ui";
import { hostKey } from "@/lib/code";
import { gameInfo, type GameId } from "@/lib/games";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function HomeScreen() {
  const router = useRouter();
  const [game, setGame] = useState<GameId>("most-likely");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openRoom() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game }),
      });
      const data = (await response.json()) as { code?: string; hostToken?: string; error?: string };
      if (!response.ok || !data.code || !data.hostToken) throw new Error(data.error ?? "Не успяхме да отворим стая.");
      localStorage.setItem(hostKey(data.code), data.hostToken);
      const place = gameInfo(game)?.place;
      router.push(place === "screen" ? `/r/${data.code}` : `/p/${data.code}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Не успяхме да отворим стая.");
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-8 md:px-10 md:py-12">
      <header className="flex items-center justify-between gap-4">
        <p className="font-display text-sm tracking-[0.22em]">PLAYROOM</p>
        <Link href="/join" className="text-sm font-semibold text-muted underline-offset-4 hover:text-cream hover:underline">
          Имам код
        </Link>
      </header>

      <main className="flex flex-1 flex-col justify-center py-12">
        <p className="text-sm font-semibold tracking-[0.18em] text-gold">ПАРТИ В БРАУЗЪРА</p>
        <h1 className="font-display mt-4 max-w-3xl text-5xl leading-[1.05] md:text-7xl">
          Една стая.
          <br />
          Всички вътре.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
          Около масата стигат телефоните. Екран се пуска само за игрите, в които всички гледат едно и също.
        </p>

        <div className="mt-10">
          <GameGroups selected={game} onSelect={setGame} />
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <BigButton onClick={() => void openRoom()} disabled={pending}>
            {pending ? "Отваряме…" : gameInfo(game)?.place === "screen" ? "Отвори на екрана" : "Отвори на телефоните"}
          </BigButton>
          {error ? <p className="text-coral">{error}</p> : null}
        </div>
      </main>

      <ol className="grid gap-4 border-t border-cream/10 py-6 text-sm text-muted md:grid-cols-3">
        <li>
          <span className="font-display text-cream">1. Къде се играе</span>
          <p className="mt-1">Около масата, или на един екран, ако играта го иска.</p>
        </li>
        <li>
          <span className="font-display text-cream">2. Кодът</span>
          <p className="mt-1">Другите влизат от телефона. Без акаунт.</p>
        </li>
        <li>
          <span className="font-display text-cream">3. Рундът</span>
          <p className="mt-1">Карти, гласове или рисунка. После още един.</p>
        </li>
      </ol>
    </div>
  );
}
