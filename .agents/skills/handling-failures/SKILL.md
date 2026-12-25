---
name: handling-failures
description: Handle errors so that no failure is hidden, in the NestJS backend or the TanStack Start frontend. Use when writing or changing a try/catch, fallback, default value, retry, timeout, or error message, including when the goal is only to stop something crashing.
---

# Handle failures

A hidden error is worse than a crash: the app looks healthy while showing wrong data.

## The rule

Everywhere a failure is caught, do one of these:

1. **Rethrow it**, usually by not catching it at all.
2. **Return a result the caller must handle**, so the compiler complains if they don't.
3. **Show it** to the user.
4. **Carry on without it, and log a warning** that says what is missing. Only do this when the feature still gives correct results, and say so in a comment.

Never return an empty list, `null`, zero, or old data in place of a failure. The caller can't tell it apart from a real answer.

Catch only the failure you expect, and rethrow the rest. If code you're editing already hides an error, fix it or tell the user.

## Backend

`AllExceptionsFilter` handles everything that isn't caught. It sends a generic 500 and logs the original error, so most code needs no try/catch.

| Situation                        | Do this                                                     |
| -------------------------------- | ----------------------------------------------------------- |
| The request can't be fulfilled   | Throw `ApiException` with a code, message, and status       |
| A record is missing              | Throw `NOT_FOUND`; don't return `null` from a controller    |
| A record belongs to another user | Throw the same `NOT_FOUND`, so its existence isn't revealed |
| A bug or an outage               | Let it reach the filter                                     |
| A required setting is missing    | Fail at startup in `validateEnvironment`                    |

The message goes to the user, so never put a database error, stack trace, or secret in it. The filter only logs 500s. If you turn an unexpected error into another status, log the original first with Nest's `Logger`.

Repositories don't know about HTTP, so they return an expected failure as a value. The service decides what it means:

```ts
// In the repository. Prisma reports a broken unique constraint as P2002.
async create(data: CreateNoteData): Promise<Note | 'duplicate'> {
  try {
    return await this.prisma.note.create({ data, select: noteSelect });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return 'duplicate';
    }

    throw error;
  }
}
```

```ts
// In the service.
async create(data: CreateNoteData): Promise<Note> {
  const note = await this.noteRepository.create(data);

  if (note === 'duplicate') {
    throw new ApiException({
      code: ErrorCodes.CONFLICT,
      message: 'You already have a note with this title',
      status: HttpStatus.CONFLICT,
    });
  }

  return note;
}
```

Import `Prisma` from `../../generated/prisma/client`. The `await` in `return await` matters: without it, the error skips the `catch`.

## Frontend

- Check `isError` before using a query's data. `query.data?.data ?? []` shows a failed request as an empty list.
- Turn errors into text with `toApiError(error, 'Unable to …')`, and show it with `role="alert"`.
- Catch a rejected `mutateAsync`, as the `add-form` skill does. With `mutate`, show `mutation.error`.
- Keep what the user typed when saving fails.
- Queries already retry network errors and 5xx responses. Don't add another retry around them.

## Retries and timeouts

- Limit every retry, and only retry an action that is safe to repeat. Retrying a payment or an email can send it twice.
- Give every call to an outside service a timeout, such as `AbortSignal.timeout(10_000)` with `fetch`. `fetch` doesn't reject on a 4xx or 5xx, so check `response.ok`.

## Check it

Make the failure happen and look at the result: the status and body for an endpoint, the message on screen for a page. Then add a test for it with the `testing` skill.
