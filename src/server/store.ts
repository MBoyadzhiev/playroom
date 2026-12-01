import { makeCode } from "@/lib/code";
import type { GameId } from "@/lib/games";
import type { RoomPeek, RoomView } from "@/lib/types";
import { sampleAnswer } from "@/server/content";
import { botMiss, botScribble } from "@/server/party";
import {
  apply,
  createRoom,
  GameError,
  randomToken,
  ROOM_VERSION,
  type Action,
  type Actor,
  type Room,
} from "@/server/engine";
import {
  deleteSharedRoom,
  loadSharedRoom,
  markSeen,
  saveSharedRoom,
  sharedActive,
  sharedRooms,
} from "@/server/room-db";
import { peek, project } from "@/server/view";

type Bucket = {
  rooms: Map<string, Room>;
  listeners: Map<string, Set<() => void>>;
  timers: Map<string, NodeJS.Timeout[]>;
  presence: Map<string, Map<string, { connections: number; lastSeenAt: number }>>;
};

const globalStore = globalThis as unknown as { __playroom?: Bucket; __playroomSweep?: NodeJS.Timeout };

function bucket(): Bucket {
  if (!globalStore.__playroom) {
    globalStore.__playroom = {
      rooms: new Map(),
      listeners: new Map(),
      timers: new Map(),
      presence: new Map(),
    };
  }
  return globalStore.__playroom;
}

const IDLE_MS = 1000 * 60 * 60 * 4;
const PRESENCE_MS = 15_000;

function actorFor(room: Room, token: string | null): Actor | null {
  if (!token) return null;
  if (token === room.hostToken) return { kind: "host" };
  const player = room.players.find((item) => item.token === token);
  if (player) return { kind: "player", id: player.id };
  return null;
}

export async function create(game: GameId | null): Promise<{ code: string; hostToken: string }> {
  if (sharedRooms()) return createShared(game);
  const hostToken = randomToken();
  const code = makeCode(new Set(bucket().rooms.keys()));
  const room = createRoom(code, hostToken, game);
  bucket().rooms.set(code, room);
  return { code, hostToken };
}

export async function read(code: string, token: string | null): Promise<RoomView | RoomPeek> {
  if (sharedRooms()) return readShared(code, token);
  const room = requireRoom(code);
  if (!token) return peek(room);
  const player = room.players.find((item) => item.token === token);
  if (player && !player.isBot) touchPlayer(code, player.id);
  return project(room, token, activePlayers(code));
}

export async function act(
  code: string,
  token: string | null,
  action: Action,
): Promise<{ view: RoomView; playerToken?: string }> {
  if (sharedRooms()) return actShared(code, token, action);
  const room = requireRoom(code);
  let actor = actorFor(room, token);
  if (action.type === "join") {
    actor = actor?.kind === "player" ? actor : { kind: "guest" };
  } else if (!actor) {
    throw new GameError("Нямаш достъп до тази стая.", 401);
  }

  const before = new Set(room.players.map((player) => player.id));
  const result = apply(room, actor, action);
  const next: Room = {
    ...result.room,
    touchedAt: Date.now(),
    version: ROOM_VERSION,
    revision: (room.revision ?? 0) + 1,
  };
  const issued = next.players.find((player) => !before.has(player.id) && !player.isBot);
  if (actor.kind === "player") touchPlayer(code, actor.id);
  if (issued) touchPlayer(code, issued.id);
  bucket().rooms.set(code, next);
  publish(code);
  arm(code);

  const viewToken = issued?.token ?? token ?? "";
  return { view: project(next, viewToken, activePlayers(code)), playerToken: issued?.token };
}

export async function subscribe(code: string, token: string, listener: () => void): Promise<() => void> {
  if (sharedRooms()) return subscribeShared(code, token, listener);
  const room = requireRoom(code);
  const player = room.players.find((item) => item.token === token && !item.isBot);
  const set = bucket().listeners.get(code) ?? new Set();
  set.add(listener);
  bucket().listeners.set(code, set);
  if (player) {
    const presence = roomPresence(code);
    const current = presence.get(player.id) ?? { connections: 0, lastSeenAt: 0 };
    current.connections += 1;
    current.lastSeenAt = Date.now();
    presence.set(player.id, current);
    publish(code);
  }
  let subscribed = true;
  return () => {
    if (!subscribed) return;
    subscribed = false;
    set.delete(listener);
    if (set.size === 0) bucket().listeners.delete(code);
    if (player) {
      const presence = roomPresence(code);
      const current = presence.get(player.id);
      if (current) {
        current.connections = Math.max(0, current.connections - 1);
        current.lastSeenAt = current.connections > 0 ? Date.now() : 0;
        if (current.connections === 0) presence.delete(player.id);
      }
      if (presence.size === 0) bucket().presence.delete(code);
      publish(code);
    }
  };
}

