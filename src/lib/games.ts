export const GAME_IDS = ["most-likely", "impostor", "guess-who", "split", "five-second", "draw", "werewolf"] as const;

export type GameId = (typeof GAME_IDS)[number];

export type GamePlace = "table" | "screen";

export type GameInfo = {
  id: GameId;
  name: string;
  min: number;
  eyebrow: string;
  blurb: string;
  place: GamePlace;
};

export const GAMES: GameInfo[] = [
  {
    id: "most-likely",
    name: "Най-вероятно",
    min: 2,
    eyebrow: "Гласуване",
    blurb: "Тайно посочвате кой от вас пасва на изречението.",
    place: "table",
  },
  {
    id: "impostor",
    name: "Импосторът",
    min: 3,
    eyebrow: "Блъф",
    blurb: "Един няма думата и трябва да звучи като останалите.",
    place: "table",
  },
  {
    id: "guess-who",
    name: "Кой го каза?",
    min: 3,
    eyebrow: "Познай",
    blurb: "Пишете отговор, после познавате автора без името.",
    place: "table",
  },
  {
    id: "split",
    name: "Разцепи стаята",
    min: 2,
    eyebrow: "Дилема",
    blurb: "Два избора. После се вижда накъде се е наклонила стаята.",
    place: "table",
  },
  {
    id: "five-second",
    name: "Пет секунди",
    min: 3,
    eyebrow: "На глас",
    blurb: "Часовникът и категорията са на големия екран.",
    place: "screen",
  },
  {
    id: "draw",
    name: "Рисувай и познай",
    min: 2,
    eyebrow: "Рисунка",
    blurb: "Един рисува на телефона. Другите гледат една и съща картина.",
    place: "screen",
  },
  {
    id: "werewolf",
    name: "Върколак",
    min: 6,
    eyebrow: "Село",
    blurb: "Всеки получава своя карта с име и картина. Играе се от телефоните.",
    place: "table",
  },
];

export function gamesIn(place: GamePlace): GameInfo[] {
  return GAMES.filter((game) => game.place === place);
}

export function gameInfo(id: GameId | null): GameInfo | null {
  return GAMES.find((game) => game.id === id) ?? null;
}

export function isGameId(value: unknown): value is GameId {
  return typeof value === "string" && GAME_IDS.includes(value as GameId);
}
