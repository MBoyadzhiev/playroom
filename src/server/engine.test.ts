import assert from "node:assert/strict";
import { apply, createRoom, type Player, type Room } from "@/server/engine";
import { project } from "@/server/view";

const rng = () => 0;

function seat(room: Room, name: string) {
  const result = apply(room, { kind: "guest" }, { type: "join", name }, rng);
  const player = result.room.players.find((item) => item.token === result.issuedToken);
  assert.ok(player, `missing player ${name}`);
  return { room: result.room, player };
}

function four(game: Room["game"]) {
  let room = createRoom("AB7K", "host-token", game);
  const seated: Player[] = [];
  for (const name of ["Ана", "Борис", "Вера", "Гошо"]) {
    const next = seat(room, name);
    room = next.room;
    seated.push(next.player);
  }
  room = apply(room, { kind: "host" }, { type: "start" }, rng).room;
  return { room, players: seated };
}

function three(game: Room["game"] = "most-likely") {
  let room = createRoom("AB7K", "host-token", game);
  const seated: Player[] = [];
  for (const name of ["Ана", "Борис", "Вера"]) {
    const next = seat(room, name);
    room = next.room;
    seated.push(next.player);
  }
  room = apply(room, { kind: "host" }, { type: "start" }, rng).room;
  return { room, players: seated };
}

const likely = three("most-likely");
assert.equal(likely.room.round?.phase, "vote");
for (const player of likely.players) {
  likely.room = apply(
    likely.room,
    { kind: "player", id: player.id },
    { type: "vote", targetId: likely.players[0].id },
    rng,
  ).room;
}
assert.equal(likely.room.round?.phase, "reveal");
assert.equal(likely.room.scores[likely.players[0].id], 1);
const likelyView = project(likely.room, "host-token");
assert.equal(likelyView.reveal?.type, "most-likely");
if (likelyView.reveal?.type === "most-likely") assert.equal(likelyView.reveal.headline, "Ана");
const presenceView = project(likely.room, "host-token", new Set([likely.players[0].id]));
assert.equal(presenceView.players.find((player) => player.id === likely.players[0].id)?.active, true);
assert.equal(presenceView.players.find((player) => player.id === likely.players[1].id)?.active, false);

let short = createRoom("AB7K", "host-token", "impostor");
short = seat(short, "Ана").room;
short = seat(short, "Борис").room;
assert.throws(() => apply(short, { kind: "host" }, { type: "start" }, rng), /поне 3/);

const impostor = four("impostor");
assert.equal(impostor.room.round?.game, "impostor");
if (impostor.room.round?.game !== "impostor") throw new Error("expected impostor");
const word = impostor.room.round.word;
const hint = impostor.room.round.category;
const hostView = project(impostor.room, "host-token");
assert.equal(hostView.secret, null);
assert.equal(hostView.category, null);
assert.equal(JSON.stringify(hostView).includes(word), false);
assert.equal(JSON.stringify(hostView).includes(hint), false);
const traitor = impostor.players.find((player) => impostor.room.round?.game === "impostor" && impostor.room.round.impostorIds.includes(player.id));
if (!traitor) throw new Error("expected an impostor");
assert.equal(impostor.room.round.impostorIds.length, 1);
const traitorView = project(impostor.room, traitor.token);
assert.equal(traitorView.secret?.isImpostor, true);
assert.equal(traitorView.secret?.word, null);
assert.equal(traitorView.secret?.category, hint);
assert.equal(JSON.stringify(traitorView).includes(word), false);
const civilian = impostor.players.find((player) => player.id !== traitor.id);
if (!civilian) throw new Error("expected a civilian");
const civilianView = project(impostor.room, civilian.token);
assert.equal(civilianView.secret?.isImpostor, false);
assert.equal(civilianView.secret?.word, word);
assert.equal(civilianView.secret?.category, "");
const bystander = project(impostor.room, impostor.players[2].token);
assert.equal(bystander.secret?.isImpostor, false);
assert.equal(JSON.stringify(bystander).includes(traitor.name) && bystander.cue.you?.includes("импостор"), false);

