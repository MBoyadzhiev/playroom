"use client";

import { CardPainting } from "@/components/card-paintings";
import { HomeLink } from "@/components/ui";
import { RulesButton } from "@/components/rules-sheet";
import { deckError, deckTotal, ROLE_COPY, type WolfDeck } from "@/lib/wolf-flow";
import type { RoomView } from "@/lib/types";
import { useState } from "react";

const BASIC = ["werewolf", "seer", "doctor", "villager"] as const;
const EXTRA = ["alpha", "witch", "drunk"] as const;

export function WerewolfTable({
  view,
  banner,
  pending,
  guiding,
  onAct,
  onGuide,
  onLeave,
}: {
  view: RoomView;
  banner: string | null;
  pending: boolean;
  guiding: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
  onGuide: (body: Record<string, unknown>) => Promise<void>;
  onLeave: () => void;
}) {
  const guide = view.wolf?.guide;
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 py-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-muted">ВЪРКОЛАЦИ</p>
          <h1 className="font-display mt-1 text-3xl">{guide?.say ?? view.cue.title}</h1>
          <div className="mt-2">
            <RulesButton game="werewolf" />
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <HomeLink />
          <button type="button" className="text-sm font-semibold text-muted" onClick={onLeave}>
            Излез
          </button>
        </div>
      </header>
      <div className="mt-5 flex flex-1 flex-col">
        {!guide ? <p className="text-muted">Слушай разказвача.</p> : null}
        {guide?.kind === "narrator" ? (
          <NarratorPick view={view} guiding={guiding} pending={pending} hint={guide.hint} onGuide={onGuide} />
        ) : null}
        {guide?.kind === "roster" ? (
          guide.youModerate && guide.deck ? (
            <RolePicker deck={guide.deck} active={guide.active} recommended={guide.recommendedWolves} pending={pending} onAct={onAct} />
          ) : (
            <p className="text-lg text-muted">{guide.hint}</p>
          )
        ) : null}
        {guide?.kind === "script" && guide.youModerate ? (
          <Script guide={guide} pending={pending} onAct={onAct} />
        ) : null}
        {guide && !guide.youModerate && (guide.kind === "script" || guide.kind === "card") ? <SecretCard view={view} /> : null}
        {guide?.kind === "card" && guide.seats ? <FinalSeats seats={guide.seats} /> : null}
        {view.reveal?.type === "werewolf" ? (
          <p className="font-display mt-6 text-center text-4xl">{view.reveal.headline}</p>
        ) : null}
        {banner ? <p className="mt-4 text-center text-coral">{banner}</p> : null}
      </div>
    </div>
  );
}

