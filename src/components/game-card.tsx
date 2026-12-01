"use client";

import { RulesSheet } from "@/components/rules-sheet";
import type { GameInfo } from "@/lib/games";
import { useState } from "react";

export function GameCard({
  game,
  index,
  selected,
  disabled,
  onSelect,
  onPlay,
}: {
  game: GameInfo;
  index: number;
  selected: boolean;
  disabled?: boolean;
  onSelect?: () => void;
  onPlay?: () => void;
}) {
  const [rules, setRules] = useState(false);
  const copy = (
    <>
      <p className="game-kicker">
        0{index + 1} · {game.eyebrow}
      </p>
      <h3 className="font-display mt-2 text-2xl leading-none">{game.name}</h3>
      <p className="game-blurb">{game.blurb}</p>
    </>
  );

  return (
    <article className={`game-card ${selected ? "is-selected" : ""}`} data-game={game.id}>
      <Motif id={game.id} />
      {onSelect ? (
        <button type="button" className="game-card-hit" disabled={disabled} onClick={onSelect}>
          {copy}
        </button>
      ) : (
        <div className="game-card-hit">{copy}</div>
      )}
      <div className="game-card-actions">
        {onPlay ? (
          <button type="button" className="game-card-play" disabled={disabled} onClick={onPlay}>
            Играй
          </button>
        ) : (
          <span />
        )}
        <button type="button" className="game-card-rules" onClick={() => setRules(true)}>
          Правила
        </button>
      </div>
      {rules ? <RulesSheet game={game.id} onClose={() => setRules(false)} /> : null}
    </article>
  );
}

function Motif({ id }: { id: GameInfo["id"] }) {
  if (id === "most-likely") {
    return (
      <svg className="game-motif" viewBox="0 0 72 48" aria-hidden="true">
        <rect x="4" y="28" width="14" height="16" rx="3" />
        <rect x="26" y="14" width="14" height="30" rx="3" />
        <rect x="48" y="4" width="14" height="40" rx="3" />
      </svg>
    );
  }
  if (id === "impostor") {
    return (
      <svg className="game-motif" viewBox="0 0 72 48" aria-hidden="true">
        <rect x="8" y="8" width="56" height="32" rx="8" />
        <circle cx="26" cy="24" r="4" className="cut" />
        <circle cx="46" cy="24" r="4" className="cut" />
        <path d="M28 33h16" className="cut" />
      </svg>
    );
  }
  if (id === "guess-who") {
    return (
      <svg className="game-motif" viewBox="0 0 72 48" aria-hidden="true">
        <rect x="4" y="6" width="34" height="22" rx="8" />
        <rect x="30" y="22" width="38" height="20" rx="8" className="alt" />
      </svg>
    );
  }
  if (id === "split") {
    return (
      <svg className="game-motif" viewBox="0 0 72 48" aria-hidden="true">
        <path d="M6 6h24l-8 36H6z" />
        <path d="M42 6h24v36H34z" className="alt" />
      </svg>
    );
  }
  if (id === "five-second") {
    return (
      <svg className="game-motif" viewBox="0 0 72 48" aria-hidden="true">
        <circle cx="36" cy="24" r="16" fill="none" strokeWidth="4" />
        <path d="M36 24V12" />
        <path d="M36 24l8 6" className="alt" />
      </svg>
    );
  }
  if (id === "draw") {
    return (
      <svg className="game-motif" viewBox="0 0 72 48" aria-hidden="true">
        <path d="M8 36c10-18 16-18 20-4s8 8 16-12 12-6 20 8" fill="none" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className="game-motif" viewBox="0 0 72 48" aria-hidden="true">
      <circle cx="48" cy="16" r="10" />
      <path d="M8 40c8-14 16-18 28-18" fill="none" strokeWidth="4" strokeLinecap="round" />
      <path d="M14 40c4-8 10-12 18-12" className="alt" fill="none" strokeWidth="3" />
    </svg>
  );
}