impostor.room = apply(impostor.room, { kind: "host" }, { type: "next" }, rng).room;
assert.equal(impostor.room.round?.phase, "clues");
while (impostor.room.round?.game === "impostor" && impostor.room.round.phase === "clues") {
  impostor.room = apply(impostor.room, { kind: "host" }, { type: "next" }, rng).room;
}
assert.equal(impostor.room.round?.phase, "bridge");
impostor.room = apply(impostor.room, { kind: "player", id: civilian.id }, { type: "talk" }, rng).room;
assert.equal(impostor.room.round?.phase, "discuss");
if (impostor.room.round?.game === "impostor") assert.equal(impostor.room.round.discussEndsAt, null);
impostor.room = apply(impostor.room, { kind: "player", id: civilian.id }, { type: "tovote" }, rng).room;
assert.equal(impostor.room.round?.phase, "vote");
assert.throws(
  () => apply(impostor.room, { kind: "player", id: civilian.id }, { type: "vote", targetId: civilian.id }, rng),
  /Посочи някой друг/,
);
impostor.room = apply(impostor.room, { kind: "player", id: civilian.id }, { type: "vote", targetId: traitor.id }, rng).room;
assert.throws(
  () => apply(impostor.room, { kind: "player", id: civilian.id }, { type: "vote", targetId: impostor.players[2].id }, rng),
  /Вече гласува/,
);
for (const player of impostor.players) {
  if (player.id === civilian.id) continue;
  const target = player.id === traitor.id ? civilian.id : traitor.id;
  impostor.room = apply(impostor.room, { kind: "player", id: player.id }, { type: "vote", targetId: target }, rng).room;
}
assert.equal(impostor.room.round?.phase, "reveal");
if (impostor.room.round?.game === "impostor") {
  assert.equal(impostor.room.scores[traitor.id] ?? 0, 0);
  assert.equal(impostor.room.scores[civilian.id], 1);
}
const revealed = project(impostor.room, "host-token");
assert.equal(revealed.reveal?.type, "impostor");
if (revealed.reveal?.type === "impostor") assert.equal(revealed.reveal.caught, true);

const escape = four("impostor");
if (escape.room.round?.game !== "impostor") throw new Error("expected impostor");
const mole = escape.players.find((player) => escape.room.round?.game === "impostor" && escape.room.round.impostorIds.includes(player.id));
const decoy = escape.players.find((player) => player.id !== mole?.id);
if (!mole || !decoy) throw new Error("expected impostor and decoy");
escape.room = apply(escape.room, { kind: "host" }, { type: "next" }, rng).room;
while (escape.room.round?.phase === "clues") {
  escape.room = apply(escape.room, { kind: "host" }, { type: "next" }, rng).room;
}
assert.equal(escape.room.round?.phase, "bridge");
escape.room = apply(escape.room, { kind: "player", id: decoy.id }, { type: "tovote" }, rng).room;
for (const player of escape.players) {
  const target = player.id === decoy.id ? mole.id : decoy.id;
  escape.room = apply(escape.room, { kind: "player", id: player.id }, { type: "vote", targetId: target }, rng).room;
}
assert.equal(escape.room.scores[mole.id], 2);

