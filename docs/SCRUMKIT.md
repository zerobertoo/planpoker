# SprintKit: from planning poker to a sprint kit

Status: **mapping only, nothing is implemented.** This document records what was decided with the maintainer and what is proposed. Where it conflicts with `docs/PRD.md` or `PRODUCT.md`, the conflict is flagged in its own section; neither file is edited here.

Labels used below: priority is **Required**, **Desirable** or **Later**; effort is S (under a day), M (one to three days) or L (more). Items marked *(my call)* were decided by the assistant when the maintainer delegated the choice, and can be reopened.

## 1. Ceremonies and scope

| Ceremony | What it is | In the kit? |
| --- | --- | --- |
| Sprint Planning | Estimating and choosing work for the sprint. Planning poker is the estimation part of it. | Already built (the poker). |
| Sprint Retrospective | The team looks inward: what went well, what to improve. | **Yes.** |
| Sprint Review | The product owner shows what was delivered to stakeholders. | **No.** The PO builds slides outside the tool. It can come back as a "Later" item. |

How the maintainer's team works today, which this design follows instead of a generic retro template:

1. The product owner (PO) runs it. The poker happens every Thursday; the retrospective is a separate meeting at the end of each sprint (10 working days, so every two weeks).
2. There are two columns: "what went well" and "what can improve".
3. Each person writes cards with very short text. Cards are visible to everyone as they are written.
4. The author of each card decides whether their name shows or the card stays anonymous.
5. Afterwards each person picks one card per column to talk about (sometimes one card in total), agreeing or disagreeing. Several people can pick the same card. There is no speaking order and nothing is marked down today; the conversation is spoken.
6. A timer runs. While people think and write, one person plays a song just to lighten the mood.
7. That person is chosen by the PO before the meeting, so they can prepare. Nobody repeats until everyone has chosen; then a new cycle starts, and whoever went last in a cycle cannot go first in the next.

## 2. Goals, non-goals and anti-goals

Goals:

1. A retrospective room that mirrors the team's ritual with the least friction possible: a link and a name, no account.
2. Reuse the room, facilitator, timer and i18n that already exist.
3. A fair song rotation that survives between retros.
4. Keep the poker untouched in behavior and without a database.

Non-goals:

1. The Sprint Review.
2. Login or accounts.
3. A music player, a streaming integration or hosted audio.
4. Long text, rich text, images or attachments in cards.
5. Integrations (Jira, Slack and similar), sentiment analysis, AI, rankings of people.
6. A history of cards on the server. Only the song rotation persists.

Anti-goals (a failure even if it works):

1. The server ever reveals the author of an anonymous card, in state, logs or export.
2. The rotation becomes a performance metric. It stores only who already chose a song.
3. The poker becomes more complex or gains a database dependency.

## 3. Candidate features

