import { gameInfo } from "@/lib/games";
import { wolfCard } from "@/lib/wolf-cards";
import { cueOf } from "@/server/cue";
import type { RoomPeek, RoomView } from "@/lib/types";
import {
  displayName,
  GameError,
  impostorCaught,
  impostorLimit,
  PLAYER_CAP,
  voteCounts,
  type Room,
  type WerewolfRound,
} from "@/server/engine";
import type { WolfRoleName } from "@/lib/types";

export function project(room: Room, token: string, activePlayerIds: ReadonlySet<string> = new Set()): RoomView {
  const isHost = token === room.hostToken;
  const you = room.players.find((player) => player.token === token) ?? null;
  if (!isHost && !you) {
    throw new GameError("Нямаш достъп до тази стая.", 401);
  }

  const round = room.round;
  const game = room.game;
  const info = gameInfo(game);
  const phase = round?.phase ?? "lobby";
  const inRound = Boolean(you && round?.playerIds.includes(you.id));
  const sittingOut = Boolean(you && round && !inRound);

  const players = room.players.map((player) => ({
    id: player.id,
    name: player.name,
    avatar: player.avatar ?? null,
    score: room.scores[player.id] ?? 0,
    isBot: player.isBot,
    ready: isReady(room, player.id),
    you: player.id === you?.id,
    out: Boolean(round?.game === "werewolf" && round.playerIds.includes(player.id) && !round.alive.includes(player.id)),
    active: player.isBot || activePlayerIds.has(player.id),
  }));

  const view: RoomView = {
    revision: room.revision ?? 0,
    code: room.code,
    role: isHost ? "host" : "player",
    you: you ? { id: you.id, name: you.name } : null,
    game,
    gameName: info?.name ?? "Избери игра",
    players,
    phase,
    sittingOut,
    prompt: promptOf(round),
    category: null,
    counts: countsOf(round),
    speaker: null,
    answer: null,
    reveal: null,
    secret: null,
    ballot: null,
    draft: null,
    deadline: deadlineOf(round),
    choice: null,
    judge: null,
    sketch: null,
    wolf: round?.game === "werewolf" ? wolfBoard(room, round, you?.id ?? null, isHost) : null,
    impostorSetup:
      game === "impostor"
        ? {
            count: Math.min(room.impostorCount || 1, impostorLimit(room.players.length)),
            max: impostorLimit(room.players.length),
          }
        : null,
    controls: controlsOf(room),
    rule: ruleOf(room),
    beat: beatOf(room),
    cue: cueOf(room, you?.id ?? null, isHost),
  };

  if (round?.game === "five-second") {
    const speakerId = round.playerIds[round.turn];
    view.speaker = {
      name: speakerId ? displayName(room, speakerId) : "",
      index: round.turn + 1,
      total: round.playerIds.length,
      clue: null,
      yours: speakerId === you?.id,
    };
  }

  if (round?.game === "impostor" && round.phase === "clues") {
    const speakerId = round.playerIds[round.turn];
    view.speaker = {
      name: speakerId ? displayName(room, speakerId) : "",
      index: round.turn + 1,
      total: round.playerIds.length,
      clue: round.clue?.text ?? null,
      yours: speakerId === you?.id,
    };
  }

  if (round?.game === "guess-who" && (round.phase === "guess" || round.phase === "reveal")) {
    const authorId = round.order[round.cursor];
    const text = authorId ? round.answers[authorId] : "";
    if (text) {
      view.answer = {
        text,
        index: round.cursor + 1,
        total: round.order.length,
        yours: authorId === you?.id,
      };
    }
  }

  if (round?.phase === "reveal") view.reveal = revealOf(room, round);

  if (you && round?.game === "impostor" && round.phase !== "reveal" && inRound) {
    const impostor = round.impostorIds.includes(you.id);
    view.secret = {
      isImpostor: impostor,
      word: impostor ? null : round.word,
      category: impostor ? round.category : "",
    };
  }

  if (you && inRound && round) {
    if (round.game === "most-likely" && round.phase === "vote") {
      view.ballot = {
        options: round.playerIds.map((id) => ({ id, name: displayName(room, id) })),
        selectedId: round.votes[you.id] ?? null,
      };
    }
    if (round.game === "impostor" && round.phase === "vote") {
      view.ballot = {
        options: round.playerIds
          .filter((id) => id !== you.id)
          .map((id) => ({ id, name: displayName(room, id) })),
        selectedId: round.votes[you.id] ?? null,
      };
    }
    if (round.game === "guess-who" && round.phase === "guess" && round.order[round.cursor] !== you.id) {
      view.ballot = {
        options: round.playerIds
          .filter((id) => id !== you.id)
          .map((id) => ({ id, name: displayName(room, id) })),
        selectedId: round.guesses[you.id] ?? null,
      };
    }
    if (round.game === "guess-who" && round.phase === "write") {
      view.draft = { text: round.answers[you.id] ?? null };
    }
  }

  if (round?.game === "split") {
    view.choice = {
      left: round.left,
      right: round.right,
      picked: you && inRound ? (round.votes[you.id] ?? null) : null,
    };
  }

  if (round?.game === "five-second" && you && inRound) {
    view.judge = {
      picked: round.phase === "judge" ? (round.votes[you.id] ?? null) : null,
      youPerform: round.playerIds[round.turn] === you.id,
    };
  }

  if (round?.game === "draw") {
    const drawerId = round.order[round.cursor] ?? "";
    view.sketch = {
      youDraw: drawerId === you?.id,
      word: drawerId === you?.id || round.phase === "reveal" ? round.word : null,
      drawerName: displayName(room, drawerId),
      strokes: round.strokes,
      misses: round.misses.map((miss) => ({ name: displayName(room, miss.playerId), text: miss.text })),
    };
  }

  if (you && round?.game === "werewolf" && round.alive.includes(you.id)) {
    const role = round.roles[you.id];
    if (round.phase === "wolves" && role === "werewolf") {
      view.ballot = {
        options: others(room, round.alive, you.id),
        selectedId: round.wolfPick[you.id] ?? null,
      };
    }
    if (round.phase === "doctor" && role === "doctor") {
      view.ballot = {
        options: round.alive.map((id) => ({ id, name: displayName(room, id) })),
        selectedId: round.saveId,
      };
    }
    if (round.phase === "seer" && role === "seer") {
      view.ballot = {
        options: others(room, round.alive, you.id),
        selectedId: round.seerAsk,
      };
    }
  }

  return view;
}

