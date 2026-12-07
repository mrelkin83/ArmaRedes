# syntax=docker/dockerfile:1
# Imagen de producción del backend (NestJS 10 + Prisma).
# El contexto de build es la RAÍZ del repo (ver docker-compose.prod.yml): los
# tsconfig de las apps extienden ../../tsconfig.json y deben estar en el contexto.
#
# Decisión: la imagen final conserva `prisma` (CLI) y `@prisma/client` para que
# el servicio one-shot `migrate` ejecute `prisma migrate deploy` con la MISMA
# imagen que el backend (mismo esquema y migraciones, sin imagen aparte). Para
# eso se instala `prisma` como dependencia de runtime en la etapa final y el
# resto de devDependencies (nest cli, jest, ts-node, etc.) se descarta.

# ---------- Dependencias completas (build) ----------
FROM node:20-alpine AS deps
RUN apk add --no-cache openssl python3 make g++
WORKDIR /repo/apps/backend
COPY apps/backend/package.json apps/backend/package-lock.json ./
RUN npm ci

# ---------- Build ----------
FROM node:20-alpine AS builder
RUN apk add --no-cache openssl
WORKDIR /repo/apps/backend
COPY tsconfig.json /repo/tsconfig.json
COPY --from=deps /repo/apps/backend/node_modules ./node_modules
COPY apps/backend/ ./
RUN npx prisma generate && npm run build

# ---------- Dependencias de producción ----------
FROM node:20-alpine AS prod-deps
RUN apk add --no-cache openssl python3 make g++
WORKDIR /app
COPY apps/backend/package.json apps/backend/package-lock.json ./
COPY apps/backend/prisma ./prisma
RUN npm ci --omit=dev \
 && PRISMA_VERSION="$(node -p "require('./package.json').devDependencies.prisma")" \
 && npm install --no-save --no-audit --no-fund "prisma@${PRISMA_VERSION}" \
 && npx prisma generate \
 && npm cache clean --force

# ---------- Runtime ----------
FROM node:20-alpine AS runner
RUN apk add --no-cache openssl tini
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3001 \
    UPLOADS_DIR=/app/uploads

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nestjs \
 && mkdir -p /app/uploads \
 && chown -R nestjs:nodejs /app/uploads

COPY --from=prod-deps --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /repo/apps/backend/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /repo/apps/backend/prisma ./prisma
COPY --chown=nestjs:nodejs apps/backend/package.json ./package.json
COPY --chown=nestjs:nodejs apps/backend/scripts ./scripts

USER nestjs
EXPOSE 3001
VOLUME ["/app/uploads"]

# No existe un endpoint /health: se comprueba que el puerto acepte conexiones TCP.
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "const s=require('net').connect(process.env.PORT||3001,'127.0.0.1');s.on('connect',()=>process.exit(0));s.on('error',()=>process.exit(1));setTimeout(()=>process.exit(1),4000)"

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main"]
