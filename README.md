# Photo Engine — api

The engine behind photographer websites. It stores content and photos, processes uploads and serves everything the [admin panel](https://github.com/photo-engine/admin) and the [public website](https://github.com/photo-engine/website) need.

> **Status:** work in progress. The project foundation, the database schema and the owner login are in place; the content endpoints come next. See [Status](#status) for what is done and what is planned.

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

## Status

### Done

- **Project foundation** — Fastify app in TypeScript with a `GET /health` endpoint, tests, linting and CI on every pull request.
- **Database migrations** — plain SQL files with Up and Down parts.
- **Database schema** — session types, series and photos:
  - photos are their own entity: one photo can appear in several series without copying files, and its order is stored on the link, not on the photo;
  - titles and descriptions are stored per language, with English required by the database; adding a language needs no schema changes;
  - a series cover can only be one of the photos in that series.
- **Auth** — single owner account created with a script, scrypt password hash, database sessions in an httpOnly cookie, rate-limited login.

### Planned for v1

- **Endpoints** — public ones for published content, private ones for the admin, with an OpenAPI spec generated from the route schemas.
- **Image pipeline** — on upload, [sharp](https://sharp.pixelplumbing.com/) creates ~400 / ~1200 / ~2000 px variants in AVIF and WebP. EXIF and GPS data are removed; Artist and Copyright fields are kept.
- **Storage** — public variants in Cloudflare R2 behind a CDN, content-hashed file names for long caching; originals in a private bucket.
- **Site texts and prices** — editable content for the website pages, in English and Ukrainian.
- **Publishing** — draft / published series; publishing in the admin triggers a rebuild of the static website through a deploy hook.

## Tech stack

The stack for v1, including the parts that are still planned.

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

_Planned._ The OpenAPI spec will be generated from the route schemas. The admin and the website will generate TypeScript types from it with `openapi-typescript`, so a mismatch between the API and a client will fail at compile time.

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
| `test:db`                 | Run only the tests that need Postgres           |
| `typecheck`               | Type-check with `tsc`                           |
| `lint`                    | ESLint with type-aware rules                    |
| `format` / `format:check` | Prettier                                        |

A pre-commit hook ([husky](https://typicode.github.io/husky/) + [lint-staged](https://github.com/lint-staged/lint-staged)) runs ESLint `--fix` and Prettier on staged files, so every commit is formatted. `npm ci` / `npm install` sets it up.

### Database

Postgres runs on [Neon](https://neon.tech): the `production` branch for the deployed API, a `dev` branch for local work.

1. Copy `.env.example` to `.env` and set `DATABASE_URL` to the **direct** connection string of your branch (connection pooling off).
2. Apply migrations: `npm run migrate:up`.
3. Create the owner account: `npm run create-owner`. It asks for an email and a password in the terminal.

Tests named `*.db.test.ts` run against a real Postgres. They always run in CI; locally they are skipped unless `TEST_DATABASE_URL` is set in `.env`. Each test creates its own temporary schema and drops it afterwards.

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
