import { deckError, recommendedDeck, scriptFor, type WolfDeck } from "@/lib/wolf-flow";
import { cardsForRole } from "@/lib/wolf-cards";
import { drawWords, fiveCategories, splitCards, wrongGuesses, type Prompt, type SplitCard } from "@/server/content";
import {
  displayName,
  GameError,
  type Actor,
  type Room,
} from "@/server/engine";

export type Side = "left" | "right";
export type WolfRole = "werewolf" | "alpha" | "seer" | "doctor" | "witch" | "drunk" | "villager";
export type Point = { x: number; y: number };

export type SplitRound = {
  game: "split";
  phase: "vote" | "reveal";
  promptId: string;
  prompt: string;
  left: string;
  right: string;
  playerIds: string[];
  votes: Record<string, Side>;
  scored: boolean;
};

export type FiveRound = {
  game: "five-second";
  phase: "perform" | "judge" | "reveal";
  promptId: string;
  prompt: string;
  playerIds: string[];
  turn: number;
  votes: Record<string, boolean>;
  scored: boolean;
  endsAt: number;
};

export type FiveCategorySuggestion = {
  id: string;
  playerId: string;
  text: string;
};

export type DrawRound = {
  game: "draw";
  phase: "draw" | "reveal";
  promptId: string;
  word: string;
  playerIds: string[];
  order: string[];
  cursor: number;
  strokes: Point[][];
  misses: { playerId: string; text: string }[];
  winnerId: string | null;
  scored: boolean;
  endsAt: number;
};

export type WerewolfRound = {
  game: "werewolf";
  phase: "narrator" | "roster" | "script" | "asleep" | "wolves" | "doctor" | "seer" | "dawn" | "intro" | "discuss" | "defense" | "verdict" | "reveal";
  moderatorId: string | null;
  deck: WolfDeck | null;
  scriptStep: number;
  playerIds: string[];
  alive: string[];
  roles: Record<string, WolfRole>;
  cards: Record<string, string>;
  wolfPick: Record<string, string>;
  killId: string | null;
  saveId: string | null;
  seerAsk: string | null;
  seerLog: { targetId: string; wolf: boolean }[];
  introTurn: number;
  dayEndsAt: number | null;
  defenseEndsAt: number | null;
  accusation: { targetId: string; accuserId: string; supporterId: string | null } | null;
  verdict: Record<string, boolean>;
  nightVictim: string | null;
  savedTonight: boolean;
  firstDay: boolean;
  winner: "village" | "wolves" | null;
  note: string;
  paid: boolean;
};

export type PartyRound = SplitRound | FiveRound | DrawRound | WerewolfRound;

const DAY_MS = 5 * 60 * 1000;
const DEFENSE_MS = 30 * 1000;
const DRAW_MS = 70 * 1000;
const FIVE_MS = 5 * 1000;

export function isPartyGame(game: Room["game"]): boolean {
  return game === "split" || game === "five-second" || game === "draw" || game === "werewolf";
}

export function beginParty(room: Room, rng: () => number) {
  const playerIds = room.players.map((player) => player.id);
  if (room.game === "split") {
    const picked = pick(splitCards, room.used.split, rng);
    room.used.split = picked.used;
    const card = picked.item as SplitCard;
    room.round = {
      game: "split",
      phase: "vote",
      promptId: card.id,
      prompt: card.prompt,
      left: card.left,
      right: card.right,
      playerIds,
      votes: {},
      scored: false,
    };
    return;
  }
  if (room.game === "five-second") {
    const picked = pick(fiveCategoryPool(room), room.used["five-second"], rng);
    room.used["five-second"] = picked.used;
    room.round = {
      game: "five-second",
      phase: "perform",
      promptId: picked.item.id,
      prompt: picked.item.text,
      playerIds,
      turn: 0,
      votes: {},
      scored: false,
      endsAt: Date.now() + FIVE_MS,
    };
    return;
  }
  if (room.game === "draw") {
    const picked = pick(drawWords, room.used.draw, rng);
    room.used.draw = picked.used;
    const order = shuffle(playerIds, rng);
    room.round = {
      game: "draw",
      phase: "draw",
      promptId: picked.item.id,
      word: picked.item.text,
      playerIds,
      order,
      cursor: 0,
      strokes: [],
      misses: [],
      winnerId: null,
      scored: false,
      endsAt: Date.now() + DRAW_MS,
    };
    return;
  }
  if (room.game === "werewolf") {
    room.round = openWerewolf(playerIds);
    return;
  }
  throw new GameError("Няма такава игра.");
}

