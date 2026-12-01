import type { WolfRoleName } from "@/lib/types";

export type WolfCard = {
  id: string;
  role: WolfRoleName;
  name: string;
  title: string;
  line: string;
};

export const WOLF_CARDS: WolfCard[] = [
  {
    id: "wolf-vulcho",
    role: "werewolf",
    name: "Вълчо",
    title: "Върколак",
    line: "Нощем се събуждаш с глутницата. Посочете един и същ жив човек. Денем се преструвай.",
  },
  {
    id: "wolf-sianka",
    role: "werewolf",
    name: "Сянка",
    title: "Върколак",
    line: "Нощем се събуждаш с глутницата. Посочете един и същ жив човек. Денем се преструвай.",
  },
  {
    id: "wolf-karvava",
    role: "werewolf",
    name: "Кървава",
    title: "Върколак",
    line: "Нощем се събуждаш с глутницата. Посочете един и същ жив човек. Денем се преструвай.",
  },
  {
    id: "wolf-noshtko",
    role: "werewolf",
    name: "Нощко",
    title: "Върколак",
    line: "Нощем се събуждаш с глутницата. Посочете един и същ жив човек. Денем се преструвай.",
  },
  {
    id: "seer-vida",
    role: "seer",
    name: "Баба Вида",
    title: "Гадателка",
    line: "Всяка нощ посочи някого. Само ти виждаш дали е върколак. Пази си бележките.",
  },
  {
    id: "seer-yasen",
    role: "seer",
    name: "Ясен",
    title: "Гадател",
    line: "Всяка нощ посочи някого. Само ти виждаш дали е върколак. Пази си бележките.",
  },
  {
    id: "doctor-bilka",
    role: "doctor",
    name: "Леля Билка",
    title: "Лечителка",
    line: "Всяка нощ спаси един жив човек, включително себе си. Ако уцелиш жертвата, селото няма загуба.",
  },
  {
    id: "doctor-lazar",
    role: "doctor",
    name: "Лазар",
    title: "Лечител",
    line: "Всяка нощ спаси един жив човек, включително себе си. Ако уцелиш жертвата, селото няма загуба.",
  },
  {
    id: "v-rada",
    role: "villager",
    name: "Рада",
    title: "Пекарка",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-stoyan",
    role: "villager",
    name: "Стоян",
    title: "Овчар",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-kolyo",
    role: "villager",
    name: "Кольо",
    title: "Мелничар",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-neda",
    role: "villager",
    name: "Неда",
    title: "Рибарка",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-dragan",
    role: "villager",
    name: "Драган",
    title: "Ковач",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-tsveta",
    role: "villager",
    name: "Цвета",
    title: "Пчеларка",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-pencho",
    role: "villager",
    name: "Пенчо",
    title: "Лозар",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-maria",
    role: "villager",
    name: "Мария",
    title: "Шивачка",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-blagoy",
    role: "villager",
    name: "Благой",
    title: "Дървар",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-gina",
    role: "villager",
    name: "Гина",
    title: "Млекарка",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-nikola",
    role: "villager",
    name: "Никола",
    title: "Зидар",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-vela",
    role: "villager",
    name: "Вела",
    title: "Учителка",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-spas",
    role: "villager",
    name: "Спас",
    title: "Грънчар",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "v-yana",
    role: "villager",
    name: "Яна",
    title: "Градинарка",
    line: "Нямаш нощна сила. Денем слушай, обвинявай и гласувай с мнозинството.",
  },
  {
    id: "role-witch",
    role: "witch",
    name: "Вещица",
    title: "Вещица",
    line: "Една лечебна и една отровна отвара за цялата игра. Най-много една на нощ.",
  },
  {
    id: "role-drunk",
    role: "drunk",
    name: "Пияницата",
    title: "Пияницата",
    line: "През деня само жестове и звуци. Ако проговориш, излизаш следващата нощ.",
  },
  {
    id: "role-alpha",
    role: "alpha",
    name: "Алфа",
    title: "Алфа върколак",
    line: "Върколак си. През деня трябва поне веднъж да кажеш „върколак“.",
  },
];

export function wolfCard(id: string | undefined): WolfCard | null {
  return WOLF_CARDS.find((card) => card.id === id) ?? null;
}

export function cardsForRole(role: WolfRoleName): WolfCard[] {
  return WOLF_CARDS.filter((card) => card.role === role);
}
