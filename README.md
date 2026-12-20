# Photo Engine — api

The engine behind photographer websites. It stores content and photos, processes uploads and serves everything the [admin panel](https://github.com/photo-engine/admin) and the [public website](https://github.com/photo-engine/website) need.

> **Status:** work in progress. The repository is being set up; the sections below describe the planned design.

## Role in Photo Engine

The API is a standalone engine, not just "the admin's backend". It has two clients:

- **admin** — signs in, uploads photos, edits series, texts and prices, publishes changes.
- **website build** — fetches published content through public endpoints when the static site is built. The website never talks to the database directly.

```mermaid
flowchart LR
  admin["admin"] -->|REST, auth| api["api"]
  api --> db[("Postgres")]
  api --> r2[("Cloudflare R2")]
  api -->|deploy hook| build["website build"]
  build -->|public endpoints| api
```

## Features (planned for v1)

- **Photo series** — title, description, cover, photo order, draft / published.
- **Photos as their own entity** — one photo can appear in several series (and later in the gallery or shop) without copying files; order is stored on the link, not on the photo.
- **Image pipeline** — on upload, [sharp](https://sharp.pixelplumbing.com/) creates ~400 / ~1200 / ~2000 px variants in AVIF and WebP. EXIF and GPS data are removed; Artist and Copyright fields are kept.
- **Storage** — public variants in Cloudflare R2 behind a CDN, content-hashed file names for long caching; originals in a private bucket.
- **Multilingual content** — every text field is stored per language (English and Ukrainian now); adding a language needs no code changes.
- **Publishing** — publishing in the admin triggers a rebuild of the static website through a deploy hook.
- **Auth** — single owner account, hashed password, rate-limited login.

## Tech stack

| Area         | Choice                                        |
| ------------ | --------------------------------------------- |
| Runtime      | Node.js, TypeScript                           |
| Framework    | Fastify                                       |
| API contract | OpenAPI, generated from Fastify route schemas |
| Database     | PostgreSQL (Neon)                             |
| Images       | sharp                                         |
| File storage | Cloudflare R2 via AWS SDK (S3-compatible)     |
| Hosting      | Render (free tier)                            |

## API contract

The OpenAPI spec is generated from the route schemas. The admin and the website generate TypeScript types from it with `openapi-typescript`, so a mismatch between the API and a client fails at compile time.

Rules:

- Changes must be **backward compatible**: adding a field is fine, breaking existing clients is not.
- A feature that touches several repositories is built in order: **api → admin → website**.

## Getting started

Requires **Node.js 26** (see `.nvmrc`). Node runs the TypeScript files directly, so there is no build step; `tsc` only checks types.

```bash
npm ci          # install exact versions from package-lock.json
npm run dev     # start the API and restart on file changes
npm run check   # everything CI runs: format, lint, typecheck, tests
```

| Script                    | What it does                                    |
| ------------------------- | ----------------------------------------------- |
| `dev` / `start`           | Run `src/server.ts` (with / without watch mode) |
| `test`                    | Run tests with the built-in Node test runner    |
| `typecheck`               | Type-check with `tsc`                           |
| `lint`                    | ESLint with type-aware rules                    |
| `format` / `format:check` | Prettier                                        |

A pre-commit hook ([husky](https://typicode.github.io/husky/) + [lint-staged](https://github.com/lint-staged/lint-staged)) runs ESLint `--fix` and Prettier on staged files, so every commit is formatted. `npm ci` / `npm install` sets it up.

### Database

Postgres runs on [Neon](https://neon.tech): the `production` branch for the deployed API, a `dev` branch for local work.

1. Copy `.env.example` to `.env` and set `DATABASE_URL` to the **direct** connection string of your branch (connection pooling off).
2. Apply migrations: `npm run migrate:up`.

Migrations are plain SQL files in `migrations/`, run by [node-pg-migrate](https://salsita.github.io/node-pg-migrate/). Applied migrations are recorded in the `pgmigrations` table.

| Script                           | What it does                                                  |
| -------------------------------- | ------------------------------------------------------------- |
| `migrate:create -- <name>`       | Create `migrations/<timestamp>_<name>.sql` with Up/Down parts |
| `migrate:up`                     | Apply all pending migrations                                  |
| `migrate:down`                   | Roll back the last migration                                  |
| `migrate -- <command> [options]` | Run node-pg-migrate with any other command or option          |

## Related repositories

- [admin](https://github.com/photo-engine/admin) — admin panel
- [website](https://github.com/photo-engine/website) — public website

## License

[MIT](LICENSE)