export function partySuggestCategory(room: Room, actor: Actor, raw: string): Room {
  if (actor.kind !== "player") throw new GameError("Категорията се предлага от телефон.");
  if (room.game !== "five-second" || room.round) throw new GameError("Предложенията се приемат в лобито на „Пет секунди“.");
  if (!room.players.some((player) => player.id === actor.id)) throw new GameError("Нямаш достъп до тази стая.");

  const text = raw.trim().replace(/\s+/g, " ");
  if (text.length < 3 || text.length > 50) throw new GameError("Категорията трябва да е между 3 и 50 знака.");
  if (fiveCategories.some((category) => fold(category.text) === fold(text))) {
    throw new GameError("Тази категория вече е в играта.");
  }
  if (room.fiveCategorySuggestions.some((suggestion) => fold(suggestion.text) === fold(text))) {
    throw new GameError("Тази категория вече е предложена.");
  }
  if (room.fiveCategorySuggestions.filter((suggestion) => suggestion.playerId === actor.id).length >= 3) {
    throw new GameError("Можеш да предложиш най-много 3 категории.");
  }

  room.fiveCategorySuggestions.push({
    id: crypto.randomUUID(),
    playerId: actor.id,
    text,
  });
  return room;
}

export function partyVote(room: Room, actor: Actor, targetId: string): Room | null {
  const round = room.round;
  if (!round || round.game !== "werewolf") return null;
  if (round.phase === "narrator" || round.phase === "roster" || round.phase === "script") {
    throw new GameError("Сега разказвачът води играта.");
  }
  if (actor.kind !== "player") throw new GameError("Това се избира от телефона.");
  if (!round.alive.includes(actor.id)) throw new GameError("Вече си извън селото.");
  if (!round.alive.includes(targetId)) throw new GameError("Избери жив човек.");
  if (targetId === actor.id && round.phase !== "doctor") throw new GameError("Избери друг жив човек.");

  if (round.phase === "wolves") {
    if (round.roles[actor.id] !== "werewolf") throw new GameError("Сега спят очите ти.");
    round.wolfPick[actor.id] = targetId;
    const agreed = agreedKill(round);
    if (agreed) {
      round.killId = agreed;
      round.phase = "doctor";
    }
    return room;
  }
  if (round.phase === "doctor") {
    if (round.roles[actor.id] !== "doctor") throw new GameError("Сега спят очите ти.");
    round.saveId = targetId;
    round.phase = "seer";
    return room;
  }
  if (round.phase === "seer") {
    if (round.roles[actor.id] !== "seer") throw new GameError("Сега спят очите ти.");
    const wolf = round.roles[targetId] === "werewolf" || round.roles[targetId] === "alpha";
    if (round.seerAsk) round.seerLog.pop();
    round.seerAsk = targetId;
    round.seerLog.push({ targetId, wolf });
    return room;
  }
  throw new GameError("Сега не се посочва.");
}

export function partyAnswer(room: Room, actor: Actor, raw: string): Room | null {
  const round = room.round;
  if (!round || round.game !== "draw") return null;
  if (actor.kind !== "player") throw new GameError("Догадката се пише от телефона.");
  if (round.phase !== "draw") throw new GameError("Сега не се познава.");
  const drawer = round.order[round.cursor];
  if (actor.id === drawer) throw new GameError("Ти рисуваш, не познаваш.");
  if (!round.playerIds.includes(actor.id)) throw new GameError("Влизаш от следващата рисунка.");
  const text = raw.trim().replace(/\s+/g, " ");
  if (text.length < 1 || text.length > 40) throw new GameError("Кратка догадка, до 40 знака.");
  if (fold(text) === fold(round.word)) {
    round.winnerId = actor.id;
    scoreDraw(room, round);
    round.phase = "reveal";
    return room;
  }
  round.misses.push({ playerId: actor.id, text });
  if (round.misses.length > 8) round.misses.shift();
  return room;
}