function roomPresence(code: string) {
  const allPresence = bucket().presence;
  let roomPresence = allPresence.get(code);
  if (!roomPresence) {
    roomPresence = new Map<string, { connections: number; lastSeenAt: number }>();
    allPresence.set(code, roomPresence);
  }
  return roomPresence;
}

function touchPlayer(code: string, playerId: string) {
  const presence = roomPresence(code);
  const current = presence.get(playerId) ?? { connections: 0, lastSeenAt: 0 };
  current.lastSeenAt = Date.now();
  presence.set(playerId, current);
}

function activePlayers(code: string) {
  const active = new Set<string>();
  const now = Date.now();
  for (const [playerId, presence] of bucket().presence.get(code) ?? []) {
    if (presence.lastSeenAt > 0 && now - presence.lastSeenAt <= PRESENCE_MS) active.add(playerId);
  }
  return active;
}

function dueAction(room: Room): Action | null {
  const round = room.round;
  if (!round) return null;
  const now = Date.now();
  if (round.game === "impostor" && round.phase === "discuss" && round.discussEndsAt !== null && round.discussEndsAt <= now) {
    return { type: "next" };
  }
  if (round.game === "five-second" && round.phase === "perform" && round.endsAt <= now) return { type: "next" };
  if (round.game === "draw" && round.phase === "draw" && round.endsAt <= now) return { type: "reveal" };
  if (round.game === "werewolf" && round.phase === "discuss" && round.dayEndsAt !== null && round.dayEndsAt <= now) {
    return { type: "next" };
  }
  if (round.game === "werewolf" && round.phase === "defense" && round.defenseEndsAt !== null && round.defenseEndsAt <= now) {
    return { type: "next" };
  }
  if (round.game === "hat" && round.phase === "play" && round.actorId && round.turnEndsAt !== null && round.turnEndsAt <= now) {
    return { type: "hat", move: "time" };
  }
  return null;
}

async function createShared(game: GameId | null): Promise<{ code: string; hostToken: string }> {
  const hostToken = randomToken();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = makeCode(new Set());
    const room = createRoom(code, hostToken, game);
    if (await saveSharedRoom(code, room, -1)) {
      bucket().rooms.set(code, room);
      return { code, hostToken };
    }
  }
  throw new GameError("Не успяхме да отворим стая. Опитай пак.");
}

async function takeShared(code: string): Promise<Room> {
  const room = await loadSharedRoom(code);
  if (!room || room.version !== ROOM_VERSION) {
    await deleteSharedRoom(code);
    throw new GameError("Няма такава стая.", 404);
  }
  if (Date.now() - room.touchedAt > IDLE_MS) {
    await deleteSharedRoom(code);
    throw new GameError("Стаята е затворена.", 404);
  }
  bucket().rooms.set(code, room);
  return room;
}

async function settleShared(code: string) {
  const room = await loadSharedRoom(code);
  if (!room || room.version !== ROOM_VERSION) return;
  const action = dueAction(room);
  if (!action) return;
  try {
    await actShared(code, room.hostToken, action);
  } catch {
    /* another phone already moved the round */
  }
}

async function actShared(
  code: string,
  token: string | null,
  action: Action,
): Promise<{ view: RoomView; playerToken?: string }> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const room = await takeShared(code);
    let actor = actorFor(room, token);
    if (action.type === "join") {
      actor = actor?.kind === "player" ? actor : { kind: "guest" };
    } else if (!actor) {
      throw new GameError("Нямаш достъп до тази стая.", 401);
    }
    const before = new Set(room.players.map((player) => player.id));
    const expected = room.revision ?? 0;
    const result = apply(room, actor, action);
    const next: Room = {
      ...result.room,
      touchedAt: Date.now(),
      version: ROOM_VERSION,
      revision: expected + 1,
    };
    if (!(await saveSharedRoom(code, next, expected))) continue;
    bucket().rooms.set(code, next);
    const issued = next.players.find((player) => !before.has(player.id) && !player.isBot);
    if (actor.kind === "player") await markSeen(code, actor.id, Date.now());
    if (issued) await markSeen(code, issued.id, Date.now());
    publish(code);
    arm(code);
    const viewToken = issued?.token ?? token ?? "";
    return {
      view: project(next, viewToken, await sharedActive(code, Date.now(), PRESENCE_MS)),
      playerToken: issued?.token,
    };
  }
  throw new GameError("Някой друг мръдна пръв. Опитай пак.");
}