export function peek(room: Room): RoomPeek {
  return {
    kind: "peek",
    code: room.code,
    game: room.game,
    gameName: gameInfo(room.game)?.name ?? "Още няма избрана игра",
    playerCount: room.players.length,
    playing: Boolean(room.round),
  };
}

function promptOf(round: Room["round"]): string | null {
  if (!round) return null;
  if (round.game === "most-likely" || round.game === "guess-who" || round.game === "split" || round.game === "five-second") {
    return round.prompt;
  }
  return null;
}

function deadlineOf(round: Room["round"]): number | null {
  if (!round) return null;
  if (round.game === "five-second" && round.phase === "perform") return round.endsAt;
  if (round.game === "draw" && round.phase === "draw") return round.endsAt;
  if (round.game === "werewolf" && round.phase === "discuss") return round.dayEndsAt;
  if (round.game === "werewolf" && round.phase === "defense") return round.defenseEndsAt;
  if (round.game === "impostor" && round.phase === "discuss") return round.discussEndsAt;
  return null;
}

function others(room: Room, ids: string[], self: string) {
  return ids.filter((id) => id !== self).map((id) => ({ id, name: displayName(room, id) }));
}

const ROLE_LABEL: Record<WolfRoleName, string> = {
  werewolf: "Върколак",
  seer: "Гадател",
  doctor: "Лечител",
  villager: "Селянин",
};

