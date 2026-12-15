# 🧑‍💻 USER-OWNED: Checkpoint 1. Claude must not write this file.
#
# Goal: a small, secure production image for the API.
# Acceptance check: ./scripts/check-dockerfile.sh  (run from the repo root)
#
# Build context is the REPO ROOT (see docker-compose.yml), e.g.:
#   docker build -f apps/api/Dockerfile -t apptracker-api .
#
# Stage 1 ("build"): install deps with pnpm and run the API build
#   (output: apps/api/dist/server.js, a single bundled file).
# Stage 2 (runtime): copy ONLY what's needed to run that file, as a non-root user,
#   listen on PORT (default 3000), start with `node dist/server.js` (or similar).
