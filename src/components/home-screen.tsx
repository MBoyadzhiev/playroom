"use client";

import { GameGroups } from "@/components/game-groups";
import { hostKey } from "@/lib/code";
import { gameInfo, type GameId } from "@/lib/games";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function HomeScreen() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openRoom(game: GameId) {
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
          Влез в стая с код
        </Link>
      </header>

      <main className="flex flex-1 flex-col justify-center py-12">
        <h1 className="font-display max-w-4xl text-4xl leading-[1.08] md:text-6xl">
          Съберете се.
          <br />
          Изберете игра.
          <br />
          Останалото е въпрос на характер.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          Няколко приятели, един общ код и игри, които бързо ще покажат кой какъв е. Всичко се случва на телефоните ви –
          без сваляне на приложения и без досадни регистрации.
        </p>

        <div className="mt-10">
          <GameGroups selected={null} disabled={pending} onPlay={(game) => void openRoom(game)} />
        </div>
        {error ? <p className="mt-6 text-coral">{error}</p> : null}
      </main>

      <section className="border-t border-cream/10 py-8">
        <h2 className="font-display text-3xl">Готови сте за игра?</h2>
        <ol className="mt-5 grid gap-4 text-sm text-muted md:grid-cols-3">
          <li>
            <span className="font-display text-lg text-cream">1. Изберете си игра</span>
            <p className="mt-1">Разгледайте игрите и изберете с какво да започнете. Създаването на стая отнема само няколко секунди.</p>
          </li>
          <li>
            <span className="font-display text-lg text-cream">2. Съберете всички</span>
            <p className="mt-1">Изпратете кода или QR кода на останалите. Влизат директно от телефоните си – без акаунти и без инсталации.</p>
          </li>
          <li>
            <span className="font-display text-lg text-cream">3. Нека започне играта</span>
            <p className="mt-1">
              Остава само да видите кой ще блъфира най-добре, кой ще се изложи с рисунките и кой ще има последната дума.
            </p>
          </li>
        </ol>
      </section>
    </div>
  );
}
