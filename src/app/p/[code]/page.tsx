import { PlayerRoom } from "@/components/player-room";
import { HomeLink, Notice } from "@/components/ui";
import { normalizeCode } from "@/lib/code";
import Link from "next/link";

export default async function PlayPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = normalizeCode(raw);
  if (!code) {
    return (
      <Notice title="Този код не става">
        <Link href="/join" className="font-semibold text-coral">
          Въведи код
        </Link>
        <div className="mt-4">
          <HomeLink />
        </div>
      </Notice>
    );
  }
  return <PlayerRoom code={code} />;
}
