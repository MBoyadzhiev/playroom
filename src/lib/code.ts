const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeCode(raw: string): string | null {
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!new RegExp(`^[${ALPHABET}]{4}$`).test(code)) return null;
  return code;
}

export function spacedCode(code: string): string {
  return code.split("").join(" ");
}

export function makeCode(existing: Set<string>): string {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    let code = "";
    for (let i = 0; i < 4; i += 1) {
      code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    if (!existing.has(code)) return code;
  }
  throw new Error("Не успяхме да отворим стая. Опитай пак.");
}

export function hostKey(code: string): string {
  return `playroom:host:${code}`;
}

export function playerKey(code: string): string {
  return `playroom:player:${code}`;
}
