export const GAME_IDS = ["most-likely", "impostor", "guess-who", "split", "five-second", "draw", "werewolf", "hat"] as const;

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
    blurb: "Кой би закъснял за собствената си сватба? А кой би оцелял най-дълго на самотен остров? Гласувайте и вижте дали всички мислите еднакво.",
    place: "table",
  },
  {
    id: "impostor",
    name: "Импосторът",
    min: 3,
    eyebrow: "Блъф",
    blurb: "Всички знаят думата. Или почти всички. Един от вас е импостор и трябва да се преструва, че е в час. Въпросът е колко дълго ще успее да ви заблуди.",
    place: "table",
  },
  {
    id: "guess-who",
    name: "Кой го каза?",
    min: 3,
    eyebrow: "Познай",
    blurb: "Всеки отговаря тайно на един и същ въпрос. После идва забавната част – да разберете кой какво е написал.",
    place: "table",
  },
  {
    id: "split",
    name: "Разцепи стаята",
    min: 2,
    eyebrow: "Дилема",
    blurb: "Пица с ананас или без? Лято или зима? Всеки избира страна, а после разбирате колко сте единодушни... или колко сте далеч един от друг.",
    place: "table",
  },
  {
    id: "five-second",
    name: "Пет секунди",
    min: 3,
    eyebrow: "На глас",
    blurb: "Имаш пет секунди да назовеш три неща от зададена категория. Звучи лесно, докато не започне обратното броене.",
    place: "screen",
  },
  {
    id: "draw",
    name: "Рисувай и познай",
    min: 2,
    eyebrow: "Рисунка",
    blurb: "Нарисувай думата така, че останалите да я познаят. Само не забравяй, че не всички сме родени художници.",
    place: "screen",
  },
  {
    id: "werewolf",
    name: "Върколаци",
    min: 7,
    eyebrow: "Село",
    blurb: "Някой в селото не е този, за когото се представя. Докато едни търсят истината, други правят всичко възможно да я скрият. Кому ще повярвате?",
    place: "table",
  },
  {
    id: "hat",
    name: "Шапка",
    min: 4,
    eyebrow: "Асоциации",
    blurb: "Напишете думите на телефона и ги пуснете в шапката. После ги обяснявайте три пъти: свободно, с една дума и накрая само с пантомима.",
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
