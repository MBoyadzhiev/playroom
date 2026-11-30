import assert from "node:assert/strict";
import { act, create, read, subscribe } from "@/server/store";

async function isActive(code: string, hostToken: string, playerId: string): Promise<boolean> {
  const view = await read(code, hostToken);
  assert.ok("players" in view);
  const player = view.players.find((item) => item.id === playerId);
  assert.ok(player);
  return player.active;
}

const realNow = Date.now;
let now = realNow();
Date.now = () => now;

async function main() {
  const { code, hostToken } = await create(null);
  const joined = await act(code, null, { type: "join", name: "Gosho" });
  const playerToken = joined.playerToken;
  const playerId = joined.view.you?.id;
  assert.ok(playerToken);
  assert.ok(playerId);

  assert.equal(await isActive(code, hostToken, playerId), true, "joining marks the new player active");

  // Simulate waiting just over the 15-second presence timeout without slowing down the test.
  now += 15_001;
  assert.equal(
    await isActive(code, hostToken, playerId),
    false,
    "after 15 seconds without player activity, the player is inactive",
  );

  const playerView = await read(code, playerToken);
  assert.ok("players" in playerView);
  assert.equal(playerView.players.find((item) => item.id === playerId)?.active, true, "player reads refresh presence");

  // Two tabs with this token are two connections for the same player.
  const closeFirstTab = await subscribe(code, playerToken, () => {});
  const closeSecondTab = await subscribe(code, playerToken, () => {});
  closeFirstTab();
  assert.equal(await isActive(code, hostToken, playerId), true, "closing one tab leaves the other tab active");

  closeSecondTab();
  assert.equal(await isActive(code, hostToken, playerId), false, "closing the last tab marks the player inactive");
}

main()
  .then(() => {
    console.log("store presence ok");
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    Date.now = realNow;
  });
