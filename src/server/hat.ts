import { GameError, type Actor, type Room } from "@/server/engine";

export const HAT_WORDS = 5;
export const HAT_TURN_MS = 60_000;
export const HAT_OVERTIME_MS = 30_000;

const ROUND_COPY = [
  {
    name: "Описание",
    rule: "Обяснявай със свободни думи. Забранени са самата дума, еднокоренните, преводът, сричките, посочването и жестовете.",
  },
  {
    name: "Една дума",
    rule: "Кажи само една дума и млъкни. Без „да“, „не“, кимане и „близо си“. „Да!“ е само когато чуеш точната дума.",
  },
  {
    name: "Пантомима",
    rule: "Само тяло и мимики. Без думи, шепот, звуци и без посочване на предмети.",
  },
] as const;

const BOT_WORDS = [
  "жираф",
  "космонавт",
  "пералня",
  "носталгия",
  "фар",
  "компас",
  "балон",
  "вулкан",
  "шах",
  "подводница",
  "кафе",
  "мост",
  "огледало",
  "палавник",
  "ракета",
  "цигулка",
  "чайник",
  "замък",
  "пясък",
  "метеорит",
];

export type HatTeam = { id: string; name: string; playerIds: string[] };

export type HatSlip = { id: string; text: string; authorId: string };

export type HatRound = {
  game: "hat";
  phase: "teams" | "slips" | "play" | "reveal";
  playerIds: string[];
  teams: HatTeam[];
  slips: HatSlip[];
  hat: string[];
  roundIndex: number;
  order: string[];
  cursor: number;
  actorId: string | null;
  turnEndsAt: number | null;
  heldId: string | null;
  scores: Record<string, number>;
  roundScores: Record<string, number>;
  history: Record<string, number[]>;
  overtime: boolean;
  overtimeTurns: number;
  winnerId: string | null;
};

export type HatMove = {
  type: "hat";
  move: "team" | "name" | "size" | "ready" | "word" | "drop" | "draw" | "got" | "skip" | "burn" | "time";
  teamId?: string;
  text?: string;
  count?: number;
  slipId?: string;
};

export function hatRoundCopy(round: HatRound): { name: string; rule: string } {
  if (round.overtime) return { name: "Равенство", rule: "Пантомима за 30 секунди. Всеки отбор има по един ход." };
  return ROUND_COPY[Math.min(round.roundIndex, ROUND_COPY.length - 1)] ?? ROUND_COPY[0];
}

export function openHat(room: Room) {
  const playerIds = room.players.map((player) => player.id);
  const teams: HatTeam[] = [
    { id: "a", name: "Отбор А", playerIds: [] },
    { id: "b", name: "Отбор Б", playerIds: [] },
  ];
  playerIds.forEach((id, index) => teams[index % teams.length]?.playerIds.push(id));
  const scores: Record<string, number> = {};
  const history: Record<string, number[]> = {};
  for (const team of teams) {
    scores[team.id] = 0;
    history[team.id] = [];
  }
  room.round = {
    game: "hat",
    phase: "teams",
    playerIds,
    teams,
    slips: [],
    hat: [],
    roundIndex: 0,
    order: [],
    cursor: 0,
    actorId: null,
    turnEndsAt: null,
    heldId: null,
    scores,
    roundScores: {},
    history,
    overtime: false,
    overtimeTurns: 0,
    winnerId: null,
  };
}

export function hatAct(room: Room, actor: Actor, move: HatMove, rng: () => number): Room {
  const round = expectHat(room);
  if (move.move === "team") return joinTeam(room, round, actor, move.teamId ?? "");
  if (move.move === "name") return renameTeam(room, round, actor, move.teamId ?? "", move.text ?? "");
  if (move.move === "size") return resizeTeams(room, round, actor, move.count ?? 0);
  if (move.move === "ready") return lockTeams(room, round, actor, rng);
  if (move.move === "word") return writeSlip(room, round, actor, move.text ?? "", rng);
  if (move.move === "drop") return dropSlip(room, round, actor, move.slipId ?? "");
  if (move.move === "draw") return drawSlip(room, round, actor, rng);
  if (move.move === "got") return guessSlip(room, round, actor, rng);
  if (move.move === "skip") return skipSlip(room, round, actor, rng);
  if (move.move === "burn") return burnSlip(room, round, actor, rng);
  if (move.move === "time") return expireTurn(room, round, actor, rng);
  throw new GameError("Непознато действие.");
}

