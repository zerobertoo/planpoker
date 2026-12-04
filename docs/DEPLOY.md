# Deploying SprintKit

SprintKit ships as one container: Fastify serves the web app, Socket.IO and `GET /health` on a single port. This guide covers [Dokploy](https://dokploy.com), but any host that runs a Docker image works.

> **Rooms live in memory.** A restart or a new deploy erases every active room. Deploy when nobody is mid-round.

## Dokploy

1. Create an **Application** and connect the GitHub repository `zerobertoo/sprintkit`, branch `main`.
2. Under **Build Type** choose **Dockerfile** and set:
   - Dockerfile path: `docker/Dockerfile`
   - Docker context path: `.` (the repository root, because the build needs the whole monorepo)
3. Under **Environment** you can leave everything unset. The defaults are `PORT=3000` and `HOST=0.0.0.0`.
4. Under **Domains** add your domain, container port `3000`, and enable HTTPS.
5. Deploy.

### Things to check

- **WebSocket.** Socket.IO falls back to long polling, but real time needs WebSocket. Traefik, which Dokploy uses, proxies it by default. If votes only update after a delay, check that no middleware in front of the app strips the `Upgrade` header.
- **One replica only.** Room state is per process. Running two instances splits rooms between them, and a participant could reach a room that lives on the other instance. Keep the replica count at 1 until a shared store exists (planned for a later phase).
- **Client address.** The server trusts `X-Forwarded-For` so the per-address limit on creating rooms (10 a minute) sees real clients behind the proxy. Do not expose the container directly to the internet without a proxy in front of it, or a client could forge that header.
- **Health check.** `GET /health` answers `{"status":"ok"}`. The image already declares a Docker `HEALTHCHECK` against it.
- **Auto deploy.** Enable it for the `main` branch if you want each merge to publish. The CI runs on every push, so a red CI is a good reason to hold a deploy.

## Docker Compose

`compose.yaml` at the repository root builds the image and mounts a named volume on `/data`, so teams and the song rotation survive restarts and new deploys:

```sh
docker compose up -d --build
```

`compose.yaml` publishes no port on the host: it only exposes `3000` to the proxy. That is what a deploy behind Traefik needs, because the host port is often already taken (publishing it fails with `port is already allocated`). For local runs, `compose.override.yaml` is loaded automatically by `docker compose up` and publishes the port; set `SPRINTKIT_PORT` to use another one. A tool that names the file explicitly with `-f compose.yaml`, as Dokploy does, skips the override.

On Dokploy you can use it too (choose **Docker Compose** instead of **Application**). Under **Domains** add your domain, pick the `sprintkit` service and container port `3000`. Or keep the Dockerfile build and add a volume mounted on `/data` under **Advanced → Volumes**. Without a volume the database is created inside the container and disappears with it.

To back up the teams, copy the file out of the volume while the app is idle, for example `docker compose cp sprintkit:/data/sprintkit.db ./sprintkit-backup.db`.

## Any other host

```sh
docker build -f docker/Dockerfile -t sprintkit .
docker run -d --restart unless-stopped -p 3000:3000 sprintkit
```

Put a reverse proxy with HTTPS in front of it and forward WebSocket upgrades. For nginx, that means the `Upgrade` and `Connection` headers on the `/socket.io/` location.

## Environment variables

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` | Port the server listens on |
| `HOST` | `0.0.0.0` | Address the server binds to |
| `PUBLIC_URL` | empty | Public origin of your deployment, for example `https://poker.example.com`. Link previews (Open Graph and Twitter) need absolute URLs, so set it if you want a card when a room link is pasted in a chat. Without it the preview image is referenced by a relative path, which most chat apps ignore |
| `ACCESS_CODE` | empty | When set, creating a room requires this code, and the home form asks for it. Joining a room by its link stays open. Use it on an instance that should not be open to strangers |
| `MAX_ROOMS` | `1000` | Most rooms alive at once. New rooms are refused beyond it, which protects the memory of an open instance |
| `DATABASE_PATH` | empty (`/data/sprintkit.db` in the image) | SQLite file for teams and the song rotation. Rooms stay in memory and vanish on restart; teams persist only if this path is on a mounted volume. Without it, teams live in memory too. Losing the admin link means losing the admin rights: only a hash of it is stored, so it cannot be recovered |
| `WEB_DIST_DIR` | the built `apps/web/dist` | Folder with the built web app. The image sets the layout, so you rarely need this |
