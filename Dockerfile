# Production image for SkooHub (Next.js standalone output).
#
#   docker build -t skoohub .
#   docker run -p 3000:3000 --env-file .env.production skoohub
#
# Apply migrations before starting a new version:
#   docker build --target migrate -t skoohub-migrate .
#   docker run --rm -e DATABASE_URL=... skoohub-migrate

ARG BUN_VERSION=1.3.14
ARG NODE_VERSION=22

# ---- deps: install all packages once (cached while the lockfile is unchanged)
FROM oven/bun:${BUN_VERSION}-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# ---- migrate: prisma CLI + migrations only; runs `prisma migrate deploy`
FROM deps AS migrate
COPY prisma ./prisma
COPY prisma.config.ts ./
CMD ["bunx", "prisma", "migrate", "deploy"]

# ---- builder: generate the Prisma client and build Next.js
FROM deps AS builder
COPY . .
# The root layout is prerendered, so SHOW_COMING_SOON is fixed at build time.
ARG SHOW_COMING_SOON=false
ENV NEXT_TELEMETRY_DISABLED=1 \
    SHOW_COMING_SOON=${SHOW_COMING_SOON}
# src/config/env.ts validates env when modules load, which also happens while
# `next build` prerenders. These placeholders exist only for this command (not
# stored in any image layer); the runner gets real values at `docker run`.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build \
    BETTER_AUTH_SECRET=build-only-placeholder-not-used-at-runtime-000 \
    BETTER_AUTH_URL=http://localhost:3000 \
    bun run build

# ---- runner: minimal Node image with only the standalone server
FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
