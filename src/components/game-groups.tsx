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
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">ИГРИ ЗА КОМПАНИЯ</p>
        <p className="mt-2 max-w-xl text-muted">Всеки участва от собствения си телефон. Просто се съберете на едно място и започнете.</p>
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
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">ИГРИ НА ЕДИН ЕКРАН</p>
        <p className="mt-2 max-w-xl text-muted">
          Този път всички гледат един екран. Съберете се около компютъра и се редувайте в игрите.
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
