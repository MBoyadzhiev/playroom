import { HostRoom } from "@/components/host-room";
import { Notice } from "@/components/ui";
import { normalizeCode } from "@/lib/code";
import Link from "next/link";

export default async function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = normalizeCode(raw);
  if (!code) {
    return (
      <Notice title="Този код не става">
        <Link href="/" className="font-semibold text-coral">
          Към началото
        </Link>
      </Notice>
    );
  }
  return <HostRoom code={code} />;
}
