# Project guidelines

Bun/Turborepo monorepo with a TanStack Start frontend, a NestJS 12 backend, and shared configuration packages. Before changing an app, read its guide:

- [apps/frontend/AGENTS.md](./apps/frontend/AGENTS.md): routing, server rendering, API access, and UI rules.
- [apps/backend/AGENTS.md](./apps/backend/AGENTS.md): layers, authentication, responses, errors, and configuration.

`packages/oxlint-config` and `packages/typescript-config` hold the shared lint and TypeScript settings.

## Commands

Run these from the repository root. Use `bun` and `bunx`; `npm` and `npx` are rejected here.

| Task                             | Command                                                               |
| -------------------------------- | --------------------------------------------------------------------- |
| Install dependencies             | `bun install`                                                         |
| Create the `.env` files          | `bun run setup-env`                                                   |
| Generate the Prisma client       | `bun run --cwd apps/backend db:generate`                              |
| Start both apps                  | `bun run dev`                                                         |
| Fix lint problems and formatting | `bun run lint:fix`                                                    |
| Run every check                  | `bunx turbo run lint format:check check-types test build --ui=stream` |
| Run backend e2e tests            | `bun run --cwd apps/backend test:e2e`                                 |

The Prisma client is not committed. Generate it after a fresh install and after every change to `schema.prisma`; type checks, tests, and builds need it.

The e2e tests need a running Postgres, such as the development database in the root `README.md`. They use their own `<BACKEND_DB_NAME>_test` database, so development data is safe.

## Principal engineering

Check what the system actually does rather than recalling a pattern for it. Ground every decision in the real code and data, fail loud, keep one home per fact, and never claim done without the verification that proves it.

## Protect data

**Critical paths**: sign-in and sessions, access to a user's records, and database migrations. They need the most careful testing and checking. This is the default list; ask the user to update it as the application grows.

- Check that a record belongs to the signed-in user before returning or changing it.
- Never edit a migration that has been applied. Add a new one.
- Ask before deleting or resetting data, and look at what it holds first. That includes `prisma migrate reset` and `docker compose down -v`.
- Never print or commit secrets, and never overwrite changes you didn't make.

## Before you finish

1. Run `bun run lint:fix`. It also adds the blank lines and braces the lint rules require.
2. Run every check with the command above, plus the e2e tests if the backend changed.
3. Follow the `verifying-before-done` skill: run the change where it's used, not only its tests.
4. Commit new migrations. Never edit generated files: `apps/backend/src/generated` and `apps/frontend/src/routeTree.gen.ts`.

## Code rules for both apps

- Avoid `any`. Use `unknown` and narrow it.
- Use `type` for data and component props, and `interface` for contracts that a class implements.
- Use named exports. Default exports are only for files whose tool requires one, such as `vite.config.ts`.
- Read a neighbouring file first and follow its names, structure, and import style.