function wolfBoard(room: Room, round: WerewolfRound, youId: string | null, isHost: boolean): RoomView["wolf"] {
  const role = youId ? round.roles[youId] : undefined;
  const showRole = Boolean(role) && !isHost;
  const allies =
    showRole && role === "werewolf"
      ? round.playerIds.filter((id) => round.roles[id] === "werewolf" && id !== youId).map((id) => displayName(room, id))
      : [];
  const notes =
    showRole && role === "seer"
      ? round.seerLog.map((entry) => ({ name: displayName(room, entry.targetId), wolf: entry.wolf }))
      : [];
  const asked = round.seerAsk ? round.seerLog.find((entry) => entry.targetId === round.seerAsk) : undefined;
  const accusation = round.accusation;
  return {
    step: stepLabel(round),
    script: round.note,
    detail: wolfDetail(room, round),
    yourRole: showRole && role ? role : null,
    yourCard: showRole && youId ? publicCard(round.cards[youId]) : null,
    youAlive: youId ? round.alive.includes(youId) : false,
    allies,
    notes,
    mark: showRole && role === "seer" && asked ? { name: displayName(room, asked.targetId), wolf: asked.wolf } : null,
    accusedName: accusation ? displayName(room, accusation.targetId) : null,
    accuserName: accusation ? displayName(room, accusation.accuserId) : null,
    supporterName: accusation?.supporterId ? displayName(room, accusation.supporterId) : null,
    victimName: round.nightVictim ? displayName(room, round.nightVictim) : null,
    saved: round.savedTonight,
    canAccuse: Boolean(youId && round.phase === "discuss" && round.alive.includes(youId) && !accusation?.supporterId),
    canSupport: Boolean(
      youId &&
        round.phase === "discuss" &&
        accusation &&
        !accusation.supporterId &&
        accusation.accuserId !== youId &&
        round.alive.includes(youId),
    ),
    lynch: round.phase === "verdict" && youId ? (round.verdict[youId] ?? null) : null,
    winner: round.winner,
    roster:
      round.phase === "reveal"
        ? round.playerIds.map((id) => ({
            name: displayName(room, id),
            role: ROLE_LABEL[round.roles[id]],
            alive: round.alive.includes(id),
            cardId: round.cards[id] ?? "",
            character: wolfCard(round.cards[id])?.name ?? "",
          }))
        : null,
  };
}

function publicCard(id: string | undefined): NonNullable<NonNullable<RoomView["wolf"]>["yourCard"]> | null {
  const card = wolfCard(id);
  if (!card) return null;
  return { id: card.id, name: card.name, title: card.title, role: card.role, line: card.line };
}

function stepLabel(round: WerewolfRound): string {
  const labels: Record<WerewolfRound["phase"], string> = {
    asleep: "Нощ",
    wolves: "Върколаците",
    doctor: "Лечителят",
    seer: "Гадателят",
    dawn: "Зора",
    intro: "Представяне",
    discuss: "Ден",
    defense: "Защита",
    verdict: "Вот",
    reveal: "Край",
  };
  return labels[round.phase];
}

function wolfDetail(room: Room, round: WerewolfRound): string {
  if (round.phase === "intro") {
    const living = round.playerIds.filter((id) => round.alive.includes(id));
    const id = living[round.introTurn];
    return id ? `${displayName(room, id)} се представя. Измислена работа, истинско име.` : "Селото се събира.";
  }
  if (round.phase === "discuss" && round.accusation && !round.accusation.supporterId) {
    return "Обвинението чака втори човек.";
  }
  if (round.phase === "verdict" && round.accusation) {
    return `Да се изгони ${displayName(room, round.accusation.targetId)}? Трябва повече от половината живи.`;
  }
  if (round.phase === "reveal" && round.winner === "village") return "Селото победи. Всички върколаци са разкрити.";
  if (round.phase === "reveal") return "Върколаците са колкото останалите. Селото падна.";
  return "";
}

