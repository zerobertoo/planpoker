# Visual reference: Lovable inventory

Inventory of `reference/lovable` (read-only, kept out of git). The product source of truth is `PRD.md`; the interface follows `DESIGN.md`. Paths below are relative to `reference/lovable/src/`. (The file name stays `REFERENCIA.md` as requested.)

Recommendation legend: **reuse** (rewrite almost as is), **adapt** (keep the idea, change what the PRD or DESIGN.md ask for), **discard** (do not carry over).

## Components

| Source | Recommendation | Packages | TanStack / mocks | Notes |
| --- | --- | --- | --- | --- |
| `components/poker/playing-card.tsx` | Reuse | `lucide-react` (Club, Coffee) | None | Card with front, back and tones. The visual is `aria-hidden`; the buttons that use it carry the label. Type `value` with the deck values from `shared`. |
| `components/poker/home-screen.tsx` | Adapt | `motion`, `lucide-react` | Receives mocked `participants` only for the avatar stack | No fictitious people: replace the stack with cards or remove it (there is no real social proof). Name field capped at 30 characters (PRD), not 32. Copy is shortened. |
| `components/poker/room-screen.tsx` | Adapt | `motion`, `lucide-react` | `countdown` and `resetting` phases exist only on the client; fixed `"me"` id; coordinate-based seats | Run on `RoomView`: per-participant `hasVoted` plus the user's own vote. Rewrite the table for up to ~8 seats and a grid beyond that (30 in the PRD). The 3-2-1 countdown is visual only; the server phase stays `voting` or `revealed`. 7 to 11px text rises to 12px. |
| `components/poker/results-panel.tsx` | Adapt | `motion`, `@number-flow/react` | None | Animated bars and numbers. Mean and median only on Fibonacci (PRD rule 5). Calculations come from `packages/shared` or `rooms/`, not this file. |
| `components/poker/page-chrome.tsx` | Adapt | `lucide-react` | `onHome` designed for the router | Header with wordmark, round, copy link and theme. The reference wordmark is replaced by "PlanPoker" (DM Serif Display) with the two-card mark; the footer ("Made for the whole team") is still provisional copy. |
| `components/ui/button.tsx` | Adapt | `class-variance-authority`, `@radix-ui/react-slot` | None | Unify variants (`poker`, `selected`, `default` are nearly the same), 44px targets and a single focus style. Keep `Slot` only if there is a real `asChild`. |
| `components/ui/input.tsx` | Adapt | None | None | 48px height, `border-strong` border, 16px on phones. |
| `components/ui/sonner.tsx` | Adapt | `sonner` | None | "Link copied" toast. Check whether an inline notice on the button is enough before approving the dependency. |
| `components/ui/*` (the other 46 files) | Discard | `@radix-ui/*`, `cmdk`, `vaul`, `recharts`, `embla-carousel-react`, `react-day-picker`, `react-hook-form`, `input-otp`, `react-resizable-panels` and others | None | Standard shadcn scaffold; none is imported by the screens. Do not carry over. |
| `hooks/use-mobile.tsx` | Discard | None | None | Unused; the layout responds through CSS. |
| `lib/utils.ts` (`cn`) | Adapt | `clsx`, `tailwind-merge` | None | Only if Tailwind and class variants are really used together. |

## Screens, routes and state

| Source | Recommendation | Packages | TanStack / mocks | Notes |
| --- | --- | --- | --- | --- |
| `routes/index.tsx` | Discard (rewrite) | `@tanstack/react-router` | Depends on TanStack | Becomes the `/` route in declarative React Router. |
| `routes/r.demo.tsx` | Discard (rewrite) | `@tanstack/react-router`, `canvas-confetti`, `sonner` | Depends on TanStack; fixed `/r/demo` room | Becomes `/r/:roomId`. Reuse the confetti logic (colors read from tokens, dynamic `import()`, off with reduced motion). |
| `routes/__root.tsx` | Discard (rewrite) | `@tanstack/react-query`, `@tanstack/react-router`, `motion` | Depends on TanStack; Lovable error reporting | Reuse only `MotionConfig reducedMotion="user"` and the font links. 404 and error become dedicated screens. |
| `routes/README.md`, `routeTree.gen.ts`, `router.tsx`, `start.ts`, `server.ts` | Discard | `@tanstack/*` | Depends on TanStack | TanStack Start and SSR infrastructure. |
| `stores/poker-store.ts` | Discard (rewrite) | `zustand` (already in the PRD) | Mocks and simulation timers | Real state comes from the server over Socket.IO. Reuse only the idea of keeping theme and form draft. |
| `mocks/poker.ts` | Adapt | None | Mock | Only the decks (`decks`) are worth keeping; they become constants in `packages/shared`. Fictitious participants and votes are discarded. |
| `lib/poker-results.ts` | Adapt | None | None | The mean, median and consensus logic is correct; move it to the server rules with tests. |
| `lib/copy.ts` | Adapt | None | None | Long playful English copy. Trim the voice and keep a single copy module. |
| `lib/error-capture.ts`, `lib/error-page.ts`, `lib/lovable-error-reporting.ts` | Discard | None | Lovable-specific | Platform error reporting. |
| `test/*` | Discard | `vitest`, Testing Library | Mock and TanStack | The tests cover the simulated store. Rewrite against the real server rules. |
| `styles.css` | Adapt | `tailwindcss`, `tw-animate-css` | None | Tokens, cards, table and media queries. See the inconsistencies table below. |

