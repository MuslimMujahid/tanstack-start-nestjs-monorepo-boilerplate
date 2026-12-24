---
name: add-form
description: Build a form in the TanStack Start frontend with TanStack Form and Zod, including validation, accessible error messages, and submitting. Use when adding or changing a form or its validation in apps/frontend.
---

# Add a form

Forms use `useAppForm` from `@/lib/hooks/forms` with a Zod schema. Paths are relative to the repository root.

## Rules

- This skill covers state, validation, and submitting. For the inputs and layout, prefer shadcn components such as `Field` and `Input` (see the `shadcn` skill). The example uses plain elements so it works before those are added.
- Name the schema `xyzSchema` and infer its type as `XyzInput`.
- Give the form a small API such as `onSubmit(values)`. It shouldn't make API requests itself; the parent passes a mutation (see the `add-api-query` skill).
- **Zod errors are objects.** Show each error's `message`. Joining the errors directly shows `[object Object]`.
- Give every field a label, and connect its error with `aria-describedby` and `aria-invalid`.
- Show a failed submit to the user. If the parent's `onSubmit` rejects and nothing catches it, the user sees nothing.
- For rules across fields, such as matching passwords, use `.refine()` on the schema with a `path`, so the error appears on that field.

## Example

`FieldError` is shared by all forms. Create it if it doesn't exist yet.

```tsx
// apps/frontend/src/components/forms/field-error.tsx
type FieldErrorProps = {
  id: string;
  errors: ReadonlyArray<{ message: string } | undefined>;
};

export function FieldError({ id, errors }: FieldErrorProps) {
  if (errors.length === 0) {
    return null;
  }

  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {errors.map((error) => error?.message).join(", ")}
    </p>
  );
}
```

```tsx
// apps/frontend/src/components/forms/note-form.tsx
import { useState } from "react";
import { z } from "zod";
import { FieldError } from "@/components/forms/field-error";
import { Button } from "@/components/ui/button";
import { useAppForm } from "@/lib/hooks/forms";
import { toApiError } from "@/lib/services/api/api";

export const noteSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters"),
});

export type NoteInput = z.infer<typeof noteSchema>;

type NoteFormProps = {
  onSubmit: (values: NoteInput) => Promise<unknown>;
};

const defaultValues: NoteInput = { title: "" };

export function NoteForm({ onSubmit }: NoteFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: noteSchema },
    onSubmit: async ({ value, formApi }) => {
      setSubmitError(null);

      try {
        // TanStack Form passes the raw input, so parse it to apply `.trim()`.
        await onSubmit(noteSchema.parse(value));
        formApi.reset();
      } catch (error) {
        setSubmitError(toApiError(error, "Unable to save the note").message);
      }
    },
  });

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="title">
        {(field) => {
          const errorId = `${field.name}-error`;
          const { errors } = field.state.meta;
          const hasError = errors.length > 0;

          return (
            <div className="flex flex-col gap-2">
              <label htmlFor={field.name}>Title</label>
              <input
                id={field.name}
                name={field.name}
                value={field.state.value}
                aria-invalid={hasError}
                aria-describedby={hasError ? errorId : undefined}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              <FieldError id={errorId} errors={errors} />
            </div>
          );
        }}
      </form.Field>

      {submitError ? <p role="alert">{submitError}</p> : null}

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
```

The parent connects it to a mutation:

```tsx
// apps/frontend/src/routes/notes.tsx
import { createFileRoute } from "@tanstack/react-router";
import { NoteForm } from "@/components/forms/note-form";
import { NoteList } from "@/components/notes/note-list";
import { useCreateNote } from "@/lib/services/api/notes/notes.queries";

export const Route = createFileRoute("/notes")({
  head: () => ({ meta: [{ title: "Notes" }] }),
  component: NotesPage,
});

function NotesPage() {
  const createNote = useCreateNote();

  return (
    <main className="flex flex-col gap-6 p-6">
      <h1 className="text-3xl font-bold">Notes</h1>
      <NoteForm onSubmit={createNote.mutateAsync} />
      <NoteList />
    </main>
  );
}
```

## Check it

If you added a route file, run `bun run --cwd apps/frontend build` first. It updates `routeTree.gen.ts`, and type checks fail without that.

1. Submit invalid values. Each message should be readable and appear next to its field.
2. Submit while the request fails, for example with it blocked in the browser's developer tools. The form should show an error and keep what was typed.
3. Run the root checks, including the build.
