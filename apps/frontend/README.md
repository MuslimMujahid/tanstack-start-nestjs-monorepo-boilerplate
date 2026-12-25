# Frontend

TanStack Start frontend using Tailwind CSS 4, shadcn/ui, TanStack Query, and TanStack Form.

## Development

Install dependencies from the monorepo root, then set `VITE_API_URL` (the default backend is `http://localhost:5000`):

```sh
bun run dev
```

The development server runs at [http://localhost:3000](http://localhost:3000).

## Scripts

```sh
bun run dev
bun run build
bun run start
bun run lint
bun run check-types
bun run test
```

Production builds are emitted to `.output` by [Nitro](https://nitro.build). The folder is self-contained: it holds the server with its dependencies bundled, plus the static files. `start` runs it with Node on port 3000; set `PORT` to change that.