| Feature | Priority | Effort | Why, in terms of the ritual |
| --- | --- | --- | --- |
| Room `kind` (`poker` or `retro`), home with two entries | Required | M | They are separate meetings. |
| Two fixed columns | Required | S | It is the team's real structure. |
| Short text cards (about 280 characters), visible at once | Required | M | Everyone writes and sees live. |
| Per-card anonymity chosen by the author | Required | M | The team's own rule. |
| Edit and delete your own card | Required | S | Fixes typos; the server checks authorship. |
| Two stages, write then discuss, advanced by the PO | Required | S | The PO conducts. |
| "I want to talk about this" pick, one per column or one in total, with a visible count | Required | M | The heart of the discussion stage. Several people can pick the same card. |
| Timer started by the facilitator | Required | S | Reuses the poker timer on the server. In the retro the facilitator gets a larger panel with a progress ring, a "+1 min" that extends the running timer (up to the same 30 minute ceiling) and a stop button. *(my calls)* Everyone hears a short chime at zero, synthesized in the browser with no audio file or package, and each person can mute it (kept in the browser). A timer stopped early stays silent. |
| Song picker draw with cycle rotation | Required | M | Decided. The PO picks the person or draws; the person is highlighted. |
| Team with persisted rotation (SQLite) | Required | M | Decided. See sections 6 and 7. |
| Remove, ban, lock the room, rotate the invite link | Required | M | Decided. See section 7. |
| Song as a pasted link | Required | S | See section 5. |
| Export the result as Markdown | Desirable | S | See section 6. |
| Waiting room (admit or refuse each person), off by default | Desirable | M | Decided as optional. See section 7. |
| Quick card entry (Enter sends, several in a row) | Desirable | S | Less friction on a phone. |
| Show who has no card or no pick yet | Desirable | S | Helps the PO decide when to advance. Counts only, never anonymous authorship. |
| Per-stage timer | Later | S | One timer is enough at first. |
| Hide others' cards while writing, reveal on advance | Later | M | The team wants them visible. A possible room option. |
| Group or merge cards | **Delivered** | L | Moved up from Later: on the free canvas, dropping a card on another creates a group (a topic), with live cursors and drags and a local zoom and pan. The rules are in the PRD (items 4a to 4d). |
| Configurable columns | **Delivered** | M | Moved up from Later: the facilitator defines 1 to 6 columns from a template, with live drafts and a name that can be shown or hidden later. The rules are in the PRD ("Retrospective room"). |
| Action items | **Delivered** | M | Moved up from Later, after the team's Jira retro board: a table of problem, action, owner and done, under the board. *(my calls)* Anyone in the room adds, edits, assigns and ticks an item; only its creator or the facilitator deletes it. The owner must be in the room and is shown with the avatar. Items are in every stage, up to 30 of 280 characters per field, and go in the Markdown export as a checklist. The creator never leaves the server, only a `mine` flag. |
| Points voting on cards | Later | M | The "want to talk" pick already does this job. |
| Speaking order draw | Later | S | There is no order in the ritual. |
| Embedded YouTube player, click to load | **Delivered** | M | Moved up from Later (#41). The facilitator plays and pauses for everyone, each person keeps their own volume (30% by default), and someone who joins late catches up to the room's position. It was hidden for a while; it is back on after a three-browser check of play, pause and a late joiner, with no console errors. Spotify stays an external link. |

## 4. Architecture

### 4.1 What exists today (verified in the code)

1. `Room` (`packages/room-rules/src/types.ts:18-30`) mixes a generic core (`id`, `facilitatorId`, `participants`, `timer`, `emptySince`) with poker fields (`deck`, `cards`, `phase`, `round`, `votes`). `Participant`, `RoundTimer` and `RoomStore` are generic.
2. The protocol (`packages/shared/src/protocol.ts:32-45`) is flat: `room:create`, `room:join`, `vote:cast`, `round:reveal`, `round:reset`, `timer:start`, `timer:stop`, `facilitator:transfer`, and one server event, `room:state`. The error codes are a fixed list (`protocol.ts:10-18`).
3. The web has one route per room and one store listening to `room:state`. The poker components live in `components/poker/`.
4. The Dockerfile has no volume and runs as `USER node` (`docker/Dockerfile:57`), and the pnpm filters name `@planpoker/*` (lines 28 and 37).
5. The CSP is `default-src 'self'` with no `frame-src`, and the referrer policy is `no-referrer` (`apps/server/src/app.ts:93` and `:105`).

### 4.2 Approaches considered

| Approach | Trade-off | Verdict |
| --- | --- | --- |
| **A. One room with `kind` and a shared core** inside `room-rules`, with poker and retro rules in their own folders and namespaced events (`retro:card:add` and so on) | Reuses the timer, presence, store, routes and rate limit. The union grows and fixtures touch every mode. Effort M. | **Chosen** *(my call)*. |
| B. A package per mode, each with its own store and protocol | Duplicates participants, timer and facilitator. Needs new dependency rules in the PRD. Effort L. | Rejected. |
| C. A new `room-core` package that poker and retro rules consume | Cleanest in the long run, but heavy: new package, Dockerfile copies, PRD rules. Effort L. | Rejected for now. Extract it only if a third mode appears. |

### 4.3 What changes with approach A

1. **`packages/shared`**: `kind` in the create payload and in `RoomView` (a union discriminated by `kind`, then by `phase` inside poker), retro schemas and events, new error codes (for example `WRONG_MODE`, `BANNED`, `ROOM_LOCKED`). The server still sends codes, never text.
2. **`packages/room-rules`**: split into `core/` (join, facilitator, timer, removal, lock), `poker/` and `retro/`, plus the pure rotation draw. It still depends only on `shared` and still runs in a browser. The SQLite repository is **not** here, only its interface.
3. **`apps/server`**: the handlers split into `register-core`, `register-poker` and `register-retro`, each checking `room.kind`. A new `src/db/` holds the SQLite implementation.
4. **`apps/web`**: the room route dispatches on `view.kind`. The store stays single. New retro components, and copy added to both dictionaries from the start.
5. **Demo on GitHub Pages**: it imports `room-rules`, so it would need to support the retro. Keep the poker demo only at first *(my call)*.

### 4.4 Reuse map

| Piece | Reused as is | Needs change |
| --- | --- | --- |
| Participants and reconnect token | Yes | Add a `removed` and `banned` notion. |
| Facilitator and the 60 s takeover, manual handover | Yes | None. In the team model the facilitator is whoever holds the admin link. |
| Timer and its scheduler | Yes | None for the first version. |
| i18n | Yes | New keys in `en` and `pt-BR`. |
| Rate limiter, access code, room cap | Yes | New events join the limiter. |
| Room expiry | Yes | None. Retro rooms stay in memory. |

## 5. Music

The song only has to be there while people think and write. It does not need high quality. The first version was a link only; the synchronized player described under the update below replaced that for YouTube.

| Option | Effort | Dependencies | Cost | Risk | CSP |
| --- | --- | --- | --- | --- | --- |
| **(a) Pasted link, "open in a new tab"** | S | 0 | none | Low | No change |
| (c) Text only (title and artist) | S | 0 | none | Minimal | No change |
| (b) Iframe embed (YouTube, Spotify) | M | 0 | none | Third-party cookies and tracking, IP exposure, embed blocked by owners, visible player required | Needs `frame-src` and a referrer change |
| (d) Direct `<audio src>` | S to M | 0 | none | High: arbitrary hosts, copyright, weaker CSP | `media-src` for any host |
| (e) Playlist per sprint | M | 0 | none | Same as (a) | Needs persistence |

**Chosen for the first version: (a) plus (c)** *(my call)*. The drawn person pastes a link and optionally types a title and artist. Everyone sees a "Song from X" card with an "Open in a new tab" button. People who want to hear it together can share their screen in the meeting.

Link handling:

1. Accept only `https:`, parse with `new URL()`, never build HTML from the string.
2. Server-side allowlist of hosts (`youtube.com`, `youtu.be`, `music.youtube.com`, `open.spotify.com`), a length limit, and the existing rate limit.
3. Drop the query string (tracking parameters).
4. Render with `rel="noopener noreferrer nofollow"` and show the host.
5. The title and artist are always escaped text.

**Update: synchronized YouTube player.** The maintainer asked for the song to play inside the page, in sync for everyone. YouTube links now render the visible player (`youtube-nocookie.com`, player API on) and Spotify links stay as an external link, because the Spotify embed has no volume control.

1. The facilitator is the only one who plays, pauses or seeks (`retro:song:playback`). The server keeps `playing`, `positionMs` and the time of that update, and the room view advances the position with the server clock, so a late joiner lands in the right place.
2. Volume is individual: it never goes to the server, starts at 30% and is remembered in `localStorage`.
3. Every client corrects drift every 2 s (play/pause state at once, a seek only past 3 s of drift).
4. The CSP gains `frame-src https://www.youtube-nocookie.com` and nothing else; `script-src` stays `'self'` (the page talks to the player with `postMessage`, no outside script). The iframe sets `referrerpolicy="strict-origin-when-cross-origin"` to avoid YouTube error 153, and a privacy notice sits under the player.
5. Browsers only allow sound after a click on the page, so a person who has not interacted yet may need to press play inside the player once.
6. A dedicated music server (Lavalink or NodeLink) does not fit: it streams audio to Discord voice channels, not to browsers, and it would take YouTube audio out of the visible player that the YouTube policy requires.

Facts to treat with care:

1. From the YouTube policy pages read by the research: the embedded player must stay visible, and playing audio only from a hidden or background player is not allowed. That is why option (b) is not chosen.
2. **Not verified**: that listeners who are not logged in to Spotify only get a 30 second preview, and how much `youtube-nocookie.com` reduces tracking. Confirm both before the embed is ever built.

## 6. Persistence

1. **Retro rooms stay in memory**, like the poker. A retro does not need to outlive the meeting.
2. **The result is exported, not stored.** A Markdown export, generated in the client from what everyone already sees, is enough: title, date, the two columns with their cards (author only when the card is not anonymous), the "want to talk" count per card, who chose the song and the title or link. Anonymous cards are exported without author. No extra data leaves the server.
3. **Only the team and its song rotation persist**, in SQLite on the server. A history of cards would be a later decision.

### 6.1 SQLite

1. **Use `node:sqlite`**, built into Node 26.14 (`DatabaseSync`). A short script run during the research opened a database, created a table, inserted and selected with no flag and no warning. This avoids `better-sqlite3`, a native module that has to build on Alpine and in CI.
2. **No Drizzle and no Litestream in this slice.** Plain prepared SQL, migrations tracked with `PRAGMA user_version`, backup by copying the file or `VACUUM INTO`.
3. **A separate repository, not `RoomStore`.** `TeamStore` is an interface in `room-rules`, with `SqliteTeamStore` in `apps/server/src/db/` and an in-memory one for tests.
4. **Docker**: a `DATABASE_PATH` variable (for example `/data/sprintkit.db`), a `VOLUME /data` owned by `node`, and a named volume in the run command and compose. CI does not change, because `node:sqlite` is built in; tests use `:memory:` or a temporary file.
5. **Stability**: the Node documentation lists `node:sqlite` as Stability 1.2, release candidate, since v25.7.0, and it needs no flag (read from the official page; the last 16 KB of the page were not read). It is not yet "stable", so the repository is isolated behind the `TeamStore` interface and a change of engine would not touch the rules.
6. **Without the volume**, the server still works; rooms are ephemeral as before and only the rotation is lost on restart. The README says so.

## 7. Teams, access and moderation

There is no login, so the server needs a key to find the right rotation two weeks later.

### 7.1 The team

1. The PO creates a team once. It has **two secret links** *(my call on the split)*:
   1. **Invite link** (`/t/<invite secret>`): opens the team's retros and lets a person join.
   2. **Admin link** (`/a/<admin secret>`): conducts the retro, draws the song picker, and moderates. The PO keeps it. Handing the retro to someone else means handing over this link; the rotation history stays the same.
2. Secrets are random with at least 128 bits. The database stores **only their hashes** (SHA-256), so a leaked database does not leak working links *(my call)*.
3. Losing the admin link loses admin rights. There is no recovery without accounts, and the README says so.
4. Poker rooms stay standalone and do not need a team.

### 7.2 Keeping out bots and unknown people

The administrator must be able to remove or block anyone suspicious, or prevent it from happening. Four layers add up:

| Layer | What it does | Limit |
| --- | --- | --- |
| **Remove and ban** | The admin removes a participant. The ban applies to that participant's token in that room. | Without login, someone can return with another name and token. A ban alone is not enough. Banning by IP is not used: people at one company share an address. |
| **Lock the room** | One click blocks new entries. People already inside keep their place, including reconnecting with their own token. | It does not help if the intruder is already inside. |
| **Rotate the invite link** | Creates a new invite link and invalidates the old one. History and admin link stay. | People who already joined are not affected. |
| **Waiting room** (optional, off by default) *(my call)* | A person who arrives through the link waits until the admin admits or refuses them. Someone already admitted reconnects without the queue. | The PO admits people one at a time each retro. |

Removal and locking move into the shared core, so they also apply to the poker. This brings forward the "remove a participant" item that `docs/ROADMAP.md` left as Later.

### 7.3 The song rotation

1. A person is identified by their **normalized name inside the team** (trimmed, case-insensitive). Without login there is nothing stronger.
2. The pool for a draw is the participants **present** in the room.
3. A cycle holds the names that already chose. When no present participant is left unchosen, a new cycle starts, and **the last chooser of the previous cycle is excluded from the first draw of the new one** (except in a team of one).
4. A person who joins in the middle is simply part of the pool; one who leaves is not. *(my call)* The team keeps a **roster** of the normalized names it has seen. A cycle only rolls over when every name on the roster has chosen, so someone absent from one retro keeps their turn for the next one. The admin can remove a name from the roster (for example, someone who left the team), and a new name joins the current cycle. In a draw, only present roster members are candidates.
5. The PO can choose a person manually instead of drawing; a manual choice also counts in the cycle.
6. The draw and the rotation are a **pure function in `room-rules`**, covered by unit tests with no database.
7. Only names and the order of choice are stored. The rotation is never shown as a ranking.

### 7.4 Privacy rule for anonymous cards

The server stores the author of every card, so people can edit and delete their own, but **never sends the author of an anonymous card** to other clients. This is the same rule as a hidden vote in the poker, and it gets the same kind of two-client integration test. It also covers logs and the export.

## 8. Name and identity

**Decided: rename to `sprintkit`, before the v0.1.0 tag.** The poker then ships already named SprintKit, as a module ("SprintKit Poker"), and the changelog does not need to explain a rename.

Research results (read-only):

1. **`scrumkit` was dropped after a web search.** Two products with that exact name already cover the same ground: `scrumkit.dev` (retros and planning poker, in development, license not stated) and a free planning poker plus retro board at `aiocean.io/products/scrumkit`. Using it would confuse users and invite a naming dispute.
2. **`sprintdeck` was dropped too.** At least two products already use it (`sprintdeck.jadev-corp.com`, a planning poker and picker wheel, and `SprintDeck_V2` on GitHub, a ceremonies hub), plus several small repositories.
3. **`sprintkit` is the chosen name** *(my call)*. A search for planning poker and retro tools found no product with that name. On GitHub there is no `zerobertoo/sprintkit`, and the existing `sprintkit` repositories are unrelated (a Python client for Sprint's network APIs, a Claude Code plugin and empty repositories). The npm package name is free. It keeps the "kit" idea and says "sprint" without using the word "scrum", which also avoids any doubt about that word.
4. Also free on GitHub and npm: `sprintroom` and `scrumroom`, but a "sprintroom" tool for Windows already exists, so they were not chosen.
5. No npm scope needs to be registered. The `@sprintkit/*` packages are internal workspace names and are not published.
6. **Not verified**: official trademark registries (USPTO, INPI) were not searched. The search above is a web search, not legal advice. The word "scrum" is the name of an open framework and the Scrum Guide is under Creative Commons; the trademarks found cover certifications and courses (for example Scrum Alliance and Scrum.org marks), not the bare word. Avoiding the word altogether removes that question.
7. Domains do not matter, since the maintainer uses their own. `ritual` (npm name taken, well-known brand) and `retropoker` (too narrow) were rejected earlier.

What changes (about 130 occurrences in 61 files, plus the lockfile):

| Front | What changes | Who |
| --- | --- | --- |
| GitHub repository | `zerobertoo/planpoker` becomes `zerobertoo/sprintkit`. The repository redirects web, git and API. **GitHub Pages does not redirect**, so the landing answers at the new address and the old one gives 404. The repository homepage needs updating. | The maintainer: `! gh repo rename sprintkit`. A remote action, not run by the assistant. |
| Social preview | Regenerate the image (`scripts/render-social-preview.mjs`, `og-image.png`) with the new name and wordmark, then upload it again in the repository settings. Images already cached by social networks keep the old name for a while. | The assistant generates the files; the maintainer uploads. |
| References to "planpoker" | Packages `@planpoker/*` (about 55, including `--filter` in `package.json` and the Dockerfile and the lockfile), `localStorage` keys (6), app `index.html`, both READMEs, landing pages (about 20), Docker commands, `DEPLOY.md`, `PRD.md`, `PRODUCT.md`, templates, scripts, changelog and security policy. The logo, social image and recorded demo, if they show the name. | The assistant, in one dedicated PR, with CI as the safety net. |

Notes:

1. `localStorage` keys (`planpoker:theme`, `planpoker:preferences`, `planpoker:language`, `planpoker:session:*`) change, so saved theme, language and sessions are lost. Acceptable with no tag and no outside users; the maintainer's own instance reopens its rooms.
2. The wordmark art weighs more than the text: the logo and wordmark need a new design pass.
3. `PRODUCT.md` says "PlanPoker (final)". It records the rename as a new decision instead of contradicting it.

## 9. Conflicts with the PRD and PRODUCT.md

| Item | Conflict | Proposed update |
| --- | --- | --- |
| Database | `PRD.md` puts the database outside phase 1 and SQLite, Drizzle, `better-sqlite3` and Litestream in phase 3. `PRODUCT.md` and the READMEs say "no database". | Bring a slice of phase 3 forward: SQLite for teams and rotation only. Update the roadmap and the wording. |
| Stack | The PRD names `better-sqlite3`, Drizzle and Litestream. This design uses `node:sqlite` with plain SQL. | A stack change that needs the maintainer's approval, recorded in the PRD. No `pnpm add` is involved. |
| Where the database lives | The PRD puts `db/` in `apps/server` only from phase 3, and `room-rules` must run in a browser. | `db/` arrives earlier. The SQLite code stays in `apps/server`; only the interface is in `room-rules`. |
| Room model and events | The PRD data model and event table assume poker. | Add `kind`, the retro model and its events. |
| "Rooms live in memory, restarting erases them" | `PRODUCT.md` and the README say it. | Still true for rooms. The team and rotation persist when a volume is mounted. |
| Product and audience | `PRODUCT.md` describes teams estimating tasks. | Reword purpose, users and positioning for a sprint kit. |
| Name | `PRODUCT.md` says "PlanPoker (final)". | Record the rename to SprintKit. |
| Language | The PRD is in Portuguese. | Translate it when it is next edited. |
| Privacy principle | "Nobody sees others' votes before the reveal" has a parallel in anonymous authors. | Add it as a product principle with its test. |
| Demo on Pages | The demo imports `room-rules` and would need the retro. | Poker demo only at first. |
| Phase 2 | Observer, task queue and divergence round compete for priority with the retro. | The maintainer orders them. |
| Moderation | `docs/ROADMAP.md` left "remove a participant" as Later. | It moves into the core, for both modes. |

## 10. Phases

The v0.1.0 of the poker stays **without a tag and without a release** until the maintainer authorizes it.

| Step | Contents | Effort |
| --- | --- | --- |
| **0. Rename** | Repository (by the maintainer), packages, keys, docs, landing, logo and social preview. A dedicated PR, **before the v0.1.0 tag**. | M |
| **1. Core by mode** | `kind` and the shared core, with no change in poker behavior. Removal, ban and lock in the core. | M |
| **2. Retro in memory** | Two columns, cards, per-card anonymity with the integration test, edit and delete, stages, "want to talk" pick, timer, i18n in both languages. | M to L |
| **3. Teams, rotation and persistence** | Team with invite and admin links (hashed secrets), the pure rotation draw, `node:sqlite` repository, Docker volume, waiting room, rotating the invite link. | M to L |
| **4. Song and export** | Pasted link with allowlist and the song card, Markdown export. | S |
| **Later** | Per-stage timer, hiding cards while writing, card history, a roster of names for the rotation, a retro demo on Pages. | |

Total estimate for steps 1 to 4: two to three weeks of solo work. Each step is a small PR with green CI (the `check` check), merged by the maintainer.

Versioning *(my call)*: v0.1.0 is the poker already named SprintKit; the retro ships as v0.2.0. No tag or release is created without the maintainer's authorization.

Order against the PRD phase 2 *(my call)*: the retro comes first, because it answers a real need of the maintainer's team. Phase 2 items (observer, task queue with import, divergence round) follow after v0.2.0. The custom deck already shipped in the first release.

## 11. Dependencies

No new package is needed. `node:sqlite` is part of Node 26. Anything added later (for example Drizzle, Litestream or a player library) needs the maintainer's approval before `pnpm add`.

## 12. Closed decisions

1. Only the Sprint Retrospective enters the kit; the Sprint Review stays outside the tool.
2. The retro and the poker are separate room types, not stages of one room.
3. Cards are visible as they are written. Each card is anonymous or named, by the author's choice.
4. The server never sends the author of an anonymous card.
5. After writing, each person picks one card per column, or one in total. Several people can pick the same card. There is no order, and the conversation stays spoken.
6. The facilitator is the PO. The PO picks the song chooser or draws, and can warn them in advance or let it be a surprise.
7. The rotation does not repeat people inside a cycle, and the last person of a cycle cannot open the next.
8. Rotation history lives in SQLite on the server.
9. The team is a secret link, split into an invite link and an admin link *(the split is my call)*.
10. The admin can remove, ban, lock the room and rotate the invite link. The waiting room is optional and off by default *(my call)*.
11. Music is a pasted link that opens in a new tab, with no embedded player *(my call)*.
12. A single room type with `kind` and a shared core *(my call)*.
13. Persistence is `node:sqlite`, with no new dependency *(my call)*.
14. The Markdown export is the persistence of the result. No card history on the server.
15. Rename to `sprintkit` before the v0.1.0 tag, after `scrumkit` and `sprintdeck` turned out to be in use. The repository rename and the social preview upload are done by the maintainer.
16. The v0.1.0 of the poker has no tag and no release until the maintainer authorizes it.
17. The retro ships as v0.2.0, ahead of the PRD phase 2 *(my call)*.
18. The rotation keeps a roster of names, so absent people keep their turn *(my call)*.
19. `node:sqlite` (release candidate) is accepted, isolated behind `TeamStore` *(my call)*.

## 13. Still open

1. An official trademark search (USPTO, INPI) for `sprintkit`, with the maintainer. Optional, since the name is not registered or in use by a similar product according to the web search.