export function partySide(room: Room, actor: Actor, side: Side): Room {
  const round = room.round;
  if (!round || round.game !== "split" || round.phase !== "vote") throw new GameError("Сега не се избира страна.");
  if (actor.kind !== "player") throw new GameError("Страната се избира от телефона.");
  if (!round.playerIds.includes(actor.id)) throw new GameError("Влизаш от следващия рунд.");
  round.votes[actor.id] = side;
  if (round.playerIds.every((id) => round.votes[id])) return revealSplit(room);
  return room;
}

export function partyJudge(room: Room, actor: Actor, pass: boolean): Room {
  const round = room.round;
  if (!round || round.game !== "five-second" || round.phase !== "judge") throw new GameError("Сега не се съди.");
  if (actor.kind !== "player") throw new GameError("Съдът е от телефоните.");
  const speaker = round.playerIds[round.turn];
  if (actor.id === speaker) throw new GameError("Не съдиш собствените си три думи.");
  if (!round.playerIds.includes(actor.id)) throw new GameError("Влизаш от следващия ред.");
  round.votes[actor.id] = pass;
  const judges = round.playerIds.filter((id) => id !== speaker);
  if (judges.every((id) => round.votes[id] !== undefined)) return revealFive(room);
  return room;
}

export function partyStroke(room: Room, actor: Actor, points: Point[]): Room {
  const round = room.round;
  if (!round || round.game !== "draw" || round.phase !== "draw") throw new GameError("Сега не се рисува.");
  if (actor.kind !== "player" || actor.id !== round.order[round.cursor]) throw new GameError("Рисува друг.");
  if (round.strokes.length >= 400) throw new GameError("Листът е пълен.");
  const clean = points
    .slice(0, 80)
    .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))
    .map((point) => ({ x: clamp(point.x), y: clamp(point.y) }));
  if (clean.length < 2) throw new GameError("Линията е твърде къса.");
  round.strokes.push(clean);
  return room;
}

export function partyAccuse(room: Room, actor: Actor, targetId: string): Room {
  const round = wolf(room);
  if (round.phase !== "discuss") throw new GameError("Обвинява се денем, докато селото говори.");
  assertAlive(round, actor);
  if (!round.alive.includes(targetId) || (actor.kind === "player" && targetId === actor.id)) {
    throw new GameError("Обвини друг жив човек.");
  }
  if (actor.kind !== "player") throw new GameError("Обвинението тръгва от телефон.");
  if (round.accusation?.targetId === targetId && round.accusation.accuserId !== actor.id && !round.accusation.supporterId) {
    round.accusation.supporterId = actor.id;
    return openDefense(round, room);
  }
  if (round.accusation?.supporterId) throw new GameError("Вече има обвинение пред селото.");
  round.accusation = { targetId, accuserId: actor.id, supporterId: null };
  round.note = `${displayName(room, actor.id)} обвинява ${displayName(room, targetId)}. Трябва втори.`;
  return room;
}

export function partySupport(room: Room, actor: Actor): Room {
  const round = wolf(room);
  if (round.phase !== "discuss" || !round.accusation) throw new GameError("Няма обвинение, което да подкрепиш.");
  assertAlive(round, actor);
  if (actor.kind !== "player") throw new GameError("Подкрепата е от телефона.");
  if (round.accusation.accuserId === actor.id) throw new GameError("Някой друг трябва да подкрепи.");
  if (round.accusation.supporterId) throw new GameError("Обвинението вече има втори.");
  round.accusation.supporterId = actor.id;
  return openDefense(round, room);
}

export function partyLynch(room: Room, actor: Actor, yes: boolean): Room {
  const round = wolf(room);
  if (round.phase !== "verdict") throw new GameError("Сега не се гласува изгонване.");
  assertAlive(round, actor);
  if (actor.kind !== "player") throw new GameError("Вотът е от телефона.");
  round.verdict[actor.id] = yes;
  if (round.alive.every((id) => round.verdict[id] !== undefined)) return resolveLynch(room);
  return room;
}

