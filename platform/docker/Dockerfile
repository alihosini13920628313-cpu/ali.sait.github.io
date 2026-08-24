# ───────── deps ─────────
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY package.json package-lock.json* ./
COPY prisma ./prisma
RUN npm ci --omit=dev && npm i -D prisma@6 && npx prisma generate

# ───────── build ─────────
FROM node:20-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build

# ───────── runtime ─────────
FROM node:20-alpine AS runner
RUN apk add --no-cache openssl curl
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1

# Never run as root
RUN addgroup -g 1001 -S nodejs && adduser -S kavosh -u 1001
COPY --from=builder --chown=kavosh:nodejs /app/.next ./.next
COPY --from=builder --chown=kavosh:nodejs /app/public ./public
COPY --from=builder --chown=kavosh:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=kavosh:nodejs /app/package.json ./package.json
COPY --from=builder --chown=kavosh:nodejs /app/prisma ./prisma
RUN mkdir -p storage/uploads storage/backups && chown -R kavosh:nodejs storage

USER kavosh
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://localhost:3000/api/health || exit 1
CMD ["npx", "next", "start", "-H", "0.0.0.0", "-p", "3000"]
