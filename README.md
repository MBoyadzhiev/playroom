# PLAYROOM

PLAYROOM is a browser party-game table. One person opens a room. Everyone else joins from a phone with a short code or a QR code. There are no accounts, no app install, and no payments.

Some games are played only from the phones around the table. Two of them want one shared screen, because everyone has to look at the same timer or the same drawing.

The interface is in Bulgarian.

## Games

### Around the table

These open on the phone of the person who created the room. That phone starts the round and moves it forward. Other people join with the code. A television is optional.

| Game | Players | What happens |
| --- | --- | --- |
| Най-вероятно | 2+ | A sentence appears: “Who is most likely to…”. Everyone secretly points at one person, including themselves. The person with the most votes scores 1. A tie at the top scores everyone who tied. |
| Импосторът | 3+ | Almost everyone receives the same secret word. One person does not, and knows they are the impostor. The word never appears on a shared screen. Each person says one related word out loud. Then everyone votes. The impostor is caught only on a strict majority. |
| Кой го каза? | 3+ | Everyone writes a short answer to the same question. The answers are shown one by one without a name. Guessing the author scores 1. The author scores 1 for every wrong guess. |
| Разцепи стаята | 2+ | A dilemma has two sides. Everyone picks in secret. The larger side scores 1 each. An exact tie scores nobody. |
| Върколаци | 6+ | Each phone receives a different character card: a name, a trade, and a painted portrait. The deck is one seer, one doctor, two werewolves, and villagers. Above 15 players, one extra werewolf is added for every 4 people. Night order is werewolves, then the doctor (who may save themselves), then the seer. A saved victim is announced only as “someone was saved”. An accusation needs a second. The accused has 30 seconds. A lynch needs more than half of the living. The village wins when every werewolf is dead. The werewolves win when the living werewolves equal or outnumber everyone else. |

### On one screen

Open these on a laptop that everyone can see. Phones are the controllers.

| Game | Players | What happens |
| --- | --- | --- |
| Пет секунди | 3+ | One player has five seconds to say three things from a category out loud. Everyone else judges. It passes only if “yes” beats “no”. Players can add up to three categories each in the lobby. They join the pool immediately and stay hidden until drawn. |
| Рисувай и познай | 2+ | One phone sees a word and draws with a finger. The drawing appears on the shared screen. Letters and numbers are not allowed. The first exact guess scores 1 for the guesser and 1 for the drawer. |

Each game also has a longer rules sheet inside the app, opened from **Правила** on the card or inside the room.

During a round, every phone and the shared screen show a short briefing: what this moment is, what the room is doing, and what you personally should do.

## How a room works

1. On the home page, pick a game and open a room.
2. The browser that opened the room keeps a host token in `localStorage`. That browser can start the game, add stand-in bots, and advance phases.
3. Other phones open `/p/CODE` or scan the QR code, type a nickname, and receive a player token.
4. The server is the authority. Secret words, werewolf roles, and the current drawing word are sent only to the phone that is allowed to see them.
5. Phones stay in sync with a server-sent event stream, and they also poll every few seconds so a dropped stream does not freeze the table.
6. During a game, the host and player screens show a player roster; it is hidden in the lobby. Player requests and event-stream connections refresh presence; without a refresh for 15 seconds, a player appears inactive. This status does not remove them from the room or round.
7. Rooms and presence live in the memory of the Node process. They disappear when that process stops, and rooms are dropped after four hours without activity.

Bots exist so a room can be tried without a full table. They play the obvious moves. They are not a substitute for people.

## Technologies

- **Next.js 16.4** with the App Router and Turbopack in development. Route `params` are promises. This release differs from older Next.js apps; the notes in `AGENTS.md` point at the local docs in `node_modules/next`.
- **React 19** for the screens.
- **TypeScript 5**.
- **Tailwind CSS 4**, plus a small amount of custom CSS for the game cards, the cue panel, and the moving portraits.
- **Node.js** runtime for the API routes (`runtime = "nodejs"`). The room engine uses an in-memory `globalThis` store so route handlers in one process share the same rooms across hot reload.
- **Server-sent events** on `GET /api/rooms/[code]/stream` for live updates. Player and host tokens travel as query parameters because `EventSource` cannot set headers.
- **`qrcode`** draws the join code.
- **Google fonts** Unbounded and Manrope, including Cyrillic, loaded by `next/font`.
- No database, no authentication provider, and no payment code.

## Repository layout

```text
src/app                pages and route handlers
src/app/api/rooms      create a room, read it, post an action, open the event stream
src/components         home screen, host screen, phone, cards, drawing pad
src/lib                game list, shared view types, werewolf card names, room codes
src/server/engine.ts   room rules for the first three games, scoring, and the action switch
src/server/party.ts    Split, Five Seconds, Draw, and Werewolf
src/server/view.ts     the public snapshot a host or a phone is allowed to see
src/server/cue.ts      the plain-language “what is happening” text
src/server/store.ts    in-memory rooms, the event fan-out, and bot timers
public/cards           werewolf portraits
src/server/engine.test.ts
```

A room action is a small JSON body: `{ token, type, ... }`. The engine clones the room, applies the action, and the store publishes a new revision. Clients ignore a snapshot whose revision is older than the one they already show, so a slow response cannot rewind a newer event.

## Requirements

- Node.js 20 or newer. The project was built with Node 24.
- npm 10 or newer.

## Run it

From the project directory:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To use another port:

```bash
npx next dev -p 3210
```

### Phones on the same Wi-Fi

`localhost` on a phone is the phone itself, not your computer. Open the dev server from the computer’s LAN address, for example `http://192.168.1.20:3000`, and create the room from that address. The QR code uses the origin of the page that created the room, so phones then scan a link they can actually open.

The computer and the phones must be on the same network. A guest network that blocks device-to-device traffic will not work.

### Production build

```bash
npm run build
npm start
```

Rooms are still stored in the memory of that one Node process. More than one server instance would not share rooms. There is no persistence across a restart.

### Checks

```bash
npx tsc --noEmit
npx eslint src --max-warnings 0
npx tsx src/server/engine.test.ts
npx tsx src/server/store.presence.test.ts
```

`tsx` is not a saved dependency. `npx` downloads it for the test run. The test file drives the engine directly: votes, secret projection, werewolf roles, a doctor save, and a seer result that only the seer can see.

## Werewolf cards

Each dealt character has a unique name and a portrait in `public/cards`. The portrait is a painted still. On the phone it slowly drifts and a light passes across it, so the card does not sit completely still. If a portrait file is missing, the phone falls back to a drawn scene.

Only that player’s phone receives their card. The shared screen does not learn who holds which portrait until the game ends and the roles are turned over.

## Limits worth knowing

- Player cap is 16.
- Room codes are 4 characters from an alphabet that skips easily confused glyphs (`0`, `O`, `1`, `I`).
- Restarting `npm run dev` enough to recycle the Node process drops the rooms.
- The host token and the player token live in `localStorage` on that browser. Clearing site data means that browser has to rejoin.
