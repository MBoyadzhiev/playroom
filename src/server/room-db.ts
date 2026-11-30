import type { Room } from "@/server/engine";
import { createClient, type RedisClientType } from "redis";

const TTL_SECONDS = 60 * 60 * 4;

const COMMIT = `
local rev = redis.call('GET', KEYS[1])
if rev == false then
  if ARGV[1] ~= '-1' then return 0 end
else
  if rev ~= ARGV[1] then return 0 end
end
redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[4])
redis.call('SET', KEYS[2], ARGV[3], 'EX', ARGV[4])
return 1
`;

type Slot = {
  client?: RedisClientType;
  connecting?: Promise<RedisClientType>;
};

const globalStore = globalThis as unknown as { __playroomRedis?: Slot };

function slot(): Slot {
  if (!globalStore.__playroomRedis) globalStore.__playroomRedis = {};
  return globalStore.__playroomRedis;
}

export function sharedRooms(): boolean {
  return Boolean(process.env.REDIS_URL);
}

async function redis(): Promise<RedisClientType> {
  const url = process.env.REDIS_URL;
  if (!url) throw new Error("REDIS_URL is missing.");
  const current = slot();
  if (current.client?.isOpen) return current.client;
  if (current.connecting) return current.connecting;

  const client = current.client ?? createClient({ url });
  if (!current.client) {
    client.on("error", () => {
      /* a failed command reports the error to that request */
    });
    current.client = client;
  }
  current.connecting = client
    .connect()
    .then(() => {
      current.connecting = undefined;
      return client;
    })
    .catch((error: unknown) => {
      current.connecting = undefined;
      throw error;
    });
  return current.connecting;
}

function roomKey(code: string) {
  return `playroom:room:${code}`;
}

function revKey(code: string) {
  return `playroom:rev:${code}`;
}

function presenceKey(code: string) {
  return `playroom:presence:${code}`;
}

export async function loadSharedRoom(code: string): Promise<Room | null> {
  if (!sharedRooms()) return null;
  const raw = await (await redis()).get(roomKey(code));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Room;
  } catch {
    return null;
  }
}

export async function saveSharedRoom(code: string, room: Room, expectedRevision: number): Promise<boolean> {
  if (!sharedRooms()) return false;
  const result = await (await redis()).eval(COMMIT, {
    keys: [revKey(code), roomKey(code)],
    arguments: [String(expectedRevision), String(room.revision ?? 0), JSON.stringify(room), String(TTL_SECONDS)],
  });
  return Number(result) === 1;
}

export async function deleteSharedRoom(code: string): Promise<void> {
  if (!sharedRooms()) return;
  await (await redis()).del([roomKey(code), revKey(code), presenceKey(code)]);
}

export async function markSeen(code: string, playerId: string, at: number): Promise<void> {
  if (!sharedRooms()) return;
  const client = await redis();
  await client.hSet(presenceKey(code), playerId, String(at));
  await client.expire(presenceKey(code), TTL_SECONDS);
}

export async function sharedActive(code: string, now: number, windowMs: number): Promise<Set<string>> {
  const active = new Set<string>();
  if (!sharedRooms()) return active;
  const raw = await (await redis()).hGetAll(presenceKey(code));
  for (const [playerId, stamp] of Object.entries(raw)) {
    const seen = Number(stamp);
    if (seen > 0 && now - seen <= windowMs) active.add(playerId);
  }
  return active;
}
