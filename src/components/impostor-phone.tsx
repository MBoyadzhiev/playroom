"use client";

import { Avatar } from "@/components/avatar";
import { HomeLink } from "@/components/ui";
import type { RoomView } from "@/lib/types";
import { useEffect, useRef, useState } from "react";

export function ImpostorPhone({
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
  const name = view.you?.name ?? "";
  const caught = useRef<{ names: string[]; word: string; escaped: boolean } | null>(null);
  const [sting, setSting] = useState<{ names: string[]; word: string; escaped: boolean } | null>(null);
  const [presentWord, setPresentWord] = useState(false);

  useEffect(() => {
    if (view.reveal?.type === "impostor") {
      caught.current = {
        names: view.reveal.impostorNames,
        word: view.reveal.word,
        escaped: !view.reveal.caught,
      };
    }
  }, [view.reveal]);

  useEffect(() => {
    if (view.phase !== "roles") return;
    const card = caught.current;
    if (!card) return;
    let gone = false;
    setSting(card);
    setPresentWord(false);
    const showWord = window.setTimeout(() => {
      if (gone) return;
      caught.current = null;
      setSting(null);
      setPresentWord(true);
    }, 1700);
    return () => {
      gone = true;
      window.clearTimeout(showWord);
    };
  }, [view.phase, view.beat]);

  return (
    <div className="min-h-dvh bg-black text-white">
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-8 pt-5">
      <div className="relative z-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <HomeLink />
          {guiding && view.controls.lobby && !view.controls.end ? (
            <button
              type="button"
              className="text-sm font-semibold text-white/70"
              disabled={pending}
              onClick={() => void onGuide({ type: "lobby" })}
            >
              Към игрите
            </button>
          ) : null}
        </div>
        <button type="button" aria-label="Излез" className="px-1 text-2xl leading-none text-white/70" onClick={onLeave}>
          ×
        </button>
      </div>

      <div className="mt-6 text-center">
        <p className="text-[0.7rem] font-semibold tracking-[0.32em] text-white/70">ТИ СИ</p>
        <h1 className="font-display mt-2 text-5xl leading-none">{name}</h1>
      </div>

      <div className="flex flex-1 flex-col">
        {view.phase === "roles" && view.secret ? (
          <RoleReveal view={view} onAct={onAct} presentWord={presentWord} />
        ) : null}
        {view.phase === "clues" ? <Clues view={view} pending={pending} onAct={onAct} /> : null}
        {view.phase === "bridge" ? <Bridge pending={pending} onAct={onAct} /> : null}
        {view.phase === "discuss" ? <Discuss pending={pending} onAct={onAct} /> : null}
        {view.phase === "vote" && view.ballot ? <Ballot view={view} pending={pending} onAct={onAct} /> : null}
        {view.reveal?.type === "impostor" ? (
          <Result view={view} reveal={view.reveal} pending={pending} guiding={guiding} onGuide={onGuide} />
        ) : null}
      </div>

      {view.phase !== "roles" && view.phase !== "reveal" && view.secret ? <Recall secret={view.secret} /> : null}
      <RoundControls view={view} pending={pending} onAct={onAct} />
      {banner ? <p className="mt-4 text-center text-sm text-red-400">{banner}</p> : null}
      {sting ? <ImpostorSting card={sting} /> : null}
    </div>
    </div>
  );
}

export function ImpostorCount({
  count,
  max,
  pending,
  tone = "paper",
  onPick,
}: {
  count: number;
  max: number;
  pending: boolean;
  tone?: "paper" | "ink";
  onPick: (count: number) => void;
}) {
  const label = tone === "ink" ? "text-muted" : "text-white/60";
  return (
    <div className="text-center">
      <p className={`text-[0.7rem] font-semibold tracking-[0.28em] ${label}`}>ИМПОСТОРИ</p>
      <div className="mt-3 flex justify-center gap-2">
        {[1, 2, 3].map((choice) => (
          <button
            key={choice}
            type="button"
            disabled={pending || choice > max}
            onClick={() => onPick(choice)}
            className={`h-12 w-12 text-lg font-semibold disabled:opacity-30 ${
              choice === count
                ? tone === "ink"
                  ? "bg-[#1c1410] text-[#f6efe4]"
                  : "bg-white text-black"
                : tone === "ink"
                  ? "text-[#1c1410] ring-1 ring-[#1c1410]/30"
                  : "text-white ring-1 ring-white/40"
            }`}
          >
            {choice}
          </button>
        ))}
      </div>
    </div>
  );
}

function ImpostorSting({
  card,
}: {
  card: { names: string[]; word: string; escaped: boolean };
}) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black px-6 pt-24 text-center">
      <p className="text-[0.7rem] font-semibold tracking-[0.28em] text-white/60">
        {card.escaped ? "ИЗМЪКНА СЕ" : "ХВАНАХМЕ ГО"}
      </p>
      <Skull />
      {card.names.map((impostorName) => (
        <p key={impostorName} className="impostor-name font-display mt-4 text-5xl leading-none">
          {impostorName}
        </p>
      ))}
      <p className="mt-6 text-sm tracking-[0.22em] text-white/60">ДУМАТА БЕШЕ</p>
      <p className="font-display mt-2 text-4xl">{card.word}</p>
    </div>
  );
}