function countsOf(round: Room["round"]): { done: number; total: number } {
  if (!round) return { done: 0, total: 0 };
  if (round.game === "most-likely" && round.phase === "vote") {
    return { done: Object.keys(round.votes).length, total: round.playerIds.length };
  }
  if (round.game === "impostor" && round.phase === "roles") {
    return { done: round.ready?.length ?? 0, total: round.playerIds.length };
  }
  if (round.game === "impostor" && round.phase === "vote") {
    return { done: Object.keys(round.votes).length, total: round.playerIds.length };
  }
  if (round.game === "guess-who" && round.phase === "write") {
    return { done: Object.keys(round.answers).length, total: round.playerIds.length };
  }
  if (round.game === "guess-who" && round.phase === "guess") {
    const author = round.order[round.cursor];
    const total = round.playerIds.filter((id) => id !== author).length;
    return { done: Object.keys(round.guesses).length, total };
  }
  if (round.game === "split" && round.phase === "vote") {
    return { done: Object.keys(round.votes).length, total: round.playerIds.length };
  }
  if (round.game === "five-second" && round.phase === "judge") {
    return { done: Object.keys(round.votes).length, total: Math.max(0, round.playerIds.length - 1) };
  }
  if (round.game === "werewolf" && round.phase === "wolves") {
    const wolves = round.alive.filter((id) => round.roles[id] === "werewolf");
    return { done: wolves.filter((id) => round.wolfPick[id]).length, total: wolves.length };
  }
  if (round.game === "werewolf" && round.phase === "verdict") {
    return { done: Object.keys(round.verdict).length, total: round.alive.length };
  }
  return { done: 0, total: 0 };
}

function isReady(room: Room, playerId: string): boolean {
  const round = room.round;
  if (!round || !round.playerIds.includes(playerId)) return false;
  if (round.game === "most-likely" && round.phase === "vote") return Boolean(round.votes[playerId]);
  if (round.game === "impostor" && round.phase === "roles") return (round.ready ?? []).includes(playerId);
  if (round.game === "impostor" && round.phase === "vote") return Boolean(round.votes[playerId]);
  if (round.game === "guess-who" && round.phase === "write") return Boolean(round.answers[playerId]);
  if (round.game === "guess-who" && round.phase === "guess") {
    if (round.order[round.cursor] === playerId) return true;
    return Boolean(round.guesses[playerId]);
  }
  if (round.game === "split" && round.phase === "vote") return Boolean(round.votes[playerId]);
  if (round.game === "five-second" && round.phase === "judge") {
    if (round.playerIds[round.turn] === playerId) return true;
    return round.votes[playerId] !== undefined;
  }
  if (round.game === "five-second" && round.phase === "perform") return round.playerIds[round.turn] === playerId;
  if (round.game === "draw" && round.phase === "draw") return round.order[round.cursor] === playerId && round.strokes.length > 0;
  if (round.game === "werewolf") {
    if (!round.alive.includes(playerId)) return false;
    const role = round.roles[playerId];
    if (round.phase === "wolves" && role === "werewolf") return Boolean(round.wolfPick[playerId]);
    if (round.phase === "doctor" && role === "doctor") return Boolean(round.saveId);
    if (round.phase === "seer" && role === "seer") return Boolean(round.seerAsk);
    if (round.phase === "verdict") return round.verdict[playerId] !== undefined;
    return round.phase === "discuss" || round.phase === "defense" || round.phase === "intro" || round.phase === "dawn" || round.phase === "reveal";
  }
  return true;
}

