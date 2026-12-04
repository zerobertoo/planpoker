# Roadmap to the first release (v0.1.0)

Status: **implemented**. The sections below are the original plan and are kept as a record of the decisions; the table that follows says what actually shipped. Where an item conflicts with `docs/PRD.md` or `PRODUCT.md`, the conflict is flagged and the update is proposed as part of the step that needs it; the PRD itself is not edited by this document.

Phase 1 of the PRD is shipped and running on the maintainer's own instance, <https://poker.zerobertoo.com>. That instance is personal and self-hosted, **not a public demo**: its URL does not go in the READMEs or the repository homepage. Public visitors get a showcase on GitHub Pages instead (item 14). The `v0.1.0` release was withdrawn on purpose: the first public version should include the items below marked **Required**.

## What shipped, and what changed from the plan

| Area | Result |
| --- | --- |
| Round timer | Shipped. Per round, started and stopped by the facilitator, ends with reveal or reset, and never reveals or locks voting. |
| Presets | Shipped: Fibonacci, modified Fibonacci, powers of two and T-shirt, and the last choice is remembered. |
| Custom deck | Shipped in the first release instead of phase 2: 2 to 20 cards, up to 8 characters each, no repeats. The room stores its card list, so results work for any sequence. |
| pt-BR | Shipped, with no library: typed dictionaries, language detection, a segmented EN and BR control in the header. |
| Link preview | Shipped: Open Graph and Twitter tags filled from `PUBLIC_URL`, plus a 1200x630 image. Room links are `noindex`. |
| Hardening | Shipped: rate limits, room cap, payload size limit, optional `ACCESS_CODE`, security headers. |
| Rules package | Shipped: `packages/room-rules`, so the same rules can run in a browser. |
| `RoomSettings` | **Not created.** The timer is per round, so no room-wide setting exists yet. Add it when a real room-level option appears (for example auto-reveal). |
| Facilitator handover | Added beyond the plan: manual handover to a connected participant. |
| Keyboard voting | Added beyond the plan: number keys pick the card at that position. |
| Accessibility | Name field focus on entry (fine pointers only) and a short result announcement instead of a live region over animated numbers. |
| Logs | Room creation and expiry are logged without room ids. `/health` stays minimal on purpose, since a public room count would leak what the room cap protects. |
| Browser test | One two-client Playwright flow in the CI (`pnpm test:e2e`). |
| Showcase | A static bilingual landing page on GitHub Pages. The interactive in-browser demo moves to v0.1.1. |
| Release | `CHANGELOG.md` and `SECURITY.md` are in. The tag and the GitHub release are created by the maintainer. |

Legend: priority is **Required** (blocks v0.1.0), **Desirable** (should ship if cheap) or **Later**. Effort is S (under a day), M (one to three days) or L (more).

## What exists today

Confirmed by reading the code:

- **Protocol** (`packages/shared`): events `room:create`, `room:join`, `vote:cast`, `round:reveal`, `round:reset`, and `room:state` (filtered `RoomView`). The deck is a closed enum (`fibonacci` | `tshirt`), `isNumericCard` is `/^\d+$/`, and error codes are a fixed list. The server never sends text, only codes.
- **Rules** (`apps/server/src/rooms`): pure functions over `Room`. There is no settings object; `deck` is a top-level field.
- **Server** (`apps/server/src/socket`): handlers validate, apply a rule, save and broadcast. A maintenance loop runs every 5 s for facilitator handover and room expiry. There is no rate limiting, no limit on the number of rooms, and no `maxHttpBufferSize`.
- **Web** (`apps/web`): all UI copy lives in one module, `src/lib/copy.ts` (English only, a few entries are functions for plurals). `index.html` has a description and a theme color, and nothing else for sharing. The SPA fallback serves the same `index.html` for any `/r/*` path.
- **Repository**: `homepageUrl` is empty. The social preview image is uploaded in GitHub settings; its source files are still untracked.

## Conflicts with the PRD and PRODUCT.md