## Animations

| Animation | Source | Recommendation | Packages | Notes |
| --- | --- | --- | --- | --- |
| Block entrance (rises 15px and fades in) | `home-screen.tsx`, `room-screen.tsx` | Reuse | `motion` | |
| Floating cards on home | `home-screen.tsx` | Adapt | `motion` | Home only; keep off with reduced motion. |
| Art parallax following the pointer | `home-screen.tsx` | Adapt | `motion` (`useSpring`) | Off on touch. |
| Vote flying from deck to seat (spring) | `room-screen.tsx` | Reuse | `motion` | Origin comes from `flightX`, computed from the card position; recompute for the new table. |
| Y-axis flip on reveal, staggered | `room-screen.tsx` | Reuse | `motion` | Front/back swap through `backface-visibility`. |
| 3, 2, 1 countdown | `room-screen.tsx`, `poker-store.ts` | Adapt | `motion` | Today a simulated client phase; becomes purely visual, triggered by `room:state`. |
| Extreme cards shake | `room-screen.tsx` | Adapt | `motion` | Add a text label in addition to the olive outline. |
| Exit on reset (falls and spins) | `room-screen.tsx` | Reuse | `motion` (`AnimatePresence`) | |
| Deck card rises when chosen and lifts on hover | `room-screen.tsx` | Reuse | `motion` | |
| Distribution bars | `results-panel.tsx` | Reuse | `motion` | The value is always also text. |
| Rolling numbers (mean, median, count) | `results-panel.tsx` | Adapt | `@number-flow/react` | Outside the PRD; check whether a plain counter is enough. |
| Confetti on consensus | `r.demo.tsx` | Adapt | `canvas-confetti` | Outside the PRD; load through dynamic `import()`. |
| Phase dot pulse | `styles.css` (`status-pulse`) | Reuse | None (CSS) | |
| Reduced motion | `__root.tsx`, `styles.css` | Reuse | `motion` (`MotionConfig`) | |

## Animation and UI packages (need approval)

None of these is in the PRD. They are added only with José's explicit approval.

| Package | Used in | Role | Needed? |
| --- | --- | --- | --- |
| `motion` | All screens | Entrance, vote, flip, results, parallax, `MotionConfig` | Yes, it is the base of the requested motion. Propose approving. |
| `@number-flow/react` | `results-panel.tsx` | Rolling numbers | Optional; only polish. |
| `canvas-confetti` | `r.demo.tsx` | Confetti on consensus | Optional; only polish. |
| `lucide-react` | Cards, header, form | Icons | Probably yes; the alternative is custom SVGs. |
| `sonner` | `r.demo.tsx` | "Link copied" toast | Optional; an inline notice works. |
| `class-variance-authority`, `clsx`, `tailwind-merge`, `@radix-ui/react-slot` | `button.tsx`, `utils.ts` | Class variants | Optional; a few variants fit in plain classes. |
| `tw-animate-css` | `styles.css` | Tailwind animation utilities | Not actually used by the screens; discard. |
| DM Sans, DM Serif Display, DM Mono (Google Fonts) | `__root.tsx` | Fonts | Yes; the PRD asks for serif, sans and mono. Self-hosting versus a link is an open decision. |

## Reference inconsistencies and the standardized version

| Problem in the reference | Proposed standard | Reason |
| --- | --- | --- |
| Radii of 3, 4, 5, 6 and 8px on components; `--radius-sm/md/lg/xl` declared as 4, 6, 8, 8 | Three steps: 4px, 8px, circle | Fewer values, coherent look. |
| Buttons 34, 37, 38, 47, 48 and 52px tall | 44px default and 48 to 52px for the main action | Minimum touch target and clear hierarchy. |
| Focus is `ring-1` on buttons and a 2px `outline` with 5px offset elsewhere | A 2px `primary` ring with a 2px offset everywhere | A single visible pattern. |
| Text at 7 to 11px (labels, status, captions) | Minimum 12px | Legibility on phones. |
| Field border at 1.37:1 contrast | New `border-strong` token (`#7d897a`) | WCAG asks for 3:1 on interface components. |
| Disconnected shown only by 0.53 opacity (1.74:1) | Legible "Disconnected" text plus opacity | State cannot depend only on color or transparency. |
| `muted-foreground` at 4.51:1 on `muted` | Darkened to `#5f685e` | Margin over 4.5:1. |
| Olive `#788445` with white text: 3.92:1 | `#66723a` (5.05:1) | Text passes AA. |
| `poker`, `selected` and `default` button variants nearly identical | Primary, outline and ghost | Fewer variants without losing function. |
| Two systems for vote state (avatar badge and text) used differently | Badge plus text always | Consistency and accessibility. |
| Six seats with hand-written coordinates per breakpoint | Table up to ~8 and a grid beyond | The PRD allows 30 participants. |
| Two card shadow weights (`shadow-card`, `shadow-poker`) used without clear criteria | Kept, with defined roles: large card and small card | Shadow only on cards and on things that lift. |
| Light and dark themes defined through a `.dark` class with duplicated tokens (`--olive-foreground`, `--table`, etc.) | One token set with both variants side by side | Duplicated values leave the code. |
| `home-title` with an `em` on the second line; long playful copy | Direct voice; personality only on consensus and divergence | A tool, not a marketing page. |
