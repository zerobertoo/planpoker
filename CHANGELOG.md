# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

First public version.

The project is named SprintKit: planning poker is its first module, and a sprint retrospective is planned next (see `docs/SCRUMKIT.md`).

### Added

- Rooms with a facilitator, a connected-participants list and hidden votes until the reveal.
- Decks: Fibonacci, modified Fibonacci, powers of two, T-shirt and custom cards.
- Reveal with distribution, average, median, consensus and the lowest and highest cards.
- Round timer started by the facilitator, with an end-of-time warning that never reveals or locks voting.
- Manual facilitator handover, and automatic handover after 60 seconds of absence.
- Keyboard voting with the number keys.
- English and Brazilian Portuguese interface, light and dark themes, reduced motion respected.
- Link preview (Open Graph and Twitter) through `PUBLIC_URL`.
- Rate limits, room cap, optional access code and security headers.
- One-container Docker image and a deploy guide.
- Browser test with two real clients (`pnpm test:e2e`) and a static landing page for GitHub Pages.
