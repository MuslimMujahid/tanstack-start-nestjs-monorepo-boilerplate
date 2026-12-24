---
name: add-api-query
description: Call the NestJS backend from the TanStack Start frontend with the shared Axios client and TanStack Query. Use when adding or changing a request, query, mutation, query key, or cache invalidation in apps/frontend.
---

# Add an API query or mutation

Requests go through the shared `api` client in `src/lib/services/api/api.ts`, which sends the session cookie. Don't call `axios` or `fetch` directly.

The examples use a `notes` domain. Paths are relative to the repository root.

## 1. Check the endpoint

Read the backend controller for the path, input, and result. The backend wraps results, so use the matching type from `api.types.ts`:

| Controller returns  | Response type        |
| ------------------- | -------------------- |
| A value or an array | `ApiResponse<T>`     |
| A `PaginatedResult` | `ApiListResponse<T>` |

Dates arrive as strings.

## 2. Add the request functions

Return `response.data`, which is the wrapped result, not the whole Axios response.

```ts
// apps/frontend/src/lib/services/api/notes/notes.api.ts
import { api } from "@/lib/services/api/api";
import type { ApiResponse } from "@/lib/services/api/api.types";

export type Note = {
  id: string;
  title: string;
  createdAt: string;
};

export type CreateNoteVariables = {
  title: string;
};

export async function getNotes(): Promise<ApiResponse<Note[]>> {
  const response = await api.get<ApiResponse<Note[]>>("/notes");

  return response.data;
}

export async function createNote(
  variables: CreateNoteVariables,
): Promise<ApiResponse<Note>> {
  const response = await api.post<ApiResponse<Note>>("/notes", variables);

  return response.data;
}
```

## 3. Add the query keys, options, and mutations

Keep one key factory per domain, so mutations can refresh the right data. The app's `MutationCache` refreshes every key listed in `meta.invalidateQueries`, so don't also call `invalidateQueries` in components.

```ts
// apps/frontend/src/lib/services/api/notes/notes.queries.ts
import { queryOptions, useMutation } from "@tanstack/react-query";
import { createNote, getNotes } from "./notes.api";

export const noteQueryKeys = {
  all: ["notes"] as const,
  list: () => [...noteQueryKeys.all, "list"] as const,
};

export const notesQueryOptions = () =>
  queryOptions({ queryKey: noteQueryKeys.list(), queryFn: getNotes });

export function useCreateNote() {
  return useMutation({
    mutationFn: createNote,
    meta: { invalidateQueries: [noteQueryKeys.all] },
  });
}
```

## 4. Use it in a component

Handle the loading, error, and empty states. `toApiError` turns any failure into an `Error` with a readable message. Network errors and 5xx responses are retried three times first, so those errors appear after several seconds. Other failures, such as a 401, appear at once.

```tsx
// apps/frontend/src/components/notes/note-list.tsx
import { useQuery } from "@tanstack/react-query";
import { toApiError } from "@/lib/services/api/api";
import { notesQueryOptions } from "@/lib/services/api/notes/notes.queries";

export function NoteList() {
  const notesQuery = useQuery(notesQueryOptions());

  if (notesQuery.isPending) {
    return <p aria-busy="true">Loading notes…</p>;
  }

  if (notesQuery.isError) {
    return (
      <p role="alert">
        {toApiError(notesQuery.error, "Unable to load notes").message}
      </p>
    );
  }

  const notes = notesQuery.data.data;

  if (notes.length === 0) {
    return <p>No notes yet.</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {notes.map((note) => (
        <li key={note.id}>{note.title}</li>
      ))}
    </ul>
  );
}
```

## 5. Choose where it loads

- **Data for a signed-in user**, which is the backend's default: use `useQuery` as above. It loads in the browser. A route loader or `useSuspenseQuery` would run on the server without the visitor's cookies and get a 401.
- **Public data**, from an `@AllowAnonymous()` endpoint: you can load it on the server, so it's in the first HTML. Call `context.queryClient.ensureQueryData(options())` in the route's `loader` and read it with `useQuery`. The server uses `VITE_API_URL` too, so that address must be reachable from the frontend server. Inside a container, `localhost` is the container itself.

Requests time out after 15 seconds. For a slow one, such as an upload, pass a higher `timeout` in the request options.

## 6. Check it

Run the root checks, including the build. A blocked server import passes type checks and only fails there.