export function dropHatPlayer(room: Room, id: string, rng: () => number) {
  const round = room.round;
  if (!round || round.game !== "hat" || round.phase === "reveal") return;
  if (round.actorId === id) {
    if (round.heldId) round.hat.push(round.heldId);
    round.actorId = null;
    round.heldId = null;
    round.turnEndsAt = null;
  }
  for (const team of round.teams) team.playerIds = team.playerIds.filter((playerId) => playerId !== id);
  round.teams = round.teams.filter((team) => team.playerIds.length > 0);
  round.playerIds = round.playerIds.filter((playerId) => playerId !== id);
  const current = round.order[round.cursor];
  round.order = round.order.filter((playerId) => playerId !== id);
  if (round.order.length === 0 && round.phase === "play") {
    crown(round);
    return;
  }
  const next = round.order.indexOf(current ?? "");
  round.cursor = next >= 0 ? next : 0;
  if (round.phase !== "teams" && round.teams.length < 2) {
    crown(round);
    return;
  }
  if (round.phase === "slips") maybePlay(round, rng);
}

function expectHat(room: Room): HatRound {
  const round = room.round;
  if (!round || round.game !== "hat") throw new GameError("Сега не е шапка.");
  return round;
}

function joinTeam(room: Room, round: HatRound, actor: Actor, teamId: string): Room {
  if (round.phase !== "teams") throw new GameError("Отборите вече са затворени.");
  if (actor.kind !== "player") throw new GameError("Отборът се избира от телефона.");
  if (!round.playerIds.includes(actor.id)) throw new GameError("Влизаш от следващата игра.");
  const team = round.teams.find((item) => item.id === teamId);
  if (!team) throw new GameError("Няма такъв отбор.");
  for (const item of round.teams) item.playerIds = item.playerIds.filter((id) => id !== actor.id);
  team.playerIds.push(actor.id);
  return room;
}

function renameTeam(room: Room, round: HatRound, actor: Actor, teamId: string, raw: string): Room {
  if (round.phase !== "teams") throw new GameError("Имената се слагат преди думите.");
  const team = round.teams.find((item) => item.id === teamId);
  if (!team) throw new GameError("Няма такъв отбор.");
  const member = actor.kind === "player" && team.playerIds.includes(actor.id);
  if (actor.kind !== "host" && !member) throw new GameError("Името го слага някой от отбора.");
  const name = clean(raw, 24);
  if (name.length < 1) throw new GameError("Напишете име на отбора.");
  team.name = name;
  return room;
}

function resizeTeams(room: Room, round: HatRound, actor: Actor, count: number): Room {
  if (actor.kind !== "host") throw new GameError("Броят на отборите е от домакина.");
  if (round.phase !== "teams") throw new GameError("Отборите вече са затворени.");
  if (count !== 2 && count !== 3) throw new GameError("Отборите са два или три.");
  if (count === 3 && room.players.length < 6) throw new GameError("За три отбора трябват поне шестима.");
  if (count === 3 && !round.teams.some((team) => team.id === "c")) {
    round.teams.push({ id: "c", name: "Отбор В", playerIds: [] });
    round.scores.c = 0;
    round.history.c = [];
  }
  if (count === 2) {
    const third = round.teams.find((team) => team.id === "c");
    if (third) {
      third.playerIds.forEach((id, index) => round.teams[index % 2]?.playerIds.push(id));
      round.teams = round.teams.filter((team) => team.id !== "c");
    }
  }
  return room;
}

function lockTeams(room: Room, round: HatRound, actor: Actor, rng: () => number): Room {
  if (actor.kind !== "host") throw new GameError("Домакинът пуска думите.");
  if (round.phase !== "teams") throw new GameError("Отборите вече са готови.");
  const teams = round.teams.filter((team) => team.playerIds.length > 0);
  if (teams.length < 2) throw new GameError("Трябват поне два отбора.");
  if (teams.some((team) => team.playerIds.length < 2)) throw new GameError("Всеки отбор трябва да има поне двама.");
  const seated = teams.reduce((sum, team) => sum + team.playerIds.length, 0);
  if (seated !== round.playerIds.length) throw new GameError("Всеки трябва да е в отбор.");
  round.teams = teams;
  for (const player of room.players) {
    if (!player.isBot || !round.playerIds.includes(player.id)) continue;
    while (writtenBy(round, player.id) < HAT_WORDS) addSlip(round, player.id, BOT_WORDS[round.slips.length % BOT_WORDS.length] ?? "дума");
  }
  round.phase = "slips";
  maybePlay(round, rng);
  return room;
}

