# Thinker

A daily log for the puzzles you play. Thinker tracks which games you play each day — and whether you won — then turns that history into streaks, stats, and a browsable log. Think of it as a chess-style journal for Wordle, Connections, and every other daily puzzle you keep coming back to.

## Features

- **Daily log** — record one of three states per game per day: *played and succeeded*, *played and failed*, or *did not play*. Days are resolved in your local timezone.
- **Discover** — a curated catalog of daily puzzle games with descriptions and icons. Pick games to add to your library, or bring your own by adding a name and link.
- **Personal library** — rename or edit the link of any game you follow; overrides stay per-user while the shared catalog entry (name, URL, icon) stays canonical.
- **Stats** — played/won/lost counts and best win streaks per game, plus month-over-month history.
- **Dark mode** — light/dark/system theme, applied before first paint to avoid flashing.
- **Soft delete with retention** — deleting a game removes it from your log immediately; its play history is purged 30 days later by a scheduled job.

## Tech stack

- [Void](https://void.cloud) — full-stack Vite framework: file-based server-rendered pages (`pages/*.server.ts`), typed API routes (`routes/api/*`), typed links, built-in auth, and scheduled jobs.
- **React 19** + **Tailwind CSS 4** with [shadcn/ui](https://ui.shadcn.com) components.
- **Cloudflare Workers** + **D1** (SQLite) with [Drizzle](https://orm.drizzle.team)-style schema definitions.
- **Email/password auth** via Void's auth providers.
- **oxlint** with a vendored anti-slop plugin set, **oxfmt**, and **TypeScript** in strict mode.

## Getting started

Requires **Node** and **pnpm**.

```sh
pnpm install
pnpm dev
```

This starts the dev server with server-rendered pages, typed API routes, and a local D1 database. Run migrations when prompted (or with `vp check`).

### Available scripts

| Script              | Description                                              |
| ------------------- | -------------------------------------------------------- |
| `pnpm dev`          | Start the dev server                                     |
| `pnpm build`        | Production build                                         |
| `pnpm preview`      | Preview the production build                             |
| `pnpm check`        | Type checking and tests                                  |
| `pnpm lint`         | Lint, including the shadcn design-system rules           |
| `pnpm format`       | Format with oxfmt                                        |
| `pnpm deploy`       | Deploy to Cloudflare (with migrations)                   |
| `pnpm deploy:fast`  | Deploy to Cloudflare, skipping migrations                |

## Project structure

```
pages/          Server-rendered pages (index, discover, manage, stats, login)
                and their .server.ts data loaders
routes/api/     Typed API endpoints (games, plays)
db/             D1 schema and migrations
crons/          Scheduled jobs — retention purge for deleted games
middleware/     Auth middleware
src/            Shared components and helpers (theme, dates, queries)
components/     shadcn/ui components
tests/          Integration tests against a test environment
```

## Security

The app ships with hardened defaults: strict nonce-based Content-Security-Policy on every rendered page in enforcing mode, site-wide hardening headers (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS), and signed-in responses served `no-store`.

## Deployment

`pnpm deploy` builds and deploys to Cloudflare Workers, running D1 migrations first. The retention cron runs on Cloudflare's scheduler (weekly on Sundays and monthly on the 1st, at 03:00 UTC).
