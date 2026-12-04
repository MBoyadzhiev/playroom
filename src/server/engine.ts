import { AVATAR_IDS, isAvatarId, PHOTO_LIMIT } from "@/lib/avatars";
import type { WolfDeck } from "@/lib/wolf-flow";
import { GAME_IDS, gameInfo, isGameId, type GameId } from "@/lib/games";
import { guessPrompts, mostLikely, secretWords, vagueClues, type Prompt, type SecretWord } from "@/server/content";
import { dropHatPlayer, hatAct, openHat, type HatMove, type HatRound } from "@/server/hat";
import {
  beginParty,
  chooseNarrator,
  crossPlayer,
  dealVillage,
  isPartyGame,
  moveScript,
  partyAccuse,
  partyAnswer,
  partyForce,
  partyJudge,
  partyLynch,
  partyNext,
  partySide,
  partySuggestCategory,
  partyStroke,
  partySupport,
  partyVote,
  type DrawRound,
  type FiveCategorySuggestion,
  type FiveRound,
  type PartyRound,
  type Point,
  type Side,
  type SplitRound,
  type WerewolfRound,
} from "@/server/party";

export class GameError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "GameError";
    this.status = status;
  }
}

export type Player = {
  id: string;
  token: string;
  name: string;
  isBot: boolean;
  avatar: string | null;
};

export type MostLikelyRound = {
  game: "most-likely";
  phase: "vote" | "reveal";
  promptId: string;
  prompt: string;
  playerIds: string[];
  votes: Record<string, string>;
  scored: boolean;
};

export type ImpostorRound = {
  game: "impostor";
  phase: "roles" | "clues" | "bridge" | "discuss" | "vote" | "reveal";
  wordId: string;
  word: string;
  category: string;
  impostorIds: string[];
  impostorNames: string[];
  playerIds: string[];
  turn: number;
  clue: { playerId: string; text: string } | null;
  ready: string[];
  votes: Record<string, string>;
  discussEndsAt: number | null;
  fled: boolean;
  scored: boolean;
};

export type GuessRound = {
  game: "guess-who";
  phase: "write" | "guess" | "reveal";
  promptId: string;
  prompt: string;
  playerIds: string[];
  answers: Record<string, string>;
  order: string[];
  cursor: number;
  guesses: Record<string, string>;
  scoredCursor: number;
};

export type Round = MostLikelyRound | ImpostorRound | GuessRound | PartyRound | HatRound;

export type { DrawRound, FiveRound, HatRound, Point, Side, SplitRound, WerewolfRound };

export type Room = {
  version: number;
  revision: number;
  code: string;
  hostToken: string;
  createdAt: number;
  touchedAt: number;
  game: GameId | null;
  players: Player[];
  scores: Record<string, number>;
  impostorCount: number;
  used: Record<GameId, string[]>;
  fiveCategorySuggestions: FiveCategorySuggestion[];
  round: Round | null;
};

export const ROOM_VERSION = 5;
export const PLAYER_CAP = 16;

export type Actor =
  | { kind: "host" }
  | { kind: "player"; id: string }
  | { kind: "guest" };

export type Action =
  | { type: "join"; name: string; avatar?: string | null }
  | { type: "pick-game"; game: GameId }
  | { type: "add-bots" }
  | { type: "remove-bots" }
  | { type: "impostors"; count: number }
  | { type: "start" }
  | { type: "narrator"; targetId: string }
  | { type: "deal"; deck: WolfDeck }
  | { type: "script"; step: number }
  | { type: "cross"; targetId: string }
  | { type: "vote"; targetId: string }
  | { type: "answer"; text: string }
  | { type: "suggest-category"; text: string }
  | { type: "side"; side: Side }
  | { type: "judge"; pass: boolean }
  | { type: "stroke"; points: Point[] }
  | { type: "accuse"; targetId: string }
  | { type: "support" }
  | { type: "lynch"; yes: boolean }
  | { type: "ready" }
  | { type: "spoke" }
  | { type: "talk" }
  | { type: "again" }
  | { type: "tovote" }
  | { type: "end" }
  | { type: "leave" }
  | { type: "next" }
  | { type: "reveal" }
  | { type: "lobby" }
  | HatMove;

export type ApplyResult = { room: Room; issuedToken?: string };

