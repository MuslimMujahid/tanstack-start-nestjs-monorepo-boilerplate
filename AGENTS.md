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

## Keep the change to its purpose

- Fix the whole problem, including the same bug elsewhere, but nothing else. Mention other improvements instead of making them.
- Don't add options, abstractions, or fallbacks for needs that don't exist yet.
- Check the code, the platform, and installed packages before adding a dependency.
- If you can't finish everything, say which parts are missing. Never present part of the work as all of it.

## Protect data

The critical paths here are sign-in and sessions, access to a user's records, and database migrations. They need the most careful testing and checking.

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

## Skills

Recipes and engineering guidance live in `.agents/skills`, and `.claude/skills` links to them. Edit the files in `.agents/skills`, and add a matching link when you add a skill.

- `add-backend-feature`: a new domain module, endpoint, or database table.
- `add-api-query`: calling the backend from the frontend.
- `add-form`: a form with validation.
- `handling-failures`: errors, fallbacks, defaults, and retries.
- `scoping-changes`: how much belongs in a change, and in what order.
- `testing-changes`: which tests a change needs, and which it doesn't.
- `writing-unit-tests`: writing tests that are worth having.
- `verifying-before-done`: proving a change works before reporting it.
- `shadcn`: adding and using shadcn/ui components. This one is third-party, installed with `bunx skills` and pinned in `skills-lock.json`.

The `shadcn` skill has one local change. The command near the top of its `SKILL.md` must be `bunx --bun shadcn@latest info --json -c apps/frontend`, because the original uses `npx`, which fails here and stops the skill from loading in Claude Code. Make the change again after running `bunx skills update`.

The last five before `shadcn` are copied from [principal-engineer](https://github.com/riekelt/principal-engineer) by riekelt, with only the references that don't apply here changed. Keep them about judgement; project details belong in the `AGENTS.md` files.