const guess = three("guess-who");
assert.equal(guess.room.round?.phase, "write");
const answers = ["Първи отговор.", "Втори отговор.", "Трети отговор."];
guess.room = apply(
  guess.room,
  { kind: "player", id: guess.players[0].id },
  { type: "answer", text: answers[0] },
  rng,
).room;
const mid = project(guess.room, "host-token");
assert.equal(JSON.stringify(mid).includes(answers[0]), false);
for (let i = 1; i < guess.players.length; i += 1) {
  guess.room = apply(
    guess.room,
    { kind: "player", id: guess.players[i].id },
    { type: "answer", text: answers[i] ?? "" },
    rng,
  ).room;
}
assert.equal(guess.room.round?.phase, "guess");
const guessing = project(guess.room, "host-token");
const visible = guessing.answer?.text ?? "";
assert.ok(answers.includes(visible));
for (const answer of answers) {
  if (answer !== visible) assert.equal(JSON.stringify(guessing).includes(answer), false);
}
assert.equal(JSON.stringify(project(guess.room, "host-token")).includes(guess.players[0].token), false);

assert.throws(() => seat(createRoom("ZZZZ", "h", null), "   "), /Името/);

let fiveLobby = createRoom("FIVE", "host-token", "five-second");
const fivePlayers: Player[] = [];
for (const name of ["Ива", "Крис", "Мая"]) {
  const next = seat(fiveLobby, name);
  fiveLobby = next.room;
  fivePlayers.push(next.player);
}
fiveLobby = apply(
  fiveLobby,
  { kind: "player", id: fivePlayers[0]!.id },
  { type: "suggest-category", text: "  неща   в раницата " },
  rng,
).room;
fiveLobby = apply(
  fiveLobby,
  { kind: "player", id: fivePlayers[1]!.id },
  { type: "suggest-category", text: "Странни звуци" },
  rng,
).room;
fiveLobby = apply(
  fiveLobby,
  { kind: "player", id: fivePlayers[0]!.id },
  { type: "suggest-category", text: "Още една тема" },
  rng,
).room;
fiveLobby = apply(
  fiveLobby,
  { kind: "player", id: fivePlayers[0]!.id },
  { type: "suggest-category", text: "Трета тема" },
  rng,
).room;
assert.throws(
  () => apply(fiveLobby, { kind: "player", id: fivePlayers[2]!.id }, { type: "suggest-category", text: "СТРАННИ ЗВУЦИ" }, rng),
  /вече е предложена/,
);
assert.throws(
  () => apply(fiveLobby, { kind: "player", id: fivePlayers[0]!.id }, { type: "suggest-category", text: "Още една" }, rng),
  /най-много 3/,
);
const fiveHostView = project(fiveLobby, "host-token");
assert.equal(JSON.stringify(fiveHostView).includes("неща в раницата"), false);
assert.equal(JSON.stringify(fiveHostView).includes("Странни звуци"), false);
assert.equal(JSON.stringify(project(fiveLobby, fivePlayers[1]!.token)).includes("неща в раницата"), false);
assert.equal(project(fiveLobby, fivePlayers[0]!.token).categorySuggestionsRemaining, 0);
assert.equal(project(fiveLobby, fivePlayers[1]!.token).categorySuggestionsRemaining, 2);
fiveLobby = apply(fiveLobby, { kind: "host" }, { type: "start" }, () => 0.999999).room;
assert.equal(fiveLobby.round?.game, "five-second");
assert.equal(fiveLobby.round?.game === "five-second" ? fiveLobby.round.prompt : "", "Трета тема");
assert.throws(
  () => apply(fiveLobby, { kind: "player", id: fivePlayers[0]!.id }, { type: "suggest-category", text: "нова тема" }, rng),
  /лобито/,
);

function seats(code: string, game: Room["game"], names: string[]) {
  let room = createRoom(code, "host-token", game);
  const players: Player[] = [];
  for (const name of names) {
    const next = seat(room, name);
    room = next.room;
    players.push(next.player);
  }
  room = apply(room, { kind: "host" }, { type: "start" }, rng).room;
  return { room, players };
}

