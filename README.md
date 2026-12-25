# TanStack Start + NestJS Monorepo

A full-stack boilerplate built with Bun and Turborepo. The repository combines a TanStack Start frontend, a NestJS backend, and shared oxlint and TypeScript configuration packages.

## What's included

- `apps/frontend` — TanStack Start application using Vite, Tailwind CSS 4, shadcn/ui, TanStack Query, and TanStack Form.
- `apps/backend` — NestJS 12 application.
- `packages/oxlint-config` — shared oxlint configuration.
- `packages/typescript-config` — shared TypeScript configuration.

## Prerequisites

- [Bun](https://bun.sh/) 1.3 or newer
- [Node.js](https://nodejs.org/) 22.22.3 or newer

## Getting started

Install all workspace dependencies from the repository root:

```sh
bun install
```

## Environment variables

The monorepo uses one shared root `.env` as the single source of truth. Set it up before starting the applications:

```sh
bun run setup-env
```

This is an alias for `node scripts/setup-env.js`. It creates `.env` from `.env.example` when needed, then creates relative symlinks from `apps/frontend/.env` and `apps/backend/.env` to `../../.env`, so the repository stays movable.

If either app already has an environment file, pass `--force` to back it up to `.env.backup-<timestamp>` before replacing it with the symlink:

```sh
bun run setup-env --force
```

Shared variables are prefixed with the app that owns the value (`FRONTEND_*` or `BACKEND_*`). Vite public variables use the `VITE_*` prefix:

| Variable              | Default                           | Consumed by                                       |
| --------------------- | --------------------------------- | ------------------------------------------------- |
| `FRONTEND_PORT`       | `3000`                            | Frontend dev server; default for `FRONTEND_URL`   |
| `FRONTEND_URL`        | `http://localhost:$FRONTEND_PORT` | Origin the backend accepts browser requests from  |
| `BACKEND_PORT`        | `5000`                            | Backend listen port                               |
| `VITE_API_URL`        | `http://localhost:5000`           | Frontend API client                               |
| `BACKEND_DB_HOST`     | `localhost`                       | Backend database connection                       |
| `BACKEND_DB_PORT`     | `5432`                            | Backend database connection; compose port mapping |
| `BACKEND_DB_USER`     | `postgres`                        | Backend database connection; compose              |
| `BACKEND_DB_PASSWORD` | `postgres`                        | Backend database connection; compose              |
| `BACKEND_DB_NAME`     | `app`                             | Backend database connection; compose              |

If `FRONTEND_PORT` changes, update the `--port` flag in `apps/frontend/package.json`'s `dev` script to match.

Environment symlinks require a Unix-like shell. On Windows, enable Developer Mode or use an elevated terminal.

## Prisma client

The backend's Prisma client is generated and not committed. Generate it after the environment files are in place, and again whenever `apps/backend/prisma/schema.prisma` changes:

```sh
bun run --cwd apps/backend db:generate
```

Type checks, tests, builds, and the pre-commit hook all need it.

## Development database

`docker/docker-compose.dev.yml` provides a PostgreSQL 18 service for local development. It interpolates the `BACKEND_DB_*` variables from the root `.env`, so pass `--env-file` when running it from the repository root:

```sh
docker compose --env-file .env -f docker/docker-compose.dev.yml up -d
```

Once it is running, apply the migrations to create the tables. Sign-up and sign-in fail without them:

```sh
bun run --cwd apps/backend db:migrate
```

Data persists in the `postgres18-data` volume. Stop it with the same file arguments: `docker compose --env-file .env -f docker/docker-compose.dev.yml down`.

## Running the applications

Run the development servers for both applications:

```sh
bun run dev
```

Open the frontend at [http://localhost:3000](http://localhost:3000). The backend listens on [http://localhost:5000](http://localhost:5000).

## Production images

`apps/frontend/Dockerfile` and `apps/backend/Dockerfile` build self-contained production images (turbo prune + Bun install + Node runtime). The frontend image holds only the Nitro build output (`.output`), which has its dependencies bundled. `docker/docker-compose.prod.yml` runs both apps and intentionally excludes the database — point `BACKEND_DB_*` at an external database:

```sh
docker compose --env-file .env -f docker/docker-compose.prod.yml up -d --build
```

`VITE_API_URL` is inlined into the frontend bundle at build time, so the compose file passes it as a build argument; changing it requires a rebuild of the frontend image. To check that a running frontend serves its page, scripts, styles, and fonts, run `scripts/smoke-frontend.sh http://localhost:3000`. To check that a running backend can create a user and read it back, run `scripts/smoke-backend.sh http://localhost:5000`. It leaves a test user in the database, so don't run it against real data. The backend reads its configuration (`BACKEND_PORT`, `FRONTEND_PORT`) from the container environment at runtime.

The backend image doesn't apply database migrations. Before you start a new version, run them from the repository, with `BACKEND_DB_*` pointing at the production database. Sign-up and sign-in fail on a database without the tables:

```sh
BACKEND_DB_HOST=db.example.com BACKEND_DB_USER=... BACKEND_DB_PASSWORD=... BACKEND_DB_NAME=... \
  bun run --cwd apps/backend db:migrate:deploy
```

Variables you leave out come from `.env`.

When you deploy to real domains, set `FRONTEND_URL` to the frontend's public URL, `BACKEND_AUTH_URL` and `VITE_API_URL` to the backend's, and `BACKEND_AUTH_SECRET` to a random value. Without `FRONTEND_URL`, browsers block the frontend's requests to the backend. Host both apps under the same parent domain, such as `app.example.com` and `api.example.com`; browsers don't send the session cookie between unrelated sites.

In production, each IP address gets 3 sign-in attempts every 10 seconds. Better Auth reads the visitor's address from `X-Forwarded-For`, which works behind one proxy that sets it to a single address. With no proxy, or several in a row, it can't tell visitors apart, so they all share those 3 attempts. Users then see "Too many requests", and the backend logs `Rate limiting could not determine a client IP`. To fix it, name the header your proxy puts the address in, in `apps/backend/src/infra/auth/auth.ts`. For Cloudflare:

```ts
advanced: {
  disableOriginCheck: false,
  ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
},
```

Only name a header that your proxy always overwrites, and make sure the backend can't be reached without going through the proxy. Otherwise an attacker can send a fake address with every attempt and avoid the limit.

## Common commands

Run these commands from the repository root:

```sh
bun run dev
bun run build
bun run lint
bun run lint:fix
bun run format:check
bun run check-types
bun run test
```

Each command runs the corresponding Turborepo task across the workspaces that define it.

A Husky pre-commit hook runs oxlint fixes and Prettier on staged files, then type checks and unit tests. `bun install` sets it up.

The backend e2e tests run separately and need PostgreSQL, such as the [development database](#development-database):

```sh
bun run --cwd apps/backend test:e2e
```

They create and migrate their own database, named after `BACKEND_DB_NAME` with `_test` added, so they don't touch your development data.

GitHub Actions runs the same checks, plus builds and backend e2e tests, on pull requests and pushes to `main`. It also builds both production images and starts them, then checks that the frontend's page and assets load and that a user can sign up on the backend.

### Run one workspace

Use Turborepo filters with the actual workspace names, `frontend` and `backend`:

```sh
bunx turbo run dev --filter=frontend
bunx turbo run build --filter=frontend
bunx turbo run lint --filter=frontend
bunx turbo run check-types --filter=frontend
bunx turbo run test --filter=frontend

bunx turbo run dev --filter=backend
bunx turbo run build --filter=backend
bunx turbo run lint --filter=backend
bunx turbo run test --filter=backend
```

You can also run an application's package scripts directly:

```sh
bun run --cwd apps/frontend dev
bun run --cwd apps/backend dev
```

## Repository layout

```text
apps/
  frontend/
    src/routes/          # TanStack Router file-based routes
    src/components/      # Shared and shadcn/ui components
    src/lib/              # Query, form, and API services
  backend/
    src/                  # NestJS modules and shared server code
packages/
  oxlint-config/
  typescript-config/
```

## Coding agents

`AGENTS.md` files hold the rules for the repository and each app. Step-by-step recipes for common tasks are skills in `.agents/skills`, with a link to each one in `.claude/skills` for Claude Code. Edit the files in `.agents/skills`.

`bunx skills update` undoes a local fix in the `shadcn` skill. Afterwards, change the command near the top of `.agents/skills/shadcn/SKILL.md` back to `bunx --bun shadcn@latest info --json -c apps/frontend`; the original uses `npx`, which fails here and stops the skill from loading in Claude Code.

The links are symlinks, so on Windows enable Developer Mode and Git's `core.symlinks` before cloning.

## Further reading

- [TanStack Start](https://tanstack.com/start/latest)
- [NestJS](https://docs.nestjs.com)
- [Turborepo](https://turborepo.dev/docs)
- [Bun](https://bun.sh/docs)
