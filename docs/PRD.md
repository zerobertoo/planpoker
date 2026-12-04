# PRD: SprintKit

Dec 3, 2026 · José Roberto · amended Dec 4, 2026

This PRD was written for the planning poker (phase 1) under the name PlanPoker. The project is now SprintKit, a kit for sprint ceremonies, and the sections below were amended to match. `docs/SCRUMKIT.md` holds the reasoning and the closed decisions behind the amendments.

## Vision and scope

An open source toolkit for development teams, starting with planning poker: create a room, share the link and work together in real time. It starts simple and grows in phases.

Goals:

1. Publish a portfolio project on GitHub with a live demo.
2. Run locally with a single command.
3. Allow growth without rewriting the room rules.

Out of scope for phase 1: login, database, Redis, task queue, observer role, custom deck and integrations. (Since then: the custom deck, the retrospective room, moderation, teams and a small SQLite database were delivered, see "Phases".)

## Stack and structure

The stack is closed: a TypeScript monorepo, a React SPA and a Fastify backend that serves everything in one container.

| Area | Decision | Phase |
| --- | --- | --- |
| Monorepo | pnpm workspaces | 1 |
| Language and runtime | Strict TypeScript, Node.js | 1 |
| Frontend | React, Vite, React Router in declarative mode | 1 |
| Styling | Tailwind with custom tokens | 1 |
| Client state | Zustand | 1 |
| Backend | Fastify and Socket.IO | 1 |
| Validation | Zod in `packages/shared` | 1 |
| Room state | Memory, behind the `RoomStore` interface | 1 |
| Quality and tests | Biome, Vitest, GitHub Actions | 1 |
| Deploy | One Docker container on Dokploy | 1 |
| End-to-end tests | Playwright | 1 (one flow with two browsers; other flows come later) |
| Team storage | SQLite through the `node:sqlite` module built into Node, plain SQL, migrations tracked by `PRAGMA user_version` | 3 (amended) |
| Integration | GitHub Issues API | 4 |

Amendment: the original plan named Drizzle, `better-sqlite3` and Litestream for the database. The database now holds only teams and the song rotation, so the built-in module with plain SQL replaces them and no dependency was added. Backups are a copy of the file (or `VACUUM INTO`) from the mounted volume. Revisit Drizzle and Litestream if the history of estimates (phase 3) arrives.

```text
apps/
  web/                React and Vite
  server/
    src/socket/       Socket.IO handlers
    src/db/           SQLite team store
packages/
  room-rules/         pure rules, RoomStore and TeamStore
  shared/             types, events and Zod schemas
docker/
compose.yaml
pnpm-workspace.yaml
```

Dependency rules:

1. `room-rules` imports neither Fastify nor Socket.IO and depends only on `shared`. They are separate packages so the same rules can run in the browser (the demo on GitHub Pages). Only the interface of the team store lives there; the SQLite code stays in `apps/server`.
2. `web` and `server` import from `shared`, never from each other. Only `server` (and, in the demo, `web` in demo mode) imports `room-rules`.
3. Handlers only validate, call the rule, save and emit the new state.
4. `shared` and `room-rules` compile with the DOM lib because they also run in the browser.

## Phase 1: requirements and rules

Phase 1 delivers the full cycle: create a room, join, vote, reveal and start a new round.

| ID | Requirement |
| --- | --- |
| R1 | Create a room with your own name and a deck; the creator is the facilitator |
| R2 | Join through the link with just a name |
| R3 | See participants, connection status and who has already voted |
| R4 | Vote and change the vote while the round is open |
| R5 | The facilitator reveals the votes and starts a new round |
| R6 | After the reveal, show distribution, average, median and a consensus indication |
| R7 | Reload the page or reconnect without losing identity or vote |
| R8 | Copy the room link with one click |

Decks: Fibonacci (0, 1, 2, 3, 5, 8, 13, 21, ?, ☕) and T-shirt (XS, S, M, L, XL, ?, ☕). Later additions: modified Fibonacci, powers of two and a custom list.

Room rules:

1. The server is the source of truth.
2. Before the reveal, the value of a vote is never sent to other clients.
3. Only the facilitator reveals and resets; the server validates it.
4. If the facilitator stays disconnected for 60 seconds, the longest-connected participant takes over.
5. Average and median use numeric votes only; T-shirt shows the distribution only.
6. Consensus means all votes, ignoring ☕, are equal.
7. Repeated names get a number suffix.
8. Rooms with nobody connected expire after 2 hours.
9. Limits: 30 participants per room and names up to 30 characters.