async function readShared(code: string, token: string | null): Promise<RoomView | RoomPeek> {
  await settleShared(code);
  const room = await takeShared(code);
  if (!token) return peek(room);
  const player = room.players.find((item) => item.token === token);
  if (player && !player.isBot) await markSeen(code, player.id, Date.now());
  return project(room, token, await sharedActive(code, Date.now(), PRESENCE_MS));
}

async function subscribeShared(code: string, token: string, listener: () => void): Promise<() => void> {
  const room = await takeShared(code);
  const player = room.players.find((item) => item.token === token && !item.isBot);
  const set = bucket().listeners.get(code) ?? new Set();
  set.add(listener);
  bucket().listeners.set(code, set);
  if (player) await markSeen(code, player.id, Date.now());
  let subscribed = true;
  return () => {
    if (!subscribed) return;
    subscribed = false;
    set.delete(listener);
    if (set.size === 0) bucket().listeners.delete(code);
  };
}

export function requireRoom(code: string): Room {
  const room = bucket().rooms.get(code);
  if (!room || room.version !== ROOM_VERSION) {
    bucket().rooms.delete(code);
    bucket().presence.delete(code);
    throw new GameError("Няма такава стая.", 404);
  }
  if (Date.now() - room.touchedAt > IDLE_MS) {
    bucket().rooms.delete(code);
    bucket().presence.delete(code);
    clearTimers(code);
    throw new GameError("Стаята е затворена.", 404);
  }
  return room;
}

function publish(code: string) {
  for (const listener of bucket().listeners.get(code) ?? []) listener();
}

function clearTimers(code: string) {
  for (const timer of bucket().timers.get(code) ?? []) clearTimeout(timer);
  bucket().timers.delete(code);
}

function later(code: string, ms: number, run: () => void) {
  const timer = setTimeout(() => {
    try {
      run();
    } catch {
      /* a late timer can lose the race with the host */
    }
  }, ms);
  const list = bucket().timers.get(code) ?? [];
  list.push(timer);
  bucket().timers.set(code, list);
}

function arm(code: string) {
  clearTimers(code);
  const room = bucket().rooms.get(code);
  const round = room?.round;
  if (!room || !round) return;

  const allBots = room.players.length > 0 && room.players.every((player) => player.isBot);

  if (round.game === "impostor" && round.phase === "roles" && allBots) {
    later(code, 800, () => {
      const current = bucket().rooms.get(code);
      if (current?.round?.game === "impostor" && current.round.phase === "roles") {
        act(code, current.hostToken, { type: "next" });
      }
    });
  }

  if (round.game === "impostor" && round.phase === "discuss" && round.discussEndsAt) {
    const wait = allBots ? 800 : Math.max(200, round.discussEndsAt - Date.now());
    later(code, wait, () => {
      const current = bucket().rooms.get(code);
      if (current?.round?.game === "impostor" && current.round.phase === "discuss") {
        act(code, current.hostToken, { type: "next" });
      }
    });
  }

  if (round.game === "impostor" && round.phase === "clues" && round.clue) {
    const turn = round.turn;
    later(code, 4000, () => {
      const current = bucket().rooms.get(code);
      if (
        current?.round?.game === "impostor" &&
        current.round.phase === "clues" &&
        current.round.turn === turn &&
        current.round.clue
      ) {
        act(code, current.hostToken, { type: "next" });
      }
    });
  }

  for (const player of room.players) {
    if (!player.isBot || !round.playerIds.includes(player.id)) continue;
    const delay = 700 + Math.floor(Math.random() * 1400);
    if ((round.game === "most-likely" || round.game === "impostor") && round.phase === "vote" && !round.votes[player.id]) {
      later(code, delay, () => botVote(code, player.id));
    }
    if (round.game === "guess-who" && round.phase === "write" && !round.answers[player.id]) {
      later(code, delay, () => botAnswer(code, player.id));
    }
    if (round.game === "guess-who" && round.phase === "guess") {
      const author = round.order[round.cursor];
      if (player.id !== author && !round.guesses[player.id]) {
        later(code, delay, () => botGuess(code, player.id));
      }
    }
  }

  armParty(code, room);
  armHat(code, room);
}

