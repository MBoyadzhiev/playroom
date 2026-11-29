import assert from "node:assert/strict";
import { act, create, read, subscribe } from "@/server/store";

function isActive(code: string, hostToken: string, playerId: string): boolean {
  const view = read(code, hostToken);
  assert.ok("players" in view);
  const player = view.players.find((item) => item.id === playerId);
  assert.ok(player);
  return player.active;
}

const realNow = Date.now;
let now = realNow();
Date.now = () => now;

try {
  const { code, hostToken } = create(null);
  const joined = act(code, null, { type: "join", name: "Gosho" });
  const playerToken = joined.playerToken;
  const playerId = joined.view.you?.id;
  assert.ok(playerToken);
  assert.ok(playerId);

  assert.equal(isActive(code, hostToken, playerId), true, "joining marks the new player active");

  // Simulate waiting just over the 15-second presence timeout without slowing down the test.
  now += 15_001;
  assert.equal(
    isActive(code, hostToken, playerId),
    false,
    "after 15 seconds without player activity, the player is inactive",
  );

  const playerView = read(code, playerToken);
  assert.ok("players" in playerView);
  assert.equal(playerView.players.find((item) => item.id === playerId)?.active, true, "player reads refresh presence");

  // Two tabs with this token are two connections for the same player.
  const closeFirstTab = subscribe(code, playerToken, () => {});
  const closeSecondTab = subscribe(code, playerToken, () => {});
  closeFirstTab();
  assert.equal(isActive(code, hostToken, playerId), true, "closing one tab leaves the other tab active");

  closeSecondTab();
  assert.equal(isActive(code, hostToken, playerId), false, "closing the last tab marks the player inactive");
} finally {
  Date.now = realNow;
}

console.log("store presence ok");
