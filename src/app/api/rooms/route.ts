import { isGameId } from "@/lib/games";
import { fail } from "@/server/http";
import { create } from "@/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const preferredRegion = "fra1";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { game?: unknown };
    const game = isGameId(body.game) ? body.game : null;
    return Response.json(await create(game));
  } catch (error) {
    return fail(error);
  }
}
