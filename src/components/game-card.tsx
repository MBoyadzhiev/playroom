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
    <article className={`game-card ${selected ? "is-selected" : ""}`}>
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
