"use client";

import { GameCard } from "@/components/game-card";
import { gamesIn, type GameId } from "@/lib/games";

export function GameGroups({
  selected,
  disabled,
  onSelect,
  onPlay,
}: {
  selected: GameId | null;
  disabled?: boolean;
  onSelect?: (game: GameId) => void;
  onPlay?: (game: GameId) => void;
}) {
  return (
    <div className="space-y-14 text-left">
      <section>
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">ОКОЛО МАСАТА</p>
        <p className="mt-2 max-w-xl text-muted">Всеки играе от своя телефон. Не ви трябва телевизор или друг екран.</p>
        <div className="mt-5 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {gamesIn("table").map((game, index) => (
            <GameCard
              key={game.id}
              game={game}
              index={index}
              selected={selected === game.id}
              disabled={disabled}
              onSelect={onSelect ? () => onSelect(game.id) : undefined}
              onPlay={onPlay ? () => onPlay(game.id) : undefined}
            />
          ))}
        </div>
      </section>
      <section>
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">НА ЕДИН ЕКРАН</p>
        <p className="mt-2 max-w-xl text-muted">
          Тук всички гледат едно и също. Един лаптоп или компютър показва играта, а телефоните са вашите контролери.
        </p>
        <div className="mt-5 grid gap-6 sm:grid-cols-2">
          {gamesIn("screen").map((game, index) => (
            <GameCard
              key={game.id}
              game={game}
              index={index}
              selected={selected === game.id}
              disabled={disabled}
              onSelect={onSelect ? () => onSelect(game.id) : undefined}
              onPlay={onPlay ? () => onPlay(game.id) : undefined}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
