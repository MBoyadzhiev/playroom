"use client";

import { Avatar, SelfieCapture, presetIds } from "@/components/avatar";
import { AVATAR_NAMES } from "@/lib/avatars";
import { CueBar } from "@/components/cue-bar";
import { ImpostorCount, ImpostorPhone } from "@/components/impostor-phone";
import { HatTable } from "@/components/hat-table";
import { WerewolfTable } from "@/components/werewolf-table";
import { GameGroups } from "@/components/game-groups";
import { useJoinOrigin } from "@/components/join-origin";
import { PhoneParty, PhoneResult } from "@/components/play-stages";
import { QrCode } from "@/components/qr-code";
import { useRoomAir } from "@/components/room-air";
import { RulesButton } from "@/components/rules-sheet";
import { BigButton, HomeLink, Notice, Splash } from "@/components/ui";
import { useLiveRoom, usePeek } from "@/components/use-room";
import { hostKey, playerKey, spacedCode } from "@/lib/code";
import { gameInfo } from "@/lib/games";
import type { RoomView } from "@/lib/types";
import { useEffect, useState } from "react";

export function PlayerRoom({ code }: { code: string }) {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [guide, setGuide] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [face, setFace] = useState<string>(presetIds()[0] ?? "sun");
  const [pending, setPending] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const live = useLiveRoom(code, token ?? null);
  const preview = usePeek(code, token === null);
  useRoomAir(live.view?.game ?? preview.peek?.game ?? null);

  useEffect(() => {
    // The player token lives in localStorage, which is empty during SSR.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(localStorage.getItem(playerKey(code)));
    setGuide(localStorage.getItem(hostKey(code)));
  }, [code]);

  useEffect(() => {
    if (!live.view?.speaker?.yours) return;
    navigator.vibrate?.(30);
  }, [live.view?.speaker?.yours, live.view?.beat]);

  async function join() {
    setPending(true);
    setBanner(null);
    try {
      const response = await fetch(`/api/rooms/${code}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "join", name, avatar: face }),
      });
      const data = (await response.json()) as { playerToken?: string; error?: string };
      if (!response.ok || !data.playerToken) throw new Error(data.error ?? "Не успяхме да те вкараме.");
      localStorage.setItem(playerKey(code), data.playerToken);
      setToken(data.playerToken);
    } catch (error) {
      setBanner(error instanceof Error ? error.message : "Не успяхме да те вкараме.");
    } finally {
      setPending(false);
    }
  }

  async function leave() {
    if (token) {
      try {
        await live.act({ type: "leave" });
      } catch {
        /* the room drops this phone either way */
      }
    }
    localStorage.removeItem(playerKey(code));
    setToken(null);
  }

  if (token === undefined) return <Splash />;
  if (!token) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col overflow-y-auto px-5 py-5">
        <HomeLink className="self-start" />
        <div className="my-auto flex flex-col py-6">
        <p className="font-display text-sm tracking-[0.22em]">PLAYROOM · {spacedCode(code)}</p>
        <h1 className="font-display mt-6 text-5xl">Как да ти казваме?</h1>
        <p className="mt-3 text-muted">
          {preview.peek
            ? preview.peek.playerCount > 0
              ? `${preview.peek.gameName} · ${preview.peek.playerCount} вътре`
              : preview.peek.gameName
            : (preview.error ?? "Търсим стаята…")}
        </p>
        {guide ? (
          <p className="mt-2 text-sm text-gold">
            Ти си домакинът! Измисли си прякор и си готов да започнеш. Играта се управлява директно от този телефон.
          </p>
        ) : null}
        <p className="mt-8 text-xs font-semibold tracking-[0.14em] text-muted">ЛИЦЕ</p>
        {face.startsWith("data:image/") ? (
          <div className="mt-4 flex items-center gap-4">
            <Avatar value={face} size={160} />
            <button type="button" className="text-sm font-semibold text-muted" onClick={() => setFace(presetIds()[0] ?? "sun")}>
              Махни снимката
            </button>
          </div>
        ) : null}
        {camera ? (
          <SelfieCapture
            onShot={(photo) => {
              setFace(photo);
              setCamera(false);
              setBanner(null);
            }}
            onCancel={() => setCamera(false)}
          />
        ) : (
          <>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {presetIds().map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-label={AVATAR_NAMES[id]}
                  onClick={() => setFace(id)}
                  className={`grid place-items-center rounded-full p-1 ${face === id ? "ring-2 ring-cream" : ""}`}
                >
                  <Avatar value={id} size={72} />
                </button>
              ))}
            </div>
            <button type="button" className="mt-4 self-start text-sm font-semibold text-gold" onClick={() => setCamera(true)}>
              Снимай се
            </button>
          </>
        )}
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && name.trim()) void join();
          }}
          autoFocus
          maxLength={16}
          autoComplete="nickname"
          aria-label="Име в стаята"
          placeholder="Прякор"
          className="mt-8 w-full rounded-3xl bg-foam px-5 py-5 text-2xl outline-none ring-cream/15 focus:ring-2"
        />
        {banner ? <p className="mt-3 text-coral">{banner}</p> : null}
        <BigButton className="mt-6" disabled={pending || name.trim().length < 1} onClick={() => void join()}>
          {pending ? "Влизаш…" : "Влизам"}
        </BigButton>
        </div>
      </div>
    );
  }

  if (!live.view) {
    return live.error ? (
      <Notice title="Стаята я няма">
        <p>{live.error}</p>
        <button type="button" className="mt-6 font-semibold text-coral" onClick={leave}>
          Опитай с друго име
        </button>
        <div className="mt-4">
          <HomeLink />
        </div>
      </Notice>
    ) : (
      <Splash label="Влизаме…" />
    );
  }

  return (
    <Phone
      view={live.view}
      code={code}
      banner={banner ?? live.error}
      pending={pending}
      onLeave={leave}
      guiding={Boolean(guide)}
      onAct={async (body) => {
        setPending(true);
        setBanner(null);
        try {
          await live.act(body);
        } catch (error) {
          setBanner(error instanceof Error ? error.message : "Не стана.");
        } finally {
          setPending(false);
        }
      }}
      onGuide={async (body) => {
        if (!guide) return;
        setPending(true);
        setBanner(null);
        try {
          await live.act(body, guide);
        } catch (error) {
          setBanner(error instanceof Error ? error.message : "Не стана.");
        } finally {
          setPending(false);
        }
      }}
    />
  );
}

function Phone({
  view,
  code,
  banner,
  pending,
  guiding,
  onAct,
  onGuide,
  onLeave,
}: {
  view: RoomView;
  code: string;
  banner: string | null;
  pending: boolean;
  guiding: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
  onGuide: (body: Record<string, unknown>) => Promise<void>;
  onLeave: () => void;
}) {
  const table = gameInfo(view.game)?.place !== "screen";
  const origin = useJoinOrigin();
  const lobby = view.phase === "lobby";
  const joinUrl = origin ? `${origin}/p/${code}` : "";
  if (view.game === "hat" && !lobby) {
    return (
      <HatTable
        view={view}
        banner={banner}
        pending={pending}
        guiding={guiding && table}
        onAct={onAct}
        onGuide={onGuide}
        onLeave={onLeave}
      />
    );
  }
  if (view.game === "werewolf" && !lobby) {
    return (
      <WerewolfTable
        view={view}
        banner={banner}
        pending={pending}
        guiding={guiding && table}
        onAct={onAct}
        onGuide={onGuide}
        onLeave={onLeave}
      />
    );
  }
  if (view.game === "impostor" && !lobby) {
    return (
      <ImpostorPhone
        view={view}
        banner={banner}
        pending={pending}
        guiding={guiding && table}
        onAct={onAct}
        onGuide={onGuide}
        onLeave={onLeave}
      />
    );
  }
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 py-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-muted">КОД ЗА ВЛИЗАНЕ</p>
          <p className="font-display text-3xl tracking-[0.14em]">{spacedCode(code)}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {view.you?.name ? <span>Ти си {view.you.name}.</span> : null}
            <RulesButton game={view.game} />
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <HomeLink />
          <button type="button" className="text-sm font-semibold text-muted underline-offset-4 hover:underline" onClick={onLeave}>
            Излез
          </button>
        </div>
      </header>

      {lobby ? null : <PlayerRoster view={view} />}

      {guiding && table && lobby ? (
        <section className="mt-5 flex items-center gap-4 rounded-3xl bg-foam p-4">
          <QrCode value={joinUrl || `/p/${code}`} />
          <div>
            <h2 className="font-display text-2xl leading-none">Покани другите</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Сканирай кода с телефона. Отваря се същата стая, без регистрация и без приложение.
            </p>
            {joinUrl ? <p className="mt-2 break-all text-xs font-semibold text-cream">{joinUrl}</p> : null}
          </div>
        </section>
      ) : null}

      {lobby ? null : (
        <div className="sticky top-0 z-10 -mx-4 mt-4 bg-ink/95 px-4 py-3 backdrop-blur">
          <CueBar cue={view.cue} />
        </div>
      )}

      {view.secret ? <Secret secret={view.secret} compact={view.phase === "vote" || view.phase === "clues"} /> : null}

      <main className={`flex flex-1 flex-col py-5 ${lobby ? "" : "justify-center"}`}>
        <Body view={view} pending={pending} guiding={guiding && table} onAct={onAct} onGuide={onGuide} />
        {banner ? <p className="mt-4 text-center text-coral">{banner}</p> : null}
      </main>
      {guiding && table && !lobby ? (
        <footer className="flex flex-col items-center gap-3 pb-2">
          <div className="flex flex-wrap justify-center gap-2">
            {view.controls.bots ? (
              <BigButton tone="ghost" disabled={pending} onClick={() => void onGuide({ type: "add-bots" })}>
                Добави ботове
              </BigButton>
            ) : null}
            {view.controls.clearBots ? (
              <BigButton tone="ghost" disabled={pending} onClick={() => void onGuide({ type: "remove-bots" })}>
                Махни ботовете
              </BigButton>
            ) : null}
            {view.controls.lobby ? (
              <BigButton tone="ghost" disabled={pending} onClick={() => void onGuide({ type: "lobby" })}>
                Към игрите
              </BigButton>
            ) : null}
            {view.controls.reveal ? (
              <BigButton tone="ghost" disabled={pending} onClick={() => void onGuide({ type: "reveal" })}>
                Покажи сега
              </BigButton>
            ) : null}
            {view.controls.start ? (
              <BigButton disabled={pending} onClick={() => void onGuide({ type: "start" })}>
                {view.game === "werewolf" ? "Започни играта" : "Започни"}
              </BigButton>
            ) : null}
            {view.controls.next ? (
              <BigButton disabled={pending} onClick={() => void onGuide({ type: "next" })}>
                {view.controls.nextLabel}
              </BigButton>
            ) : null}
          </div>
          {view.controls.startHint ? <p className="text-center text-sm text-muted">{view.controls.startHint}</p> : null}
        </footer>
      ) : null}
    </div>
  );
}

function PlayerRoster({ view }: { view: RoomView }) {
  const min = gameInfo(view.game)?.min;
  return (
    <section className="mt-4" aria-label="Играчите в стаята">
      <h2 className="text-xs font-semibold tracking-[0.14em] text-muted">
        ИГРАЧИ · {view.players.length}
        {min ? ` / поне ${min}` : ""}
      </h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {view.players.map((player) => (
          <li key={player.id} className="inline-flex items-center gap-2 rounded-full bg-foam py-1 pr-3 pl-1 text-sm">
            <Avatar value={player.avatar} size={48} />
            <span className={!player.active || player.out ? "blur-[1px] opacity-50" : ""}>
              <span className={player.you ? "text-gold" : ""}>{player.name}</span>
            </span>
            {player.isBot ? (
              <span className="text-[10px] font-semibold tracking-wide text-muted">БОТ</span>
            ) : null}
            {!player.active ? (
              <span className="text-[10px] font-semibold tracking-wide text-coral">ОФЛАЙН</span>
            ) : null}
            {player.out ? (
              <span className="text-[10px] font-semibold tracking-wide text-muted">ИЗВЪН ИГРАТА</span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Secret({
  secret,
  compact,
}: {
  secret: NonNullable<RoomView["secret"]>;
  compact: boolean;
}) {
  if (compact) {
    return (
      <p className={`mt-4 rounded-2xl px-4 py-3 text-center font-semibold ${secret.isImpostor ? "bg-coral text-ink" : "bg-foam"}`}>
        {secret.isImpostor ? "Ти си импосторът" : `Думата ти: ${secret.word}`}
      </p>
    );
  }
  return (
    <div className={`rise mt-6 rounded-[2rem] px-5 py-8 text-center ${secret.isImpostor ? "bg-coral text-ink" : "bg-cream text-ink"}`}>
      <p className="text-xs font-semibold tracking-[0.16em] opacity-60">
        {secret.isImpostor ? "НЕ ПОКАЗВАЙ" : "ДУМАТА ТИ Е"}
      </p>
      <p className="font-display mt-3 text-5xl leading-none">{secret.isImpostor ? "Ти си импосторът" : secret.word}</p>
      <p className="mt-4 text-base opacity-75">
        {secret.isImpostor ? "Нямаш думата. Слушай и се вписвай." : "Една дума, когато дойде редът ти."}
      </p>
      <p className="mt-3 text-sm font-semibold opacity-70">Категория · {secret.category}</p>
    </div>
  );
}

function Body({
  view,
  pending,
  guiding,
  onAct,
  onGuide,
}: {
  view: RoomView;
  pending: boolean;
  guiding: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
  onGuide: (body: Record<string, unknown>) => Promise<void>;
}) {
  if (view.sittingOut) {
    return (
      <div className="text-center">
        <h2 className="font-display text-4xl">Рундът е тръгнал</h2>
        <p className="mt-3 text-muted">Влизаш на следващия.</p>
      </div>
    );
  }

  if (view.phase === "lobby") {
    return <Lobby view={view} pending={pending} guiding={guiding} onAct={onAct} onGuide={onGuide} />;
  }

  if (view.game === "split" || view.game === "five-second" || view.game === "draw" || view.game === "werewolf") {
    return <PhoneParty view={view} pending={pending} onAct={onAct} />;
  }

  if (view.phase === "roles") {
    const me = view.players.find((player) => player.you);
    return (
      <div>
        <p className="text-sm text-muted">
          Готови {view.counts.done}/{view.counts.total}. Ботовете вече са готови.
        </p>
        {me?.ready ? (
          <p className="mt-4 text-lg">Чакаш останалите да запомнят думата си.</p>
        ) : (
          <BigButton className="mt-4 w-full" disabled={pending} onClick={() => void onAct({ type: "ready" })}>
            Запомних
          </BigButton>
        )}
      </div>
    );
  }

  if (view.speaker) {
    return (
      <div className="text-center">
        <p className="text-sm font-semibold tracking-[0.16em] text-gold">
          Подсказка {view.speaker.index} / {view.speaker.total}
        </p>
        <h2 className="font-display mt-3 text-4xl">{view.speaker.yours ? "Твой ред е" : view.speaker.name}</h2>
        {view.speaker.clue ? (
          <p className="font-display mt-4 rounded-3xl bg-foam px-4 py-5 text-3xl">„{view.speaker.clue}“</p>
        ) : (
          <p className="mt-4 text-muted">Кажи една дума на глас, свързана с тайната. Не казвай самата дума.</p>
        )}
        {view.speaker.yours ? (
          <BigButton className="mt-4 w-full" disabled={pending} onClick={() => void onAct({ type: "spoke" })}>
            Казах думата
          </BigButton>
        ) : (
          <p className="mt-3 text-muted">Слушай тази дума. Следващият идва след нея.</p>
        )}
      </div>
    );
  }

  if (view.draft) return <Writer key={view.beat} view={view} pending={pending} onAct={onAct} />;

  if (view.answer?.yours && view.phase === "guess") {
    return (
      <div className="text-center">
        <h2 className="font-display text-4xl">Това е твой отговор.</h2>
        <p className="mt-4 text-2xl">„{view.answer.text}“</p>
        <p className="mt-4 text-muted">Мълчи и се усмихвай.</p>
      </div>
    );
  }

  if (view.ballot) {
    return (
      <div>
        {view.game === "impostor" ? <h2 className="font-display text-center text-3xl">Кой е импосторът?</h2> : null}
        <Prompt view={view} />
        {view.answer && view.phase === "guess" ? <p className="mt-4 text-center text-2xl">„{view.answer.text}“</p> : null}
        <div className="mt-5 grid gap-2">
          {view.ballot.options.map((option) => {
            const selected = view.ballot?.selectedId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                disabled={pending}
                onClick={() => void onAct({ type: "vote", targetId: option.id })}
                className={`rounded-2xl px-4 py-4 text-left text-xl font-semibold ${
                  selected ? "bg-coral text-ink" : "bg-foam"
                }`}
              >
                {option.name}
                {selected ? " · избрано" : ""}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-center text-sm text-muted">
          {view.game === "impostor"
            ? view.ballot.selectedId
              ? "Гласът е даден."
              : "Гласът е таен и се дава веднъж."
            : view.ballot.selectedId
              ? "Можеш да смениш, докато другите мислят."
              : "Гласът е таен."}{" "}
          {view.counts.done}/{view.counts.total}
        </p>
      </div>
    );
  }

  if (view.reveal) return <PhoneResult view={view} />;

  return (
    <div className="text-center">
      <Prompt view={view} />
      <p className="mt-4 text-muted">{view.rule}</p>
    </div>
  );
}

function Lobby({
  view,
  pending,
  guiding,
  onAct,
  onGuide,
}: {
  view: RoomView;
  pending: boolean;
  guiding: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
  onGuide: (body: Record<string, unknown>) => Promise<void>;
}) {
  const [switching, setSwitching] = useState(false);
  const [category, setCategory] = useState("");
  const info = gameInfo(view.game);
  return (
    <div className="text-left">
      <p className="text-xs font-semibold tracking-[0.16em] text-gold">{info?.eyebrow}</p>
      <h2 className="font-display mt-1 text-4xl">{view.gameName}</h2>
      <p className="mt-2 text-muted">{info?.blurb}</p>

      <section className="mt-6">
        <h3 className="text-sm font-semibold tracking-[0.14em] text-muted">
          В СТАЯТА · {view.players.length}
          {info ? ` / поне ${info.min}` : ""}
        </h3>
        <ul className="mt-3 grid gap-2">
          {view.players.map((player) => (
            <li key={player.id} className="flex items-center gap-3 rounded-2xl bg-foam px-4 py-3 font-semibold">
              <Avatar value={player.avatar} size={72} />
              <span>
                {player.name}
                {player.you ? " · ти" : ""}
                {player.isBot ? " · бот" : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {view.game === "five-second" ? (
        <>
          {view.role === "player" && view.categorySuggestionsRemaining > 0 ? (
            <form
              className="mt-6"
              onSubmit={(event) => {
                event.preventDefault();
                if (pending || category.trim().length < 3) return;
                void onAct({ type: "suggest-category", text: category });
                setCategory("");
              }}
            >
              <label htmlFor="five-category" className="text-sm font-semibold tracking-[0.14em] text-muted">
                ПРЕДЛОЖИ КАТЕГОРИЯ · ОСТАВАТ {view.categorySuggestionsRemaining}
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="five-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  maxLength={50}
                  placeholder="Например: неща в раницата"
                  className="min-w-0 flex-1 rounded-2xl bg-foam px-4 py-3 outline-none ring-cream/15 focus:ring-2"
                />
                <BigButton type="submit" disabled={pending || category.trim().length < 3}>
                  Изпрати
                </BigButton>
              </div>
              <p className="mt-2 text-sm text-muted">
                До 3 предложения на човек. Категориите са скрити, докато не се паднат.
              </p>
            </form>
          ) : null}
        </>
      ) : null}

      {guiding ? (
        <section className="mt-6">
          <h3 className="text-sm font-semibold tracking-[0.14em] text-muted">СЛЕДВАЩАТА СТЪПКА</h3>
          <p className="mt-2 text-muted">
            {view.controls.startHint
              ? view.game === "impostor"
                ? view.controls.startHint
                : `${view.controls.startHint} Можеш да поканиш хора или да добавиш ботове.`
              : view.game === "werewolf"
                ? "Всички нужни са вътре. „Започни играта“ пита кой е разказвачът."
                : view.game === "hat"
                  ? "Всички нужни са вътре. „Започни“ отваря отборите."
                  : "Всички нужни са вътре. „Започни“ пуска рунда на всеки телефон."}
          </p>
          {guiding && view.impostorSetup ? (
            <div className="mt-4">
              <ImpostorCount
                count={view.impostorSetup.count}
                max={view.impostorSetup.max}
                pending={pending}
                tone="ink"
                onPick={(count) => void onGuide({ type: "impostors", count })}
              />
            </div>
          ) : null}
          <div className="mt-4 grid gap-2">
            <BigButton disabled={pending || !view.controls.start} onClick={() => void onGuide({ type: "start" })}>
              {view.game === "werewolf" ? "Започни играта" : "Започни"}
            </BigButton>
            {view.controls.bots ? (
              <BigButton tone="ghost" disabled={pending} onClick={() => void onGuide({ type: "add-bots" })}>
                Добави ботове
              </BigButton>
            ) : null}
            {view.controls.clearBots ? (
              <BigButton tone="ghost" disabled={pending} onClick={() => void onGuide({ type: "remove-bots" })}>
                Махни ботовете
              </BigButton>
            ) : null}
          </div>
          <button type="button" className="mt-4 text-sm font-semibold text-gold" onClick={() => setSwitching((open) => !open)}>
            {switching ? "Затвори игрите" : "Друга игра"}
          </button>
          {switching ? (
            <div className="mt-4">
              <GameGroups
                selected={view.game}
                disabled={!view.controls.pick}
                onSelect={(game) => {
                  void onGuide({ type: "pick-game", game });
                  setSwitching(false);
                }}
              />
            </div>
          ) : null}
        </section>
      ) : (
        <p className="mt-6 text-muted">Чакай човека, който отвори стаята. Стартът е от неговия телефон.</p>
      )}
    </div>
  );
}

function Prompt({ view }: { view: RoomView }) {
  if (!view.prompt) return null;
  return (
    <div className="text-center">
      {view.game === "most-likely" ? (
        <p className="text-xs font-semibold tracking-[0.16em] text-gold">КОЙ Е НАЙ-ВЕРОЯТНО ДА</p>
      ) : null}
      <h2 className="font-display mt-2 text-3xl leading-tight">{view.prompt}</h2>
    </div>
  );
}

function Writer({
  view,
  pending,
  onAct,
}: {
  view: RoomView;
  pending: boolean;
  onAct: (body: Record<string, unknown>) => Promise<void>;
}) {
  const [text, setText] = useState(view.draft?.text ?? "");

  return (
    <div>
      <h2 className="font-display text-center text-3xl leading-tight">{view.prompt}</h2>
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value.slice(0, 80))}
        rows={3}
        aria-label="Твоят отговор"
        placeholder="Кратко и честно"
        className="mt-5 w-full resize-none rounded-3xl bg-foam px-4 py-4 text-lg outline-none ring-cream/15 focus:ring-2"
      />
      <BigButton className="mt-4 w-full" disabled={pending || text.trim().length < 1} onClick={() => void onAct({ type: "answer", text })}>
        {view.draft?.text ? "Смени отговора" : "Запиши"}
      </BigButton>
      <p className="mt-3 text-center text-sm text-muted">
        {view.counts.done}/{view.counts.total} готови
      </p>
    </div>
  );
}