function RoleReveal({
  view,
  onAct,
  presentWord,
}: {
  view: RoomView;
  onAct: (body: Record<string, unknown>) => Promise<void>;
  presentWord: boolean;
}) {
  const secret = view.secret;
  const ready = view.players.find((player) => player.you)?.ready ?? false;
  const noted = useRef(ready);

  useEffect(() => {
    if (!presentWord || noted.current || ready) return;
    const timer = window.setTimeout(() => {
      if (noted.current || ready) return;
      noted.current = true;
      void onAct({ type: "ready" });
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [presentWord, ready, onAct]);

  if (!secret) return null;
  return (
    <div className="flex flex-1 flex-col">
      <Hold
        secret={secret}
        shown={presentWord}
        onRelease={() => {
          if (presentWord || noted.current || ready) return;
          noted.current = true;
          void onAct({ type: "ready" });
        }}
      />
      <p className="mt-6 text-center text-sm text-white/50">
        {presentWord
          ? "Новата карта е на екрана."
          : ready
            ? "Чакаш останалите да пуснат пръста."
            : "Пусни пръста, когато си видял картата."}{" "}
        {view.counts.done}/{view.counts.total}
      </p>
    </div>
  );
}

function Clues({
  view,
  pending,
  onAct,
}: {
  view: RoomView;
  pending: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
}) {
  const speaker = view.speaker;
  if (!speaker) return null;
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <p className="text-[0.7rem] font-semibold tracking-[0.28em] text-white/60">
        ПОДСКАЗКА {speaker.index} / {speaker.total}
      </p>
      <h2 className="font-display mt-4 text-5xl leading-none">{speaker.yours ? "Твой ред" : speaker.name}</h2>
      {speaker.clue ? (
        <p className="font-display mt-8 text-4xl">„{speaker.clue}“</p>
      ) : (
        <p className="mt-8 max-w-xs text-lg text-white/75">Кажи една дума на глас. Не казвай тайната.</p>
      )}
      {speaker.yours ? (
        <WhiteButton className="mt-10" disabled={pending} onClick={() => void onAct({ type: "spoke" })}>
          Казах думата
        </WhiteButton>
      ) : (
        <p className="mt-8 text-sm text-white/55">Слушай. Следващият идва след тази дума.</p>
      )}
    </div>
  );
}

function Bridge({
  pending,
  onAct,
}: {
  pending: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <p className="text-[0.7rem] font-semibold tracking-[0.28em] text-white/60">СЛЕД РЕДОВЕТЕ</p>
      <h2 className="font-display mt-4 text-5xl leading-none">Всички казаха</h2>
      <p className="mt-6 max-w-xs text-lg text-white/75">Редът свърши. Говорете, когато сте готови.</p>
      <WhiteButton className="mt-10" disabled={pending} onClick={() => void onAct({ type: "talk" })}>
        Време за разговор
      </WhiteButton>
    </div>
  );
}

function Discuss({
  pending,
  onAct,
}: {
  pending: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <p className="text-[0.7rem] font-semibold tracking-[0.28em] text-white/60">РАЗГОВОР</p>
      <h2 className="font-display mt-4 text-5xl leading-none">Говорете</h2>
      <p className="mt-6 max-w-xs text-lg text-white/75">Няма часовник. Питайте и блъфирайте. Никой не казва тайната дума.</p>
      <WhiteButton className="mt-10" disabled={pending} onClick={() => void onAct({ type: "again" })}>
        Спри разговора и продължи
      </WhiteButton>
    </div>
  );
}

function RoundControls({
  view,
  pending,
  onAct,
}: {
  view: RoomView;
  pending: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
}) {
  if (!view.controls.callVote && !view.controls.end) return null;
  return (
    <div className="mt-6 grid gap-2">
      {view.controls.callVote ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => void onAct({ type: "tovote" })}
          className="rounded-none px-4 py-3 text-sm font-semibold text-white ring-1 ring-white/40 disabled:opacity-40"
        >
          Спри играта и гласувай
        </button>
      ) : null}
      {view.controls.end ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => void onAct({ type: "end" })}
          className="rounded-none px-4 py-3 text-sm font-semibold text-white/70 disabled:opacity-40"
        >
          Край на играта
        </button>
      ) : null}
    </div>
  );
}

