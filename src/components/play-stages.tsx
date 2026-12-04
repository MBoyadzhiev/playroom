"use client";

import { CardPainting } from "@/components/card-paintings";
import { RoleCard } from "@/components/role-card";
import { SketchPad } from "@/components/sketch";
import type { RoomView } from "@/lib/types";
import { useEffect, useState } from "react";

export function HostParty({ view }: { view: RoomView }) {
  if (view.reveal?.type === "split") {
    return (
      <div className="grid w-full max-w-4xl gap-4 md:grid-cols-2">
        <SidePane title={view.reveal.left} names={view.reveal.leftNames} hot={!view.reveal.tie && view.reveal.leftNames.length > view.reveal.rightNames.length} />
        <SidePane title={view.reveal.right} names={view.reveal.rightNames} hot={!view.reveal.tie && view.reveal.rightNames.length > view.reveal.leftNames.length} />
        <p className="md:col-span-2 text-muted">{view.reveal.tie ? "Равенство. Никой не взима точка." : "Мнозинството взима точка."}</p>
      </div>
    );
  }

  if (view.reveal?.type === "five") {
    return (
      <div>
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">{view.reveal.passed ? "МИНА" : "НЕ МИНА"}</p>
        <h2 className="font-display mt-3 text-6xl md:text-8xl">{view.reveal.name}</h2>
        <p className="mt-4 text-2xl">{view.reveal.category}</p>
        <p className="mt-3 text-muted">
          Да {view.reveal.yes} · Не {view.reveal.no}
        </p>
      </div>
    );
  }

  if (view.reveal?.type === "draw") {
    return (
      <div className="w-full max-w-3xl">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">{view.reveal.guesserName ? "ПОЗНАТО" : "ВРЕМЕТО СВЪРШИ"}</p>
        <h2 className="font-display mt-3 text-6xl md:text-7xl">{view.reveal.word}</h2>
        <p className="mt-4 text-xl text-muted">
          Рисува {view.reveal.drawerName}
          {view.reveal.guesserName ? ` · познава ${view.reveal.guesserName}` : ""}
        </p>
        {view.sketch ? <div className="mx-auto mt-6 max-w-xl"><SketchPad strokes={view.sketch.strokes} enabled={false} /></div> : null}
      </div>
    );
  }

  if (view.reveal?.type === "werewolf") {
    return (
      <div className="w-full max-w-3xl">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">ПОБЕДА</p>
        <h2 className="font-display mt-3 text-6xl md:text-8xl">{view.reveal.headline}</h2>
        <p className="mt-4 text-xl text-muted">{view.reveal.detail}</p>
        <ul className="mx-auto mt-8 grid max-w-3xl gap-3 text-left sm:grid-cols-2">
          {view.wolf?.roster?.map((card) => (
            <li key={card.name} className="overflow-hidden rounded-2xl bg-foam">
              <CardPainting id={card.cardId} name={card.character} />
              <div className="px-4 py-3">
                <p className="text-sm text-muted">
                  {card.name} · {card.role}
                  {card.alive ? "" : " · извън"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (view.game === "split" && view.choice) {
    return (
      <div className="w-full max-w-4xl">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">ИЗБЕРЕТЕ</p>
        <h2 className="font-display mt-3 text-4xl md:text-6xl">{view.prompt}</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <p className="rounded-[2rem] bg-gold px-6 py-10 font-display text-4xl text-ink">{view.choice.left}</p>
          <p className="rounded-[2rem] bg-mint px-6 py-10 font-display text-4xl text-ink">{view.choice.right}</p>
        </div>
        <p className="mt-6 text-muted">
          {view.counts.done} от {view.counts.total} избраха
        </p>
      </div>
    );
  }

  if (view.game === "five-second" && view.speaker) {
    return (
      <div className="w-full max-w-5xl">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">
          ПЕТ СЕКУНДИ · РЕД {view.speaker.index}/{view.speaker.total}
        </p>
        <section className="host-five-category mt-4 rounded-[2rem] bg-cream px-6 py-8 text-ink md:px-10 md:py-10">
          <p className="text-xs font-bold tracking-[0.18em] opacity-60">КАТЕГОРИЯ</p>
          <h2 className="host-five-category-title font-display mt-3 text-4xl leading-tight text-balance md:text-6xl">{view.prompt}</h2>
        </section>
        <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex flex-col justify-center rounded-3xl border-l-4 border-coral bg-foam px-6 py-4 text-left md:px-8">
            <p className="text-xs font-bold tracking-[0.16em] text-coral">СЕГА Е РЕД НА</p>
            <p className="host-five-player-name font-display mt-1 text-4xl md:text-5xl">{view.speaker.name}</p>
          </div>
          {view.phase === "perform" ? (
            <div className="flex items-center justify-between gap-5 rounded-3xl bg-foam px-6 py-4 md:min-w-48 md:flex-col md:justify-center md:gap-0">
              <p className="text-xs font-bold tracking-[0.16em] text-muted">ОСТАВАТ</p>
              <Clock deadline={view.deadline} className="mt-0 text-4xl md:text-5xl" />
            </div>
          ) : null}
        </div>
        <p className="mt-4 text-lg text-muted md:text-xl">
          {view.phase === "perform" ? "Кажи три различни неща от тази категория, преди да свърши времето." : view.rule}
        </p>
      </div>
    );
  }

  if (view.game === "draw" && view.sketch) {
    return (
      <div className="w-full max-w-3xl">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">РИСУВА {view.sketch.drawerName}</p>
        <div className="mx-auto mt-5 max-w-xl">
          <SketchPad strokes={view.sketch.strokes} enabled={false} />
        </div>
        <Clock deadline={view.deadline} />
        {view.sketch.misses.length > 0 ? (
          <p className="mt-4 text-muted">Мимо: {view.sketch.misses.map((miss) => `${miss.name} „${miss.text}“`).join(" · ")}</p>
        ) : (
          <p className="mt-4 text-muted">Пишете догадката на телефона. Без букви в рисунката.</p>
        )}
      </div>
    );
  }

  if (view.wolf) {
    return (
      <div className="max-w-3xl">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">{view.wolf.step}</p>
        <h2 className="font-display mt-3 text-4xl leading-tight md:text-6xl">{view.wolf.script}</h2>
        {view.wolf.detail ? <p className="mt-4 text-xl text-muted">{view.wolf.detail}</p> : null}
        {view.wolf.victimName ? <p className="mt-4 text-2xl">Тази нощ: {view.wolf.victimName}</p> : null}
        {view.wolf.saved && view.phase === "dawn" ? <p className="mt-4 text-2xl text-mint">Някой беше спасен.</p> : null}
        {view.wolf.accusedName ? (
          <p className="mt-5 text-xl">
            Обвинен: {view.wolf.accusedName}
            {view.wolf.accuserName ? ` · от ${view.wolf.accuserName}` : ""}
            {view.wolf.supporterName ? ` · втори ${view.wolf.supporterName}` : ""}
          </p>
        ) : null}
        <Clock deadline={view.deadline} />
        {view.counts.total > 0 ? (
          <p className="mt-4 text-muted">
            {view.counts.done} от {view.counts.total}
          </p>
        ) : null}
      </div>
    );
  }

  return null;
}

export function PhoneParty({
  view,
  pending,
  onAct,
}: {
  view: RoomView;
  pending: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
}) {
  if (view.game === "split" && view.choice && view.phase === "vote") {
    return (
      <div>
        <h2 className="font-display text-center text-3xl">{view.prompt}</h2>
        <div className="mt-5 grid gap-2">
          <Pick label={view.choice.left} selected={view.choice.picked === "left"} disabled={pending} onClick={() => void onAct({ type: "side", side: "left" })} />
          <Pick label={view.choice.right} selected={view.choice.picked === "right"} disabled={pending} onClick={() => void onAct({ type: "side", side: "right" })} />
        </div>
      </div>
    );
  }

  if (view.game === "five-second" && view.judge) {
    if (view.phase === "perform") {
      return (
        <div className="text-center">
          <h2 className="font-display text-4xl">{view.judge.youPerform ? "Твой ред е" : view.speaker?.name}</h2>
          <p className="mt-4 text-2xl">{view.prompt}</p>
          <p className="mt-3 text-muted">{view.judge.youPerform ? "Кажи три неща на глас." : "Слушай. После съдиш."}</p>
          <Clock deadline={view.deadline} />
        </div>
      );
    }
    if (view.phase === "judge" && !view.judge.youPerform) {
      return (
        <div>
          <h2 className="font-display text-center text-3xl">Мина ли?</h2>
          <p className="mt-2 text-center text-muted">{view.speaker?.name}</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Pick label="Да" selected={view.judge.picked === true} disabled={pending} onClick={() => void onAct({ type: "judge", pass: true })} />
            <Pick label="Не" selected={view.judge.picked === false} disabled={pending} onClick={() => void onAct({ type: "judge", pass: false })} />
          </div>
        </div>
      );
    }
    if (view.phase === "judge") {
      return (
        <div className="text-center">
          <h2 className="font-display text-4xl">Чакай съда.</h2>
          <p className="mt-3 text-muted">Другите решават дали трите неща минаха.</p>
        </div>
      );
    }
  }

  if (view.game === "draw" && view.sketch && view.phase === "draw") {
    return (
      <div>
        <h2 className="font-display text-center text-3xl">{view.sketch.youDraw ? view.sketch.word : view.sketch.drawerName}</h2>
        <p className="mt-2 text-center text-sm text-muted">{view.sketch.youDraw ? "Рисувай без букви и цифри." : "Какво е това?"}</p>
        <div className="mt-4">
          <SketchPad
            strokes={view.sketch.strokes}
            enabled={view.sketch.youDraw}
            onStroke={(points) => void onAct({ type: "stroke", points })}
          />
        </div>
        {view.sketch.youDraw ? null : <GuessBox pending={pending} onAct={onAct} />}
        <Clock deadline={view.deadline} />
      </div>
    );
  }

  if (view.wolf && view.phase !== "reveal") {
    return (
      <div>
        {view.wolf.yourCard ? <RoleCard card={view.wolf.yourCard} allies={view.wolf.allies} /> : null}
        {!view.wolf.youAlive ? (
          <p className="mt-4 text-center text-muted">Извън си. Мълчи. Телефоните пак ще те споменат, за да скрият картата.</p>
        ) : null}
        {view.wolf.mark ? (
          <p className={`mt-4 rounded-2xl px-4 py-3 text-center font-semibold ${view.wolf.mark.wolf ? "bg-coral text-ink" : "bg-mint text-ink"}`}>
            {view.wolf.mark.name} {view.wolf.mark.wolf ? "е върколак" : "не е върколак"}
          </p>
        ) : null}
        {view.wolf.notes.length > 0 ? (
          <ul className="mt-3 space-y-1 text-sm text-muted">
            {view.wolf.notes.map((note) => (
              <li key={note.name}>
                {note.name} · {note.wolf ? "върколак" : "не"}
              </li>
            ))}
          </ul>
        ) : null}
        {view.ballot ? (
          <div className="mt-4 grid gap-2">
            <p className="text-center text-sm text-muted">{view.phase === "doctor" ? "Кого спасяваш?" : "Кого посочваш?"}</p>
            {view.ballot.options.map((option) => (
              <Pick
                key={option.id}
                label={option.name}
                selected={view.ballot?.selectedId === option.id}
                disabled={pending}
                onClick={() => void onAct({ type: "vote", targetId: option.id })}
              />
            ))}
          </div>
        ) : null}
        {view.phase === "discuss" && view.wolf.youAlive ? (
          <div className="mt-4">
            <h2 className="font-display text-center text-3xl">{view.wolf.accusedName ? `Обвинен: ${view.wolf.accusedName}` : "Кого обвиняваш?"}</h2>
            {view.wolf.canSupport ? (
              <Pick label="Подкрепям" selected={false} disabled={pending} onClick={() => void onAct({ type: "support" })} />
            ) : null}
            {view.wolf.canAccuse ? (
              <div className="mt-3 grid gap-2">
                {view.players
                  .filter((player) => !player.out && !player.you)
                  .map((player) => (
                    <Pick
                      key={player.id}
                      label={player.name}
                      selected={false}
                      disabled={pending}
                      onClick={() => void onAct({ type: "accuse", targetId: player.id })}
                    />
                  ))}
              </div>
            ) : null}
          </div>
        ) : null}
        {view.phase === "defense" ? (
          <div className="mt-4 text-center">
            <h2 className="font-display text-3xl">{view.wolf.accusedName === view.you?.name ? "Защити се" : view.wolf.accusedName}</h2>
            <p className="mt-2 text-muted">30 секунди. После селото гласува.</p>
            <Clock deadline={view.deadline} />
          </div>
        ) : null}
        {view.phase === "verdict" && view.wolf.youAlive ? (
          <div className="mt-4">
            <h2 className="font-display text-center text-3xl">Изгонваме ли {view.wolf.accusedName}?</h2>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Pick label="Да" selected={view.wolf.lynch === true} disabled={pending} onClick={() => void onAct({ type: "lynch", yes: true })} />
              <Pick label="Не" selected={view.wolf.lynch === false} disabled={pending} onClick={() => void onAct({ type: "lynch", yes: false })} />
            </div>
          </div>
        ) : null}
        {view.phase === "dawn" || view.phase === "asleep" || view.phase === "intro" ? (
          <p className="mt-4 text-center text-muted">{view.wolf.script}</p>
        ) : null}
      </div>
    );
  }

  if (view.phase === "reveal") return <PhoneResult view={view} />;

  return (
    <div className="text-center">
      <h2 className="font-display text-4xl">Гледай екрана.</h2>
      <p className="mt-3 text-muted">{view.rule}</p>
    </div>
  );
}

export function PhoneResult({ view }: { view: RoomView }) {
  const reveal = view.reveal;
  if (reveal?.type === "werewolf" && view.wolf?.roster) {
    return (
      <div>
        <p className="text-center text-sm font-semibold tracking-[0.16em] text-gold">ПОБЕДА</p>
        <h2 className="font-display mt-2 text-center text-4xl">{reveal.headline}</h2>
        <ul className="mt-4 space-y-3">
          {view.wolf.roster.map((card) => (
            <li key={`${card.name}-${card.cardId}`} className="overflow-hidden rounded-2xl bg-foam">
              <CardPainting id={card.cardId} name={card.character} />
              <div className="px-4 py-3">
                <p className="text-sm text-muted">
                  {card.name} · {card.role}
                  {card.alive ? "" : " · извън"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (reveal?.type === "most-likely") {
    return (
      <div>
        <h2 className="font-display text-center text-4xl">{reveal.headline}</h2>
        <p className="mt-2 text-center text-muted">{reveal.detail}</p>
        <ul className="mt-4 space-y-2">
          {reveal.ranking.map((row) => (
            <li key={row.id} className="flex justify-between rounded-2xl bg-foam px-4 py-3">
              <span>{row.name}</span>
              <span className="text-muted">{row.votes}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (reveal?.type === "impostor") {
    return (
      <div className="text-center">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">{reveal.caught ? "ХВАНАХМЕ ГО" : "ИЗМЪКНА СЕ"}</p>
        {reveal.impostorNames.map((impostorName) => (
          <h2 key={impostorName} className="font-display mt-2 text-4xl">
            {impostorName}
          </h2>
        ))}
        <p className="mt-3 text-xl">Думата беше {reveal.word}</p>
      </div>
    );
  }
  if (reveal?.type === "guess") {
    return (
      <div className="text-center">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">НАПИСА ГО</p>
        <h2 className="font-display mt-2 text-4xl">{reveal.authorName}</h2>
        <p className="mt-3 text-xl">„{reveal.text}“</p>
      </div>
    );
  }
  if (reveal?.type === "split") {
    return (
      <div className="grid gap-2">
        <div className="rounded-2xl bg-gold px-4 py-4 text-ink">
          <p className="font-display text-2xl">{reveal.left}</p>
          <p className="mt-1 text-sm">{reveal.leftNames.join(", ") || "Никой"}</p>
        </div>
        <div className="rounded-2xl bg-mint px-4 py-4 text-ink">
          <p className="font-display text-2xl">{reveal.right}</p>
          <p className="mt-1 text-sm">{reveal.rightNames.join(", ") || "Никой"}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="text-center">
      <h2 className="font-display text-4xl">Гледай екрана.</h2>
      <p className="mt-3 text-muted">{view.rule}</p>
    </div>
  );
}

function SidePane({ title, names, hot }: { title: string; names: string[]; hot: boolean }) {
  return (
    <div className={`rounded-[2rem] px-5 py-6 ${hot ? "bg-cream text-ink" : "bg-foam"}`}>
      <p className="font-display text-3xl">{title}</p>
      <p className="mt-3 text-lg">{names.length === 0 ? "Никой" : names.join(", ")}</p>
    </div>
  );
}

function Pick({
  label,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-2xl px-4 py-4 text-left text-xl font-semibold ${selected ? "bg-coral text-ink" : "bg-foam"}`}
    >
      {label}
      {selected ? " · избрано" : ""}
    </button>
  );
}

function GuessBox({
  pending,
  onAct,
}: {
  pending: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
}) {
  const [text, setText] = useState("");
  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) void onAct({ type: "answer", text });
      }}
    >
      <input
        value={text}
        onChange={(event) => setText(event.target.value.slice(0, 40))}
        aria-label="Догадка"
        placeholder="Думата"
        className="min-w-0 flex-1 rounded-2xl bg-foam px-4 py-3 outline-none ring-cream/15 focus:ring-2"
      />
      <button type="submit" disabled={pending || text.trim().length < 1} className="rounded-full bg-coral px-4 font-semibold text-ink disabled:opacity-40">
        Познай
      </button>
    </form>
  );
}

function Clock({ deadline, className = "" }: { deadline: number | null; className?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [deadline]);
  if (!deadline) return null;
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  const minutes = Math.floor(left / 60);
  const seconds = left % 60;
  const label = minutes > 0 ? `${minutes}:${seconds.toString().padStart(2, "0")}` : `${seconds}`;
  return <p className={`mt-4 font-display text-5xl text-gold ${className}`}>{label}</p>;
}
