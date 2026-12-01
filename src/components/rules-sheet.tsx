"use client";

import { gameInfo, type GameId } from "@/lib/games";
import { RULES } from "@/lib/rules";
import { useEffect, useState } from "react";

export function RulesSheet({ game, onClose }: { game: GameId; onClose: () => void }) {
  const info = gameInfo(game);
  const steps = RULES[game];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-ink/75 px-4 py-8" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rules-title"
        className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-[2rem] bg-cream p-6 text-ink shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-ink/50">{info?.eyebrow}</p>
        <h2 id="rules-title" className="font-display mt-2 text-4xl">
          {info?.name}
        </h2>
        <ol className="mt-5 space-y-4">
          {steps.map((step) => (
            <li key={step.title}>
              <p className="font-display text-lg">{step.title}</p>
              <p className="mt-1 leading-relaxed whitespace-pre-line text-ink/75">{step.body}</p>
            </li>
          ))}
        </ol>
        <button type="button" className="mt-6 font-semibold text-coral" onClick={onClose}>
          Затвори
        </button>
      </div>
    </div>
  );
}

export function RulesButton({ game }: { game: GameId | null }) {
  const [open, setOpen] = useState(false);
  if (!game) return null;
  return (
    <>
      <button type="button" className="text-sm font-semibold text-gold underline-offset-4 hover:underline" onClick={() => setOpen(true)}>
        Правила
      </button>
      {open ? <RulesSheet game={game} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
