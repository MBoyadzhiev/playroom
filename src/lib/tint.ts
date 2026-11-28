const COLORS = ["#ff5c39", "#f0b429", "#8fd6b3", "#7eb6ff", "#e59bff", "#ffb088"];

export function tint(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}
