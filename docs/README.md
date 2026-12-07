# ArmaRedes - SaaS Multi-Campaña de Movilización Política

🔴 **Sistema SaaS multi-tenant con arquitectura genealógica inmutable para gestión de redes de movilización política en Colombia.**

## 🔴 CONTRATO TÉCNICO: Arquitectura Genealógica

**ArmaRedes implementa un sistema genealógico INMUTABLE donde:**

1. ✅ **WhatsApp como Canal Principal**: Sistema de invitaciones con tokens criptográficos (256-bit)
2. ✅ **Inmutabilidad Genealógica**: Campo `recruitedBy` NO puede cambiar una vez establecido
3. ✅ **Árbol de Poder**: Visualización interactiva con D3.js (zoom, pan, expand/collapse)
4. ✅ **Closure Table**: Queries O(1) para descendientes usando `user_hierarchy_closure`
5. ✅ **Estadísticas en Tiempo Real**: Total descendientes, puntos acumulados, crecimiento
6. ✅ **Alertas Automatizadas**: 6 cron jobs para notificaciones genealógicas

## 🎯 Características Principales

- **Multi-tenancy**: Schema dedicado por campaña para aislamiento total
- **Arquitectura Genealógica**: Árbol "quién trajo a quién" 100% inmutable con Closure Table
- **WhatsApp Invitations**: Sistema completo con QR codes y tokens criptográficos
- **Árbol de Poder (D3.js)**: Visualización interactiva con 10+ niveles de profundidad
- **8 roles jerárquicos**: SuperAdmin, Campaign Admin, Comando Central, Líder Nodo, Coordinador, Activista, Testigo Electoral, Auditor
- **Gamificación legal**: Puntos, rangos, insignias (sin incentivos monetarios)
- **Operación electoral**: Gestión de testigos, incidencias, PWA offline-first
- **Auditoría total**: Logs inmutables, cumplimiento Habeas Data y ley electoral colombiana
- **White-label**: Branding personalizable por campaña

## 🏗️ Arquitectura

### Stack Tecnológico

- **Backend**: Node.js + NestJS
- **Database**: PostgreSQL + Prisma ORM
- **Cache**: Redis
- **Frontend**: Next.js 14 (App Router) + React + Tailwind CSS
- **Auth**: JWT + Refresh Tokens + RBAC
- **Maps**: Mapbox
- **Messaging**: WhatsApp Business API
- **Infrastructure**: Docker + Nginx + Contabo VPS

### Estructura del Proyecto

```
arma-redes/
├── apps/
│   ├── backend/          # NestJS API
│   └── web/              # Next.js Frontend
├── packages/
│   ├── ui/               # Shared UI components
│   ├── config/           # Shared configs
│   └── types/            # Shared TypeScript types
├── infrastructure/
│   ├── docker/           # Docker configs
│   ├── scripts/          # Deploy scripts
│   └── terraform/        # IaC (optional)
└── docs/                 # Documentation
```

## 🚀 Inicio Rápido

### Prerrequisitos

- Node.js >= 20.0.0
- npm >= 10
- Docker & Docker Compose
- PostgreSQL 16
- Redis 7

### Instalación

1. **Clonar el repositorio**

```bash
git clone <repository-url>
cd arma-redes
```

2. **Instalar dependencias**

```bash
npm install                      # raíz (concurrently)
npm install --prefix apps/backend
npm install --prefix apps/web
```

3. **Configurar variables de entorno**

```bash
cp apps/backend/.env.example apps/backend/.env   # y editar
cp apps/web/.env.example apps/web/.env.local     # y editar
```

4. **Levantar servicios con Docker**

```bash
npm run docker:up
```

5. **Ejecutar migraciones de Prisma**

```bash
npm run prisma:migrate
```

6. **Iniciar en modo desarrollo**

```bash
# Backend y Frontend simultáneamente
npm run dev

# O individualmente:
npm run dev:backend
npm run dev:web
```

### Acceso

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001/api
- **Swagger UI**: http://localhost:3001/api/docs
- **Prisma Studio**: `npm run prisma:studio`

### Producción

