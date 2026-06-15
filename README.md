# MESE Next-Gen


Modern TypeScript rewrite of MESE-Next and MESE-Realtime.

This app targets Vercel:

- Vite + React static client
- Vercel Functions HTTP API
- Postgres + Drizzle ORM
- TanStack Query for client server state and polling
- No Express server, no Socket.IO server, no MongoDB

## Prerequisites

- [Bun](https://bun.sh/)
- Postgres, local or hosted
- Vercel CLI for local function development (`bunx vercel dev`)

## Setup

```powershell
bun install
Copy-Item .env.example .env
```

Edit `.env` and set `DATABASE_URL`.

Initialize the database:

```powershell
bun run db:migrate
```

## Development

```powershell
bun dev
```

`bun dev` runs Vercel's local runtime so `/api/*` behaves like deployed functions. Vercel then starts the Vite client through `vercel.ts` with `devCommand: 'bun run dev:client'`.

For the Vite client only:

```powershell
bun run dev:client
```

## Build and Checks

```powershell
bun run typecheck
bun run build
```

## Deploy on Vercel

Use `mese-next-gen` as the Vercel project root.

Required environment variables:

- `DATABASE_URL`
- `SESSION_SECRET`
- `ADMIN_USER`
- `ADMIN_PASSWORD`

Run migrations before promoting a production deployment:

```powershell
bun run db:migrate
```

## Architecture

```text
api/              Vercel Functions
src/db/           Drizzle schema and Postgres access
src/serverless/   HTTP/session/domain services for functions
src/simulation/   TypeScript simulation engine
client/src/       React + TanStack Query frontend
```

Classic mode advances on player/admin HTTP mutations.
Realtime mode is serverless-compatible: report, submit, schedule, and stop requests advance the persisted game state based on elapsed time. The client polls active realtime reports with TanStack Query.
