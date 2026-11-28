"use client";

import { GameCard } from "@/components/game-card";
import { gamesIn, type GameId } from "@/lib/games";

export function GameGroups({
  selected,
  disabled,
  onSelect,
}: {
  selected: GameId | null;
  disabled?: boolean;
  onSelect: (game: GameId) => void;
}) {
  return (
    <div className="space-y-10 text-left">
      <section>
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">ОКОЛО МАСАТА</p>
        <p className="mt-2 max-w-xl text-muted">Само телефони. Няма нужда от телевизор.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {gamesIn("table").map((game, index) => (
            <GameCard
              key={game.id}
              game={game}
              index={index}
              selected={selected === game.id}
              disabled={disabled}
              onSelect={() => onSelect(game.id)}
            />
          ))}
        </div>
      </section>
      <section>
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">НА ЕКРАНА</p>
        <p className="mt-2 max-w-xl text-muted">Един лаптоп, където всички гледат едновременно.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {gamesIn("screen").map((game, index) => (
            <GameCard
              key={game.id}
              game={game}
              index={index}
              selected={selected === game.id}
              disabled={disabled}
              onSelect={() => onSelect(game.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