const split = seats("SPLT", "split", ["Ана", "Борис", "Вера"]);
assert.equal(split.room.round?.game, "split");
for (const player of split.players) {
  const side = player.id === split.players[2].id ? "right" : "left";
  split.room = apply(split.room, { kind: "player", id: player.id }, { type: "side", side }, rng).room;
}
assert.equal(split.room.round?.phase, "reveal");
assert.equal(split.room.scores[split.players[0].id], 1);
assert.equal(split.room.scores[split.players[2].id] ?? 0, 0);
const splitView = project(split.room, "host-token");
assert.equal(splitView.reveal?.type, "split");

assert.throws(() => seats("SHORT", "werewolf", ["Ана", "Борис", "Вера", "Гошо", "Мира", "Тео"]), /поне 7/);
const pack = seats("WOLF", "werewolf", ["Ана", "Борис", "Вера", "Гошо", "Мира", "Тео", "Ива"]);
assert.equal(pack.room.round?.phase, "narrator");
const narrator = pack.players[0];
assert.ok(narrator);
let village = apply(pack.room, { kind: "host" }, { type: "narrator", targetId: narrator.id }, rng).room;
assert.equal(village.round?.phase, "roster");
if (village.round?.game !== "werewolf" || !village.round.deck) throw new Error("expected a deck");
village = apply(village, { kind: "player", id: narrator.id }, { type: "deal", deck: village.round.deck }, rng).room;
assert.equal(village.round?.phase, "script");
if (village.round?.game !== "werewolf") throw new Error("expected werewolf");
assert.equal(village.round.playerIds.includes(narrator.id), false);
assert.equal(Object.values(village.round.roles).filter((role) => role === "werewolf").length, 2);
assert.equal(Object.values(village.round.roles).filter((role) => role === "seer").length, 1);
assert.equal(Object.values(village.round.roles).filter((role) => role === "doctor").length, 1);
const villagerId = village.round.playerIds.find((id) => village.round?.game === "werewolf" && village.round.roles[id] === "villager");
const villager = pack.players.find((player) => player.id === villagerId);
assert.ok(villager);
const phone = project(village, villager.token);
assert.equal(phone.wolf?.yourRole, "villager");
assert.equal(phone.wolf?.guide?.seats, null);
const hostWolf = project(village, "host-token");
assert.equal(hostWolf.wolf?.yourRole, null);
assert.equal(hostWolf.wolf?.yourCard, null);
assert.equal(hostWolf.wolf?.guide?.seats, null);
assert.equal(hostWolf.gameName, "Върколаци");
assert.equal(JSON.stringify(hostWolf).includes("Ясновидец"), false);
assert.equal(JSON.stringify(hostWolf).includes("Селянин"), false);
const moderatorPhone = project(village, narrator.token);
assert.equal(moderatorPhone.wolf?.guide?.youModerate, true);
assert.equal(moderatorPhone.wolf?.guide?.seats?.length, 6);
const wolfIds = village.round.playerIds.filter((id) => village.round?.game === "werewolf" && village.round.roles[id] === "werewolf");
assert.throws(() => apply(village, { kind: "player", id: villager.id }, { type: "cross", targetId: wolfIds[0] ?? "" }, rng), /разказвачът/);
for (const id of wolfIds) {
  village = apply(village, { kind: "player", id: narrator.id }, { type: "cross", targetId: id }, rng).room;
}
assert.equal(village.round?.phase, "reveal");
if (village.round?.game === "werewolf") assert.equal(village.round.winner, "village");
const wolfReveal = project(village, villager.token);
assert.equal(wolfReveal.reveal?.type, "werewolf");
assert.ok(wolfReveal.wolf?.guide?.seats && wolfReveal.wolf.guide.seats.length > 0);