| Item | Conflict | Proposed update |
| --- | --- | --- |
| UI in pt-br | `PRODUCT.md` says "Interface language: English only (decided) ... No i18n library is needed". The PRD lists the interface language as an open question. | Reword `PRODUCT.md` to "English and pt-BR, English by default", and close the PRD item. No library is needed either way (see item 3). |
| Presets with custom decks | The PRD puts "baralho personalizado" outside phase 1 and inside phase 2. | Move custom decks to the first release, or keep v0.1.0 to built-in presets only. See open decision 4. |
| Round timer | Not in the PRD. | Add it as a room setting in phase 1.5 (new section "Release 0.1.0 additions"). |
| Playwright smoke test | The PRD lists Playwright for phase 2. It is already a root dev dependency (it records the demo). | Allow one smoke test in v0.1.0, or leave it for phase 2. See item 12. |
| PRD language | `CLAUDE.md` says committed docs are English; the PRD is Portuguese. | Translate it when it is next edited (not blocking). |
| Interactive demo on GitHub Pages | The PRD puts the rules in `apps/server/src/rooms/` and says `web` and `server` never import each other. A demo that runs in the browser needs the same rules on the client. | Move the pure rules into a new package, `packages/room-rules`, imported by both. Update the PRD structure and dependency rules. |
| "Demo no ar" | The PRD's phase 1 "done" criteria say the demo is live. The live instance is personal. | Reword to "the showcase is published" and point it at GitHub Pages. |

## Items

### 1. Round timer (Required, effort M)

A countdown the facilitator starts for the current round, visible to everyone, so discussions and voting stay time-boxed.

- **Value**: keeps meetings short; the most-requested feature in this kind of tool.
- **Protocol**: new events `timer:start { seconds }` and `timer:stop`. `RoomView` gains `timer: { durationMs, endsAt, serverNow } | null`. `serverNow` lets each client correct its own clock drift. A new `RoomSettings` field carries the default duration (see item 2).
- **Rules**: `startTimer`, `stopTimer` (facilitator only, phase `voting`), and a rule that `revealRound` and `resetRound` clear the timer. Bounds: 10 s to 30 min. The timer is part of `Room`, so reconnects and reloads need no extra work.
- **Server**: the 5 s maintenance loop is too coarse for expiry. Use a per-room `setTimeout` (cleared on stop, reveal, reset and room delete) to emit a final state at zero, and keep the maintenance loop as the safety net.
- **UI**: a compact countdown in the table center, a duration picker for the facilitator, a visual and `aria-live` notice at zero (announce at 10 s and 0 s, not every second), no ring animation under reduced motion. Disabled reasons as text, per DESIGN.md.
- **Dependencies**: none.
- **Open decisions**: 3.

### 2. Room settings and presets (Required for built-in presets, effort M; custom decks Later or Desirable, effort L)

