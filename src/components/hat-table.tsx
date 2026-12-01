"use client";

import { HomeLink } from "@/components/ui";
import { RulesButton } from "@/components/rules-sheet";
import type { HatBoard, RoomView } from "@/lib/types";
import { useEffect, useState } from "react";

export function HatTable({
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
  const hat = view.hat;
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 py-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-muted">ШАПКА</p>
          <h1 className="font-display mt-1 text-3xl">{view.cue.title}</h1>
          <div className="mt-2">
            <RulesButton game="hat" />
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
        {!hat ? <p className="text-muted">Шапката се разбърква.</p> : null}
        {hat?.phase === "teams" ? <Teams hat={hat} pending={pending} guiding={guiding} players={view.players.length} onAct={onAct} onGuide={onGuide} /> : null}
        {hat?.phase === "slips" ? <Slips hat={hat} pending={pending} onAct={onAct} /> : null}
        {hat?.phase === "play" ? <Turn hat={hat} pending={pending} onAct={onAct} /> : null}
        {hat?.phase === "reveal" ? <Result hat={hat} pending={pending} guiding={guiding} onGuide={onGuide} /> : null}
        {banner ? <p className="mt-4 text-center text-coral">{banner}</p> : null}
        {guiding && hat?.phase !== "reveal" ? (
          <button type="button" className="mt-6 text-sm font-semibold text-muted" disabled={pending} onClick={() => void onGuide({ type: "lobby" })}>
            Към игрите
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function HatStage({ view }: { view: RoomView }) {
  const hat = view.hat;
  if (!hat) return null;
  return (
    <div className="w-full max-w-3xl">
      <p className="text-sm font-semibold tracking-[0.16em] text-gold">{hat.phase === "play" || hat.phase === "reveal" ? hat.roundName : "ШАПКА"}</p>
      <h2 className="font-display mt-3 text-5xl md:text-7xl">{view.cue.title}</h2>
      <p className="mt-4 text-xl text-muted">{view.cue.room}</p>
      {hat.phase === "play" ? <Clock deadline={hat.deadline} /> : null}
      {hat.phase === "play" ? <p className="mt-3 text-muted">В шапката: {hat.hatLeft}</p> : null}
      <ScoreRow hat={hat} />
    </div>
  );
}

function Teams({
  hat,
  pending,
  guiding,
  players,
  onAct,
  onGuide,
}: {
  hat: HatBoard;
  pending: boolean;
  guiding: boolean;
  players: number;
  onAct: (body: Record<string, unknown>) => Promise<void>;
  onGuide: (body: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <div>
      <p className="text-lg leading-relaxed text-muted">Изберете отбор и му дайте име. После се пишат думите.</p>
      <div className="mt-4 grid gap-3">
        {hat.teams.map((team) => (
          <form
            key={team.id}
            className="rounded-3xl bg-foam p-4"
            onSubmit={(event) => {
              event.preventDefault();
              const name = String(new FormData(event.currentTarget).get("name") ?? "");
              const body = { type: "hat", move: "name", teamId: team.id, text: name };
              void (guiding ? onGuide(body) : onAct(body));
            }}
          >
            <div className="flex gap-2">
              <input
                name="name"
                defaultValue={team.name}
                maxLength={24}
                aria-label={`Име на ${team.name}`}
                className="min-w-0 flex-1 rounded-2xl bg-ink px-4 py-3 outline-none ring-cream/15 focus:ring-2"
              />
              <button type="submit" disabled={pending} className="rounded-full px-4 text-sm font-semibold ring-1 ring-cream/25 disabled:opacity-40">
                Име
              </button>
            </div>
            <ul className="mt-3 text-sm text-muted">
              {team.members.map((member) => (
                <li key={member.id}>{member.name}</li>
              ))}
              {team.members.length === 0 ? <li>Още никой</li> : null}
            </ul>
            {team.yours ? (
              <p className="mt-3 text-sm font-semibold text-gold">Твоят отбор</p>
            ) : (
              <button
                type="button"
                disabled={pending}
                className="mt-3 rounded-full bg-coral px-4 py-2 text-sm font-semibold text-ink disabled:opacity-40"
                onClick={() => void onAct({ type: "hat", move: "team", teamId: team.id })}
              >
                В този отбор
              </button>
            )}
          </form>
        ))}
      </div>
      {guiding ? (
        <div className="mt-4 grid gap-2">
          {players >= 6 ? (
            <button
              type="button"
              disabled={pending}
              className="rounded-full px-4 py-3 text-sm font-semibold ring-1 ring-cream/25 disabled:opacity-40"
              onClick={() => void onGuide({ type: "hat", move: "size", count: hat.teams.length > 2 ? 2 : 3 })}
            >
              {hat.teams.length > 2 ? "Два отбора" : "Три отбора"}
            </button>
          ) : null}
          <button
            type="button"
            disabled={pending}
            className="rounded-full bg-coral px-4 py-3 text-lg font-semibold text-ink disabled:opacity-40"
            onClick={() => void onGuide({ type: "hat", move: "ready" })}
          >
            Към думите
          </button>
        </div>
      ) : (
        <p className="mt-4 text-muted">Домакинът пуска думите, когато отборите са готови.</p>
      )}
    </div>
  );
}

function Slips({ hat, pending, onAct }: { hat: HatBoard; pending: boolean; onAct: (body: Record<string, unknown>) => Promise<void> }) {
  const [text, setText] = useState("");
  const full = hat.yourWords.length >= hat.wordsEach;
  return (
    <div>
      <p className="text-muted">По {hat.wordsEach} думи или кратки фрази. В шапката: {hat.entered} / {hat.needed}.</p>
      {full ? (
        <p className="mt-4 font-semibold">Твоите пет са вътре. Чакаме останалите.</p>
      ) : (
        <form
          className="mt-4 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const word = text.trim();
            if (!word) return;
            setText("");
            void onAct({ type: "hat", move: "word", text: word });
          }}
        >
          <input
            value={text}
            onChange={(event) => setText(event.target.value.slice(0, 40))}
            aria-label="Дума за шапката"
            placeholder="Дума или фраза"
            className="min-w-0 flex-1 rounded-2xl bg-foam px-4 py-3 outline-none ring-cream/15 focus:ring-2"
          />
          <button type="submit" disabled={pending || text.trim().length < 1} className="rounded-full bg-coral px-4 font-semibold text-ink disabled:opacity-40">
            В шапката
          </button>
        </form>
      )}
      <ul className="mt-4 grid gap-2">
        {hat.yourWords.map((slip) => (
          <li key={slip.id} className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3 text-ink">
            <span className="font-semibold">{slip.text}</span>
            <button type="button" className="text-sm font-semibold" disabled={pending} onClick={() => void onAct({ type: "hat", move: "drop", slipId: slip.id })}>
              Махни
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Turn({ hat, pending, onAct }: { hat: HatBoard; pending: boolean; onAct: (body: Record<string, unknown>) => Promise<void> }) {
  const [burn, setBurn] = useState(false);
  useEffect(() => {
    if (!hat.yourTurn || !hat.running || !hat.deadline) return;
    const wait = Math.max(0, hat.deadline - Date.now());
    const timer = window.setTimeout(() => void onAct({ type: "hat", move: "time" }), wait + 80);
    return () => window.clearTimeout(timer);
  }, [hat.yourTurn, hat.running, hat.deadline, onAct]);
  return (
    <div>
      <p className="text-sm font-semibold tracking-[0.14em] text-gold">
        КРЪГ {hat.overtime ? "ЗА РАВЕНСТВО" : `${hat.roundIndex + 1} / 3`} · {hat.roundName}
      </p>
      <p className="mt-3 leading-relaxed text-muted">{hat.roundRule}</p>
      <ScoreRow hat={hat} />
      <p className="mt-4 text-sm text-muted">В шапката: {hat.hatLeft}</p>
      {hat.yourTurn && !hat.running ? (
        <button
          type="button"
          disabled={pending}
          className="mt-5 w-full rounded-full bg-coral px-6 py-4 text-lg font-semibold text-ink disabled:opacity-40"
          onClick={() => void onAct({ type: "hat", move: "draw" })}
        >
          Моят ход
        </button>
      ) : null}
      {hat.yourTurn && hat.running ? (
        <div className="mt-5">
          <Clock deadline={hat.deadline} />
          <p className="mt-4 rounded-[1.6rem] bg-cream px-5 py-8 text-center font-display text-5xl leading-tight text-ink">{hat.word}</p>
          <p className="mt-3 text-center text-sm text-muted">Не я показвай. Кажи я по правилата на кръга.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" disabled={pending} className="rounded-full bg-coral px-4 py-3 font-semibold text-ink disabled:opacity-40" onClick={() => void onAct({ type: "hat", move: "got" })}>
              Позната
            </button>
            <button type="button" disabled={pending} className="rounded-full px-4 py-3 font-semibold ring-1 ring-cream/25 disabled:opacity-40" onClick={() => void onAct({ type: "hat", move: "skip" })}>
              Пас
            </button>
          </div>
          {burn ? (
            <div className="mt-3 flex gap-2">
              <button type="button" disabled={pending} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold ring-1 ring-coral disabled:opacity-40" onClick={() => void onAct({ type: "hat", move: "burn" })}>
                Дай я на другия отбор
              </button>
              <button type="button" className="rounded-full px-4 py-2 text-sm font-semibold" onClick={() => setBurn(false)}>
                Отказ
              </button>
            </div>
          ) : (
            <button type="button" className="mt-3 text-sm font-semibold text-muted" onClick={() => setBurn(true)}>
              Изгоря
            </button>
          )}
        </div>
      ) : null}
      {!hat.yourTurn ? (
        <div className="mt-5">
          <p className="font-display text-4xl">{hat.actorName}</p>
          <p className="mt-2 text-gold">{hat.actorTeam}</p>
          {hat.running ? <Clock deadline={hat.deadline} /> : <p className="mt-3 text-muted">Чака се „Моят ход“.</p>}
          <p className="mt-4 text-muted">
            {hat.actorTeam && hat.teams.some((team) => team.yours && team.name === hat.actorTeam)
              ? "Познавайте на глас. Думата е само при обясняващия."
              : "Другият отбор играе. Не надничайте."}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function Result({
  hat,
  pending,
  guiding,
  onGuide,
}: {
  hat: HatBoard;
  pending: boolean;
  guiding: boolean;
  onGuide: (body: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <div>
      <p className="font-display text-center text-4xl">{hat.winnerName ? `${hat.winnerName} печели` : "Равенство"}</p>
      <ScoreRow hat={hat} />
      {hat.rounds.length > 0 ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted">
                <th className="py-2 pr-3 font-semibold">Кръг</th>
                {hat.teams.map((team) => (
                  <th key={team.id} className="py-2 pr-3 font-semibold">
                    {team.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hat.rounds.map((round) => (
                <tr key={round.name} className="border-t border-cream/10">
                  <td className="py-2 pr-3">{round.name}</td>
                  {round.scores.map((points, index) => (
                    <td key={`${round.name}-${index}`} className="py-2 pr-3">
                      {points}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {guiding ? (
        <button type="button" disabled={pending} className="mt-5 w-full rounded-full bg-coral px-4 py-3 font-semibold text-ink disabled:opacity-40" onClick={() => void onGuide({ type: "next" })}>
          Нова игра
        </button>
      ) : null}
    </div>
  );
}

function ScoreRow({ hat }: { hat: HatBoard }) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-2">
      {hat.teams.map((team) => (
        <li key={team.id} className={`rounded-2xl px-3 py-3 ${team.yours ? "bg-gold text-ink" : "bg-foam"}`}>
          <p className="text-sm">{team.name}</p>
          <p className="font-display text-3xl">{team.score}</p>
        </li>
      ))}
    </ul>
  );
}

function Clock({ deadline }: { deadline: number | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, [deadline]);
  if (!deadline) return null;
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  const minutes = Math.floor(left / 60);
  const seconds = left % 60;
  return <p className="font-display text-6xl text-gold">{minutes}:{seconds.toString().padStart(2, "0")}</p>;
}
