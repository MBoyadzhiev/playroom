import { HostRoom } from "@/components/host-room";
import { HomeLink, Notice } from "@/components/ui";
import { normalizeCode } from "@/lib/code";

export default async function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = normalizeCode(raw);
  if (!code) {
    return (
      <Notice title="Този код не става">
        <HomeLink />
      </Notice>
    );
  }
  return <HostRoom code={code} />;
}
