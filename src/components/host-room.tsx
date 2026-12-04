"use client";

import { CueBar } from "@/components/cue-bar";
import { GameGroups } from "@/components/game-groups";
import { useJoinOrigin } from "@/components/join-origin";
import { ImpostorCount } from "@/components/impostor-phone";
import { HatStage } from "@/components/hat-table";
import { HostParty } from "@/components/play-stages";
import { QrCode } from "@/components/qr-code";
import { useRoomAir } from "@/components/room-air";
import { RulesButton } from "@/components/rules-sheet";
import { playReveal, primeAudio } from "@/components/sound";
import { BigButton, Chip, HomeLink, Notice, Splash } from "@/components/ui";
import { useLiveRoom } from "@/components/use-room";
import { hostKey, spacedCode } from "@/lib/code";
import type { GameId } from "@/lib/games";
import { tint } from "@/lib/tint";
import type { RoomView } from "@/lib/types";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export function HostRoom({ code }: { code: string }) {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const joinOrigin = useJoinOrigin();
  const live = useLiveRoom(code, token ?? null);
  useRoomAir(live.view?.game ?? null);
  const lastBeat = useRef<string | null>(null);

  useEffect(() => {
    // The host token lives in localStorage, which is empty during SSR.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(localStorage.getItem(hostKey(code)));
  }, [code]);

  useEffect(() => {
    const beat = live.view?.beat;
    if (!beat) return;
    if (lastBeat.current && lastBeat.current !== beat && live.view?.phase === "reveal") playReveal();
    lastBeat.current = beat;
  }, [live.view]);

  const runRef = useRef<(body: Record<string, unknown>) => Promise<void>>(async () => {});
  const viewRef = useRef(live.view);
  const pendingRef = useRef(pending);

  useEffect(() => {
    viewRef.current = live.view;
    pendingRef.current = pending;
    runRef.current = run;
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight") return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (!viewRef.current?.controls.next || pendingRef.current) return;
      event.preventDefault();
      void runRef.current({ type: "next" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function run(body: Record<string, unknown>) {
    primeAudio();
    setPending(true);
    setBanner(null);
    try {
      await live.act(body);
    } catch (error) {
      setBanner(error instanceof Error ? error.message : "Не стана.");
    } finally {
      setPending(false);
    }
  }

  if (token === undefined) return <Splash label="Отваряме стаята…" />;
  if (!token) {
    return (
      <Notice title="Този екран е за телевизора">
        <p>Стаята се отваря от човека, който я е създал.</p>
        <Link href={`/p/${code}`} className="mt-6 inline-block font-semibold text-coral">
          Влез като играч
        </Link>
        <div className="mt-4">
          <HomeLink />
        </div>
      </Notice>
    );
  }

  const view = live.view;
  if (!view) return <Splash label={live.error ?? "Свързваме екрана…"} />;

  const joinUrl = joinOrigin ? `${joinOrigin}/p/${code}` : "";

  return (
    <div className={`host-room ${view.phase === "lobby" ? "" : "host-room-active"} mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 md:px-10`}>
      <header className="host-room-header flex flex-wrap items-start justify-between gap-5">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-muted">
              <span className={`size-2 rounded-full ${live.connected ? "bg-mint" : "bg-gold"}`} />
              PLAYROOM
            </p>
            <HomeLink />
          </div>
          <h1 className="font-display mt-1 text-3xl md:text-4xl">{view.gameName}</h1>
          <div className="mt-2">
            <RulesButton game={view.game} />
          </div>
        </div>
        <div className="host-room-qr-group flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs font-semibold tracking-[0.18em] text-muted">КОД</p>
            <p className="font-display text-4xl tracking-[0.18em] md:text-5xl">{spacedCode(code)}</p>
            <button
              type="button"
              className="mt-1 text-sm text-muted underline-offset-4 hover:text-cream hover:underline"
              onClick={() => {
                void navigator.clipboard?.writeText(joinUrl).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                });
              }}
            >
              {copied ? "Линкът е копиран" : "Копирай линка"}
            </button>
          </div>
          <div className="host-room-qr">
            <QrCode value={joinUrl} />
          </div>
        </div>
      </header>

      <ul className="host-room-players mt-6 flex flex-wrap gap-2">
        {view.players.length === 0 ? (
          <li className="text-muted">Още никой не е вътре. Сканирайте кода.</li>
        ) : (
          view.players.map((player) => (
            <li key={player.id}>
              <Chip
                name={player.name}
                avatar={player.avatar}
                score={player.score}
                ready={view.phase !== "lobby" && player.ready}
                color={tint(player.id)}
                bot={player.isBot}
                dim={player.out}
              />
            </li>
          ))
        )}
      </ul>

      <div className="host-room-cue mt-6">
        <CueBar cue={view.cue} large />
      </div>

      <main className="host-room-stage rise flex flex-1 flex-col items-center justify-center py-10 text-center" key={view.beat}>
        <Stage view={view} onPick={(game) => void run({ type: "pick-game", game })} />
      </main>

      {view.impostorSetup && (view.phase === "lobby" || view.reveal?.type === "impostor") ? (
        <div className="host-room-extra-control pb-4">
          <ImpostorCount
            count={view.impostorSetup.count}
            max={view.impostorSetup.max}
            pending={pending}
            tone="ink"
            onPick={(count) => void run({ type: "impostors", count })}
          />
        </div>
      ) : null}
      <footer className="host-room-footer flex flex-wrap items-center justify-center gap-3 pb-4">
        {view.controls.bots ? (
          <BigButton tone="ghost" disabled={pending} onClick={() => void run({ type: "add-bots" })}>
            Добави ботове
          </BigButton>
        ) : null}
        {view.controls.clearBots ? (
          <BigButton tone="ghost" disabled={pending} onClick={() => void run({ type: "remove-bots" })}>
            Махни ботовете
          </BigButton>
        ) : null}
        {view.controls.lobby && !view.controls.end ? (
          <BigButton tone="ghost" disabled={pending} onClick={() => void run({ type: "lobby" })}>
            Към игрите
          </BigButton>
        ) : null}
        {view.controls.reveal ? (
          <BigButton tone="ghost" disabled={pending} onClick={() => void run({ type: "reveal" })}>
            Покажи сега
          </BigButton>
        ) : null}
        {view.controls.start ? (
          <BigButton disabled={pending} onClick={() => void run({ type: "start" })}>
            {view.game === "werewolf" ? "Започни играта" : "Започни"}
          </BigButton>
        ) : null}
        {view.controls.talk ? (
          <BigButton disabled={pending} onClick={() => void run({ type: "talk" })}>
            Време за разговор
          </BigButton>
        ) : null}
        {view.controls.again ? (
          <BigButton disabled={pending} onClick={() => void run({ type: "again" })}>
            Спри разговора и продължи
          </BigButton>
        ) : null}
        {view.controls.callVote ? (
          <BigButton tone="ghost" disabled={pending} onClick={() => void run({ type: "tovote" })}>
            Спри играта и гласувай
          </BigButton>
        ) : null}
        {view.controls.end ? (
          <BigButton tone="ghost" disabled={pending} onClick={() => void run({ type: "end" })}>
            Край на играта
          </BigButton>
        ) : null}
        {view.controls.next ? (
          <BigButton disabled={pending} onClick={() => void run({ type: "next" })}>
            {view.controls.nextLabel}
          </BigButton>
        ) : null}
        {view.controls.startHint ? <p className="w-full text-center text-muted">{view.controls.startHint}</p> : null}
        {banner || live.error ? <p className="w-full text-center text-coral">{banner || live.error}</p> : null}
      </footer>
    </div>
  );
}

function Stage({ view, onPick }: { view: RoomView; onPick: (game: GameId) => void }) {
  if (view.phase === "lobby") {
    return (
      <div className="w-full">
        <GameGroups selected={view.game} disabled={!view.controls.pick} onSelect={onPick} />
        <p className="mt-8 text-muted">{view.rule}</p>
      </div>
    );
  }

  if (view.game === "hat" && view.hat) return <HatStage view={view} />;

  if (view.game === "split" || view.game === "five-second" || view.game === "draw" || view.game === "werewolf") {
    return <HostParty view={view} />;
  }

  if (view.reveal?.type === "most-likely") {
    const max = Math.max(1, ...view.reveal.ranking.map((row) => row.votes));
    return (
      <div className="w-full max-w-xl">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">НАЙ-ВЕРОЯТНО</p>
        <h2 className="font-display mt-3 text-6xl md:text-8xl">{view.reveal.headline}</h2>
        <p className="mt-3 text-xl text-muted">{view.reveal.detail}</p>
        <div className="mt-8 space-y-3 text-left">
          {view.reveal.ranking.map((row) => (
            <div key={row.id}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{row.name}</span>
                <span className="text-muted">{row.votes}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-cream/10">
                <div className="bar h-3 rounded-full bg-coral" style={{ width: `${(row.votes / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view.reveal?.type === "impostor") {
    return (
      <div>
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">
          {view.reveal.caught ? "ХВАНАХМЕ ГО" : "ИЗМЪКНА СЕ"}
        </p>
        {view.reveal.impostorNames.map((impostorName) => (
          <h2 key={impostorName} className="font-display mt-3 text-6xl md:text-8xl">
            {impostorName}
          </h2>
        ))}
        <p className="mt-4 text-2xl">
          Думата беше <span className="font-display text-gold">{view.reveal.word}</span>
        </p>
      </div>
    );
  }

  if (view.reveal?.type === "guess") {
    return (
      <div className="max-w-3xl">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">НАПИСА ГО</p>
        <h2 className="font-display mt-3 text-6xl md:text-8xl">{view.reveal.authorName}</h2>
        <p className="mt-6 text-3xl leading-snug md:text-4xl">„{view.reveal.text}“</p>
        <p className="mt-6 text-muted">
          {view.reveal.correct.length > 0 ? `Познаха: ${view.reveal.correct.join(", ")}` : "Никой не позна."}
          {view.reveal.wrong.length > 0 ? ` · Сбъркаха: ${view.reveal.wrong.join(", ")}` : ""}
        </p>
      </div>
    );
  }

  if (view.speaker) {
    return (
      <div>
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">
          ПОДСКАЗКА {view.speaker.index} / {view.speaker.total}
        </p>
        <h2 className="font-display mt-3 text-6xl md:text-8xl">{view.speaker.name}</h2>
        {view.speaker.clue ? (
          <p className="font-display mt-6 text-4xl text-gold">„{view.speaker.clue}“</p>
        ) : (
          <p className="mt-6 text-2xl text-muted">Кажи една дума на глас.</p>
        )}
        <p className="mt-6 text-muted">{view.rule}</p>
      </div>
    );
  }

  if (view.game === "impostor" && view.phase === "bridge") {
    return (
      <div>
        <h2 className="font-display text-5xl md:text-7xl">Време за разговор</h2>
        <p className="mt-5 text-2xl text-muted">{view.rule}</p>
      </div>
    );
  }

  if (view.game === "impostor" && view.phase === "discuss") {
    return (
      <div>
        <h2 className="font-display text-5xl md:text-7xl">Говорете.</h2>
        <p className="mt-5 text-2xl text-muted">{view.rule}</p>
      </div>
    );
  }

  if (view.phase === "roles") {
    return (
      <div>
        <h2 className="font-display text-5xl md:text-7xl">Погледнете телефоните.</h2>
        <p className="mt-5 text-2xl text-muted">{view.rule}</p>
      </div>
    );
  }

  if (view.answer && view.phase === "guess") {
    return (
      <div className="max-w-3xl">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">
          КОЙ ГО КАЗА · {view.answer.index} / {view.answer.total}
        </p>
        <h2 className="font-display mt-4 text-4xl leading-tight md:text-6xl">„{view.answer.text}“</h2>
        <Count view={view} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      {view.prompt && view.game === "most-likely" ? (
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">КОЙ Е НАЙ-ВЕРОЯТНО ДА</p>
      ) : null}
      {view.prompt && view.game === "guess-who" ? (
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">НАПИШЕТЕ ОТГОВОР</p>
      ) : null}
      <h2 className="font-display mt-4 text-4xl leading-tight text-balance md:text-6xl">{view.prompt}</h2>
      <Count view={view} />
      <p className="mt-4 text-muted">{view.rule}</p>
    </div>
  );
}

function Count({ view }: { view: RoomView }) {
  if (view.counts.total === 0) return null;
  return (
    <p className="mt-6 text-xl text-muted">
      {view.counts.done} от {view.counts.total} готови
    </p>
  );
}
