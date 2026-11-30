import { normalizeCode } from "@/lib/code";
import { GameError } from "@/server/engine";
import { fail } from "@/server/http";
import { read, subscribe } from "@/server/store";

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
    if (!token) throw new GameError("Нямаш достъп до тази стая.", 401);
    await read(code, token);
  } catch (error) {
    return fail(error);
  }

  const { code: raw } = await context.params;
  const code = normalizeCode(raw) ?? "";
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const encoder = new TextEncoder();
  let unsubscribe = () => {};
  let heartbeat: NodeJS.Timeout | undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };
      const deliver = () => {
        void read(code, token).then(
          (view) => send(view),
          (error: unknown) => {
            const message = error instanceof GameError ? error.message : "Стаята е затворена.";
            send({ error: message });
          },
        );
      };
      try {
        send(await read(code, token));
      } catch (error) {
        const message = error instanceof GameError ? error.message : "Стаята е затворена.";
        send({ error: message });
      }
      unsubscribe = await subscribe(code, token, deliver);
      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          /* closed */
        }
      }, 12000);
      request.signal.addEventListener("abort", () => {
        if (heartbeat) clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      });
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
