# Scripts de despliegue obsoletos

Se conservan solo como referencia histórica. **No usar.** Algunos ejecutan
`prisma db push` o siembran datos con contraseñas por defecto, y asumen
pnpm / PM2 / rutas distintas a la arquitectura actual.

Incluye los antiguos instaladores de la raíz del repo (`install.sh`,
`install.bat`, `quick-start.sh`, `quick-start.bat`, `check-production-ready.sh`),
que dependen de **pnpm**: el proyecto usa **npm** (sin pnpm). Sus guías asociadas
están en `docs/legacy/`.

Para desarrollo local use `npm install` en la raíz y en `apps/backend` y `apps/web`,
y luego `npm run dev` (ver `docs/README.md`).

El único camino de despliegue soportado es `scripts/deploy.sh`
(ver `docs/DEPLOY.md`).