function Ballot({
  view,
  pending,
  onAct,
}: {
  view: RoomView;
  pending: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
}) {
  const ballot = view.ballot;
  if (!ballot) return null;
  const locked = Boolean(ballot.selectedId);
  return (
    <div className="flex flex-1 flex-col justify-center">
      <h2 className="font-display text-center text-4xl">Кой е импосторът?</h2>
      <p className="mt-3 text-center text-sm text-white/60">
        {locked ? "Гласът е даден." : "Един глас. Не за себе си."} {view.counts.done}/{view.counts.total}
      </p>
      <div className="mt-8 grid gap-3">
        {ballot.options.map((option) => {
          const selected = ballot.selectedId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              disabled={pending || locked}
              onClick={() => void onAct({ type: "vote", targetId: option.id })}
              className={`flex items-center gap-3 rounded-none px-4 py-3 text-left text-xl font-semibold ${
                selected ? "bg-white text-black" : "bg-transparent text-white ring-1 ring-white/40"
              } disabled:opacity-80`}
            >
              <Avatar value={view.players.find((player) => player.id === option.id)?.avatar ?? null} size={36} />
              {option.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Result({
  view,
  reveal,
  pending,
  guiding,
  onGuide,
}: {
  view: RoomView;
  reveal: Extract<NonNullable<RoomView["reveal"]>, { type: "impostor" }>;
  pending: boolean;
  guiding: boolean;
  onGuide: (body: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <p className="text-[0.7rem] font-semibold tracking-[0.28em] text-white/60">
        {reveal.caught ? "ХВАНАХМЕ ГО" : "ИЗМЪКНА СЕ"}
      </p>
      <Skull />
      {reveal.impostorNames.map((impostorName) => (
        <h2 key={impostorName} className="font-display mt-4 text-5xl leading-none">
          {impostorName}
        </h2>
      ))}
      <p className="mt-6 text-sm tracking-[0.22em] text-white/60">ДУМАТА БЕШЕ</p>
      <p className="font-display mt-2 text-4xl">{reveal.word}</p>
      {guiding && view.impostorSetup ? (
        <div className="mt-8">
          <ImpostorCount
            count={view.impostorSetup.count}
            max={view.impostorSetup.max}
            pending={pending}
            onPick={(count) => void onGuide({ type: "impostors", count })}
          />
        </div>
      ) : null}
      {guiding && view.controls.next ? (
        <WhiteButton className="mt-8" disabled={pending} onClick={() => void onGuide({ type: "next" })}>
          {view.controls.nextLabel}
        </WhiteButton>
      ) : (
        <p className="mt-8 text-sm text-white/60">
          {guiding ? "Трябват поне 3 души за нова игра." : "Чакаш нова игра."}
        </p>
      )}
    </div>
  );
}

function Recall({ secret }: { secret: NonNullable<RoomView["secret"]> }) {
  return (
    <div className="mt-6 border-t border-white/15 pt-4">
      <Hold secret={secret} compact />
    </div>
  );
}

function Hold({
  secret,
  onRelease,
  shown = false,
  compact = false,
}: {
  secret: NonNullable<RoomView["secret"]>;
  onRelease?: () => void;
  shown?: boolean;
  compact?: boolean;
}) {
  const [pressed, setPressed] = useState(false);
  const pressing = useRef(false);
  const seen = useRef(false);
  const open = pressed || shown;

  function show(event: React.PointerEvent<HTMLButtonElement>) {
    pressing.current = true;
    setPressed(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* a synthetic press still reveals the word */
    }
  }

  function hide() {
    const wasPressed = pressing.current;
    pressing.current = false;
    setPressed(false);
    if (!wasPressed || seen.current || shown) return;
    seen.current = true;
    onRelease?.();
  }

  return (
    <div className={`flex flex-col items-center text-center ${compact ? "" : "flex-1 justify-center"}`}>
      <div className={`flex flex-col items-center justify-center ${compact ? "min-h-16" : "min-h-52"}`}>
        {open && secret.isImpostor ? <ImpostorFace hint={secret.category} compact={compact} /> : null}
        {open && !secret.isImpostor ? (
          <>
            <p className="text-[0.7rem] font-semibold tracking-[0.28em] text-white/70">ДУМАТА ТИ Е</p>
            <p className={`font-display mt-3 leading-none ${compact ? "text-3xl" : "text-5xl"}`}>{secret.word}</p>
          </>
        ) : null}
      </div>
      <button
        type="button"
        className="mt-2 text-white"
        aria-label="Задръж, за да видиш"
        onPointerDown={show}
        onPointerUp={hide}
        onPointerCancel={hide}
      >
        <Fingerprint />
        <p className="mt-3 text-sm text-white/75">Задръж, за да видиш</p>
      </button>
    </div>
  );
}

function ImpostorFace({ hint, compact }: { hint: string; compact?: boolean }) {
  return (
    <div>
      <Skull />
      <p className={`font-display mt-3 leading-none ${compact ? "text-3xl" : "text-5xl"}`}>
        Ти си
        <br />
        импосторът
      </p>
      {hint ? (
        <>
          <p className="mt-5 text-[0.7rem] font-semibold tracking-[0.28em] text-white/60">ПОДСКАЗКА</p>
          <p className="mt-1 text-lg">{hint}</p>
        </>
      ) : null}
    </div>
  );
}

function WhiteButton({
  children,
  className = "",
  disabled,
  onClick,
}: {
  children: string;
  className?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`mx-auto block bg-white px-8 py-3 text-base font-semibold text-black disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

function Fingerprint() {
  return (
    <svg viewBox="0 0 64 64" className="mx-auto h-16 w-16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M32 14c-8 0-14 6-14 16" />
      <path d="M24 18c2-3 5-5 8-5 8 0 14 8 14 18" />
      <path d="M20 28c0-7 5-12 12-12" />
      <path d="M18 34c0-9 6-16 14-16s14 7 14 16c0 6-1 12-4 18" />
      <path d="M24 36c0-5 3-9 8-9s8 4 8 9c0 7-2 13-5 18" />
      <path d="M30 34c0-1 1-3 2-3s2 2 2 4c0 6-1 12-3 17" />
      <path d="M28 46c2 4 3 7 3 10" />
      <path d="M36 22c6 2 10 8 10 16" />
    </svg>
  );
}

function Skull() {
  return (
    <svg viewBox="0 0 64 64" className="mx-auto mt-2 h-14 w-14" fill="currentColor" aria-hidden="true">
      <path d="M32 8c-12 0-20 9-20 20 0 8 4 14 8 17v7h8v-5h8v5h8v-7c4-3 8-9 8-17 0-11-8-20-20-20zm-8 22a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm16 0a4 4 0 1 1 0-8 4 4 0 0 1 0 8zM28 40h8l-1 6h-6l-1-6z" />
    </svg>
  );
}