export function partyNext(room: Room, rng: () => number): Room | null {
  const round = room.round;
  if (!round) return null;
  if (round.game === "five-second" && round.phase === "perform") {
    round.phase = "judge";
    round.votes = {};
    return room;
  }
  if (round.game === "five-second" && round.phase === "reveal") return advanceFive(room, rng);
  if (round.game === "draw" && round.phase === "reveal") return advanceDraw(room, rng);
  if (round.game !== "werewolf") return null;
  return advanceWolf(room);
}

export function partyForce(room: Room): Room | null {
  const round = room.round;
  if (!round) return null;
  if (round.game === "split" && round.phase === "vote") {
    if (Object.keys(round.votes).length < 1) throw new GameError("Няма още нито един избор.");
    return revealSplit(room);
  }
  if (round.game === "five-second" && round.phase === "judge") {
    if (Object.keys(round.votes).length < 1) throw new GameError("Никой още не е съдил.");
    return revealFive(room);
  }
  if (round.game === "draw" && round.phase === "draw") {
    round.winnerId = null;
    round.phase = "reveal";
    return room;
  }
  if (round.game === "werewolf" && round.phase === "verdict") {
    if (Object.keys(round.verdict).length < 1) throw new GameError("Няма още нито един глас.");
    return resolveLynch(room);
  }
  return null;
}

export function partyPrompt(round: Room["round"]): string | null {
  if (!round) return null;
  if (round.game === "split" || round.game === "five-second") return round.prompt;
  return null;
}

function advanceWolf(room: Room): Room | null {
  const round = wolf(room);
  if (round.phase === "narrator" || round.phase === "roster" || round.phase === "script") return null;
  if (round.phase === "asleep") {
    round.phase = "wolves";
    return room;
  }
  if (round.phase === "wolves") {
    const agreed = agreedKill(round);
    const picks = Object.values(round.wolfPick);
    round.killId = agreed ?? mode(picks);
    if (!round.killId && livingWolves(round).length > 0) throw new GameError("Вълците още не са посочили.");
    round.phase = "doctor";
    return room;
  }
  if (round.phase === "doctor") {
    round.phase = "seer";
    return room;
  }
  if (round.phase === "seer") return enterDawn(room);
  if (round.phase === "dawn") {
    if (round.winner) {
      round.phase = "reveal";
      return room;
    }
    if (round.firstDay) {
      round.phase = "intro";
      round.introTurn = 0;
      return room;
    }
    return openDiscuss(round, room);
  }
  if (round.phase === "intro") {
    const living = introOrder(round);
    round.introTurn += 1;
    if (round.introTurn >= living.length) {
      round.firstDay = false;
      return openDiscuss(round, room);
    }
    return room;
  }
  if (round.phase === "discuss") return startNight(room);
  if (round.phase === "defense") {
    round.phase = "verdict";
    round.verdict = {};
    return room;
  }
  if (round.phase === "verdict") return resolveLynch(room);
  return null;
}

function openWerewolf(playerIds: string[]): WerewolfRound {
  return {
    game: "werewolf",
    phase: "narrator",
    moderatorId: null,
    deck: null,
    scriptStep: 0,
    playerIds: [...playerIds],
    alive: [...playerIds],
    roles: {},
    cards: {},
    wolfPick: {},
    killId: null,
    saveId: null,
    seerAsk: null,
    seerLog: [],
    introTurn: 0,
    dayEndsAt: null,
    defenseEndsAt: null,
    accusation: null,
    verdict: {},
    nightVictim: null,
    savedTonight: false,
    firstDay: true,
    winner: null,
    note: "Кой ще бъде разказвач?",
    paid: false,
  };
}

export function chooseNarrator(room: Room, actor: Actor, targetId: string): Room {
  if (actor.kind !== "host") throw new GameError("Разказвачът се избира от домакина.");
  const round = wolf(room);
  if (round.phase !== "narrator") throw new GameError("Разказвачът вече е избран.");
  if (!round.playerIds.includes(targetId)) throw new GameError("Избери човек от стаята.");
  round.moderatorId = targetId;
  round.playerIds = round.playerIds.filter((id) => id !== targetId);
  round.alive = [...round.playerIds];
  round.deck = recommendedDeck(round.playerIds.length);
  round.phase = "roster";
  round.note = "Разпределете ролите.";
  return room;
}