Rules added with the kit (all rooms):

10. The facilitator can lock the room (newcomers are refused, people who already joined keep their place) and remove a participant. Removal bans the participant's token, so rejoining from the same browser is refused. In a retrospective the removed person's named cards, picks and draft go with them; their anonymous cards stay, cut off from any author, so removing someone never reveals who wrote an anonymous card.
11. Anonymous authors follow the same principle as hidden votes: the server stores the author of a retrospective card so the author can edit and delete it, but never sends the author of an anonymous card. An integration test checks every frame a client received.

## Retrospective room

A room has a `kind`: `poker` or `retro`. Both share participants, facilitator, timer, lock, removal and ban.

1. The facilitator defines the columns: 1 to 6, each with a title of up to 40 characters, which can be renamed, reordered, added and removed while people are writing. Removing a column removes its cards, drafts and picks. A room starts from a template chosen on the home screen (went well / can improve, start / stop / continue, 4Ls, mad / sad / glad). Titles, like card text, are what people typed and are never translated; only the interface is.
2. Cards are short (280 characters) and visible to everyone. At most 20 cards per person and 300 per room. While someone types, the others see the draft in the column (debounced, only once it has text, one draft per person); it becomes a card when sent and is dropped when the discussion starts.
3. Anonymous is the default for every card and draft. The author can show or hide their name on a sent card at any time; hiding sets the name back to `null`, so an anonymous card never has a name stored.
3a. Stickers: anyone can paste reactions on a card, in both stages, from a fixed set of seven (agree, important, love, funny, celebrate, confused, look). One per kind per person per card, removable by whoever pasted it. They are always anonymous: the server keeps the author only to enforce that rule and the view carries a count per kind and whether the viewer pasted it.
3b. Thrown objects: anyone can throw a paper plane, a paper ball, a tomato or confetti across the screen, in both stages. A throw has no target: it is a path over the board (a point, or an origin and a direction for the plane), never a person or a card. It is a broadcast the server does not store, carrying no participant id, and anonymous by default; the thrower can choose to show their name, which the server adds itself. Limits: one throw per 2 seconds and 15 per minute per person (kept across reconnects) and 40 per minute per room, and at most 6 animations at once on each screen. The facilitator can switch throws off for the room and each person can mute the animations for themselves (muted by default under reduced motion).
4. Two stages moved by the facilitator: writing and discussing. In the discussion stage each person picks at most one card per column to talk about; several people can pick the same card and everyone sees the count.
4a. Canvas: the board can be shown as a list or as a free canvas (a view choice each person keeps in their browser; narrow screens default to the list). On the canvas every card has a position in lane units (one lane per column, fixed card size, clamped to the canvas by `clampToCanvas`, shared by server and client). New cards take the first free spot at the top of their lane, regardless of who wrote them, so a position never reveals an author. The facilitator arranges the cards by default and can let everyone arrange (`arrangeMode`); arranging works in both stages. Reordering or removing a column moves its cards along. Keyboard users grab a card with Enter, move it with the arrows and drop it with Enter.
4b. Groups: dropping a card on another card creates a group (a topic), dropping it on a group joins it, and dragging it out onto empty canvas leaves the group. A group is an entity of the room with an optional title (up to 40 characters, never translated), a fixed footprint and a fan of its cards; moving the group carries its cards. A group with fewer than two cards is dissolved, the facilitator or anyone allowed to arrange can rename, move or ungroup it, and the Markdown export lists the groups under "Topics". Limits: 40 groups per room and 50 cards per group. Events: `retro:card:group`, `retro:group:rename`, `retro:group:move`, `retro:group:dissolve`. Group ids are generated by the server and nothing about a group reveals who wrote its cards.
4c. Live cursors and drags: while discussing, people see each other's cursor (the public avatar and name, nothing else) and see a card or group move while someone drags it, without any actor in the frame. They travel in a volatile, batched `retro:live` frame (100 ms tick, 30 events per second per person, never stored, logged or replayed). Cursors only exist in the discussing stage, are forced off while everyone may arrange, can be switched off by the facilitator (`retro:cursors:set`) and hidden by each person, and stop while the pointer is over a card. Events: `retro:cursor`, `retro:cursor:leave`, `retro:drag`, `retro:drag:end`.
4d. Canvas camera: each person zooms (25% to 200%) and pans the canvas on their own, like Jira or Excalidraw, to see the whole board or to read a card or group up close. The camera is local view state only (never sent, so the server and the protocol do not change); positions stay in lane units. Ctrl/Cmd plus the wheel (or a touchpad pinch) zooms at the pointer, a plain wheel still scrolls the page, and the background drag, Space plus drag, the middle button or two fingers pan. A toolbar offers zoom out, zoom in, the percentage (resets to 100%) and fit to content (never above 100%); the keys `+`, `-`, `0` and `Shift+1` do the same. Dragging, dropping and remote cursors stay correct at any zoom, and remote cursors keep their on-screen size.
5. A song can be set on the room: a pasted https link from YouTube, YouTube Music or Spotify. YouTube links play inside the page, in sync for everyone: the facilitator controls play and pause, each person controls their own volume (30% by default). Spotify links open in a new tab.
6. The result is exported as Markdown, generated in the browser, following each card's current visibility (anonymous cards without author).

