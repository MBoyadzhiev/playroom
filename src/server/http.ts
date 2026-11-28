import { GameError } from "@/server/engine";

export function fail(error: unknown): Response {
  if (error instanceof GameError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return Response.json({ error: "Нещо се обърка." }, { status: 500 });
}
