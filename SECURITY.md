# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem. Use GitHub's private reporting instead: open the **Security** tab of this repository and choose **Report a vulnerability**.

Include what you found, how to reproduce it and what you think the impact is. You will get an answer as soon as the maintainer can, and the fix is credited to you unless you prefer otherwise.

## What the project protects

- **Hidden votes.** Before the reveal the server never sends the value of a vote to another client. A bypass of this is a vulnerability.
- **Identity.** A participant is tied to a private token that never leaves the server in a room view.
- **Resource limits.** Rate limits, a room cap, a payload size limit and an optional access code (`ACCESS_CODE`) keep an open instance from being exhausted. See [`docs/DEPLOY.md`](docs/DEPLOY.md).

## Out of scope

- Rooms live in memory and have no accounts: anyone with a room link can join it. That is by design.
- Running an instance without `ACCESS_CODE` on the open internet means anyone can create rooms, within the rate limits.

## Supported versions

Only the latest release receives fixes.