- **Value**: a team picks the estimation scale it already uses and does not reconfigure the room every sprint.
- **Refactor first (S to M)**: introduce `RoomSettings { deck, timerSeconds }` in `shared` and move `Room.deck` into it. Replace the closed `Deck` enum with a `DeckDefinition { id, cards: { label, numericValue | null, kind: 'estimate' | 'unsure' | 'break' }[] }`. This is the real cost: `isNumericCard`, `calculateResults`, `findExtremeCards` (web) and the deck strip all assume the two hard-coded decks, and `RoomView` must carry the cards because the client can no longer derive them from an enum.
- **Built-in presets** (proposal): Fibonacci, T-shirt, Modified Fibonacci (0, ½, 1, 2, 3, 5, 8, 13, 20, 40, 100, ?, ☕) and Powers of two. Modified Fibonacci needs `numericValue` because `½` is not matched by the current regex.
- **Remembering configuration**: with no accounts, "my presets" can only live in `localStorage` on the creator's device. Recommended: remember the last settings used, and no named saved presets in v0.1.0.
- **Custom decks** (PRD phase 2): a card editor with limits (for example 2 to 16 cards, labels up to 8 characters, already the server's `MAX_CARD_LENGTH`), validated by Zod in `shared`. Keep for after v0.1.0 unless open decision 4 says otherwise.
- **Protocol**: `room:create` payload changes from `{ name, deck }` to `{ name, settings }`. This is a breaking change of an internal protocol; both ends ship in one container, so there is no versioning problem, but old open tabs will break on deploy (reload fixes it).
- **Dependencies**: none.
- **Open decisions**: 4.

### 3. UI in pt-BR (Required, effort M)

- **Value**: the first users are Brazilian teams; a translated UI removes a barrier.
- **Approach**: no library. `copy.ts` is already one module. Turn it into typed dictionaries `en` and `pt-BR` (TypeScript checks that both have the same keys), read through a small `useCopy()` hook backed by a Zustand store. Use `Intl.PluralRules` for the plural entries and `Intl.NumberFormat` for the average and median (`3.5` versus `3,5`).
- **Detection and choice**: `navigator.languages` on first visit, a selector in the header, the choice persisted in `localStorage`, `<html lang>` updated. Fallback is English.
- **Protocol and server**: no impact. The server only sends error codes, never text.
- **UI**: header selector (44 px target, with an icon and text, not color alone), translated deck names, ARIA labels, error messages, and the 404 and status screens. Check that longer pt-BR strings do not break the 480 px layout.
- **Link preview**: crawlers do not run JavaScript, so Open Graph tags stay in English (a single static set). Per-language tags would need the server to read `Accept-Language`; not worth it for v0.1.0.
- **Dependencies**: none. (An i18n library such as i18next is not justified for two languages and about a hundred strings.)
- **Order**: do this before the timer and presets, so every new string is written in both languages from the start.
- **Open decisions**: 2.

### 4. Link preview: Open Graph and Twitter (Required, effort S)

- **Value**: a room link pasted into Slack, Teams, WhatsApp or Discord shows a clear card instead of a bare URL.
- **Tags** in `apps/web/index.html`: `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image` (absolute), `og:image:width/height/alt`, `twitter:card=summary_large_image`, `twitter:image`, `canonical`.
- **Image**: copy `docs/social-preview.png` to `apps/web/public/` as the starting point. Open Graph prefers 1.91:1 (1200x630); the repository image is 2:1 (1280x640) and will be cropped slightly by some apps. Recommended: render a 1200x630 variant from the same template (`scripts/render-social-preview.mjs` already takes an output path; add a size argument). Keep it under about 300 KB. Files in `public/` are served `no-cache`, so a changed image is picked up.
- **Absolute URL**: Open Graph needs absolute URLs, and every self-hoster has a different domain. Recommended: a `PUBLIC_URL` environment variable that the server substitutes into `index.html` at startup (a string replace, no dependency, about 20 lines plus a test). The maintainer's deploy sets it to `https://poker.zerobertoo.com`; when unset, the tags fall back to relative values. Document it in `DEPLOY.md`. This also keeps the personal domain out of the public source.
- **Per-room preview**: no SSR is needed for a useful result. Every `/r/*` path already returns the same `index.html`, so a shared room link already carries the generic card ("Join the estimation room"). A card that names the room or its deck would need the server to look up the room before serving the HTML, and rooms have no name today; it would also reveal that a room exists to anyone holding the link, including crawlers. Recommended: generic card only.
- **Related metadata** (same PR): `robots.txt` and `<meta name="robots" content="noindex">` for `/r/*` through an `X-Robots-Tag` header in the fallback handler (rooms must not be indexed), `apple-touch-icon`, a web manifest, and a 32 px favicon fallback to the SVG.
- **Protocol, rules, server**: none, apart from the optional header and `PUBLIC_URL` substitution.
- **Dependencies**: none (the render script already uses Playwright, a dev dependency).
- **Open decisions**: 5 (per-room card) and 6 (public URL).

### 5. Repository homepage and README wording (Required, effort S)

- The personal instance's URL is **not** added to the repository homepage or the READMEs, because that would make it a public demo. The READMEs keep pointing to "run it locally" and "self-host", and link to the showcase once item 14 ships.
- Repository homepage: set it to the Pages URL (`https://zerobertoo.github.io/planpoker/`) after item 14. `gh repo edit --homepage ...` changes the remote, so it is **not run by the assistant**; the maintainer runs it with `!`. Enabling Pages in Settings (source: GitHub Actions) is manual as well.
- Reword anything that implies a public demo (the PRD's phase 1 criteria; check both READMEs).
- Commit the social preview files in step 0 (`docs: add repository social preview`). The image is already uploaded in GitHub settings.

### 6. Server hardening (Required, effort M)

Findings from `app.ts` and `register-handlers.ts`. The personal instance is not meant for strangers, yet anyone who has the URL can create rooms on it, and every self-hoster with a public address has the same exposure. Abuse is the main risk.

| Gap | Impact | Proposal |
| --- | --- | --- |
| Anyone with the URL can create rooms | Strangers can use the personal instance | Optional `ACCESS_CODE` environment variable: when set, `room:create` must carry a matching `accessCode`, and the home form asks for it. Joining by link stays open. New error code `UNAUTHORIZED`. Unset by default, so self-hosters are unaffected. Compare with `timingSafeEqual`. |
| Unbounded room creation | One script can fill memory with rooms | Global cap on rooms (for example 1,000) and a per-IP create rate limit, in-process and dependency-free. Needs `trustProxy` so the IP is real behind Traefik. New error code `RATE_LIMITED` in `shared` (protocol change). |
| No per-socket event rate limit | Vote or join spam triggers a broadcast to the whole room each time | Token bucket per socket |
| Default `maxHttpBufferSize` (1 MB) | Large payloads are parsed before Zod rejects them | Set to a few KB |
| Disconnected participants are never removed | A room that is never empty keeps every ghost, and the table grows (private tabs create a new identity each time) | Drop participants disconnected for N minutes (proposal: 10) who have no vote, in the maintenance loop |
| No security headers | No CSP, `nosniff`, `Referrer-Policy` | Set them by hand in an `onSend` hook (`@fastify/helmet` is a dependency and needs approval; it is not required) |
| `reveal` with zero votes is allowed | Shows an empty result | Keep it allowed, but show "No votes this round" (already in copy); no change |

### 7. Facilitator and room controls (Desirable, effort M)

- **Manual facilitator handover**: a "make facilitator" action on a connected participant. Protocol: `room:transferFacilitator { participantId }`. Rules: facilitator only, target must be connected. Today the only way to hand over is to stay disconnected for 60 s, which is awkward when the facilitator wants to vote and step away.
- **Leave room**: the footer has "Back to home" but the participant stays "connected" until the socket drops. Fine today, so low priority.
- **Remove a participant / rename yourself**: Later.
- **Observer role**: PRD phase 2; stays there.

### 8. Accessibility (Required audit, effort M)

- Keyboard shortcuts to vote (number keys mapped to cards) and a visible hint. Desirable.
- Focus management: move focus to the name field on the join screen, and to the result heading after the reveal. Required.
- Review the live regions: `aria-live` is on the phase badge, results, table status and the header's copy notice; check they do not announce twice on reveal.
- Contrast and 44 px targets were specified in DESIGN.md; verify in the built app (including the new language selector and timer) in light and dark.
- Automated checks with `axe-core` would be a new dev dependency (needs approval); a manual pass with the keyboard and a screen reader is the alternative.

### 9. Resilience when the server restarts (Desirable, effort S)

A deploy wipes every room (documented). Today a participant sees "Room not found ... expired after sitting empty", which is misleading after a restart. Proposal: change the copy to also mention a server restart, and offer "Create a new room" prefilled with the same name. Persistence is phase 3 (SQLite), so nothing deeper belongs here.

### 10. Observability (Desirable, effort S)

Only Fastify's request log exists. Proposal: log room created, expired and rate-limited events with counts, and add the number of rooms and connected sockets to `GET /health`. No metrics dependency.

### 11. Tests (Required for new rules, effort rides along with each item)

Each rule change (settings, timer, handover, pruning, rate limit) needs unit tests in `rooms/`, and the two-client integration test should cover the timer state and the new `create` payload. The web has no component tests today; adding Vitest with Testing Library would be new dependencies (needs approval), so the proposal is to keep UI verification manual plus the smoke test in item 12.

### 12. End-to-end smoke test (Desirable, effort M)

One Playwright test, two browser contexts, running create, join, vote, reveal and reset against the built app in CI. Playwright is already installed for the demo recording. It needs a CI step to install a browser. Conflicts mildly with the PRD (phase 2): see the conflicts table.

### 13. Documentation and release prep (Required, effort S)

- `CHANGELOG.md` and a short release checklist in `CONTRIBUTING.md` (version bump, tag, notes).
- `SECURITY.md` with a private reporting address.
- Update both READMEs (features: timer, presets, languages; the demo link; `PUBLIC_URL` if added) and re-record the demo GIF (`scripts/record-demo.mjs`).
- Update `PRODUCT.md`, the PRD and `DEPLOY.md` as flagged above.
- `CODE_OF_CONDUCT.md`: Later.

### 14. Showcase on GitHub Pages with an interactive demo (landing Required, effort M; demo Desirable, effort L)

A static site that shows the product without touching the personal instance: a landing page, and the real room UI running entirely in the browser against simulated teammates.

- **Value**: it is the project's front door and the repository homepage. Recruiters and developers can try a full round with no server and no risk to the personal instance.
- **Landing**: hero with the demo GIF, features, how it works, a self-hosting section (`docker run`) and the repository link. Uses the i18n from item 3, so it comes after it.
- **Approach**: a demo-mode build of `apps/web` (`VITE_DEMO=true`), not a separate app. `web` cannot import from another app, and the components already live there. Pages has no SPA fallback and serves under `/planpoker/`, so the demo build uses `HashRouter` and a Vite `base`. The result is `zerobertoo.github.io/planpoker/` for the landing and `/#/r/demo` for the room.
- **Client seam**: `room-store.ts` talks to the Socket.IO `socket` directly. Introduce a `RoomClient` interface (create, join, vote, reveal, reset, timer, subscribe) with two implementations: the socket one (production) and an in-browser one (demo).
- **Rules in the browser**: the in-browser client runs the real rules, so the demo cannot drift from the product. They sit in `apps/server/src/rooms`, which `web` may not import (PRD rule), so the pure rules move to `packages/room-rules`, depending only on `shared`. `rooms/` already imports neither Fastify nor Socket.IO, so this is a move, not a rewrite. Alternatives rejected: putting them in `shared` (it holds types and schemas, and would grow into a second domain layer) and re-implementing them in the demo (they would drift).
- **Simulated teammates**: three or four bots, labelled "Demo bot" in the UI so they cannot pass as people or social proof (`PRODUCT.md` forbids invented users). They vote after a random delay and react to reveal and new round; the visitor is the facilitator. Votes stay hidden before the reveal because the same `toRoomView` filters them.
- **Honesty banner**: "Demo: runs in your browser, nothing is sent anywhere", with links to the repository and the self-hosting guide.
- **Timer, presets, languages**: the demo is built after items 1 to 3, so the extracted rules already include them and the showcase shows the finished product.
- **Deploy**: a GitHub Actions workflow with `actions/upload-pages-artifact` and `actions/deploy-pages` (GitHub's own actions, not package dependencies). The maintainer enables Pages manually.
- **Protocol and server**: no change. **Rules**: the move only. **UI**: demo flag, banner, landing, bots.
- **Dependencies**: none.
- **Risks**: the demo timers need a client-side clock (the real server uses per-room timeouts); the bundle must not pull in `socket.io-client` in demo mode (dynamic import or a build alias).
- **Open decisions**: 10, 11 and 12.

### Later (not in v0.1.0)

Custom deck editor (if not pulled in), observer role, task queue with import, rounds history, persistence (SQLite), GitHub Issues integration. These are already in the PRD phases.

## Suggested order

Small, reviewable PRs, each with green CI, squash-merged. Dependencies between steps are noted.

| Step | PR | Contents | Effort |
| --- | --- | --- | --- |
| 0 | Housekeeping | Social preview files; README wording that no longer implies a public demo | S |
| 1 | Link preview | Open Graph and Twitter tags, 1200x630 image, `PUBLIC_URL`, robots, manifest and icons (item 4) | S |
| 2 | Hardening and access gate | Limits, rate limit, `ACCESS_CODE`, security headers, participant pruning, `RATE_LIMITED`, `UNAUTHORIZED` (item 6) | M |
| 3 | Rules package | Move the pure rules to `packages/room-rules`, no behavior change (item 14) | M |
| 4 | i18n | Typed dictionaries, selector, detection, `<html lang>` (item 3) | M |
| 5 | Settings refactor | `RoomSettings` and `DeckDefinition` in `shared` and `room-rules`, no visible change (item 2) | M |
| 6 | Presets | Built-in decks, create form, remember last settings (item 2) | M |
| 7 | Timer | Rules, server timer, UI, tests (item 1) | M |
| 8 | Room controls | Manual facilitator handover, restart message, keyboard voting (items 7, 8, 9) | M |
| 9 | Accessibility and smoke test | Audit fixes, Playwright smoke test, health and logs (items 8, 10, 12) | M |
| 10 | Landing and Pages | Demo-mode build, hash router, landing page, Pages workflow, repository homepage (items 5, 14) | M |
| 11 | Interactive demo (v0.1.1) | `RoomClient` interface, in-browser client, simulated teammates, banner (item 14) | L |
| 12 | Release prep (v0.1.0) | Changelog, security policy, READMEs, GIF, PRD and PRODUCT updates (item 13) | S |

Steps 1 and 2 are independent of the rest and can be reordered. Step 3 comes before 5 to 7 so the rules change once, in their final home. Step 4 precedes 6 and 7, and step 5 precedes 6 and 7. Steps 10 and 11 come last so the showcase shows the timer, presets and languages; the landing (10) can ship earlier if the repository needs a homepage sooner.

## Dependencies

No item requires a new package. The Pages deploy (item 14) uses GitHub's own `actions/upload-pages-artifact` and `actions/deploy-pages` in a workflow, which are not package dependencies. Optional ones that would need explicit approval before any `pnpm add`:

- `@fastify/helmet` (item 6), instead of setting headers by hand.
- `axe-core` or `@axe-core/playwright` (item 8), for automated accessibility checks.
- `@testing-library/react` and a DOM environment for Vitest (item 11), for component tests.
- An i18n library (item 3): not recommended.

## Open decisions

All twelve are decided. The maintainer delegated decisions 2 to 12, so each follows the recommendation made when it was raised. They can be reopened at any time.

1. **GitHub Pages**: the personal instance stays private to the maintainer, and Pages hosts a showcase with a landing page and an interactive demo that runs in the browser (item 14). Decided by the maintainer.
2. **Languages**: English and pt-BR, English as the fallback, the choice stored per browser and not per room, `PRODUCT.md` updated to match.
3. **Timer behavior**: manual start by the facilitator, notify only at zero. "Auto-reveal at zero" is a possible room setting later. Durations offered: 30 s, 1, 2, 3, 5 min and a custom value.
4. **Presets scope**: four built-in decks (Fibonacci, T-shirt, Modified Fibonacci, Powers of two) plus remembering the last settings. The custom deck editor comes after v0.1.0 (PRD phase 2).
5. **Per-room link preview**: one generic card for every room link. No room details, since rooms have no names and details would leak to crawlers.
6. **Public URL**: a `PUBLIC_URL` variable substituted into `index.html` by the server. The maintainer's deploy sets it; the domain stays out of the source.
7. **Manual facilitator handover and keyboard voting**: both in v0.1.0.
8. **Smoke test**: one Playwright test in v0.1.0, and the PRD is updated to allow it.
9. **Access gate**: an optional `ACCESS_CODE` that gates room creation only. Unset by default.
10. **Release gate for the showcase**: v0.1.0 waits for the landing page only. The interactive demo follows in v0.1.1, because it is the largest item (effort L). Step 11 in the order below is therefore not a v0.1.0 blocker.
11. **Rules package**: the pure rules move to `packages/room-rules`, and the PRD structure is updated.
12. **Demo details**: Pages URL under `zerobertoo.github.io/planpoker/` with no custom domain, hash routing, and bots labelled "Demo bot".

## Next step

Nothing is implemented. Once this roadmap is reviewed, the first PR is step 0 (housekeeping), which also commits the social preview files.
