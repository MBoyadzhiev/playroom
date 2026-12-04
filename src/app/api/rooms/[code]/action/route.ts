import { normalizeCode } from "@/lib/code";
import { isGameId } from "@/lib/games";
import type { WolfDeck } from "@/lib/wolf-flow";
import type { HatMove } from "@/server/hat";
import { GameError, type Action } from "@/server/engine";
import { fail } from "@/server/http";
import { act } from "@/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const preferredRegion = "fra1";

type Body = {
  token?: unknown;
  type?: unknown;
  name?: unknown;
  avatar?: unknown;
  game?: unknown;
  targetId?: unknown;
  text?: unknown;
  side?: unknown;
  pass?: unknown;
  points?: unknown;
  yes?: unknown;
  count?: unknown;
  step?: unknown;
  deck?: unknown;
  move?: unknown;
  teamId?: unknown;
  slipId?: unknown;
};

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code: raw } = await context.params;
    const code = normalizeCode(raw);
    if (!code) throw new GameError("Няма такава стая.", 404);
    const body = (await request.json().catch(() => ({}))) as Body;
    const token = typeof body.token === "string" ? body.token : null;
    return Response.json(await act(code, token, parseAction(body)));
  } catch (error) {
    return fail(error);
  }
}

function parseAction(body: Body): Action {
  switch (body.type) {
    case "join":
      if (typeof body.name !== "string") throw new GameError("Напиши име.");
      return { type: "join", name: body.name, avatar: typeof body.avatar === "string" ? body.avatar : null };
    case "pick-game":
      if (!isGameId(body.game)) throw new GameError("Няма такава игра.");
      return { type: "pick-game", game: body.game };
    case "impostors":
      if (typeof body.count !== "number") throw new GameError("Избери брой.");
      return { type: "impostors", count: body.count };
    case "add-bots":
    case "remove-bots":
    case "start":
    case "ready":
    case "spoke":
    case "talk":
    case "again":
    case "tovote":
    case "end":
    case "leave":
    case "next":
    case "reveal":
    case "lobby":
      return { type: body.type };
    case "narrator":
    case "cross":
    case "vote":
      if (typeof body.targetId !== "string") throw new GameError("Избери човек.");
      return { type: body.type, targetId: body.targetId };
    case "script":
      if (typeof body.step !== "number") throw new GameError("Липсва стъпката.");
      return { type: "script", step: body.step };
    case "deal":
      return { type: "deal", deck: readDeck(body.deck) };
    case "answer":
      if (typeof body.text !== "string") throw new GameError("Напиши отговор.");
      return { type: "answer", text: body.text };
    case "suggest-category":
      if (typeof body.text !== "string") throw new GameError("Напиши категория.");
      return { type: "suggest-category", text: body.text };
    case "side":
      if (body.side !== "left" && body.side !== "right") throw new GameError("Избери страна.");
      return { type: "side", side: body.side };
    case "judge":
      if (typeof body.pass !== "boolean") throw new GameError("Кажи дали мина.");
      return { type: "judge", pass: body.pass };
    case "stroke":
      if (!Array.isArray(body.points)) throw new GameError("Липсва линията.");
      return {
        type: "stroke",
        points: body.points.flatMap((point) => {
          if (!point || typeof point !== "object") return [];
          const x = "x" in point ? Number(point.x) : NaN;
          const y = "y" in point ? Number(point.y) : NaN;
          return Number.isFinite(x) && Number.isFinite(y) ? [{ x, y }] : [];
        }),
      };
    case "accuse":
      if (typeof body.targetId !== "string") throw new GameError("Избери човек.");
      return { type: "accuse", targetId: body.targetId };
    case "support":
      return { type: "support" };
    case "lynch":
      if (typeof body.yes !== "boolean") throw new GameError("Кажи да или не.");
      return { type: "lynch", yes: body.yes };
    case "hat":
      return readHat(body);
    default:
      throw new GameError("Непознато действие.");
  }
}

function readHat(body: Body): HatMove {
  const allowed = ["team", "name", "size", "ready", "word", "drop", "draw", "got", "skip", "burn", "time"] as const;
  if (typeof body.move !== "string" || !allowed.includes(body.move as (typeof allowed)[number])) {
    throw new GameError("Непознато действие.");
  }
  return {
    type: "hat",
    move: body.move as HatMove["move"],
    teamId: typeof body.teamId === "string" ? body.teamId : undefined,
    text: typeof body.text === "string" ? body.text : undefined,
    count: typeof body.count === "number" ? body.count : undefined,
    slipId: typeof body.slipId === "string" ? body.slipId : undefined,
  };
}

function readDeck(value: unknown): WolfDeck {
  if (!value || typeof value !== "object") throw new GameError("Липсва разпределението.");
  const source = value as Record<string, unknown>;
  const count = (key: keyof WolfDeck) => {
    const next = source[key];
    if (typeof next !== "number" || !Number.isInteger(next)) throw new GameError("Броят на ролите е неясен.");
    return next;
  };
  return {
    werewolf: count("werewolf"),
    alpha: count("alpha"),
    seer: count("seer"),
    doctor: count("doctor"),
    witch: count("witch"),
    drunk: count("drunk"),
    villager: count("villager"),
  };
}