export function dealVillage(room: Room, actor: Actor, deck: WolfDeck, rng: () => number): Room {
  const round = wolf(room);
  assertModerator(round, actor);
  if (round.phase !== "roster") throw new GameError("Ролите вече са раздадени.");
  const problem = deckError(deck, round.playerIds.length);
  if (problem) throw new GameError(problem);
  const bag: WolfRole[] = [];
  const push = (role: WolfRole, count: number) => {
    for (let index = 0; index < count; index += 1) bag.push(role);
  };
  push("werewolf", deck.werewolf);
  push("alpha", deck.alpha);
  push("seer", deck.seer);
  push("doctor", deck.doctor);
  push("witch", deck.witch);
  push("drunk", deck.drunk);
  push("villager", deck.villager);
  const order = shuffle(round.playerIds, rng);
  const roles: Record<string, WolfRole> = {};
  order.forEach((id, index) => {
    const role = bag[index];
    if (!role) throw new GameError("Ролите не стигат за играчите.");
    roles[id] = role;
  });
  round.roles = roles;
  round.cards = dealCharacterCards(roles, rng);
  round.deck = deck;
  round.alive = [...round.playerIds];
  round.phase = "script";
  round.scriptStep = 0;
  round.note = scriptFor(deck)[0]?.say ?? "Нощта започва.";
  return room;
}

export function moveScript(room: Room, actor: Actor, step: number): Room {
  const round = wolf(room);
  assertModerator(round, actor);
  if (round.phase !== "script") throw new GameError("Още няма раздадени роли.");
  const steps = scriptFor(round.deck);
  const next = ((step % steps.length) + steps.length) % steps.length;
  round.scriptStep = next;
  round.note = steps[next]?.say ?? round.note;
  return room;
}

export function crossPlayer(room: Room, actor: Actor, targetId: string): Room {
  const round = wolf(room);
  assertModerator(round, actor);
  if (round.phase !== "script" && round.phase !== "reveal") throw new GameError("Първо раздай ролите.");
  if (round.winner) throw new GameError("Играта вече свърши.");
  if (!round.playerIds.includes(targetId)) throw new GameError("Този човек не играе.");
  if (!round.alive.includes(targetId)) throw new GameError("Вече е извън селото.");
  round.alive = round.alive.filter((id) => id !== targetId);
  return finishIfOver(room);
}

function assertModerator(round: WerewolfRound, actor: Actor) {
  if (actor.kind !== "player" || actor.id !== round.moderatorId) throw new GameError("Само разказвачът води играта.");
}

function dealCharacterCards(roles: Record<string, WolfRole>, rng: () => number): Record<string, string> {
  const kinds: WolfRole[] = ["werewolf", "alpha", "seer", "doctor", "witch", "drunk", "villager"];
  const decks = Object.fromEntries(kinds.map((role) => [role, shuffle(cardsForRole(role).map((card) => card.id), rng)])) as Record<WolfRole, string[]>;
  const cursor: Record<WolfRole, number> = { werewolf: 0, alpha: 0, seer: 0, doctor: 0, witch: 0, drunk: 0, villager: 0 };
  const cards: Record<string, string> = {};
  for (const [id, role] of Object.entries(roles)) {
    const pile = decks[role];
    const cardId = pile[cursor[role] % pile.length];
    if (!cardId) throw new GameError("Няма карта за тази роля.");
    cards[id] = cardId;
    cursor[role] += 1;
  }
  return cards;
}

function livingWolves(round: WerewolfRound): string[] {
  return round.alive.filter((id) => round.roles[id] === "werewolf" || round.roles[id] === "alpha");
}

function agreedKill(round: WerewolfRound): string | null {
  const wolves = livingWolves(round);
  if (wolves.length === 0) return null;
  const picks = wolves.map((id) => round.wolfPick[id]).filter((id): id is string => Boolean(id));
  if (picks.length < wolves.length) return null;
  return picks.every((pick) => pick === picks[0]) ? picks[0] : null;
}