function writeSlip(room: Room, round: HatRound, actor: Actor, raw: string, rng: () => number): Room {
  if (actor.kind !== "player") throw new GameError("Думата се пише от телефона.");
  if (round.phase !== "slips") throw new GameError("Сега не се пишат думи.");
  if (!round.playerIds.includes(actor.id)) throw new GameError("Влизаш от следващата игра.");
  if (writtenBy(round, actor.id) >= HAT_WORDS) throw new GameError("Стигат ти петте листчета.");
  const text = clean(raw, 40);
  if (text.length < 1) throw new GameError("Напиши дума или кратка фраза.");
  addSlip(round, actor.id, text);
  maybePlay(round, rng);
  return room;
}

function dropSlip(room: Room, round: HatRound, actor: Actor, slipId: string): Room {
  if (round.phase !== "slips") throw new GameError("Листчетата вече са в шапката.");
  if (actor.kind !== "player") throw new GameError("Листчето се маха от телефона.");
  const slip = round.slips.find((item) => item.id === slipId && item.authorId === actor.id);
  if (!slip) throw new GameError("Това листче не е твое.");
  round.slips = round.slips.filter((item) => item.id !== slip.id);
  return room;
}

function drawSlip(room: Room, round: HatRound, actor: Actor, rng: () => number): Room {
  if (round.phase !== "play") throw new GameError("Още не е почнал ход.");
  if (actor.kind !== "player") throw new GameError("Ходът се поема от телефона.");
  if (round.order[round.cursor] !== actor.id) throw new GameError("Сега е ред на друг.");
  if (round.actorId) throw new GameError("Ходът вече тече.");
  if (round.hat.length === 0) throw new GameError("Шапката е празна.");
  round.actorId = actor.id;
  round.turnEndsAt = Date.now() + (round.overtime ? HAT_OVERTIME_MS : HAT_TURN_MS);
  round.heldId = pull(round, rng);
  return room;
}

function guessSlip(room: Room, round: HatRound, actor: Actor, rng: () => number): Room {
  assertActor(round, actor);
  if (expired(round)) return expireTurn(room, round, actor, rng);
  const team = teamOf(round, actor.id);
  if (!team || !round.heldId) throw new GameError("Няма издърпана дума.");
  score(round, team.id);
  round.heldId = null;
  if (round.hat.length === 0) {
    if (round.overtime) return endTurn(room, round, rng, "empty");
    const left = round.turnEndsAt ? round.turnEndsAt - Date.now() : 0;
    closeRound(room, round, rng, left);
    return room;
  }
  round.heldId = pull(round, rng);
  return room;
}

function skipSlip(room: Room, round: HatRound, actor: Actor, rng: () => number): Room {
  assertActor(round, actor);
  if (expired(round)) return expireTurn(room, round, actor, rng);
  if (!round.heldId) throw new GameError("Няма издърпана дума.");
  round.hat.push(round.heldId);
  round.heldId = pull(round, rng);
  return room;
}

function burnSlip(room: Room, round: HatRound, actor: Actor, rng: () => number): Room {
  assertActor(round, actor);
  if (!round.heldId) throw new GameError("Няма издърпана дума.");
  const nextId = round.order[(round.cursor + 1) % round.order.length];
  const nextTeam = nextId ? teamOf(round, nextId) : undefined;
  if (nextTeam) score(round, nextTeam.id);
  round.heldId = null;
  return endTurn(room, round, rng, "burn");
}

function expireTurn(room: Room, round: HatRound, actor: Actor, rng: () => number): Room {
  if (round.phase !== "play" || !round.actorId) return room;
  if (actor.kind === "player" && actor.id !== round.actorId) throw new GameError("Ходът не е твой.");
  if (actor.kind === "guest") throw new GameError("Ходът се спира от телефона.");
  return endTurn(room, round, rng, "time");
}

function endTurn(room: Room, round: HatRound, rng: () => number, kind: "time" | "burn" | "empty"): Room {
  if (kind === "time" && round.heldId) round.hat.push(round.heldId);
  round.heldId = null;
  round.actorId = null;
  round.turnEndsAt = null;
  if (round.order.length > 0) round.cursor = (round.cursor + 1) % round.order.length;
  if (!round.overtime) return room;
  round.overtimeTurns += 1;
  round.hat = shuffle(round.slips.map((slip) => slip.id), rng);
  if (round.overtimeTurns >= round.teams.length) {
    snapshot(round);
    crown(round);
  }
  return room;
}