function NarratorPick({
  view,
  guiding,
  pending,
  hint,
  onGuide,
}: {
  view: RoomView;
  guiding: boolean;
  pending: boolean;
  hint: string;
  onGuide: (body: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <div>
      <p className="text-lg leading-relaxed text-muted">{hint}</p>
      {guiding ? (
        <ul className="mt-5 grid gap-2">
          {view.players.map((player) => (
            <li key={player.id}>
              <button
                type="button"
                disabled={pending}
                className="w-full rounded-3xl bg-foam px-4 py-4 text-left text-lg font-semibold disabled:opacity-40"
                onClick={() => void onGuide({ type: "narrator", targetId: player.id })}
              >
                {player.name}
                {player.you ? " · ти" : ""}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 font-semibold">Домакинът избира разказвача.</p>
      )}
    </div>
  );
}

function RolePicker({
  deck,
  active,
  recommended,
  pending,
  onAct,
}: {
  deck: WolfDeck;
  active: number;
  recommended: number;
  pending: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
}) {
  const [counts, setCounts] = useState(deck);
  const [open, setOpen] = useState<keyof WolfDeck | null>(null);
  const tuned: WolfDeck = { ...counts, villager: active - (counts.werewolf + counts.alpha + counts.seer + counts.doctor + counts.witch + counts.drunk) };
  const problem = deckError(tuned, active);
  function bump(key: "werewolf" | "alpha" | "witch" | "drunk", delta: number) {
    setCounts((current) => {
      if (key === "alpha") {
        const alpha = Math.max(0, Math.min(1, current.alpha + delta));
        const shift = alpha - current.alpha;
        return { ...current, alpha, werewolf: Math.max(0, current.werewolf - shift) };
      }
      const value = Math.max(0, current[key] + delta);
      if ((key === "witch" || key === "drunk") && value > 1) return current;
      return { ...current, [key]: value };
    });
  }
  return (
    <div>
      <p className="text-muted">Изберете кои герои ще участват. Ясновидецът и докторът са винаги по един.</p>
      <p className="mt-3 text-sm font-semibold text-gold">
        Препоръчани върколаци: {recommended}. Алфа върколакът замества един от тях.
      </p>
      <p className="mt-2 font-semibold">Избрани роли: {deckTotal(tuned)} / {active}</p>
      <div className="mt-4 grid gap-3">
        {BASIC.map((key) => (
          <RoleRow key={key} role={key} count={key === "villager" ? tuned.villager : tuned[key]} locked={key !== "werewolf" && key !== "villager"} open={open === key} onOpen={() => setOpen(open === key ? null : key)} onBump={key === "werewolf" ? (delta) => bump("werewolf", delta) : undefined} />
        ))}
        <p className="pt-2 text-xs font-semibold tracking-[0.14em] text-muted">ДОПЪЛНИТЕЛНИ РОЛИ</p>
        {EXTRA.map((key) => (
          <RoleRow key={key} role={key} count={tuned[key]} open={open === key} onOpen={() => setOpen(open === key ? null : key)} onBump={(delta) => bump(key, delta)} />
        ))}
      </div>
      {problem ? <p className="mt-4 text-coral">{problem}</p> : null}
      <button
        type="button"
        disabled={pending || Boolean(problem)}
        className="mt-5 w-full rounded-full bg-coral px-6 py-3.5 text-lg font-semibold text-ink disabled:opacity-40"
        onClick={() => void onAct({ type: "deal", deck: tuned })}
      >
        Раздай ролите
      </button>
    </div>
  );
}

function RoleRow({
  role,
  count,
  locked,
  open,
  onOpen,
  onBump,
}: {
  role: keyof WolfDeck;
  count: number;
  locked?: boolean;
  open: boolean;
  onOpen: () => void;
  onBump?: (delta: number) => void;
}) {
  const copy = ROLE_COPY[role];
  return (
    <div className="rounded-3xl bg-foam p-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" className="text-left" onClick={onOpen}>
          <p className="font-display text-2xl">{copy.name}</p>
          <p className="text-sm text-muted">{copy.team} · {copy.required ? "основна" : "по желание"}</p>
        </button>
        {onBump && !locked ? (
          <div className="flex items-center gap-2">
            <button type="button" className="grid size-9 place-items-center rounded-full bg-ink text-lg" onClick={() => onBump(-1)} aria-label={`Намали ${copy.name}`}>–</button>
            <span className="w-6 text-center font-display text-2xl">{count}</span>
            <button type="button" className="grid size-9 place-items-center rounded-full bg-ink text-lg" onClick={() => onBump(1)} aria-label={`Увеличи ${copy.name}`}>+</button>
          </div>
        ) : (
          <span className="font-display text-2xl">{count}</span>
        )}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">{copy.short}</p>
      {open ? <p className="mt-2 text-sm leading-relaxed">{copy.full}</p> : null}
    </div>
  );
}

function Script({
  guide,
  pending,
  onAct,
}: {
  guide: NonNullable<NonNullable<RoomView["wolf"]>["guide"]>;
  pending: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
}) {
  const [explain, setExplain] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  return (
    <div>
      <p className="text-sm font-semibold tracking-[0.14em] text-gold">
        СТЪПКА {guide.stepIndex + 1} / {guide.stepTotal}
      </p>
      <p className="mt-3 text-lg leading-relaxed text-muted">{guide.hint}</p>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={pending}
          className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-cream/25 disabled:opacity-40"
          onClick={() => void onAct({ type: "script", step: guide.stepIndex - 1 })}
        >
          Предишна стъпка
        </button>
        <button
          type="button"
          disabled={pending}
          className="rounded-full bg-coral px-4 py-2 text-sm font-semibold text-ink disabled:opacity-40"
          onClick={() => void onAct({ type: "script", step: guide.stepIndex + 1 })}
        >
          Следваща стъпка
        </button>
      </div>
      <h2 className="mt-6 text-xs font-semibold tracking-[0.14em] text-muted">ИГРАЧИ · {guide.active} живи</h2>
      <ul className="mt-3 grid gap-3">
        {guide.seats?.map((seat) => (
          <li key={seat.id} className={`rounded-3xl bg-foam p-3 ${seat.alive ? "" : "opacity-45"}`}>
            <button type="button" className="flex w-full items-center gap-3 text-left" onClick={() => setExplain(explain === seat.id ? null : seat.id)}>
              <span className="w-16 shrink-0 overflow-hidden rounded-2xl">
                <CardPainting id={seat.cardId} />
              </span>
              <span>
                <span className={`block font-semibold ${seat.alive ? "" : "line-through"}`}>{seat.name}</span>
                <span className="text-sm text-gold">{seat.role}</span>
                <span className="mt-1 block text-xs text-muted">{seat.alive ? "Активен" : "Елиминиран"}</span>
              </span>
            </button>
            {explain === seat.id ? <p className="mt-2 text-sm leading-relaxed text-muted">{seat.line}</p> : null}
            {seat.alive ? (
              pendingId === seat.id ? (
                <div className="mt-3 flex gap-2">
                  <button type="button" className="rounded-full bg-coral px-4 py-2 text-sm font-semibold text-ink" disabled={pending} onClick={() => void onAct({ type: "cross", targetId: seat.id })}>
                    Елиминирай играча
                  </button>
                  <button type="button" className="rounded-full px-4 py-2 text-sm font-semibold" onClick={() => setPendingId(null)}>
                    Отказ
                  </button>
                </div>
              ) : (
                <button type="button" className="mt-3 text-sm font-semibold text-muted" onClick={() => setPendingId(seat.id)}>
                  Зачертай
                </button>
              )
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function FinalSeats({ seats }: { seats: NonNullable<NonNullable<NonNullable<RoomView["wolf"]>["guide"]>["seats"]> }) {
  return (
    <ul className="mt-6 grid gap-3">
      {seats.map((seat) => (
        <li key={seat.id} className={`rounded-3xl bg-foam p-3 ${seat.alive ? "" : "opacity-45"}`}>
          <div className="flex items-center gap-3">
            <span className="w-16 shrink-0 overflow-hidden rounded-2xl">
              <CardPainting id={seat.cardId} />
            </span>
            <span>
              <span className={`block font-semibold ${seat.alive ? "" : "line-through"}`}>{seat.name}</span>
              <span className="text-sm text-gold">{seat.role}</span>
              <span className="mt-1 block text-xs text-muted">{seat.alive ? "Оцелял" : "Елиминиран"}</span>
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function SecretCard({ view }: { view: RoomView }) {
  const card = view.wolf?.yourCard;
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  if (!card) return <p className="text-lg text-muted">Слушай разказвача. Ролята ти е само на твоя телефон.</p>;
  return (
    <div className="text-center">
      <p className="text-xs font-semibold tracking-[0.2em] text-muted">ТВОЯТА РОЛЯ</p>
      {hidden ? (
        <div className="mx-auto mt-4 grid h-64 w-44 place-items-center rounded-[1.6rem] bg-foam text-sm font-semibold text-muted">Скрита роля</div>
      ) : (
        <button type="button" className="mx-auto mt-4 block w-44 overflow-hidden rounded-[1.6rem]" onClick={() => setOpen((value) => !value)}>
          <CardPainting id={card.id} name={card.name} />
        </button>
      )}
      <h2 className="font-display mt-4 text-4xl">{hidden ? "•••" : ROLE_COPY[card.role].name}</h2>
      {!hidden && card.name !== ROLE_COPY[card.role].name ? <p className="mt-1 text-gold">{card.name}</p> : null}
      <p className="mt-2 text-muted">Тази роля е само за твоите очи. Не я показвай на останалите!</p>
      {open && !hidden ? <p className="mt-3 text-left leading-relaxed">{card.line}</p> : null}
      <div className="mt-5 flex justify-center gap-2">
        <button type="button" className="rounded-full bg-cream px-4 py-2 text-sm font-semibold text-ink" onClick={() => setHidden(false)}>
          Покажи ролята
        </button>
        <button type="button" className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-cream/25" onClick={() => setHidden(true)}>
          Скрий ролята
        </button>
        <button type="button" className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-cream/25" onClick={() => setOpen((value) => !value)}>
          Научи повече
        </button>
      </div>
    </div>
  );
}