function enterDawn(room: Room): Room {
  const round = wolf(room);
  const saved = Boolean(round.killId && round.saveId && round.saveId === round.killId);
  round.savedTonight = saved;
  if (round.killId && !saved && round.alive.includes(round.killId)) {
    round.alive = round.alive.filter((id) => id !== round.killId);
    round.nightVictim = round.killId;
    round.note = `Тази нощ селото загуби ${displayName(room, round.killId)}. Картата остава тайна.`;
  } else if (saved) {
    round.nightVictim = null;
    round.note = "Някой беше спасен тази нощ. Никой не напуска селото.";
  } else {
    round.nightVictim = null;
    round.note = "Нощта мина тихо. Никой не е убит.";
  }
  round.phase = "dawn";
  return finishIfOver(room);
}

function openDiscuss(round: WerewolfRound, room: Room): Room {
  round.phase = "discuss";
  round.dayEndsAt = Date.now() + DAY_MS;
  round.accusation = null;
  round.verdict = {};
  if (!round.note) round.note = "Селото има пет минути.";
  return room;
}

function openDefense(round: WerewolfRound, room: Room): Room {
  round.phase = "defense";
  round.defenseEndsAt = Date.now() + DEFENSE_MS;
  if (round.accusation) {
    round.note = `${displayName(room, round.accusation.targetId)} има 30 секунди да се защити.`;
  }
  return room;
}

function resolveLynch(room: Room): Room {
  const round = wolf(room);
  const accused = round.accusation?.targetId;
  const yes = round.alive.filter((id) => round.verdict[id] === true).length;
  if (accused && yes * 2 > round.alive.length) {
    round.alive = round.alive.filter((id) => id !== accused);
    round.note = `${displayName(room, accused)} е изгонен. Картата му остава скрита.`;
    round.accusation = null;
    round.verdict = {};
    if (finishIfOver(room).round && wolf(room).winner) return room;
    return startNight(room);
  }
  round.note = "Няма мнозинство. Обвинението пада.";
  round.accusation = null;
  round.verdict = {};
  round.phase = "discuss";
  return room;
}

function startNight(room: Room): Room {
  const round = wolf(room);
  round.phase = "asleep";
  round.wolfPick = {};
  round.killId = null;
  round.saveId = null;
  round.seerAsk = null;
  round.nightVictim = null;
  round.savedTonight = false;
  round.accusation = null;
  round.verdict = {};
  round.dayEndsAt = null;
  round.defenseEndsAt = null;
  round.firstDay = false;
  round.note = "Затворете очи. Нощта пада отново.";
  return room;
}

function finishIfOver(room: Room): Room {
  const round = wolf(room);
  const wolves = livingWolves(round);
  const others = round.alive.filter((id) => round.roles[id] !== "werewolf" && round.roles[id] !== "alpha");
  if (wolves.length === 0) round.winner = "village";
  else if (wolves.length >= others.length) round.winner = "wolves";
  if (!round.winner) return room;
  round.phase = "reveal";
  if (!round.paid) {
    for (const id of round.playerIds) {
      const wolfSide = round.roles[id] === "werewolf" || round.roles[id] === "alpha";
      const won = (round.winner === "wolves" && wolfSide) || (round.winner === "village" && !wolfSide);
      if (won) room.scores[id] = (room.scores[id] ?? 0) + 2;
    }
    round.paid = true;
  }
  return room;
}

function revealSplit(room: Room): Room {
  const round = room.round;
  if (!round || round.game !== "split") return room;
  if (!round.scored) {
    const left = round.playerIds.filter((id) => round.votes[id] === "left").length;
    const right = round.playerIds.filter((id) => round.votes[id] === "right").length;
    if (left !== right) {
      const winning = left > right ? "left" : "right";
      for (const id of round.playerIds) {
        if (round.votes[id] === winning) room.scores[id] = (room.scores[id] ?? 0) + 1;
      }
    }
    round.scored = true;
  }
  round.phase = "reveal";
  return room;
}

function revealFive(room: Room): Room {
  const round = room.round;
  if (!round || round.game !== "five-second") return room;
  if (!round.scored) {
    const speaker = round.playerIds[round.turn];
    const ballots = Object.entries(round.votes).filter(([id]) => id !== speaker);
    const yes = ballots.filter(([, pass]) => pass).length;
    const no = ballots.length - yes;
    if (speaker && yes > no) room.scores[speaker] = (room.scores[speaker] ?? 0) + 1;
    round.scored = true;
  }
  round.phase = "reveal";
  return room;
}

