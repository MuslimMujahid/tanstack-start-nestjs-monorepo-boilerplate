# Backend guidelines

NestJS 12 with Better Auth and Prisma 7. To add a module, endpoint, or table, use the `add-backend-feature` skill.

## Layers

| Directory                   | Holds                                              | May depend on                                        |
| --------------------------- | -------------------------------------------------- | ---------------------------------------------------- |
| `src/modules/<name>`        | Controllers and use-case services                  | `database/entities`, `database/interfaces`, `shared` |
| `src/database/interfaces`   | Repository contracts and their injection tokens    | `database/entities`                                  |
| `src/database/entities`     | Record types derived from generated Prisma types   | Types from `generated/prisma/client`                 |
| `src/database/repositories` | Prisma implementations of the contracts            | `infra/prisma`, entities, interfaces                 |
| `src/infra/<name>`          | One Nest module per external system (Prisma, auth) | Other `infra` modules, never `modules`               |
| `src/shared`                | Errors, response wrapping, pagination              | Nothing in the app                                   |

The linter enforces these import rules.

- Controllers and services never import Prisma, `src/generated`, or a repository class. They inject a contract, such as `USER_REPOSITORY` with `IUserRepository`.
- A `*.module.ts` file may import a repository class, only to bind it to its token.
- Repositories select just the entity's fields. They contain no HTTP or business logic.
- A module doesn't import another module's internals. Export a provider, or move the code to `shared` or `database`.
- Use relative imports through the `index.ts` files. No path aliases are configured.
- Use `import type` or an inline `type` for interfaces in decorated constructors; the compiler rejects a plain import.

## Authentication

- Better Auth registers a global guard, so **every route needs a signed-in user by default**. Don't add another guard for that. Use `@AllowAnonymous()` for public routes and `@OptionalAuth()` where a session is optional.
- Read the user with `@Session() session: UserSession`.
- Better Auth owns the user, session, account, and verification tables. Never write to them from a repository.
- `main.ts` sets `bodyParser: false` because Better Auth needs the raw body. The integration restores parsing for other routes, so leave this as it is.

## Responses

Return plain values. `ResponseInterceptor` wraps them in `{ data }`. For lists with paging, return a `PaginatedResult`, which becomes `{ data, pagination }`.

These are sent **without** the wrapper:

- `null` and `undefined`. Throw a not-found error instead of returning `null`.
- Any object with a top-level `data` property. Don't return one from a controller.
- Streams and buffers.

## Errors

Throw `ApiException` from `src/shared/errors` with a code from `error-codes.ts`, a message, and a status. `AllExceptionsFilter` turns it into `{ error: { code, message, details } }`. If no code fits, add one to `error-codes.ts` instead of using `UNKNOWN`. Nest's own exceptions, including failed validation, get their code from `mapStatusToCode` in the filter, so add new statuses there too.

## Configuration

- Read settings through `ConfigService`, not `process.env`. Use `getOrThrow` for required values.
- `FRONTEND_URL` is the one origin allowed by CORS and Better Auth. Use it wherever you need the frontend's address; don't build it from `FRONTEND_PORT`.
- Add new variables to `validateEnvironment` in `app.module.ts` and to the root `.env.example`.

## Tests

- Unit tests are `*.spec.ts` files next to the code; e2e tests are `test/*.e2e-spec.ts`. To run some of them, add part of the path: `bun run --cwd apps/backend test users`.
- Jest runs as ES modules, so the `jest` global is not available. Use small hand-written fakes for repositories.
- `main.ts` isn't used in e2e tests. If you change its global pipes, filters, or interceptors, update `test/create-test-app.ts` too.
- e2e tests run against a real Postgres. The setup applies all migrations to a separate `<BACKEND_DB_NAME>_test` database, which is kept between runs, so give each test its own users and records.
- For an endpoint that returns a user's records, add an e2e test showing that another signed-in user can't reach them. `test/auth.e2e-spec.ts` shows how to sign users up.