function armHat(code: string, room: Room) {
  const round = room.round;
  if (!round || round.game !== "hat" || round.phase !== "play") return;
  if (round.turnEndsAt && round.actorId) {
    later(code, Math.max(200, round.turnEndsAt - Date.now()), () => {
      const current = bucket().rooms.get(code);
      if (current?.round?.game === "hat" && current.round.phase === "play" && current.round.actorId) {
        act(code, current.hostToken, { type: "hat", move: "time" });
      }
    });
  }
  const waitingId = round.actorId ? null : round.order[round.cursor];
  const waiting = room.players.find((player) => player.id === waitingId && player.isBot);
  if (waiting) later(code, 800, () => botAct(code, waiting.id, { type: "hat", move: "draw" }));
  if (round.actorId) {
    const playing = room.players.find((player) => player.id === round.actorId && player.isBot);
    if (playing) later(code, 1100, () => botAct(code, playing.id, { type: "hat", move: "got" }));
  }
}

function botVote(code: string, playerId: string) {
  const room = bucket().rooms.get(code);
  const round = room?.round;
  if (!room || !round || round.phase !== "vote") return;
  if (round.game !== "most-likely" && round.game !== "impostor") return;
  if (round.votes[playerId]) return;
  const options = round.playerIds.filter((id) => (round.game === "most-likely" ? true : id !== playerId));
  const target = options[Math.floor(Math.random() * options.length)];
  const player = room.players.find((item) => item.id === playerId);
  if (!target || !player) return;
  act(code, player.token, { type: "vote", targetId: target });
}

function botAnswer(code: string, playerId: string) {
  const room = bucket().rooms.get(code);
  const round = room?.round;
  if (!room || round?.game !== "guess-who" || round.phase !== "write" || round.answers[playerId]) return;
  const player = room.players.find((item) => item.id === playerId);
  if (!player) return;
  const text = sampleAnswer(round.promptId, Object.values(round.answers), Math.random);
  act(code, player.token, { type: "answer", text });
}

function botGuess(code: string, playerId: string) {
  const room = bucket().rooms.get(code);
  const round = room?.round;
  if (!room || round?.game !== "guess-who" || round.phase !== "guess" || round.guesses[playerId]) return;
  const player = room.players.find((item) => item.id === playerId);
  if (!player) return;
  const options = round.playerIds.filter((id) => id !== playerId);
  const target = options[Math.floor(Math.random() * options.length)];
  if (!target) return;
  act(code, player.token, { type: "vote", targetId: target });
}

function hostNext(code: string, phase: string) {
  const current = bucket().rooms.get(code);
  if (current?.round?.phase === phase) act(code, current.hostToken, { type: "next" });
}

function hostReveal(code: string, phase: string) {
  const current = bucket().rooms.get(code);
  if (current?.round?.phase === phase) act(code, current.hostToken, { type: "reveal" });
}

