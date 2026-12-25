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

## Before you finish

1. Run `bun run lint:fix`. It also adds the blank lines and braces the lint rules require.
2. Run every check with the command above, plus the e2e tests if the backend changed.
3. Commit new migrations. Never edit generated files: `apps/backend/src/generated` and `apps/frontend/src/routeTree.gen.ts`.

## Code rules for both apps

- Avoid `any`. Use `unknown` and narrow it.
- Use `type` for data and component props, and `interface` for contracts that a class implements.
- Use named exports. Default exports are only for files whose tool requires one, such as `vite.config.ts`.
- Read a neighbouring file first and follow its names, structure, and import style.

## Skills

Step-by-step recipes live in `.agents/skills`, and `.claude/skills` links to them. Edit the files in `.agents/skills`, and add a matching link when you add a skill.

- `add-backend-feature`: a new domain module, endpoint, or database table.
- `add-api-query`: calling the backend from the frontend.
- `add-form`: a form with validation.
- `shadcn`: adding and using shadcn/ui components. This one is third-party, installed with `bunx skills` and pinned in `skills-lock.json`.

The `shadcn` skill has one local change. The command near the top of its `SKILL.md` must be `bunx --bun shadcn@latest info --json -c apps/frontend`, because the original uses `npx`, which fails here and stops the skill from loading in Claude Code. Make the change again after running `bunx skills update`.
