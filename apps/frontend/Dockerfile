# syntax=docker/dockerfile:1
FROM oven/bun:1.3 AS prune
WORKDIR /app
COPY . .
RUN bunx turbo prune frontend --docker

FROM oven/bun:1.3 AS deps
WORKDIR /app
COPY --from=prune /app/out/json/ .
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile --linker hoisted

FROM oven/bun:1.3 AS build
ARG VITE_API_URL=http://localhost:5000
ENV VITE_API_URL=$VITE_API_URL
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=prune /app/out/full/ .
RUN bun run --filter=frontend build

# .output bundles the server's dependencies and the static files, so the
# runtime image needs no node_modules.
FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/apps/frontend/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