function armParty(code: string, room: Room) {
  const round = room.round;
  if (!round) return;
  const allBots = room.players.length > 0 && room.players.every((player) => player.isBot);
  const bots = room.players.filter((player) => player.isBot && round.playerIds.includes(player.id));

  if (round.game === "split" && round.phase === "vote") {
    for (const bot of bots) {
      if (round.votes[bot.id]) continue;
      later(code, 500 + Math.floor(Math.random() * 700), () => botAct(code, bot.id, { type: "side", side: Math.random() < 0.5 ? "left" : "right" }));
    }
  }

  if (round.game === "five-second" && round.phase === "perform") {
    const wait = allBots ? 800 : Math.max(400, round.endsAt - Date.now());
    later(code, wait, () => hostNext(code, "perform"));
  }

  if (round.game === "five-second" && round.phase === "judge") {
    const speaker = round.playerIds[round.turn];
    for (const bot of bots) {
      if (bot.id === speaker || round.votes[bot.id] !== undefined) continue;
      later(code, 600 + Math.floor(Math.random() * 800), () =>
        botAct(code, bot.id, { type: "judge", pass: Math.random() < 0.7 }),
      );
    }
  }

  if (round.game === "draw" && round.phase === "draw") {
    later(code, allBots ? 5000 : Math.max(800, round.endsAt - Date.now()), () => hostReveal(code, "draw"));
    const drawerId = round.order[round.cursor];
    const drawer = room.players.find((player) => player.id === drawerId);
    if (drawer?.isBot && round.strokes.length === 0) {
      later(code, 600, () => {
        for (const stroke of botScribble()) botAct(code, drawer.id, { type: "stroke", points: stroke });
      });
    }
    const humansGuessing = room.players.some((player) => !player.isBot && player.id !== drawerId && round.playerIds.includes(player.id));
    if (allBots && round.strokes.length > 0) {
      const guesser = bots.find((bot) => bot.id !== drawerId);
      if (guesser) later(code, 900, () => botDrawGuess(code, guesser.id, true));
    } else if (humansGuessing) {
      for (const bot of bots) {
        if (bot.id === drawerId || round.misses.some((miss) => miss.playerId === bot.id)) continue;
        later(code, 1400 + Math.floor(Math.random() * 900), () => botDrawGuess(code, bot.id, false));
      }
    }
  }

  if (round.game !== "werewolf") return;
  const pace = allBots ? 900 : 2600;

  if (round.phase === "asleep" || round.phase === "dawn" || round.phase === "intro") {
    later(code, round.phase === "asleep" && allBots ? 800 : pace, () => hostNext(code, round.phase));
  }

  if (round.phase === "wolves") {
    const living = round.alive.filter((id) => round.roles[id] === "werewolf");
    if (living.length === 0) {
      later(code, 900, () => hostNext(code, "wolves"));
    } else {
      const prey = round.alive.find((id) => round.roles[id] !== "werewolf") ?? round.alive.find((id) => !living.includes(id));
      for (const id of living) {
        const player = room.players.find((item) => item.id === id);
        if (!player?.isBot || !prey || round.wolfPick[id]) continue;
        later(code, 500 + Math.floor(Math.random() * 500), () => botAct(code, id, { type: "vote", targetId: prey }));
      }
    }
  }

  if (round.phase === "doctor") {
    const doctorId = round.playerIds.find((id) => round.roles[id] === "doctor");
    const alive = Boolean(doctorId && round.alive.includes(doctorId));
    if (!alive || round.saveId) later(code, alive ? 2500 : 800, () => hostNext(code, "doctor"));
    else if (doctorId) {
      const doctor = room.players.find((player) => player.id === doctorId);
      const save = Math.random() < 0.4 && round.killId ? round.killId : doctorId;
      if (doctor?.isBot) later(code, 700, () => botAct(code, doctorId, { type: "vote", targetId: save }));
    }
  }

  if (round.phase === "seer") {
    const seerId = round.playerIds.find((id) => round.roles[id] === "seer");
    const alive = Boolean(seerId && round.alive.includes(seerId));
    if (!alive) later(code, 800, () => hostNext(code, "seer"));
    else if (round.seerAsk) later(code, allBots ? 1000 : 4000, () => hostNext(code, "seer"));
    else if (seerId) {
      const seer = room.players.find((player) => player.id === seerId);
      const target = round.alive.find((id) => id !== seerId);
      if (seer?.isBot && target) later(code, 700, () => botAct(code, seerId, { type: "vote", targetId: target }));
    }
  }

  if (round.phase === "discuss") {
    if (round.dayEndsAt) later(code, Math.max(700, round.dayEndsAt - Date.now()), () => hostNext(code, "discuss"));
    if (!round.accusation) {
      const accuser = bots.find((bot) => round.alive.includes(bot.id));
      const target = round.alive.find((id) => id !== accuser?.id);
      if (accuser && target) {
        later(code, allBots ? 700 : 7000, () => botAct(code, accuser.id, { type: "accuse", targetId: target }));
      }
    } else if (!round.accusation.supporterId) {
      const supporter = bots.find((bot) => round.alive.includes(bot.id) && bot.id !== round.accusation?.accuserId);
      if (supporter) later(code, allBots ? 600 : 1800, () => botAct(code, supporter.id, { type: "support" }));
    }
  }

  if (round.phase === "defense") {
    later(code, allBots ? 900 : Math.max(500, (round.defenseEndsAt ?? Date.now()) - Date.now()), () => hostNext(code, "defense"));
  }

  if (round.phase === "verdict") {
    for (const bot of bots) {
      if (!round.alive.includes(bot.id) || round.verdict[bot.id] !== undefined) continue;
      later(code, 400 + Math.floor(Math.random() * 500), () =>
        botAct(code, bot.id, { type: "lynch", yes: Math.random() < (allBots ? 0.85 : 0.55) }),
      );
    }
  }
}

function botAct(code: string, playerId: string, action: Action) {
  const room = bucket().rooms.get(code);
  const player = room?.players.find((item) => item.id === playerId);
  if (!room || !player) return;
  act(code, player.token, action);
}

function botDrawGuess(code: string, playerId: string, correct: boolean) {
  const room = bucket().rooms.get(code);
  const round = room?.round;
  if (!room || round?.game !== "draw" || round.phase !== "draw") return;
  const text = correct ? round.word : botMiss(Math.random, round.word);
  botAct(code, playerId, { type: "answer", text });
}

if (!globalStore.__playroomSweep) {
  globalStore.__playroomSweep = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of bucket().rooms) {
      if (now - room.touchedAt > IDLE_MS) {
        bucket().rooms.delete(code);
        bucket().presence.delete(code);
        clearTimers(code);
      }
    }
  }, 60_000);
  globalStore.__playroomSweep.unref?.();
}
