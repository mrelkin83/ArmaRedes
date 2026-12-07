# syntax=docker/dockerfile:1
# Imagen de producción del frontend (Next.js 14, salida standalone).
# El contexto de build es la RAÍZ del repo (ver docker-compose.prod.yml): el
# tsconfig de la app extiende ../../tsconfig.json y debe estar en el contexto.

# ---------- Dependencias ----------
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /repo/apps/web
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci

# ---------- Build ----------
FROM node:20-alpine AS builder
WORKDIR /repo/apps/web
COPY tsconfig.json /repo/tsconfig.json
COPY --from=deps /repo/apps/web/node_modules ./node_modules
COPY apps/web/ ./

# Las variables NEXT_PUBLIC_* se incrustan en el bundle durante `next build`:
# deben llegar como argumentos de build, no como variables de runtime.
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_WS_URL
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_APP_NAME=ArmaRedes
ARG NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=
ARG NEXT_IMAGE_DOMAINS=localhost
ARG NEXT_PUBLIC_SENTRY_DSN=
ARG NEXT_PUBLIC_APP_VERSION=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_WS_URL=$NEXT_PUBLIC_WS_URL \
    NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_APP_NAME=$NEXT_PUBLIC_APP_NAME \
    NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=$NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN \
    NEXT_IMAGE_DOMAINS=$NEXT_IMAGE_DOMAINS     NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN     NEXT_PUBLIC_APP_VERSION=$NEXT_PUBLIC_APP_VERSION \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production
RUN npm run build

# ---------- Runtime ----------
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /repo/apps/web/public ./public
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web/.next/static ./.next/static

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:3000/offline || exit 1

CMD ["node", "server.js"]