## Teams and song rotation

1. A team has two secret links: an invite link (`/t/<secret>`) that only reads the roster and an admin link (`/a/<secret>`) that edits it, draws the next chooser and replaces the invite link. Secrets carry at least 128 bits and only their SHA-256 is stored, so a lost admin link cannot be recovered.
2. The rotation is a pure function in `room-rules`: nobody repeats inside a cycle, the person who closed the previous cycle cannot open the next one, a manual pick counts for the cycle and the admin can remove a name.
3. Teams persist in SQLite when `DATABASE_PATH` points to a mounted volume (`/data` in the image). Without it they live in memory. Rooms never persist.

## Data model and events

The server keeps the full state and sends each client a filtered view.

```ts
type Deck = 'fibonacci' | 'tshirt' | 'modified-fibonacci' | 'powers-of-two' | 'custom'
type Phase = 'voting' | 'revealed'

interface Participant {
  id: string            // public
  token: string         // secret, used to reconnect
  name: string
  connected: boolean
  joinedAt: number
}

interface RoomCore {
  id: string            // random and hard to guess
  locked: boolean
  bannedTokens: string[]
  facilitatorId: string
  participants: Record<string, Participant>
  emptySince: number | null
}

interface PokerRoom extends RoomCore {
  kind: 'poker'
  deck: Deck
  phase: Phase
  round: number
  votes: Record<string, string>   // participantId to card
}

interface RetroRoom extends RoomCore {
  kind: 'retro'
  stage: 'writing' | 'discussing'
  columns: { id: string; title: string }[]  // set by the facilitator, 1 to 6
  cards: RetroCard[]              // keeps authorId, never sent for anonymous cards
  drafts: Record<string, RetroDraft> // participantId to the card being typed; never persisted
  song: RetroSong | null
  picks: Record<string, string[]> // participantId to card ids, one per column
}

type Room = PokerRoom | RetroRoom

interface RoomStore {
  get(id: string): Promise<Room | null>
  save(room: Room): Promise<void>
  delete(id: string): Promise<void>
  list(): Promise<Room[]>
}
```

`RoomView` is the version sent to the client: no tokens and, while voting, only `hasVoted` per participant plus the viewer's own vote. In a retrospective, an anonymous card or draft has `authorName: null` and only the viewer receives a `mine` flag on their own cards. A draft's id is not the participant id.

| Event | Direction | Data | Response or effect |
| --- | --- | --- | --- |
| `room:create` | client to server | `name`, `kind`, `deck` (poker) or `columns` (retro titles) | `roomId`, `participantId`, `token` |
| `room:join` | client to server | `roomId`, `name`, optional `token` | `participantId`, `token` |
| `vote:cast` | client to server | `card` or `null` | Records or removes the vote |
| `round:reveal` | client to server | none | Moves the phase to `revealed` |
| `round:reset` | client to server | none | Clears votes and increments the round |
| `timer:start`, `timer:stop` | client to server | seconds | Starts or stops the shared timer |
| `facilitator:transfer` | client to server | `participantId` | Hands the room over |
| `participant:remove` | client to server | `participantId` | Removes and bans a participant |
| `room:lock` | client to server | `locked` | Locks or unlocks the room |
| `retro:card:add`, `retro:card:edit`, `retro:card:delete` | client to server | column id, text, optional anonymity (default anonymous) or card id | Manages cards |
| `retro:card:visibility` | client to server | `cardId`, `anonymous` | The author shows or hides their name |
| `retro:draft:update`, `retro:draft:clear` | client to server | column id, text, anonymity | Shows or removes the draft being typed (own rate limit) |
| `retro:column:add`, `retro:column:rename`, `retro:column:move`, `retro:column:remove` | client to server | title, column id, position | The facilitator edits the columns while writing |
| `retro:sticker:set` | client to server | `cardId`, `kind`, `on` | Pastes or removes the sender's sticker |
| `retro:throw` | client to server | `kind`, `from`, `to`, `named` | Throws an object across the screen (not stored, own rate limits) |
| `retro:throws:set` | client to server | `enabled` | The facilitator switches throws on or off |
| `retro:stage:set` | client to server | `stage` | Moves the retrospective forward |
| `retro:pick` | client to server | `cardId`, `picked` | Picks a card to talk about |
| `retro:song:set` | client to server | link, optional title and artist, or `null` | Sets or clears the song |
| `room:state` | server to client | `RoomView` | Sent after any change |
| `retro:thrown` | server to client | `id`, `kind`, `from`, `to`, `authorName` or `null` | A throw, sent once to the people in the room and never replayed |
| `room:removed` | server to client | none | The participant was removed |