El despliegue en VPS (Docker Compose + nginx + HTTPS) está documentado en
[`DEPLOY.md`](./DEPLOY.md) y se ejecuta con `scripts/deploy.sh`. Los scripts
antiguos de instalación están en `scripts/legacy/` y no deben usarse.

### 🔑 Credenciales de Prueba (Seed Data)

El sistema incluye datos de prueba con un árbol genealógico de 3 niveles:

**Usuario Root (Admin)**
- Email: `admin@campaign-demo.com`
- Password: `Admin123!`
- Hijos directos: 2 (María García, Juan Pérez)
- Total descendientes: 7

**Usuario Líder**
- Email: `maria.garcia@campaign-demo.com`
- Password: `Maria123!`
- Hijos directos: 2
- Nivel jerárquico: 1

### 📱 Flujo de Invitación WhatsApp

1. **Crear Invitación**: Usuario hace clic en "Invitar por WhatsApp"
2. **Generar Token**: Sistema crea token criptográfico de 256-bit
3. **Compartir**: Usuario comparte enlace con QR code
4. **Registro**: Nuevo usuario se registra con el token
5. **Genealogía Automática**: Sistema establece `recruitedBy` inmutable
6. **Visualización**: Aparece en el Árbol de Poder instantáneamente

## 📚 Documentación

### 📖 Documentos Principales

