import type { GameId } from "@/lib/games";

export type Phase =
  | "lobby"
  | "roles"
  | "clues"
  | "bridge"
  | "vote"
  | "write"
  | "guess"
  | "reveal"
  | "perform"
  | "judge"
  | "draw"
  | "asleep"
  | "wolves"
  | "doctor"
  | "seer"
  | "dawn"
  | "intro"
  | "discuss"
  | "defense"
  | "verdict";

export type PlayerChip = {
  id: string;
  name: string;
  avatar: string | null;
  score: number;
  isBot: boolean;
  ready: boolean;
  you: boolean;
  out: boolean;
  active: boolean;
};

export type Stroke = { x: number; y: number }[];

export type WolfRoleName = "werewolf" | "seer" | "doctor" | "villager";

export type WolfBoard = {
  step: string;
  script: string;
  detail: string;
  yourRole: WolfRoleName | null;
  yourCard: { id: string; name: string; title: string; role: WolfRoleName; line: string } | null;
  youAlive: boolean;
  allies: string[];
  notes: { name: string; wolf: boolean }[];
  mark: { name: string; wolf: boolean } | null;
  accusedName: string | null;
  accuserName: string | null;
  supporterName: string | null;
  victimName: string | null;
  saved: boolean;
  canAccuse: boolean;
  canSupport: boolean;
  lynch: boolean | null;
  winner: "village" | "wolves" | null;
  roster: { name: string; role: string; alive: boolean; cardId: string; character: string }[] | null;
};

export type Reveal =
  | {
      type: "most-likely";
      headline: string;
      detail: string;
      ranking: { id: string; name: string; votes: number }[];
    }
  | {
      type: "impostor";
      word: string;
      impostorNames: string[];
      caught: boolean;
    }
  | {
      type: "guess";
      text: string;
      authorName: string;
      correct: string[];
      wrong: string[];
    }
  | {
      type: "split";
      left: string;
      right: string;
      leftNames: string[];
      rightNames: string[];
      tie: boolean;
    }
  | {
      type: "five";
      name: string;
      category: string;
      passed: boolean;
      yes: number;
      no: number;
    }
  | {
      type: "draw";
      word: string;
      drawerName: string;
      guesserName: string | null;
    }
  | {
      type: "werewolf";
      winner: "village" | "wolves";
      headline: string;
      detail: string;
    };

export type RoomView = {
  revision: number;
  code: string;
  role: "host" | "player";
  you: { id: string; name: string } | null;
  game: GameId | null;
  gameName: string;
  players: PlayerChip[];
  phase: Phase;
  sittingOut: boolean;
  prompt: string | null;
  category: string | null;
  counts: { done: number; total: number };
  speaker: {
    name: string;
    index: number;
    total: number;
    clue: string | null;
    yours: boolean;
  } | null;
  answer: { text: string; index: number; total: number; yours: boolean } | null;
  reveal: Reveal | null;
  secret: { isImpostor: boolean; word: string | null; category: string } | null;
  ballot: { options: { id: string; name: string }[]; selectedId: string | null } | null;
  draft: { text: string | null } | null;
  deadline: number | null;
  choice: { left: string; right: string; picked: "left" | "right" | null } | null;
  judge: { picked: boolean | null; youPerform: boolean } | null;
  sketch: {
    youDraw: boolean;
    word: string | null;
    drawerName: string;
    strokes: Stroke[];
    misses: { name: string; text: string }[];
  } | null;
  wolf: WolfBoard | null;
  impostorSetup: { count: number; max: number } | null;
  controls: {
    start: boolean;
    startHint: string | null;
    next: boolean;
    nextLabel: string;
    reveal: boolean;
    lobby: boolean;
    pick: boolean;
    bots: boolean;
    clearBots: boolean;
    talk: boolean;
    again: boolean;
    callVote: boolean;
    end: boolean;
  };
  rule: string;
  beat: string;
  cue: {
    kicker: string;
    title: string;
    room: string;
    you: string | null;
  };
};

export type RoomPeek = {
  kind: "peek";
  code: string;
  game: GameId | null;
  gameName: string;
  playerCount: number;
  playing: boolean;
};