const BOT_NAMES = ["Калина", "Борис", "Мира", "Тео", "Ненси", "Гошо", "Рая", "Пламен", "Ива", "Сашо", "Лора", "Ники"];

export function randomToken(bytes = 18): string {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return Array.from(buffer, (value) => value.toString(16).padStart(2, "0")).join("");
}

export function createRoom(code: string, hostToken: string, game: GameId | null): Room {
  return {
    version: ROOM_VERSION,
    revision: 0,
    code,
    hostToken,
    createdAt: Date.now(),
    touchedAt: Date.now(),
    game,
    players: [],
    scores: {},
    impostorCount: 1,
    used: GAME_IDS.reduce(
      (used, id) => {
        used[id] = [];
        return used;
      },
      {} as Record<GameId, string[]>,
    ),
    fiveCategorySuggestions: [],
    round: null,
  };
}

export function apply(
  input: Room,
  actor: Actor,
  action: Action,
  rng: () => number = Math.random,
): ApplyResult {
  const room = structuredClone(input);
  switch (action.type) {
    case "join":
      return join(room, actor, action.name, action.avatar ?? null);
    case "pick-game":
      return { room: pickGame(room, actor, action.game) };
    case "add-bots":
      return { room: addBots(room, actor) };
    case "remove-bots":
      return { room: removeBots(room, actor) };
    case "impostors":
      return { room: setImpostors(room, actor, action.count) };
    case "start":
      return { room: start(room, actor, rng) };
    case "narrator":
      return { room: chooseNarrator(room, actor, action.targetId) };
    case "deal":
      return { room: dealVillage(room, actor, action.deck, rng) };
    case "script":
      return { room: moveScript(room, actor, action.step) };
    case "cross":
      return { room: crossPlayer(room, actor, action.targetId) };
    case "vote":
      return { room: vote(room, actor, action.targetId, rng) };
    case "answer":
      return { room: answer(room, actor, action.text, rng) };
    case "suggest-category":
      return { room: partySuggestCategory(room, actor, action.text) };
    case "side":
      return { room: partySide(room, actor, action.side) };
    case "judge":
      return { room: partyJudge(room, actor, action.pass) };
    case "stroke":
      return { room: partyStroke(room, actor, action.points) };
    case "accuse":
      return { room: partyAccuse(room, actor, action.targetId) };
    case "support":
      return { room: partySupport(room, actor) };
    case "lynch":
      return { room: partyLynch(room, actor, action.yes) };
    case "ready":
      return { room: acknowledge(room, actor, rng) };
    case "spoke":
      return { room: spoke(room, actor, rng) };
    case "talk":
      return { room: openTalk(room, actor) };
    case "again":
      return { room: playAgain(room, actor, rng) };
    case "tovote":
      return { room: callVote(room, actor) };
    case "end":
      return { room: endImpostor(room, actor) };
    case "leave":
      return { room: leave(room, actor, rng) };
    case "next":
      return { room: next(room, actor, rng) };
    case "reveal":
      return { room: forceReveal(room, actor, rng) };
    case "lobby":
      return { room: toLobby(room, actor) };
    case "hat":
      return { room: hatAct(room, actor, action, rng) };
    default:
      throw new GameError("Непознато действие.");
  }
}

export function voteCounts(votes: Record<string, string>, ids: string[]): Record<string, number> {
  const tally: Record<string, number> = {};
  for (const id of ids) tally[id] = 0;
  for (const target of Object.values(votes)) {
    if (target in tally) tally[target] += 1;
  }
  return tally;
}

export function impostorCaught(round: ImpostorRound): boolean {
  if (round.fled) return true;
  const tally = voteCounts(round.votes, round.playerIds);
  const max = Math.max(0, ...round.playerIds.map((id) => tally[id] ?? 0));
  if (max === 0) return false;
  const leaders = round.playerIds.filter((id) => tally[id] === max);
  return leaders.length === 1 && round.impostorIds.includes(leaders[0]);
}

function assertHost(actor: Actor) {
  if (actor.kind !== "host") throw new GameError("Това се командва от големия екран.");
}

function assertLobby(room: Room) {
  if (room.round) throw new GameError("Първо се върни в лобито.");
}

