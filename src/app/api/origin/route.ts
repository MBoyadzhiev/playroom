import { networkInterfaces } from "node:os";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const hostname = host.split(":")[0] ?? "";
  if (hostname !== "localhost" && hostname !== "127.0.0.1") {
    return Response.json({ origin: `${url.protocol}//${host}` });
  }
  const port = host.includes(":") ? host.slice(host.lastIndexOf(":") + 1) : "3000";
  const lan = lanAddress();
  return Response.json({ origin: lan ? `http://${lan}:${port}` : `${url.protocol}//${host}` });
}

function lanAddress(): string | null {
  const nets = networkInterfaces();
  const addresses: string[] = [];
  for (const list of Object.values(nets)) {
    for (const net of list ?? []) {
      if (net.family === "IPv4" && !net.internal) addresses.push(net.address);
    }
  }
  return addresses.find((address) => address.startsWith("192.168.") || address.startsWith("10.")) ?? addresses[0] ?? null;
}
