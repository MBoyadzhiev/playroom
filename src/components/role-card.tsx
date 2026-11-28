import { CardPainting } from "@/components/card-paintings";
import type { WolfBoard } from "@/lib/types";

export function RoleCard({
  card,
  allies,
}: {
  card: NonNullable<WolfBoard["yourCard"]>;
  allies: string[];
}) {
  return (
    <article className="painted-card" data-role={card.role}>
      <CardPainting id={card.id} />
      <div className="painted-card-plate">
        <p className="text-xs font-semibold tracking-[0.18em] opacity-70">{card.title}</p>
        <h2 className="font-display mt-1 text-4xl">{card.name}</h2>
        <p className="mt-2 text-sm leading-relaxed opacity-80">{card.line}</p>
        {allies.length > 0 ? <p className="mt-3 text-sm font-semibold">Глутница: {allies.join(", ")}</p> : null}
      </div>
    </article>
  );
}