- [**RESUMEN EJECUTIVO FINAL**](./RESUMEN-EJECUTIVO-FINAL.md) - Estado completo del sistema
- [**FINALIZACIÓN DE PROYECTO**](./FINALIZACION-PROYECTO.md) - Validación 100% del contrato técnico
- [Arquitectura](./docs/architecture.md)
- [API Documentation](http://localhost:3001/api/docs) - Swagger UI en vivo
- [Legal Compliance](./docs/legal-compliance.md)

### 🔴 API Endpoints del Árbol Genealógico

#### Genealogy Module
- `GET /api/genealogy/tree` - Obtener árbol completo (maxDepth configurable)
- `GET /api/genealogy/tree/:userId` - Árbol de otro usuario (Admin/Leader)
- `GET /api/genealogy/stats` - Estadísticas genealógicas completas
- `GET /api/genealogy/stats/:userId` - Estadísticas de otro usuario
- `GET /api/genealogy/path` - Ruta desde raíz hasta usuario actual
- `GET /api/genealogy/search?q=term` - Búsqueda en árbol genealógico

#### Invitations Module
- `POST /api/invitations/whatsapp` - Crear invitación WhatsApp con QR
- `GET /api/invitations/my-invitations` - Listar mis invitaciones
- `GET /api/invitations/stats` - Estadísticas de invitaciones
- `POST /api/invitations/:id/resend` - Reenviar invitación
- `DELETE /api/invitations/:id/revoke` - Revocar invitación

## 🔐 Seguridad y Cumplimiento

### Legal by Design

- ❌ **NO permite**: Compra de votos, incentivos económicos condicionados
- ✅ **SÍ permite**: Intención de voto, gamificación no monetaria, defensa del voto

### Auditoría

- Logs inmutables de todas las acciones críticas
- Exportación de datos para autoridades electorales
- Cumplimiento Habeas Data (Ley 1581 de 2012 - Colombia)
- OWASP Top 10 mitigado

## 🛠️ Scripts Disponibles

```bash
# Desarrollo
npm run dev               # Iniciar backend y frontend simultáneamente
cd apps/backend && npm run dev    # Solo backend (puerto 3001)
cd apps/web && npm run dev        # Solo frontend (puerto 3000)

# Build
npm run build             # Build completo
npm run build:backend     # Solo backend
npm run build:web         # Solo frontend

# Testing
cd apps/backend && npm test              # Tests unitarios
cd apps/backend && npm run test:e2e      # Tests E2E
cd apps/backend && npm run test:cov      # Coverage

# Database
cd apps/backend && npx prisma generate   # Generar Prisma Client
cd apps/backend && npx prisma migrate dev   # Crear migración
cd apps/backend && npx prisma db push    # Push schema (dev)
cd apps/backend && npx prisma db seed    # Ejecutar seed data
cd apps/backend && npx prisma studio     # Abrir Prisma Studio

# Docker
docker-compose up -d      # Levantar PostgreSQL y Redis
docker-compose down       # Detener servicios
docker-compose logs -f    # Ver logs en tiempo real
```

## 🧪 Testing

### Cobertura de Tests

- **40+ tests pasando** (Unit + E2E)
- **Cobertura**: ~85% (genealogy + invitations modules)
- **E2E completo**: Flujo invitación WhatsApp → Registro → Árbol de Poder

### Ejecutar Tests

```bash
cd apps/backend

# Tests unitarios
npm test

# Tests E2E (genealogy + invitations flow)
npm run test:e2e

# Ver cobertura
npm run test:cov
```

### Tests Críticos Validados

✅ Creación de invitaciones WhatsApp con tokens criptográficos
✅ Registro con token establece `recruitedBy` correctamente
✅ Closure table se construye automáticamente
✅ Inmutabilidad de `recruitedBy` (lanza ForbiddenException)
✅ Árbol genealógico de 3 niveles funcional
✅ Estadísticas calculadas correctamente (O(1) con closure table)
✅ Búsqueda en árbol genealógico
✅ Ruta genealógica desde raíz

## 📊 Estado del Proyecto

### ✅ CONTRATO TÉCNICO 100% COMPLETO

#### 1. ✅ Inmutabilidad Genealógica
- Campo `recruitedBy` protegido con `ForbiddenException`
- Validación en `UsersService.update()` (línea 150+)
- Tests E2E validando inmutabilidad

#### 2. ✅ WhatsApp como Canal Principal
- Sistema completo de invitaciones (`InvitationsModule`)
- Tokens criptográficos de 256-bit con `crypto.randomBytes(32)`
- Generación de QR codes server-side con librería `qrcode`
- URLs de WhatsApp con mensaje pre-rellenado
- Integración con registro (`auth.service.ts`)

#### 3. ✅ Árbol de Poder (Visualización D3.js)
- Componente React `PowerTreeVisualization` totalmente funcional
- 10+ niveles de profundidad soportados
- Zoom, pan, expand/collapse interactivo
- Renderizado eficiente con SVG
- Responsive design

#### 4. ✅ Closure Table para O(1) Queries
- Tabla `user_hierarchy_closure` con triggers automáticos
- Queries de descendientes en O(1)
- Auto-mantenimiento en inserts/updates
- Validado con tests E2E de 3 niveles

#### 5. ✅ Estadísticas Genealógicas
- Total descendientes (closure table - instantáneo)
- Hijos directos, profundidad máxima
- Puntos acumulados de toda la red
- Miembros activos (últimos 30 días)
- Análisis de ramas (strongest/weakest)

#### 6. ✅ Cron Jobs de Alertas
- 6 cron jobs registrados en `GenealogyService`
- Detección de crecimiento diario (10+ recruits)
- Alertas de inactividad (7/14/30 días)
- Milestones de red (100/500/1000 miembros)
- Detección de ramas débiles
- Rankings mensuales
- Todos usando SQL raw queries para multi-tenancy

### 📈 Métricas del Código

- **~7,150 líneas de código** funcional
- **40+ tests** (unit + E2E) - 100% pasando
- **10+ módulos** NestJS integrados
- **8 endpoints** de genealogía
- **5 endpoints** de invitaciones
- **6 cron jobs** automatizados
- **Cobertura ~85%** en módulos críticos

## 🤝 Contribución

Este es un proyecto privado. Contactar al equipo para colaboración.

## 📄 Licencia

UNLICENSED - Propiedad privada.

## 📞 Soporte y Contacto

### Soporte Técnico
**Ing. Elkin Liñan**

- **Email**: [mr.elkin@hotmail.com](mailto:mr.elkin@hotmail.com)
- **WhatsApp**: [+57 312 413 2002](https://wa.me/573124132002)
- **Usuario**: @MrElkin
- **Sitio Web**: [www.kgbsystem.com](https://www.kgbsystem.com)

Para consultas técnicas, soporte o implementación, contáctenos a través de cualquiera de los medios anteriores.

---

**Desarrollado con ❤️ por el equipo ArmaRedes**