function controlsOf(room: Room): RoomView["controls"] {
  const round = room.round;
  const info = gameInfo(room.game);
  const min = info?.min ?? 2;
  const short = room.players.length < min;
  let nextLabel = "Напред";
  if (round?.phase === "reveal" && round.game === "most-likely") nextLabel = "Още един";
  if (round?.phase === "reveal" && round.game === "impostor") nextLabel = "Нова игра";
  if (round?.phase === "reveal" && round.game === "guess-who") {
    nextLabel = round.cursor < round.order.length - 1 ? "Следващият отговор" : "Нов въпрос";
  }
  if (round?.game === "split" && round.phase === "reveal") nextLabel = "Още една дилема";
  if (round?.game === "five-second" && round.phase === "perform") nextLabel = "Към съда";
  if (round?.game === "five-second" && round.phase === "reveal") nextLabel = "Следващият";
  if (round?.game === "draw" && round.phase === "reveal") nextLabel = "Следващата дума";
  if (round?.game === "werewolf") {
    const labels: Partial<Record<WerewolfRound["phase"], string>> = {
      asleep: "Събуди върколаците",
      wolves: "Лечителят",
      doctor: "Гадателят",
      seer: "Зора",
      dawn: round.winner ? "Край" : round.firstDay ? "Представяне" : "Към деня",
      intro: "Следващият",
      discuss: "Пада нощ",
      defense: "Към гласуването",
      verdict: "Преброй",
      reveal: "Нова нощ",
    };
    nextLabel = labels[round.phase] ?? nextLabel;
  }

  const wolfNight =
    round?.game === "werewolf" &&
    round.phase !== "reveal" &&
    round.phase !== "discuss" &&
    round.phase !== "verdict";

  const canForce =
    (round?.game === "most-likely" && round.phase === "vote") ||
    (round?.game === "impostor" && round.phase === "vote") ||
    (round?.game === "guess-who" && (round.phase === "write" || round.phase === "guess")) ||
    (round?.game === "split" && round.phase === "vote") ||
    (round?.game === "five-second" && round.phase === "judge") ||
    (round?.game === "draw" && round.phase === "draw") ||
    (round?.game === "werewolf" && round.phase === "verdict");

  return {
    start: !round && Boolean(room.game) && !short,
    startHint: !round && !room.game ? "Избери игра." : !round && short ? `Трябват поне ${min} души.` : null,
    next: Boolean(
      (round?.phase === "reveal" && (round.game !== "impostor" || room.players.length >= 3)) ||
        (round?.game === "five-second" && round.phase === "perform") ||
        wolfNight ||
        (round?.game === "werewolf" && (round.phase === "discuss" || round.phase === "verdict")),
    ),
    nextLabel,
    reveal: Boolean(canForce) && round?.game !== "impostor",
    lobby: Boolean(round),
    pick: !round,
    bots: !round && room.game !== "impostor" && room.players.length < PLAYER_CAP,
    clearBots: !round && room.game !== "impostor" && room.players.some((player) => player.isBot),
    talk: round?.game === "impostor" && round.phase === "bridge",
    again: round?.game === "impostor" && round.phase === "discuss",
    callVote:
      round?.game === "impostor" &&
      (round.phase === "roles" || round.phase === "clues" || round.phase === "bridge" || round.phase === "discuss"),
    end: round?.game === "impostor",
  };
}

function ruleOf(room: Room): string {
  const round = room.round;
  if (!round) return "Пусни екрана на телевизора. Другите влизат от телефона.";
  if (round.game === "most-likely" && round.phase === "vote") {
    return "Гласувайте тайно от телефона. После виждаме за кого е дошло.";
  }
  if (round.game === "most-likely") return "Който събере най-много гласове, взима точка.";
  if (round.game === "impostor" && round.phase === "roles") {
    return "Погледни телефона. Не го показвай.";
  }
  if (round.game === "impostor" && round.phase === "clues") {
    return "По една дума, без обяснение. Импосторът се преструва.";
  }
  if (round.game === "impostor" && round.phase === "bridge") {
    return "Редът свърши. Натиснете „Време за разговор“, когато сте готови.";
  }
  if (round.game === "impostor" && round.phase === "discuss") {
    return "Говорете без часовник. Спрете разговора, когато решите.";
  }
  if (round.game === "impostor" && round.phase === "vote") return "Кой се издаде? Гласът е таен и се дава веднъж.";
  if (round.game === "impostor") return "Ако го хванете, точка за точния глас. Ако се измъкне — две за него.";
  if (round.game === "guess-who" && round.phase === "write") return "Напишете кратък отговор. Краткият е по-смешен.";
  if (round.game === "guess-who" && round.phase === "guess") return "Кой го е написал?";
  if (round.game === "guess-who") return "Позналият взима точка. Авторът взима точка за всеки, който сбърка.";
  if (round.game === "split" && round.phase === "vote") return "Изберете страна от телефона. Мнозинството взима точка.";
  if (round.game === "split") return "Равенството не дава точки.";
  if (round.game === "five-second" && round.phase === "perform") return "Кажи три неща на глас, преди да свършат петте секунди.";
  if (round.game === "five-second" && round.phase === "judge") return "Мина ли? „Да“ трябва да са повече от „не“.";
  if (round.game === "five-second") return "Миналите взимат точка.";
  if (round.game === "draw" && round.phase === "draw") return "Рисувай без букви. Другите пишат догадката на телефона.";
  if (round.game === "draw") return "Позналият и рисувачът взимат по точка.";
  if (round.game === "werewolf") return round.note || "Екранът води нощта. Картите остават на телефоните.";
  return "Гледай екрана.";
}