Every client event answers with an acknowledgement: `{ ok: true, data }` or `{ ok: false, error }`. Errors: `ROOM_NOT_FOUND`, `ROOM_FULL`, `FORBIDDEN`, `INVALID_PAYLOAD`, `INVALID_PHASE`, `RATE_LIMITED`, `UNAUTHORIZED`, `ROOM_LOCKED`, `BANNED`, `WRONG_MODE`.

Teams use a small HTTP API under `/api/teams` (create, read by invite or admin secret, roster, draw, choose, rotate the invite link), rate limited like room creation.

The token stays in `localStorage`, separate per room.

## Interface, quality and deploy

The home page creates a poker room or a retrospective. The room lives at `/r/:roomId` and asks for a name from anyone arriving through the link. Teams live at `/team`, `/t/:secret` and `/a/:secret`. Room and team links are served with `noindex`.

The poker room shows participants with their cards, the deck at the bottom, the facilitator actions and the summary after the reveal. The retrospective shows the columns the facilitator defined, the song card, the export button and the people. Everything must work well on phones and with the keyboard, and no native `select` or `datalist` is used.

Theme tokens, with an equivalent dark variant:

1. Accent `#2f6f5e` and light background `#f4f6f2`.
2. Serif headings, sans serif body, monospace numbers and labels.

Quality:

1. Unit tests for every rule in `room-rules`.
2. Integration tests with two Socket.IO clients proving that hidden votes and anonymous authors do not leak.
3. CI with lint, type check, tests and build; a Playwright flow with two browsers.

Deploy: a multi-stage build; Fastify serves the frontend, Socket.IO, the team API and `GET /health` on the same port, set by `PORT`. Restarting the server erases active rooms, and the README says so. Teams survive restarts only with a volume on `/data`; `compose.yaml` mounts one.

## Phases and acceptance criteria

Each phase only starts when the previous one is published and CI is green.

| Phase | Delivery | Done when |
| --- | --- | --- |
| 1 | Full voting cycle | R1 to R8 work between two browsers, `pnpm dev` brings everything up, the demo is live and the README has instructions and a GIF. Delivered |
| Kit 1 | Room kind and moderation | Lock and remove work in both modes. Delivered |
| Kit 2 | Retrospective room, in memory | Two clients write, stay anonymous and pick. Delivered |
| Kit 3 | Teams, song rotation and SQLite | The rotation survives a restart with a volume. Delivered |
| Kit 4 | Song card and Markdown export | The link is cleaned and the export hides anonymous authors. Delivered |
| 2 | Task queue with text or CSV import, observer, divergence round | A team estimates a whole list without leaving the room; Playwright covers the flow. Not started |
| 3 | History of estimates, calibration and reference tasks | History survives restarts and the restore of a backup was tested. Not started; the SQLite base exists |
| 4 | GitHub Issues integration; Redis only if there are several instances | Issues are imported and receive the estimate as a label. Not started |

The maintainer orders phases 2 to 4 against new retrospective ideas.

## Instructions for Claude Code

Do not add dependencies or features outside this document without asking first.

## Open

- [x] Project name: SprintKit
- [ ] License (suggestion: MIT)
- [x] Language of the interface and README (English, with a pt-br README)
- [ ] Confirm the proposed values: 60 seconds, 2 hours and 30 participants