function advanceFive(room: Room, rng: () => number): Room {
  const round = room.round;
  if (!round || round.game !== "five-second") return room;
  const nextTurn = round.turn + 1;
  if (nextTurn >= round.playerIds.length) {
    room.round = null;
    beginParty(room, rng);
    return room;
  }
  const picked = pick(fiveCategoryPool(room), room.used["five-second"], rng);
  room.used["five-second"] = picked.used;
  round.turn = nextTurn;
  round.promptId = picked.item.id;
  round.prompt = picked.item.text;
  round.votes = {};
  round.scored = false;
  round.phase = "perform";
  round.endsAt = Date.now() + FIVE_MS;
  return room;
}

function fiveCategoryPool(room: Room): Prompt[] {
  return [
    ...fiveCategories,
    ...room.fiveCategorySuggestions
      .map((suggestion) => ({ id: `custom-${suggestion.id}`, text: suggestion.text })),
  ];
}

function advanceDraw(room: Room, rng: () => number): Room {
  const round = room.round;
  if (!round || round.game !== "draw") return room;
  let cursor = round.cursor + 1;
  let order = round.order;
  if (cursor >= order.length) {
    order = shuffle(round.playerIds, rng);
    cursor = 0;
  }
  const picked = pick(drawWords, room.used.draw, rng);
  room.used.draw = picked.used;
  round.order = order;
  round.cursor = cursor;
  round.promptId = picked.item.id;
  round.word = picked.item.text;
  round.strokes = [];
  round.misses = [];
  round.winnerId = null;
  round.scored = false;
  round.phase = "draw";
  round.endsAt = Date.now() + DRAW_MS;
  return room;
}

function scoreDraw(room: Room, round: DrawRound) {
  if (round.scored) return;
  const drawer = round.order[round.cursor];
  if (drawer) room.scores[drawer] = (room.scores[drawer] ?? 0) + 1;
  if (round.winnerId) room.scores[round.winnerId] = (room.scores[round.winnerId] ?? 0) + 1;
  round.scored = true;
}

function wolf(room: Room): WerewolfRound {
  const round = room.round;
  if (!round || round.game !== "werewolf") throw new GameError("Сега не е нощ за върколаци.");
  return round;
}

function assertAlive(round: WerewolfRound, actor: Actor) {
  if (actor.kind !== "player" || !round.alive.includes(actor.id)) throw new GameError("Само живите селяни говорят сега.");
}

function introOrder(round: WerewolfRound): string[] {
  return round.playerIds.filter((id) => round.alive.includes(id));
}

function fold(value: string): string {
  return value
    .toLocaleLowerCase("bg")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function mode(values: string[]): string | null {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  let best: string | null = null;
  let bestCount = 0;
  for (const [value, count] of counts) {
    if (count > bestCount) {
      best = value;
      bestCount = count;
    }
  }
  return best;
}

function pick<T extends { id: string }>(items: T[], used: string[], rng: () => number): { item: T; used: string[] } {
  let pool = items.filter((item) => !used.includes(item.id));
  let nextUsed = used;
  if (pool.length === 0) {
    pool = items;
    nextUsed = [];
  }
  const item = pool[Math.floor(rng() * pool.length)];
  if (!item) throw new GameError("Няма готови карти.");
  return { item, used: [...nextUsed, item.id] };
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

export function botScribble(): Point[][] {
  return [
    [
      { x: 0.2, y: 0.7 },
      { x: 0.35, y: 0.4 },
      { x: 0.5, y: 0.25 },
      { x: 0.65, y: 0.4 },
      { x: 0.8, y: 0.7 },
    ],
    [
      { x: 0.28, y: 0.7 },
      { x: 0.28, y: 0.48 },
      { x: 0.48, y: 0.48 },
      { x: 0.48, y: 0.7 },
    ],
  ];
}

export function botMiss(rng: () => number, word: string): string {
  const pool = wrongGuesses.filter((guess) => fold(guess) !== fold(word));
  return pool[Math.floor(rng() * pool.length)] ?? "нещо";
}

export { introOrder };
