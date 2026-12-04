# Contributing to PlanPoker

Thanks for your interest. PlanPoker is small on purpose: it grows in phases, and the scope of each phase lives in [`docs/PRD.md`](docs/PRD.md). Please read it before proposing a feature.

## Setup

You need Node.js 26 (see `.nvmrc`) and pnpm 12.

```sh
pnpm install
pnpm dev
```

## Before opening a pull request

Run the same checks as the CI:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

The browser test needs the app built first. It starts the server on a free port and drives two real browsers, so it also covers the Socket.IO flow that unit tests cannot.

## Guidelines

- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/) in English, for example `feat(room): add vote reveal`.
- **Room rules stay pure.** Code in `apps/server/src/rooms` imports neither Fastify nor Socket.IO, and every rule has a unit test.
- **The server is the source of truth.** A vote's value must never reach another client before the reveal. Changes near the Socket.IO handlers need to keep the integration test passing.
- **`web` and `server` never import each other.** Share types and schemas through `packages/shared`.
- **Dependencies need a reason.** Open an issue before adding a package that is not already part of the stack described in the PRD.
- **Interface changes follow [`DESIGN.md`](DESIGN.md):** 12px minimum text, 44px targets, state never conveyed by color alone, and `prefers-reduced-motion` respected.

## Reporting problems

Use the issue templates. For a bug, include the steps to reproduce it and, if it involves a room, whether it happened for the facilitator or for another participant.
