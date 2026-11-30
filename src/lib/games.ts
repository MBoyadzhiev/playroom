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
    blurb: "Кой от компанията най-вероятно би...? Гласувайте тайно и разберете какво мислят останалите.",
    place: "table",
  },
  {
    id: "impostor",
    name: "Импосторът",
    min: 3,
    eyebrow: "Блъф",
    blurb: "Почти всички знаят тайната дума. Един, двама или трима не я знаят. Открийте кой блъфира, преди да е станало твърде късно.",
    place: "table",
  },
  {
    id: "guess-who",
    name: "Кой го каза?",
    min: 3,
    eyebrow: "Познай",
    blurb: "Всеки споделя отговор анонимно. После опитайте да познаете кой стои зад него.",
    place: "table",
  },
  {
    id: "split",
    name: "Разцепи стаята",
    min: 2,
    eyebrow: "Дилема",
    blurb: "Два избора, една компания. Всеки гласува, а после виждате на коя страна е мнозинството.",
    place: "table",
  },
  {
    id: "five-second",
    name: "Пет секунди",
    min: 3,
    eyebrow: "На глас",
    blurb: "Имаш само пет секунди! Назови три неща от зададената категория, преди времето да изтече.",
    place: "screen",
  },
  {
    id: "draw",
    name: "Рисувай и познай",
    min: 2,
    eyebrow: "Рисунка",
    blurb: "Един рисува, останалите гадаят. Колкото по-странна е рисунката, толкова по-забавно става.",
    place: "screen",
  },
  {
    id: "werewolf",
    name: "Върколак",
    min: 6,
    eyebrow: "Село",
    blurb: "Селото заспива, но не всички са това, за което се представят. Разкрийте върколаците, преди да е станало късно.",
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