function beatOf(room: Room): string {
  const round = room.round;
  if (!round) return "lobby";
  if (round.game === "impostor") return `impostor:${round.phase}:${round.wordId}:${round.turn}`;
  if (round.game === "guess-who") return `guess:${round.phase}:${round.promptId}:${round.cursor}`;
  if (round.game === "split") return `split:${round.phase}:${round.promptId}`;
  if (round.game === "five-second") return `five:${round.phase}:${round.promptId}:${round.turn}`;
  if (round.game === "draw") return `draw:${round.phase}:${round.promptId}:${round.cursor}`;
  if (round.game === "most-likely") return `most:${round.phase}:${round.promptId}`;
  return `wolf:${round.phase}:${round.introTurn}:${round.accusation?.targetId ?? ""}:${round.nightVictim ?? ""}:${round.winner ?? ""}`;
}

function revealOf(room: Room, round: NonNullable<Room["round"]>): RoomView["reveal"] {
  if (round.game === "most-likely") {
    const tally = voteCounts(round.votes, round.playerIds);
    const ranking = round.playerIds
      .map((id) => ({ id, name: displayName(room, id), votes: tally[id] ?? 0 }))
      .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, "bg"));
    const top = ranking[0]?.votes ?? 0;
    const leaders = ranking.filter((row) => row.votes === top && top > 0);
    const headline = leaders.length === 0 ? "Никой" : leaders.length === 1 ? leaders[0].name : "Равенство";
    const detail =
      leaders.length > 1
        ? `${leaders.map((row) => row.name).join(" и ")} · ${votesLabel(top)}`
        : votesLabel(top);
    return { type: "most-likely", headline, detail, ranking };
  }

  if (round.game === "impostor") {
    return {
      type: "impostor",
      word: round.word,
      impostorNames: round.impostorNames,
      caught: impostorCaught(round),
    };
  }

  if (round.game === "split") {
    const leftNames = round.playerIds.filter((id) => round.votes[id] === "left").map((id) => displayName(room, id));
    const rightNames = round.playerIds.filter((id) => round.votes[id] === "right").map((id) => displayName(room, id));
    return {
      type: "split",
      left: round.left,
      right: round.right,
      leftNames,
      rightNames,
      tie: leftNames.length === rightNames.length,
    };
  }

  if (round.game === "five-second") {
    const speaker = round.playerIds[round.turn] ?? "";
    const ballots = Object.entries(round.votes).filter(([id]) => id !== speaker);
    const yes = ballots.filter(([, pass]) => pass).length;
    return {
      type: "five",
      name: displayName(room, speaker),
      category: round.prompt,
      passed: yes > ballots.length - yes,
      yes,
      no: ballots.length - yes,
    };
  }

  if (round.game === "draw") {
    const drawer = round.order[round.cursor] ?? "";
    return {
      type: "draw",
      word: round.word,
      drawerName: displayName(room, drawer),
      guesserName: round.winnerId ? displayName(room, round.winnerId) : null,
    };
  }

  if (round.game === "werewolf") {
    return {
      type: "werewolf",
      winner: round.winner ?? "village",
      headline: round.winner === "wolves" ? "Върколаците" : "Селото",
      detail: round.note,
    };
  }

  const authorId = round.order[round.cursor] ?? "";
  const correct: string[] = [];
  const wrong: string[] = [];
  for (const [voter, target] of Object.entries(round.guesses)) {
    const name = displayName(room, voter);
    if (target === authorId) correct.push(name);
    else wrong.push(name);
  }
  return {
    type: "guess",
    text: round.answers[authorId] ?? "",
    authorName: displayName(room, authorId),
    correct,
    wrong,
  };
}

function votesLabel(count: number): string {
  if (count === 1) return "1 глас";
  return `${count} гласа`;
}

