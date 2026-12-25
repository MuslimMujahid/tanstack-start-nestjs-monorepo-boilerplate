---
name: verifying-before-done
description: Prove that a change works by running it where it is used, then report exactly what was checked. Use before saying that work is done, fixed, or passing, before opening a pull request, and when checking someone else's claim that it is.
---

# Verify before you say it's done

Passing checks show that the code compiles and the tests pass. They don't show that the change works. This repository once had a frontend image that built without errors but crashed on startup. Nothing had ever started it.

## 1. Run the change where it's used

| Changed                       | Do this                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| An endpoint                   | Call it signed in, signed out, and with bad input                                     |
| A repository or migration     | Do the same against the development database, then read back what was stored          |
| A page or component           | Open it in a browser. Try the loading, empty, and error states, and check the console |
| Routes, API code, Vite config | Also run the production build, because it blocks imports that the dev server allows   |
| Dockerfile, dependencies      | Build the image, start it, and send it a request                                      |
| A script or CI step           | Run it once where it should pass, and once where it should fail                       |
| Docs                          | Run the commands they give                                                            |

Then try one thing next to the change that you didn't touch, such as an empty value or doing it twice.

If you can't run something, say so. Don't replace it with a check that proves less.

### Backend

Start the database and run the migrations as the README describes, then:

```sh
bun run --cwd apps/backend build
bun run --cwd apps/backend start:prod
```

In another shell, sign up a throwaway user and keep the cookie:

```sh
jar=$(mktemp)
curl -s -o /dev/null -w '%{http_code}\n' -c "$jar" http://localhost:5000/api/auth/sign-up/email \
  -H 'Origin: http://localhost:3000' -H 'Content-Type: application/json' \
  -d '{"email":"check-1@example.com","password":"password1234","name":"Check"}'

curl -s -w '\n%{http_code}\n' -b "$jar" http://localhost:5000/users/me
curl -s -w '\n%{http_code}\n' http://localhost:5000/users/me
```

They should return 200, 200, and 401. The sign-up response is hidden because it contains a session token.

### Frontend

```sh
bun run --cwd apps/frontend build
bun run --cwd apps/frontend start
scripts/smoke-frontend.sh http://localhost:3000
```

Run the last command in another shell. It only checks that the page and its files load, so still open the page you changed.

Stop every server and container you started, and delete test data you created.

## 2. Run the checks

Run every check from the root `AGENTS.md`. Don't trust a pass blindly:

- `FULL TURBO` or `cached` means Turborepo replayed an old result. Add `--force` if you doubt it.
- Zero tests or zero files is a failure, even if the command succeeds.
- A result that looks too easy deserves a test: break the code on purpose, and see the check fail.

If a check was already failing, say so and show that it fails without your change.

## 3. Read the diff

Look for files you didn't mean to change, leftover debugging, and docs or `.env.example` entries that are now wrong. Compare it with what was asked, point by point.

## 4. Report

- Say what you ran and what happened. "Sign-up returns 200 and the row is in the database" is useful; "everything works" isn't.
- Say what failed, what you skipped, and what you couldn't check.
- Keep the stages apart: written, committed, merged, and deployed are different claims.
- Leave out cookies, tokens, and passwords when quoting output.
