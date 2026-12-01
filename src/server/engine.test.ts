import assert from "node:assert/strict";
import { wolfCard } from "@/lib/wolf-cards";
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

const pack = seats("WOLF", "werewolf", ["Ана", "Борис", "Вера", "Гошо", "Мира", "Тео"]);
assert.equal(pack.room.round?.game, "werewolf");
if (pack.room.round?.game === "werewolf") {
  const dealt = Object.values(pack.room.round.roles);
  assert.equal(dealt.filter((role) => role === "werewolf").length, 2);
  assert.equal(dealt.filter((role) => role === "seer").length, 1);
  assert.equal(dealt.filter((role) => role === "doctor").length, 1);
}
if (pack.room.round?.game === "werewolf") {
  const dealtCards = Object.values(pack.room.round.cards);
  assert.equal(new Set(dealtCards).size, dealtCards.length);
  const held = wolfCard(pack.room.round.cards[pack.players[0].id]);
  assert.ok(held);
  const owner = project(pack.room, pack.players[0].token);
  assert.equal(owner.wolf?.yourCard?.id, held.id);
  assert.equal(owner.wolf?.yourCard?.name, held.name);
  const hidden = JSON.stringify(project(pack.room, "host-token"));
  assert.equal(hidden.includes(held.name), false);
  assert.equal(hidden.includes(held.id), false);
}
const hostWolf = project(pack.room, "host-token");
assert.equal(hostWolf.wolf?.yourRole, null);
assert.equal(hostWolf.wolf?.yourCard, null);
assert.equal(hostWolf.wolf?.roster, null);
assert.equal(hostWolf.gameName, "Върколак");
assert.equal(JSON.stringify(hostWolf).includes("Гадател"), false);
assert.equal(JSON.stringify(hostWolf).includes("Лечител"), false);
assert.equal(JSON.stringify(hostWolf).includes("Селянин"), false);

let night = pack.room;
night = apply(night, { kind: "host" }, { type: "next" }, rng).room;
assert.equal(night.round?.phase, "wolves");
if (night.round?.game !== "werewolf") throw new Error("expected werewolf");
const wolves = night.round.alive.filter((id) => night.round?.game === "werewolf" && night.round.roles[id] === "werewolf");
const doctorId = night.round.playerIds.find((id) => night.round?.game === "werewolf" && night.round.roles[id] === "doctor");
const seerId = night.round.playerIds.find((id) => night.round?.game === "werewolf" && night.round.roles[id] === "seer");
const prey = night.round.alive.find((id) => night.round?.game === "werewolf" && night.round.roles[id] === "villager");
assert.ok(doctorId && seerId && prey);
for (const id of wolves) {
  night = apply(night, { kind: "player", id }, { type: "vote", targetId: prey }, rng).room;
}
assert.equal(night.round?.phase, "doctor");
night = apply(night, { kind: "player", id: doctorId }, { type: "vote", targetId: prey }, rng).room;
assert.equal(night.round?.phase, "seer");
const wolfId = wolves[0];
assert.ok(wolfId);
night = apply(night, { kind: "player", id: seerId }, { type: "vote", targetId: wolfId }, rng).room;
const seer = pack.players.find((player) => player.id === seerId);
const other = pack.players.find((player) => player.id !== seerId);
assert.ok(seer && other);
const seerPhone = project(night, seer.token);
assert.equal(seerPhone.wolf?.yourRole, "seer");
assert.equal(seerPhone.wolf?.mark?.wolf, true);
const otherPhone = project(night, other.token);
assert.equal(otherPhone.wolf?.mark, null);
assert.equal(project(night, "host-token").wolf?.mark, null);
assert.equal(otherPhone.wolf?.yourRole === "werewolf" || otherPhone.wolf?.allies.length === 0, true);
night = apply(night, { kind: "host" }, { type: "next" }, rng).room;
assert.equal(night.round?.phase, "dawn");
if (night.round?.game === "werewolf") {
  assert.equal(night.round.savedTonight, true);
  assert.equal(night.round.alive.length, 6);
}

let trial = night;
for (let step = 0; step < 12 && trial.round?.phase !== "discuss"; step += 1) {
  trial = apply(trial, { kind: "host" }, { type: "next" }, rng).room;
}
assert.equal(trial.round?.phase, "discuss");
if (trial.round?.game !== "werewolf") throw new Error("expected werewolf");
const firstWolf = trial.round.alive.find((id) => trial.round?.game === "werewolf" && trial.round.roles[id] === "werewolf");
const accuser = trial.round.alive.find((id) => id !== firstWolf);
const supporter = trial.round.alive.find((id) => id !== firstWolf && id !== accuser);
assert.ok(firstWolf && accuser && supporter);
trial = apply(trial, { kind: "player", id: accuser }, { type: "accuse", targetId: firstWolf }, rng).room;
trial = apply(trial, { kind: "player", id: supporter }, { type: "support" }, rng).room;
assert.equal(trial.round?.phase, "defense");
trial = apply(trial, { kind: "host" }, { type: "next" }, rng).room;
assert.equal(trial.round?.phase, "verdict");
if (trial.round?.game !== "werewolf") throw new Error("expected werewolf");
for (const id of trial.round.alive) {
  trial = apply(trial, { kind: "player", id }, { type: "lynch", yes: true }, rng).room;
}
assert.equal(trial.round?.phase === "asleep" || trial.round?.phase === "reveal", true);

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

console.log("engine ok");
