FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci
RUN npx prisma generate

COPY . .
RUN npm run build

# Production
FROM node:20-alpine AS runner

WORKDIR /app

RUN addgroup -g 1001 -S nova
RUN adduser -S nova -u 1001

COPY --from=builder --chown=nova:nova /app/dist ./dist
COPY --from=builder --chown=nova:nova /app/node_modules ./node_modules
COPY --from=builder --chown=nova:nova /app/prisma ./prisma
COPY --from=builder --chown=nova:nova /app/scripts ./scripts
COPY --from=builder --chown=nova:nova /app/package.json ./

# Persistent storage for SQLite DB + uploads (mount a Railway Volume to /app/data)
RUN mkdir -p /app/data && chown -R nova:nova /app/data

ENV NODE_ENV=production
ENV APP_PORT=8080

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=5 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:${PORT:-8080}/api/v1/health || exit 1

# Prepare DB then start app in foreground.
# prisma db push is best-effort so the server still boots even if DB is already in a bad state.
CMD ["sh", "-c", "mkdir -p /app/data && (npx prisma db push --skip-generate || true) && (node scripts/cleanup-test-users.js || true) && (node scripts/cleanup-learning.cjs || true) && (node scripts/ensure-admin.cjs || true) && (node scripts/fix-media-urls.cjs || true); exec node dist/main.js"]