let table = createRoom("IMP1", "host-token", "impostor");
const seated = seat(table, "Марто");
table = seated.room;
table = apply(table, { kind: "host" }, { type: "add-bots" }, rng).room;
table = apply(table, { kind: "host" }, { type: "start" }, rng).room;
assert.equal(table.round?.phase, "roles");
if (table.round?.game !== "impostor") throw new Error("expected impostor");
assert.equal(table.round.ready.length, 3);
table = apply(table, { kind: "player", id: seated.player.id }, { type: "ready" }, rng).room;
assert.equal(table.round?.phase, "clues");
for (let guard = 0; guard < 8 && table.round?.game === "impostor" && table.round.phase === "clues"; guard += 1) {
  const speaker = table.round.playerIds[table.round.turn];
  if (speaker === seated.player.id) {
    assert.equal(table.round.clue, null);
    table = apply(table, { kind: "player", id: seated.player.id }, { type: "spoke" }, rng).room;
  } else {
    assert.ok(table.round.clue?.text);
    table = apply(table, { kind: "host" }, { type: "next" }, rng).room;
  }
}
assert.equal(table.round?.phase, "bridge");
table = apply(table, { kind: "player", id: seated.player.id }, { type: "tovote" }, rng).room;
assert.equal(table.round?.phase, "vote");

let fled = four("impostor");
if (fled.room.round?.game !== "impostor") throw new Error("expected impostor");
const runner = fled.players.find((player) => fled.room.round?.game === "impostor" && fled.room.round.impostorIds.includes(player.id));
if (!runner) throw new Error("expected an impostor");
fled.room = apply(fled.room, { kind: "player", id: runner.id }, { type: "leave" }, rng).room;
assert.equal(fled.room.round?.phase, "reveal");
if (fled.room.round?.game === "impostor") assert.equal(fled.room.round.fled, true);
const after = project(fled.room, "host-token");
assert.equal(after.reveal?.type, "impostor");
if (after.reveal?.type === "impostor") {
  assert.equal(after.reveal.caught, true);
  assert.deepEqual(after.reveal.impostorNames, [runner.name]);
}

let crew = createRoom("IM2X", "host-token", "impostor");
for (const name of ["Ана", "Борис", "Вера", "Гошо"]) crew = seat(crew, name).room;
assert.throws(() => apply(crew, { kind: "host" }, { type: "impostors", count: 4 }, rng), /1 до 3/);
crew = apply(crew, { kind: "host" }, { type: "impostors", count: 2 }, rng).room;
assert.equal(crew.impostorCount, 2);
const lobby = project(crew, "host-token");
assert.equal(lobby.controls.bots, false);
assert.equal(lobby.controls.clearBots, false);
assert.equal(lobby.impostorSetup?.count, 2);
assert.equal(lobby.impostorSetup?.max, 3);
crew = apply(crew, { kind: "host" }, { type: "start" }, rng).room;
if (crew.round?.game !== "impostor") throw new Error("expected impostor");
assert.equal(crew.round.impostorIds.length, 2);
const moles = crew.players.filter((player) => crew.round?.game === "impostor" && crew.round.impostorIds.includes(player.id));
const townsfolk = crew.players.filter((player) => crew.round?.game === "impostor" && !crew.round.impostorIds.includes(player.id));
assert.equal(moles.length, 2);
assert.equal(townsfolk.length, 2);
for (const mole of moles) {
  const card = project(crew, mole.token);
  assert.equal(card.secret?.isImpostor, true);
  assert.equal(card.secret?.word, null);
  assert.equal(JSON.stringify(card).includes(crew.round.word), false);
}
for (const person of townsfolk) {
  const card = project(crew, person.token);
  assert.equal(card.secret?.isImpostor, false);
  assert.equal(card.secret?.word, crew.round.word);
}
assert.throws(() => apply(crew, { kind: "host" }, { type: "impostors", count: 1 }, rng), /преди рунда/);
const packed = project(crew, "host-token");
assert.equal(packed.impostorSetup?.count, 2);
assert.equal(packed.controls.bots, false);
assert.equal(JSON.stringify(packed).includes(crew.round.word), false);

