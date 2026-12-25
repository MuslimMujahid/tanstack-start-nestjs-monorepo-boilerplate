---
name: testing
description: Decide which tests a change needs and write them for the NestJS backend with Jest. Use when adding a feature, fixing a bug, refactoring, or changing any behaviour, and when a test is failing, flaky, or hard to read.
---

# Test a change

## What a change needs

| Change                   | Tests                                                                   |
| ------------------------ | ----------------------------------------------------------------------- |
| New or changed behaviour | One for the main case, and one for each failure or edge a user can meet |
| Bug fix                  | One that fails without the fix, named after what went wrong             |
| Refactor                 | None new. The existing tests pass **without being edited**              |
| Types, docs, or styling  | None                                                                    |

Don't test Prisma, NestJS, or generated code. Test how this app uses them.

**See every new test fail once.** Break the code or undo the fix, and check that the test fails for the reason you expect. A test that can't fail proves nothing.

## Where it goes

| Code                             | Test                                                                                                     |
| -------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Services and controllers         | `*.spec.ts` next to the file, with a fake repository                                                     |
| Guards, validation, status codes | `apps/backend/test/*.e2e-spec.ts`, through a real request                                                |
| Repositories                     | No automated test, because CI has no database. Check them by hand with the `verifying-before-done` skill |
| Frontend                         | No test runner is installed. Check it in a browser, and tell the user it has no tests                    |

E2e tests can't use the database either, so they cover public routes and signed-out requests.

## Example

```ts
// apps/backend/src/modules/users/users.controller.spec.ts
import type { UserSession } from '@thallesp/nestjs-better-auth';
import type { User } from '../../database/entities';
import type { IUserRepository } from '../../database/interfaces';
import { ErrorCodes } from '../../shared/errors';
import { GetUserService } from './services';
import { UsersController } from './users.controller';

const ada: User = {
  id: 'ada',
  name: 'Ada',
  email: 'ada@example.com',
  emailVerified: true,
  image: null,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

function createController(users: User[]): UsersController {
  const repository: IUserRepository = {
    findById: (id) =>
      Promise.resolve(users.find((user) => user.id === id) ?? null),
  };

  return new UsersController(new GetUserService(repository));
}

const adaSession = { user: { id: 'ada' } } as UserSession;

describe('UsersController', () => {
  it('returns the signed-in user', async () => {
    const controller = createController([ada]);

    await expect(controller.getMe(adaSession)).resolves.toEqual(ada);
  });

  it('reports NOT_FOUND when the session outlives the user', async () => {
    const controller = createController([]);

    await expect(controller.getMe(adaSession)).rejects.toMatchObject({
      code: ErrorCodes.NOT_FOUND,
      status: 404,
    });
  });
});
```

## Writing it well

- **Test what the caller sees**, not which methods were called. The test should survive a refactor.
- **One behaviour per test**, and a name that states it: `rejects an expired token`, not `works`.
- **Write expected values by hand.** Don't calculate them with the code being tested.
- **Fake only the edges:** repositories and outside services. Use the real services in between.
- **Make fakes as strict as the real thing.** A fake that accepts input the database would reject hides that bug.
- **Avoid the real clock, random values, and the network.** Pass them in. Never wait for a fixed time.
- `jest.fn()` isn't available, because Jest runs as ES modules here. Write a small object instead, as above.

## When a test fails

Find out why before changing anything. Edit the test only if the behaviour was meant to change, and say so. Never skip it, delete it, or loosen the assertion to get a pass. Rerunning a flaky test until it passes is the same thing.

## Run them

```sh
bun run --cwd apps/backend test users
bun run --cwd apps/backend test:e2e
```

Adding part of a path runs only the matching tests. Check that the summary shows your test actually ran.
