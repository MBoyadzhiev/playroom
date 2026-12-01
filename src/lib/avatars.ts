export const AVATAR_IDS = ["sun", "moon", "fox", "cat", "owl", "bear", "frog", "panda", "lion", "bunny", "ghost", "star"] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

export const AVATAR_NAMES: Record<AvatarId, string> = {
  sun: "Слънце",
  moon: "Луна",
  fox: "Лисица",
  cat: "Котка",
  owl: "Бухал",
  bear: "Мечка",
  frog: "Жаба",
  panda: "Панда",
  lion: "Лъв",
  bunny: "Заек",
  ghost: "Дух",
  star: "Звезда",
};

export function isAvatarId(value: string): value is AvatarId {
  return (AVATAR_IDS as readonly string[]).includes(value);
}

export const PHOTO_LIMIT = 40_000;
