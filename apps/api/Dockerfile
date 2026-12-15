# syntax=docker/dockerfile:1
# Checkpoint 1: API image. Written by Claude at the user's request (see docs/LEARNING.md).
# Build from the REPO ROOT:  docker build -f apps/api/Dockerfile -t apptracker-api .

# ---------- Stage 1: build ----------
# Has pnpm, all dependencies (including devDependencies) and the source. Discarded afterwards.
FROM node:24-alpine AS build
WORKDIR /app

# corepack reads "packageManager" from package.json to install the exact pnpm version.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable

# Copy only dependency manifests first. This layer and the install below stay cached
# until a package.json or the lockfile changes; editing source code skips the reinstall.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/

# Install only the API and its workspace dependencies ("..." = include what it depends on),
# so React/Vite aren't installed. The cache mount keeps pnpm's download store between builds.
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter @apptracker/api...

# Now the source, then bundle the API (and everything it imports) into one file.
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @apptracker/api build

# ---------- Stage 2: runtime ----------
# Just Node and the bundle: no pnpm, no node_modules, no source, no lockfile.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000

# --chown so the non-root user owns its files; "node" is a user that ships with this image.
COPY --from=build --chown=node:node /app/apps/api/dist/server.js ./server.js
USER node

EXPOSE 3000
# Exec form: node runs as PID 1 and receives SIGTERM directly (`pnpm start` would swallow it),
# so the shutdown handler in server.ts closes connections before `docker stop` / Lambda kills it.
CMD ["node", "server.js"]
