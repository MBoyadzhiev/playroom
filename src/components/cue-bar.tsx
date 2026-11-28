import type { RoomView } from "@/lib/types";

export function CueBar({ cue, large = false }: { cue: RoomView["cue"]; large?: boolean }) {
  return (
    <section className={large ? "mx-auto w-full max-w-3xl text-center" : "rounded-3xl bg-foam px-4 py-3 text-left"}>
      <p className="text-xs font-semibold tracking-[0.16em] text-gold">{cue.kicker}</p>
      <h2 className={`font-display mt-1 leading-tight ${large ? "text-4xl md:text-5xl" : "text-2xl"}`}>{cue.you ?? cue.title}</h2>
      <p className={`mt-2 leading-relaxed text-muted ${large ? "text-lg" : "text-sm"}`}>{cue.room}</p>
    </section>
  );
}