export function impostorLimit(playerCount: number): number {
  return Math.min(3, Math.max(1, playerCount - 1));
}

function setImpostors(room: Room, actor: Actor, count: number): Room {
  assertHost(actor);
  if (room.game !== "impostor") throw new GameError("Тук няма импостори.");
  const revealing = room.round?.game === "impostor" && room.round.phase === "reveal";
  if (room.round && !revealing) throw new GameError("Броят се сменя преди рунда.");
  const max = impostorLimit(room.players.length);
  if (!Number.isInteger(count) || count < 1 || count > max) {
    throw new GameError(max < 2 ? "Трябва да остане поне един с дума." : `Избери от 1 до ${max}.`);
  }
  room.impostorCount = count;
  return room;
}

function playerName(room: Room, id: string): string {
  return room.players.find((player) => player.id === id)?.name ?? "Някой";
}

function cleanName(raw: string): string {
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 16) {
    throw new GameError("Името трябва да е между 1 и 16 знака.");
  }
  if (!/^[\p{L}\p{N}]+(?:[ '\-][\p{L}\p{N}]+)*$/u.test(name)) {
    throw new GameError("Използвай букви, цифри или тире.");
  }
  return name;
}

function uniqueName(players: Player[], base: string): string {
  const taken = new Set(players.map((player) => player.name.toLocaleLowerCase("bg")));
  if (!taken.has(base.toLocaleLowerCase("bg"))) return base;
  for (let i = 2; i < 30; i += 1) {
    const candidate = `${base} ${i}`.slice(0, 16);
    if (!taken.has(candidate.toLocaleLowerCase("bg"))) return candidate;
  }
  throw new GameError("Това име вече е заето.");
}

function cleanAvatar(raw: string | null): string | null {
  if (!raw) return null;
  if (isAvatarId(raw)) return raw;
  if (raw.startsWith("data:image/jpeg;base64,") && raw.length <= PHOTO_LIMIT) return raw;
  throw new GameError("Снимката не става. Избери лице или по-малка снимка.");
}

function join(room: Room, actor: Actor, rawName: string, rawAvatar: string | null): ApplyResult {
  if (actor.kind === "player") return { room };
  if (actor.kind !== "guest") throw new GameError("Вече си в стаята.");
  if (room.players.length >= PLAYER_CAP) throw new GameError("Стаята е пълна. Максимум 16 души.");
  const name = uniqueName(room.players, cleanName(rawName));
  const player: Player = {
    id: crypto.randomUUID(),
    token: randomToken(),
    name,
    isBot: false,
    avatar: cleanAvatar(rawAvatar),
  };
  room.players.push(player);
  room.scores[player.id] = room.scores[player.id] ?? 0;
  return { room, issuedToken: player.token };
}

function pickGame(room: Room, actor: Actor, game: GameId): Room {
  assertHost(actor);
  assertLobby(room);
  if (!isGameId(game)) throw new GameError("Няма такава игра.");
  if (room.game === game) return room;
  room.game = game;
  room.scores = {};
  for (const player of room.players) room.scores[player.id] = 0;
  return room;
}

function addBots(room: Room, actor: Actor): Room {
  assertHost(actor);
  assertLobby(room);
  const slots = Math.min(3, PLAYER_CAP - room.players.length);
  if (slots <= 0) throw new GameError("Стаята е пълна.");
  const usedNames = new Set(room.players.map((player) => player.name));
  const pool = BOT_NAMES.filter((name) => !usedNames.has(name));
  for (let i = 0; i < slots; i += 1) {
    const name = pool[i] ?? `Бот ${i + 1}`;
    const player: Player = {
      id: crypto.randomUUID(),
      token: randomToken(),
      name,
      isBot: true,
      avatar: AVATAR_IDS[room.players.length % AVATAR_IDS.length] ?? "sun",
    };
    room.players.push(player);
    room.scores[player.id] = 0;
  }
  return room;
}

function removeBots(room: Room, actor: Actor): Room {
  assertHost(actor);
  assertLobby(room);
  const bots = new Set(room.players.filter((player) => player.isBot).map((player) => player.id));
  room.players = room.players.filter((player) => !player.isBot);
  for (const id of bots) delete room.scores[id];
  return room;
}

function pickItem<T extends { id: string }>(items: T[], used: string[], rng: () => number): { item: T; used: string[] } {
  let pool = items.filter((item) => !used.includes(item.id));
  let nextUsed = used;
  if (pool.length === 0) {
    pool = items;
    nextUsed = [];
  }
  const item = pool[Math.floor(rng() * pool.length)];
  if (!item) throw new GameError("Няма готови въпроси.");
  return { item, used: [...nextUsed, item.id] };
}

function start(room: Room, actor: Actor, rng: () => number): Room {
  assertHost(actor);
  if (!room.game) throw new GameError("Избери игра.");
  const min = gameInfo(room.game)?.min ?? 2;
  if (room.players.length < min) {
    throw new GameError(`Трябват поне ${min} играчи.`);
  }
  const playerIds = room.players.map((player) => player.id);
  room.round = null;

  if (room.game === "most-likely") {
    const picked = pickItem(mostLikely, room.used["most-likely"], rng);
    room.used["most-likely"] = picked.used;
    room.round = {
      game: "most-likely",
      phase: "vote",
      promptId: picked.item.id,
      prompt: picked.item.text,
      playerIds,
      votes: {},
      scored: false,
    };
    return room;
  }

  if (room.game === "impostor") {
    const picked = pickItem(secretWords, room.used.impostor, rng);
    room.used.impostor = picked.used;
    const word = picked.item as SecretWord;
    const impostorIds = shuffle([...playerIds], rng).slice(0, Math.min(room.impostorCount || 1, playerIds.length - 1));
    room.round = {
      game: "impostor",
      phase: "roles",
      wordId: word.id,
      word: word.word,
      category: word.category,
      impostorIds,
      impostorNames: impostorIds.map((id) => playerName(room, id)),
      playerIds,
      turn: 0,
      clue: null,
      ready: playerIds.filter((id) => room.players.find((player) => player.id === id)?.isBot),
      votes: {},
      discussEndsAt: null,
      fled: false,
      scored: false,
    };
    if (room.round.ready.length === playerIds.length) return beginClues(room, rng);
    return room;
  }

  if (room.game === "guess-who") {
    const picked = pickItem(guessPrompts, room.used["guess-who"], rng);
    room.used["guess-who"] = picked.used;
    const prompt = picked.item as Prompt;
    room.round = {
      game: "guess-who",
      phase: "write",
      promptId: prompt.id,
      prompt: prompt.text,
      playerIds,
      answers: {},
      order: [],
      cursor: 0,
      guesses: {},
      scoredCursor: -1,
    };
    return room;
  }

  if (room.game === "hat") {
    openHat(room);
    return room;
  }

  if (isPartyGame(room.game)) {
    beginParty(room, rng);
    return room;
  }
  throw new GameError("Няма такава игра.");
}

function vote(room: Room, actor: Actor, targetId: string, rng: () => number): Room {
  const handledVote = partyVote(room, actor, targetId);
  if (handledVote) return handledVote;
  if (actor.kind !== "player") throw new GameError("Гласува се от телефона.");
  const round = room.round;
  if (!round) throw new GameError("Няма активен рунд.");
  if (!round.playerIds.includes(actor.id)) throw new GameError("Влизаш от следващия рунд.");
  if (!round.playerIds.includes(targetId)) throw new GameError("Избери човек от стаята.");

  if (round.game === "most-likely" && round.phase === "vote") {
    round.votes[actor.id] = targetId;
    return maybeClose(room, rng);
  }

  if (round.game === "impostor" && round.phase === "vote") {
    if (targetId === actor.id) throw new GameError("Посочи някой друг.");
    if (round.votes[actor.id]) throw new GameError("Вече гласува.");
    round.votes[actor.id] = targetId;
    return maybeClose(room, rng);
  }

  if (round.game === "guess-who" && round.phase === "guess") {
    const author = round.order[round.cursor];
    if (actor.id === author) throw new GameError("Това е твоят отговор. Изчакай другите.");
    if (targetId === actor.id) throw new GameError("Познай някой друг.");
    round.guesses[actor.id] = targetId;
    return maybeClose(room, rng);
  }

  throw new GameError("Сега не се гласува.");
}

function answer(room: Room, actor: Actor, raw: string, rng: () => number): Room {
  const handledAnswer = partyAnswer(room, actor, raw);
  if (handledAnswer) return handledAnswer;
  if (actor.kind !== "player") throw new GameError("Отговорът се пише от телефона.");
  const round = room.round;
  if (!round || round.game !== "guess-who" || round.phase !== "write") {
    throw new GameError("Сега не се пише.");
  }
  if (!round.playerIds.includes(actor.id)) throw new GameError("Влизаш от следващия рунд.");
  const text = raw.trim().replace(/\s+/g, " ");
  if (text.length < 1 || text.length > 80) throw new GameError("Отговорът трябва да е до 80 знака.");
  round.answers[actor.id] = text;
  return maybeClose(room, rng);
}

function next(room: Room, actor: Actor, rng: () => number): Room {
  assertHost(actor);
  const steered = partyNext(room, rng);
  if (steered) return steered;
  const round = room.round;
  if (!round) throw new GameError("Няма активен рунд.");

  if (round.game === "impostor" && round.phase === "roles") return beginClues(room, rng);
  if (round.game === "impostor" && round.phase === "clues") return advanceClue(room, rng);
  if (round.game === "impostor" && round.phase === "bridge") return beginDiscussion(room);
  if (round.game === "impostor" && round.phase === "discuss") return playAgain(room, actor, rng);

  if (round.phase === "reveal") {
    if (round.game === "guess-who" && round.cursor < round.order.length - 1) {
      round.phase = "guess";
      round.cursor += 1;
      round.guesses = {};
      return room;
    }
    room.round = null;
    return start(room, actor, rng);
  }

  throw new GameError("Почакай рундът да свърши.");
}

function forceReveal(room: Room, actor: Actor, rng: () => number): Room {
  assertHost(actor);
  const steered = partyForce(room);
  if (steered) return steered;
  const round = room.round;
  if (!round) throw new GameError("Няма активен рунд.");

  if (round.game === "most-likely" && round.phase === "vote") {
    if (Object.keys(round.votes).length < 1) throw new GameError("Няма още нито един глас.");
    return revealMostLikely(room);
  }
  if (round.game === "impostor" && round.phase === "vote") {
    if (Object.keys(round.votes).length < 1) throw new GameError("Няма още нито един глас.");
    return revealImpostor(room);
  }
  if (round.game === "guess-who" && round.phase === "write") {
    const answered = round.playerIds.filter((id) => round.answers[id]);
    if (answered.length < 2) throw new GameError("Трябват поне два отговора.");
    round.playerIds = answered;
    return openGuess(room, rng);
  }
  if (round.game === "guess-who" && round.phase === "guess") {
    if (Object.keys(round.guesses).length < 1) throw new GameError("Няма още нито едно познаване.");
    return revealGuess(room);
  }
  throw new GameError("Сега няма какво да се показва.");
}

function toLobby(room: Room, actor: Actor): Room {
  if (room.game === "impostor" && room.round?.game === "impostor") return endImpostor(room, actor);
  assertHost(actor);
  room.round = null;
  return room;
}

function atTable(room: Room, actor: Actor) {
  if (actor.kind === "host") return;
  if (actor.kind !== "player" || !room.players.some((player) => player.id === actor.id)) {
    throw new GameError("Това се командва от телефон в стаята.");
  }
}

function openTalk(room: Room, actor: Actor): Room {
  atTable(room, actor);
  const round = room.round;
  if (!round || round.game !== "impostor" || round.phase !== "bridge") throw new GameError("Сега не е за разговор.");
  return beginDiscussion(room);
}

function playAgain(room: Room, actor: Actor, rng: () => number): Room {
  atTable(room, actor);
  const round = room.round;
  if (!round || round.game !== "impostor" || round.phase !== "discuss") throw new GameError("Първо говорете.");
  if (room.players.length < 3) throw new GameError("Трябват поне 3 души.");
  return start(room, { kind: "host" }, rng);
}

function callVote(room: Room, actor: Actor): Room {
  atTable(room, actor);
  const round = room.round;
  if (!round || round.game !== "impostor") throw new GameError("Сега не се гласува.");
  if (round.phase !== "roles" && round.phase !== "clues" && round.phase !== "bridge" && round.phase !== "discuss") {
    throw new GameError("Гласуването вече е тръгнало.");
  }
  return openVote(room);
}

function endImpostor(room: Room, actor: Actor): Room {
  atTable(room, actor);
  if (room.round?.game !== "impostor") throw new GameError("Няма игра за край.");
  room.round = null;
  return room;
}

function maybeClose(room: Room, rng: () => number): Room {
  const round = room.round;
  if (!round) return room;
  if (round.game === "most-likely" && round.phase === "vote") {
    if (round.playerIds.every((id) => round.votes[id])) return revealMostLikely(room);
  }
  if (round.game === "impostor" && round.phase === "vote") {
    if (round.playerIds.every((id) => round.votes[id])) return revealImpostor(room);
  }
  if (round.game === "guess-who" && round.phase === "write") {
    if (round.playerIds.every((id) => round.answers[id])) return openGuess(room, rng);
  }
  if (round.game === "guess-who" && round.phase === "guess") {
    const author = round.order[round.cursor];
    const eligible = round.playerIds.filter((id) => id !== author);
    if (eligible.length === 0 || eligible.every((id) => round.guesses[id])) return revealGuess(room);
  }
  return room;
}

function revealMostLikely(room: Room): Room {
  const round = room.round;
  if (!round || round.game !== "most-likely") return room;
  if (!round.scored) {
    const tally = voteCounts(round.votes, round.playerIds);
    const max = Math.max(0, ...round.playerIds.map((id) => tally[id] ?? 0));
    if (max > 0) {
      for (const id of round.playerIds) {
        if ((tally[id] ?? 0) === max) room.scores[id] = (room.scores[id] ?? 0) + 1;
      }
    }
    round.scored = true;
  }
  round.phase = "reveal";
  return room;
}

function revealImpostor(room: Room): Room {
  const round = room.round;
  if (!round || round.game !== "impostor") return room;
  if (!round.scored) {
    if (round.fled) {
      for (const id of round.playerIds) room.scores[id] = (room.scores[id] ?? 0) + 1;
    } else if (impostorCaught(round)) {
      const tally = voteCounts(round.votes, round.playerIds);
      const max = Math.max(0, ...round.playerIds.map((id) => tally[id] ?? 0));
      const caughtId = round.playerIds.find((id) => tally[id] === max && round.impostorIds.includes(id));
      for (const [voter, target] of Object.entries(round.votes)) {
        if (target === caughtId) room.scores[voter] = (room.scores[voter] ?? 0) + 1;
      }
    } else {
      for (const id of round.impostorIds) room.scores[id] = (room.scores[id] ?? 0) + 2;
    }
    round.scored = true;
  }
  round.phase = "reveal";
  return room;
}

function openGuess(room: Room, rng: () => number): Room {
  const round = room.round;
  if (!round || round.game !== "guess-who") return room;
  round.order = shuffle(
    round.playerIds.filter((id) => round.answers[id]),
    rng,
  );
  round.cursor = 0;
  round.guesses = {};
  round.phase = "guess";
  return room;
}

function revealGuess(room: Room): Room {
  const round = room.round;
  if (!round || round.game !== "guess-who") return room;
  const author = round.order[round.cursor];
  if (author && round.scoredCursor !== round.cursor) {
    for (const [guesser, target] of Object.entries(round.guesses)) {
      if (target === author) room.scores[guesser] = (room.scores[guesser] ?? 0) + 1;
      else room.scores[author] = (room.scores[author] ?? 0) + 1;
    }
    round.scoredCursor = round.cursor;
  }
  round.phase = "reveal";
  return room;
}

function acknowledge(room: Room, actor: Actor, rng: () => number): Room {
  if (actor.kind !== "player") throw new GameError("Думата се помни от телефона.");
  const round = room.round;
  if (!round || round.game !== "impostor" || round.phase !== "roles") throw new GameError("Сега не се помни дума.");
  if (!round.playerIds.includes(actor.id)) throw new GameError("Влизаш от следващия рунд.");
  if (!round.ready.includes(actor.id)) round.ready.push(actor.id);
  if (round.playerIds.every((id) => round.ready.includes(id))) return beginClues(room, rng);
  return room;
}

function spoke(room: Room, actor: Actor, rng: () => number): Room {
  const round = room.round;
  if (!round || round.game !== "impostor" || round.phase !== "clues") throw new GameError("Сега не се говори.");
  const speaker = round.playerIds[round.turn];
  if (actor.kind !== "player" || actor.id !== speaker) throw new GameError("Сега говори друг.");
  return advanceClue(room, rng);
}

function leave(room: Room, actor: Actor, rng: () => number): Room {
  if (actor.kind !== "player") throw new GameError("Излиза се от телефона.");
  const id = actor.id;
  if (!room.players.some((player) => player.id === id)) return room;
  const round = room.round;
  const playing =
    round?.game === "impostor" && round.playerIds.includes(id) && round.phase !== "reveal";
  if (round?.game === "hat") dropHatPlayer(room, id, rng);
  room.players = room.players.filter((player) => player.id !== id);
  if (!playing || !round || round.game !== "impostor") return room;

  const wasImpostor = round.impostorIds.includes(id);
  if (wasImpostor) round.impostorIds = round.impostorIds.filter((playerId) => playerId !== id);
  const index = round.playerIds.indexOf(id);
  round.playerIds = round.playerIds.filter((playerId) => playerId !== id);
  round.ready = round.ready.filter((playerId) => playerId !== id);
  delete round.votes[id];
  if (wasImpostor && round.impostorIds.length === 0) {
    round.fled = true;
    return revealImpostor(room);
  }
  if (round.playerIds.length < 3) {
    room.round = null;
    return room;
  }
  if (round.phase === "roles" && round.playerIds.every((playerId) => round.ready.includes(playerId))) {
    return beginClues(room, rng);
  }
  if (round.phase === "clues") {
    const wasSpeaker = index === round.turn;
    if (index < round.turn) round.turn -= 1;
    if (round.turn >= round.playerIds.length) return beginDiscussion(room);
    if (wasSpeaker || round.clue?.playerId === id) round.clue = clueFor(room, round, round.turn, rng);
    return room;
  }
  if (round.phase === "vote" && round.playerIds.every((playerId) => round.votes[playerId])) {
    return revealImpostor(room);
  }
  return room;
}

function beginClues(room: Room, rng: () => number): Room {
  const round = room.round;
  if (!round || round.game !== "impostor") return room;
  round.phase = "clues";
  round.turn = 0;
  round.clue = clueFor(room, round, 0, rng);
  return room;
}

function advanceClue(room: Room, rng: () => number): Room {
  const round = room.round;
  if (!round || round.game !== "impostor" || round.phase !== "clues") return room;
  const upcoming = round.turn + 1;
  if (upcoming >= round.playerIds.length) return beginBridge(room);
  round.turn = upcoming;
  round.clue = clueFor(room, round, upcoming, rng);
  return room;
}

function beginBridge(room: Room): Room {
  const round = room.round;
  if (!round || round.game !== "impostor") return room;
  round.phase = "bridge";
  round.clue = null;
  round.discussEndsAt = null;
  return room;
}

function beginDiscussion(room: Room): Room {
  const round = room.round;
  if (!round || round.game !== "impostor") return room;
  round.phase = "discuss";
  round.clue = null;
  round.discussEndsAt = null;
  return room;
}

function openVote(room: Room): Room {
  const round = room.round;
  if (!round || round.game !== "impostor") return room;
  round.phase = "vote";
  round.clue = null;
  round.votes = {};
  round.discussEndsAt = null;
  return room;
}

function clueFor(room: Room, round: ImpostorRound, turn: number, rng: () => number) {
  const id = round.playerIds[turn];
  const player = room.players.find((item) => item.id === id);
  if (!player?.isBot || !id) return null;
  if (round.impostorIds.includes(id)) {
    const text = vagueClues[Math.floor(rng() * vagueClues.length)] ?? "нещо";
    return { playerId: id, text };
  }
  const word = secretWords.find((item) => item.id === round.wordId);
  const clues = word?.clues ?? ["нещо"];
  return { playerId: id, text: clues[Math.floor(rng() * clues.length)] ?? "нещо" };
}

function shuffle<T>(list: T[], rng: () => number): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const left = copy[i];
    const right = copy[j];
    if (left === undefined || right === undefined) continue;
    copy[i] = right;
    copy[j] = left;
  }
  return copy;
}

export function displayName(room: Room, id: string): string {
  return playerName(room, id);
}
