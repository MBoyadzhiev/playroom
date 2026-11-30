import { normalizeCode } from "@/lib/code";
import { GameError } from "@/server/engine";
import { fail } from "@/server/http";
import { read } from "@/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const preferredRegion = "fra1";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code: raw } = await context.params;
    const code = normalizeCode(raw);
    if (!code) throw new GameError("Няма такава стая.", 404);
    const token = new URL(request.url).searchParams.get("token");
    return Response.json(await read(code, token));
  } catch (error) {
    return fail(error);
  }
}