function closeRound(room: Room, round: HatRound, rng: () => number, leftMs: number) {
  const carry = leftMs >= 1000 && Boolean(round.actorId) && round.roundIndex < 2;
  snapshot(round);
  if (round.roundIndex < 2) {
    round.roundIndex += 1;
    round.hat = shuffle(round.slips.map((slip) => slip.id), rng);
    if (carry) {
      round.heldId = pull(round, rng);
      round.turnEndsAt = Date.now() + leftMs;
      return;
    }
    round.actorId = null;
    round.heldId = null;
    round.turnEndsAt = null;
    if (round.order.length > 0) round.cursor = (round.cursor + 1) % round.order.length;
    return;
  }
  if (leaders(round, round.scores).length > 1) {
    round.overtime = true;
    round.overtimeTurns = 0;
    round.roundScores = {};
    round.hat = shuffle(round.slips.map((slip) => slip.id), rng);
    round.actorId = null;
    round.heldId = null;
    round.turnEndsAt = null;
    if (round.order.length > 0) round.cursor = (round.cursor + 1) % round.order.length;
    return;
  }
  crown(round);
}

function maybePlay(round: HatRound, rng: () => number) {
  if (round.phase !== "slips") return;
  if (!round.playerIds.every((id) => writtenBy(round, id) >= HAT_WORDS)) return;
  round.phase = "play";
  round.order = circle(round.teams);
  round.cursor = 0;
  round.actorId = null;
  round.heldId = null;
  round.turnEndsAt = null;
  round.roundIndex = 0;
  round.overtime = false;
  round.hat = shuffle(round.slips.map((slip) => slip.id), rng);
}

function circle(teams: HatTeam[]): string[] {
  const piles = teams.map((team) => [...team.playerIds]);
  const order: string[] = [];
  while (piles.some((pile) => pile.length > 0)) {
    for (const pile of piles) {
      const next = pile.shift();
      if (next) order.push(next);
    }
  }
  return order;
}

function addSlip(round: HatRound, authorId: string, text: string) {
  round.slips.push({ id: crypto.randomUUID(), text, authorId });
}

function shuffle(list: string[], rng: () => number): string[] {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    const left = copy[index];
    const right = copy[swap];
    if (left === undefined || right === undefined) continue;
    copy[index] = right;
    copy[swap] = left;
  }
  return copy;
}

function pull(round: HatRound, rng: () => number): string {
  const index = Math.floor(rng() * round.hat.length);
  const id = round.hat[index];
  if (!id) throw new GameError("Шапката е празна.");
  round.hat.splice(index, 1);
  return id;
}

function score(round: HatRound, teamId: string) {
  round.scores[teamId] = (round.scores[teamId] ?? 0) + 1;
  round.roundScores[teamId] = (round.roundScores[teamId] ?? 0) + 1;
}

function snapshot(round: HatRound) {
  for (const team of round.teams) {
    const list = round.history[team.id] ?? [];
    list.push(round.roundScores[team.id] ?? 0);
    round.history[team.id] = list;
  }
  round.roundScores = {};
}

function leaders(round: HatRound, source: Record<string, number>): HatTeam[] {
  const best = Math.max(0, ...round.teams.map((team) => source[team.id] ?? 0));
  return round.teams.filter((team) => (source[team.id] ?? 0) === best);
}

function crown(round: HatRound) {
  const top = leaders(round, round.scores);
  round.winnerId = top.length === 1 ? (top[0]?.id ?? null) : null;
  round.phase = "reveal";
  round.actorId = null;
  round.heldId = null;
  round.turnEndsAt = null;
}

function assertActor(round: HatRound, actor: Actor): asserts actor is { kind: "player"; id: string } {
  if (round.phase !== "play") throw new GameError("Сега няма ход.");
  if (actor.kind !== "player" || actor.id !== round.actorId) throw new GameError("Думата е при този, който обяснява.");
}

function expired(round: HatRound): boolean {
  return Boolean(round.turnEndsAt && Date.now() > round.turnEndsAt);
}

function teamOf(round: HatRound, playerId: string): HatTeam | undefined {
  return round.teams.find((team) => team.playerIds.includes(playerId));
}

function writtenBy(round: HatRound, playerId: string): number {
  return round.slips.filter((slip) => slip.authorId === playerId).length;
}

function clean(raw: string, max: number): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, max);
}