assert.throws(() => seats("HATS", "hat", ["Ана", "Борис", "Вера"]), /поне 4/);
const hatPack = seats("HAT1", "hat", ["Ана", "Борис", "Вера", "Гошо"]);
assert.equal(hatPack.room.round?.phase, "teams");
if (hatPack.room.round?.game !== "hat") throw new Error("expected hat");
const [ana, boris, vera] = hatPack.players;
assert.ok(ana && boris && vera);
let hatRoom = apply(hatPack.room, { kind: "player", id: ana.id }, { type: "hat", move: "name", teamId: "a", text: "Червените" }, rng).room;
hatRoom = apply(hatRoom, { kind: "player", id: vera.id }, { type: "hat", move: "team", teamId: "b" }, rng).room;
assert.throws(() => apply(hatRoom, { kind: "host" }, { type: "hat", move: "ready" }, rng), /поне двама/);
hatRoom = apply(hatRoom, { kind: "player", id: vera.id }, { type: "hat", move: "team", teamId: "a" }, rng).room;
hatRoom = apply(hatRoom, { kind: "host" }, { type: "hat", move: "ready" }, rng).room;
assert.equal(hatRoom.round?.phase, "slips");
for (const player of hatPack.players) {
  for (let index = 0; index < 5; index += 1) {
    const text = player.id === ana.id && index === 0 ? "Ксенон" : `${player.name}-${index}`;
    hatRoom = apply(hatRoom, { kind: "player", id: player.id }, { type: "hat", move: "word", text }, rng).room;
  }
}
assert.equal(hatRoom.round?.phase, "play");
if (hatRoom.round?.game !== "hat") throw new Error("expected hat");
const listener = project(hatRoom, boris.token);
assert.equal(JSON.stringify(listener).includes("Ксенон"), false);
hatRoom = apply(hatRoom, { kind: "player", id: ana.id }, { type: "hat", move: "draw" }, rng).room;
if (hatRoom.round?.game !== "hat" || !hatRoom.round.heldId) throw new Error("expected a drawn slip");
const drawn = hatRoom.round;
const secret = drawn.slips.find((slip) => slip.id === drawn.heldId)?.text;
assert.ok(secret);
assert.equal(project(hatRoom, ana.token).hat?.word, secret);
assert.equal(JSON.stringify(project(hatRoom, boris.token)).includes(secret), false);
assert.equal(JSON.stringify(project(hatRoom, "host-token")).includes(secret), false);
const before = hatRoom.round.heldId;
hatRoom = apply(hatRoom, { kind: "player", id: ana.id }, { type: "hat", move: "skip" }, rng).room;
if (hatRoom.round?.game !== "hat") throw new Error("expected hat");
assert.notEqual(hatRoom.round.heldId, before);
assert.equal(hatRoom.round.hat.includes(before), true);
hatRoom = apply(hatRoom, { kind: "player", id: ana.id }, { type: "hat", move: "time" }, rng).room;
if (hatRoom.round?.game !== "hat") throw new Error("expected hat");
assert.equal(hatRoom.round.actorId, null);
assert.equal(hatRoom.round.cursor, 1);
assert.throws(() => apply(hatRoom, { kind: "player", id: ana.id }, { type: "hat", move: "got" }, rng), /обяснява/);
let guard = 0;
while (hatRoom.round?.game === "hat" && hatRoom.round.phase === "play" && guard < 200) {
  guard += 1;
  const live = hatRoom.round;
  if (!live.actorId) {
    const id = live.order[live.cursor];
    if (!id) break;
    hatRoom = apply(hatRoom, { kind: "player", id }, { type: "hat", move: "draw" }, rng).room;
  } else {
    hatRoom = apply(hatRoom, { kind: "player", id: live.actorId }, { type: "hat", move: "got" }, rng).room;
  }
}
assert.equal(hatRoom.round?.phase, "reveal");
const hatReveal = project(hatRoom, ana.token);
assert.equal(hatReveal.reveal?.type, "hat");
assert.ok(hatReveal.hat && hatReveal.hat.teams.some((team) => team.score > 0));

console.log("engine ok");
