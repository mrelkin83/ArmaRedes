# Semana 2 - Progreso de Implementación

**Fecha**: Continuación desde Semana 1
**Objetivo**: RBAC + Gestión de Usuarios + Territorios

---

## ✅ Backend Completado

### 1. Módulo de Usuarios Completo

#### Archivos Creados:
- `apps/backend/src/modules/users/dto/create-user.dto.ts`
- `apps/backend/src/modules/users/dto/update-user.dto.ts`
- `apps/backend/src/modules/users/dto/assign-territory.dto.ts`
- `apps/backend/src/modules/users/dto/index.ts`
- `apps/backend/src/modules/users/users.service.ts`
- `apps/backend/src/modules/users/users.controller.ts`
- `apps/backend/src/modules/users/hierarchy.service.ts`
- `apps/backend/src/modules/users/users.module.ts`

#### Funcionalidades Implementadas:

**UsersService:**
- ✅ `create()` - Crear usuario con validación de jerarquía
- ✅ `findAll()` - Listar usuarios con filtros (role, status, recruiter, territory, search)
- ✅ `findOne()` - Obtener usuario por ID con relaciones
- ✅ `update()` - Actualizar usuario con validación jerárquica
- ✅ `remove()` - Soft delete de usuarios
- ✅ `assignTerritories()` - Asignar territorios a usuarios
- ✅ `getSubordinates()` - Obtener subordinados de un usuario
- ✅ `getHierarchyTree()` - Obtener árbol jerárquico
- ✅ `getUserStats()` - Obtener estadísticas del usuario

**HierarchyService:**
- ✅ `canManageUser()` - Validar si un usuario puede gestionar a otro
- ✅ `getSubordinates()` - Obtener todos los subordinados (con depth)
- ✅ `getAncestors()` - Obtener cadena de mando
- ✅ `getDirectRecruits()` - Obtener reclutas directos (depth = 1)
- ✅ `getHierarchyTree()` - Construir árbol jerárquico
- ✅ `createHierarchyClosures()` - Crear entradas en closure table
- ✅ `calculateHierarchyLevel()` - Calcular nivel jerárquico
- ✅ `validateCanManage()` - Validar permisos con excepción

**UsersController - Endpoints:**
```
POST   /v1/campaigns/:campaignId/users
GET    /v1/campaigns/:campaignId/users
GET    /v1/campaigns/:campaignId/users/:id
GET    /v1/campaigns/:campaignId/users/:id/subordinates
GET    /v1/campaigns/:campaignId/users/:id/hierarchy-tree
GET    /v1/campaigns/:campaignId/users/:id/stats
PATCH  /v1/campaigns/:campaignId/users/:id
POST   /v1/campaigns/:campaignId/users/assign-territories
DELETE /v1/campaigns/:campaignId/users/:id
```

**Características Clave:**
- Validación de jerarquía en creación (recruiter debe existir y estar activo)
- Closure table automática para queries eficientes
- Filtros avanzados (role, status, territorio, búsqueda de texto)
- Soft delete (status = DELETED)
- Asignación múltiple de territorios
- Estadísticas: total reclutas, reclutas directos, actividades

---

### 2. Módulo de Territorios Completo

#### Archivos Creados:
- `apps/backend/src/modules/territories/dto/create-territory.dto.ts`
- `apps/backend/src/modules/territories/dto/update-territory.dto.ts`
- `apps/backend/src/modules/territories/dto/index.ts`
- `apps/backend/src/modules/territories/territories.service.ts`
- `apps/backend/src/modules/territories/territories.controller.ts`
- `apps/backend/src/modules/territories/colombia-data.service.ts`
- `apps/backend/src/modules/territories/territories.module.ts`

#### Funcionalidades Implementadas:

**TerritoriesService:**
- ✅ `create()` - Crear territorio con validación de jerarquía
- ✅ `findAll()` - Listar territorios con filtros (type, parentId, search)
- ✅ `findOne()` - Obtener territorio por ID con hijos y usuarios
- ✅ `update()` - Actualizar territorio con validación
- ✅ `remove()` - Eliminar territorio (solo si no tiene hijos ni usuarios)
- ✅ `getHierarchyTree()` - Construir árbol territorial completo
- ✅ `getTerritoryStats()` - Estadísticas del territorio y descendientes
- ✅ Validación de jerarquía: DEPARTAMENTO → MUNICIPIO → COMUNA → BARRIO

**ColombiaDataService:**
- ✅ `importColombianTerritories()` - Importar todos los departamentos y municipios
- ✅ `importDepartments()` - Importar departamentos desde API Colombia
- ✅ `importMunicipalitiesByDepartment()` - Importar municipios por departamento
- ✅ `importSpecificDepartments()` - Importar departamentos específicos
- ✅ `getImportStats()` - Obtener estadísticas de importación
- ✅ `clearAllTerritories()` - Limpiar todos los territorios (con precaución)

**TerritoriesController - Endpoints:**
```
POST   /v1/campaigns/:campaignId/territories
GET    /v1/campaigns/:campaignId/territories
GET    /v1/campaigns/:campaignId/territories/tree
GET    /v1/campaigns/:campaignId/territories/:id
GET    /v1/campaigns/:campaignId/territories/:id/stats
PATCH  /v1/campaigns/:campaignId/territories/:id
DELETE /v1/campaigns/:campaignId/territories/:id
POST   /v1/campaigns/:campaignId/territories/import/colombia
GET    /v1/campaigns/:campaignId/territories/import/stats
```

**Características Clave:**
- Integración con API Colombia (https://api-colombia.com/)
- Importación automática de 32 departamentos + ~1100 municipios
- Validación de jerarquía territorial
- Soporte para polígonos GeoJSON (para mapas)
- Estadísticas por territorio (usuarios, actividades, descendientes)
- Prevención de eliminación si tiene hijos o usuarios asignados

---

### 3. Seed de Territorios

#### Archivo Creado:
- `apps/backend/src/database/seed/seed-territories.ts`

#### Script NPM agregado:
```bash
# Ejecutar seed de territorios
CAMPAIGN_ID=<campaign-id> npm run seed:territories
```

**O usar el endpoint API:**
```bash
POST /v1/campaigns/:campaignId/territories/import/colombia
```

**Datos que se importan:**
- ✅ 32 Departamentos de Colombia
- ✅ ~1122 Municipios
- ✅ Códigos DANE oficiales
- ✅ Jerarquía automática (municipios asignados a su departamento)

---

### 4. Dependencias Agregadas

```json
{
  "axios": "^1.6.2"
}
```

---

## 🔄 Estado de Tareas de Semana 2

### Backend:
- ✅ Implementar RBAC completo con decoradores @Roles, @Permissions
- ✅ Módulo Users: CRUD con validación de permisos jerárquicos
- ✅ Service para validar "puede gestionar este usuario" según jerarquía
- ✅ Endpoint para obtener datos territoriales de API pública Colombia
- ✅ Seed inicial de territorios (dptos, municipios)
- ✅ Módulo Territories: Asignación de territorios a usuarios

### Frontend (Completado Parcial):
- ✅ Layout completo con Sidebar y Navbar
- ✅ Dashboard base con cards de estadísticas
- ✅ Navegación por rol (items visibles según permisos)
- ✅ Componente DashboardLayout reutilizable
- ⏳ Página de gestión de usuarios (crear, editar, listar)
- ⏳ Formulario de asignación de territorios
- ⏳ Componente TerritorySelector con búsqueda

### DevOps (Pendiente):
- ⏳ GitHub Actions: CI (lint, test, build)

---

## ✅ Frontend Completado

### 1. Layout Principal

#### Archivos Creados:
- `apps/web/src/components/layout/Sidebar.tsx`
- `apps/web/src/components/layout/Navbar.tsx`
- `apps/web/src/components/layout/DashboardLayout.tsx`
- `apps/web/src/app/(dashboard)/layout.tsx`

#### Características del Sidebar:
- ✅ Navegación basada en roles (items visibles según permisos del usuario)
- ✅ Highlighting de ruta activa
- ✅ Iconos con Lucide React
- ✅ Información del usuario en el footer
- ✅ Botón de logout integrado
- ✅ Responsive con cierre automático en mobile

**Navegación por Rol:**
```
Dashboard - Todos los roles
Mi Red - COORDINADOR, LIDER_NODO, COMANDO_CENTRAL, CAMPAIGN_ADMIN
Usuarios - COORDINADOR, LIDER_NODO, COMANDO_CENTRAL, CAMPAIGN_ADMIN
Territorios - LIDER_NODO, COMANDO_CENTRAL, CAMPAIGN_ADMIN
Actividades - Todos los roles
Gamificación - Todos los roles
Electoral - TESTIGO_ELECTORAL, COORDINADOR, LIDER_NODO, COMANDO_CENTRAL, CAMPAIGN_ADMIN
Reportes - COORDINADOR, LIDER_NODO, COMANDO_CENTRAL, CAMPAIGN_ADMIN, AUDITOR
```

#### Características del Navbar:
- ✅ Barra de búsqueda global (preparada para implementar)
- ✅ Notificaciones con badge de conteo
- ✅ Información de usuario con avatar
- ✅ Botón de menú mobile
- ✅ Sticky header

#### DashboardLayout:
- ✅ Combina Sidebar + Navbar
- ✅ Responsive (sidebar collapsible en mobile)
- ✅ Overlay para mobile
- ✅ Scroll independiente en sidebar y contenido

### 2. Dashboard Actualizado

#### Archivo Actualizado:
- `apps/web/src/app/(dashboard)/dashboard/page.tsx`

#### Características:
- ✅ Cards de estadísticas (Reclutas, Red, Actividades, Puntos)
- ✅ Información del usuario
- ✅ Indicadores de progreso del proyecto
- ✅ Design limpio y profesional
- ✅ Iconos coloridos para cada métrica
- ✅ Grid responsive

**Métricas Mostradas:**
- Total Reclutas (placeholder)
- Mi Red (placeholder)
- Actividades (placeholder)
- Puntos (placeholder)
- Información del usuario (nombre, email, rol, campaña)

### 3. Página de Gestión de Usuarios

#### Archivos Creados:
- `apps/web/src/app/(dashboard)/usuarios/page.tsx`
- `apps/web/src/components/users/UserFormModal.tsx`
- `apps/web/src/lib/api.ts` (actualizado con usersApi y territoriesApi)

#### Características de la Página:
- ✅ Tabla completa de usuarios con información detallada
- ✅ Filtros por rol, estado, y búsqueda de texto
- ✅ Cards de estadísticas (Total, Activos, Inactivos)
- ✅ Botones de acción (Editar, Eliminar)
- ✅ Loading states y empty states
- ✅ Responsive design

**Columnas de la Tabla:**
- Avatar + Nombre completo + Documento
- Email + Teléfono
- Rol (con badge colorido)
- Estado (Activo/Inactivo/Eliminado)
- Puntos
- Acciones (Editar, Eliminar)

#### Formulario Modal de Usuario:
- ✅ Creación y edición en el mismo componente
- ✅ Validación con Zod + React Hook Form
- ✅ Campos completos:
  - Nombre completo *
  - Email *
  - Teléfono *
  - Tipo de documento (CC, CE, TI, Pasaporte) *
  - Número de documento *
  - Rol (8 roles disponibles) *
  - Contraseña (solo para crear) *
  - Reclutado por (opcional)
- ✅ Mensajes de error por campo
- ✅ Loading states durante submit
- ✅ Notificaciones toast de éxito/error
- ✅ Modal responsive y accesible

#### API Client Actualizado:
**usersApi:**
- `getAll(campaignId, filters)` - Listar con filtros
- `getById(campaignId, userId)` - Obtener uno
- `create(campaignId, userData)` - Crear
- `update(campaignId, userId, userData)` - Actualizar
- `delete(campaignId, userId)` - Eliminar (soft delete)
- `getSubordinates(campaignId, userId, maxDepth)` - Subordinados
- `getHierarchyTree(campaignId, userId, maxDepth)` - Árbol
- `getStats(campaignId, userId)` - Estadísticas
- `assignTerritories(campaignId, userId, territoryIds)` - Asignar territorios

**territoriesApi:**
- `getAll(campaignId, filters)` - Listar con filtros
- `getById(campaignId, territoryId)` - Obtener uno
- `getTree(campaignId, rootId)` - Árbol territorial
- `getStats(campaignId, territoryId)` - Estadísticas
- `create(campaignId, territoryData)` - Crear
- `update(campaignId, territoryId, territoryData)` - Actualizar
- `delete(campaignId, territoryId)` - Eliminar
- `importColombia(campaignId)` - Importar datos de Colombia
- `getImportStats(campaignId)` - Estadísticas de importación

---

## 📋 Endpoints de la API

### Usuarios

#### Crear Usuario
```http
POST /v1/campaigns/:campaignId/users
Authorization: Bearer {token}

{
  "email": "usuario@ejemplo.com",
  "phone": "+573001234567",
  "password": "SecurePass123!",
  "fullName": "Juan Pérez",
  "documentType": "CC",
  "documentNumber": "1234567890",
  "role": "ACTIVISTA",
  "recruitedBy": "uuid-del-reclutador" // opcional
}
```

#### Listar Usuarios
```http
GET /v1/campaigns/:campaignId/users?role=ACTIVISTA&status=ACTIVE&search=juan
Authorization: Bearer {token}
```

#### Obtener Usuario
```http
GET /v1/campaigns/:campaignId/users/:userId
Authorization: Bearer {token}
```

#### Obtener Subordinados
```http
GET /v1/campaigns/:campaignId/users/:userId/subordinates?maxDepth=3
Authorization: Bearer {token}
```

#### Obtener Árbol Jerárquico
```http
GET /v1/campaigns/:campaignId/users/:userId/hierarchy-tree?maxDepth=5
Authorization: Bearer {token}
```

#### Obtener Estadísticas
```http
GET /v1/campaigns/:campaignId/users/:userId/stats
Authorization: Bearer {token}
```

#### Actualizar Usuario
```http
PATCH /v1/campaigns/:campaignId/users/:userId
Authorization: Bearer {token}

{
  "fullName": "Juan Pérez Actualizado",
  "status": "INACTIVE"
}
```

#### Asignar Territorios
```http
POST /v1/campaigns/:campaignId/users/assign-territories
Authorization: Bearer {token}

{
  "userId": "uuid-del-usuario",
  "territoryIds": ["uuid-territorio-1", "uuid-territorio-2"]
}
```

#### Eliminar Usuario (Soft Delete)
```http
DELETE /v1/campaigns/:campaignId/users/:userId
Authorization: Bearer {token}
```

---

### Territorios

#### Crear Territorio
```http
POST /v1/campaigns/:campaignId/territories
Authorization: Bearer {token}

{
  "type": "COMUNA",
  "name": "Comuna 1",
  "code": "COM001",
  "parentId": "uuid-municipio"
}
```

#### Listar Territorios
```http
GET /v1/campaigns/:campaignId/territories?type=MUNICIPIO&parentId=uuid-depto&search=bogota
Authorization: Bearer {token}
```

#### Obtener Árbol Territorial
```http
GET /v1/campaigns/:campaignId/territories/tree?rootId=uuid-departamento
Authorization: Bearer {token}
```

#### Obtener Estadísticas del Territorio
```http
GET /v1/campaigns/:campaignId/territories/:territoryId/stats
Authorization: Bearer {token}
```

#### Importar Territorios de Colombia
```http
POST /v1/campaigns/:campaignId/territories/import/colombia
Authorization: Bearer {token}
```

Respuesta:
```json
{
  "departmentsCreated": 32,
  "municipalitiesCreated": 1122
}
```

#### Obtener Estadísticas de Importación
```http
GET /v1/campaigns/:campaignId/territories/import/stats
Authorization: Bearer {token}
```

Respuesta:
```json
{
  "departamentos": 32,
  "municipios": 1122,
  "comunas": 150,
  "barrios": 500,
  "total": 1804
}
```

---

## 🔑 Validaciones Implementadas

### Jerarquía de Usuarios:
1. **Creación**: Recruiter debe existir y estar ACTIVE
2. **Actualización**: Solo superiores en la jerarquía pueden actualizar subordinados
3. **Eliminación**: Solo superiores pueden eliminar subordinados
4. **Roles con permisos de gestión**:
   - CAMPAIGN_ADMIN (puede gestionar todos)
   - COMANDO_CENTRAL
   - LIDER_NODO
   - COORDINADOR

### Jerarquía de Territorios:
1. **Validación de tipo**:
   - DEPARTAMENTO (raíz, sin padre)
   - MUNICIPIO (hijo de DEPARTAMENTO)
   - COMUNA (hijo de MUNICIPIO)
   - BARRIO (hijo de COMUNA)
2. **Eliminación**: No se puede eliminar si tiene hijos o usuarios asignados
3. **Códigos únicos**: Código DANE debe ser único

---

## 🎯 Próximos Pasos

### Semana 2 - Frontend (En Progreso):
1. **Layout Principal**:
   - Sidebar con navegación por rol
   - Navbar con info de usuario
   - RoleBasedLayout component

2. **Dashboard por Rol**:
   - Activista: Mis estadísticas personales
   - Coordinador: Equipo + subordinados
   - Líder Nodo: Territorio asignado
   - Comando Central: Vista global
   - Campaign Admin: Analytics completos

3. **Gestión de Usuarios**:
   - Tabla de usuarios con filtros
   - Formulario de creación (con reclutador)
   - Formulario de edición
   - Asignación de territorios
   - Vista de árbol jerárquico

4. **Territorios**:
   - Selector de territorios (dropdown jerárquico)
   - Vista de árbol territorial
   - Botón de importación de datos de Colombia
   - Mapa con Mapbox (opcional para Semana 2)

### DevOps:
- GitHub Actions para CI
- Docker Compose para staging

---

## 📊 Métricas de Progreso

| Tarea | Estado | Completado |
|-------|--------|-----------|
| CRUD Usuarios | ✅ | 100% |
| Validación Jerárquica | ✅ | 100% |
| CRUD Territorios | ✅ | 100% |
| Integración API Colombia | ✅ | 100% |
| Seed de Territorios | ✅ | 100% |
| Asignación de Territorios | ✅ | 100% |
| Endpoints REST completos | ✅ | 100% |
| Layout con Sidebar y Navbar | ✅ | 100% |
| Frontend Dashboard Base | ✅ | 100% |
| Frontend Usuarios Completo | ✅ | 100% |
| API Client (usersApi + territoriesApi) | ✅ | 100% |
| Formulario Modal de Usuario | ✅ | 100% |
| Frontend Territorios | ✅ | 100% |
| Componente de Asignación | ✅ | 100% |
| Componente TerritoryTreeView | ✅ | 100% |
| Componente TerritoryFormModal | ✅ | 100% |
| GitHub Actions CI | ✅ | 100% |
| Docker Compose Staging | ✅ | 100% |

**Backend Semana 2**: 100% ✅
**Frontend Semana 2**: 100% ✅
**DevOps Semana 2**: 100% ✅
**Overall Semana 2**: 100% ✅🎉

---

## 🚀 Cómo Ejecutar

### Instalar Dependencias
```bash
npm install
```

### Ejecutar Backend
```bash
cd apps/backend
npm run dev
```

### Importar Territorios (opción 1: API)
```bash
# Crear campaña primero
POST /v1/campaigns

# Importar territorios
POST /v1/campaigns/{campaignId}/territories/import/colombia
```

### Importar Territorios (opción 2: Script)
```bash
# Setear ID de campaña
CAMPAIGN_ID=your-campaign-id npm run seed:territories
```

### Verificar Importación
```bash
GET /v1/campaigns/{campaignId}/territories/import/stats
```

---

**Última actualización**: Semana 2 - COMPLETADA 100% ✅
**Backend Progress**: 100% ✅
**Frontend Progress**: 100% ✅ (Layout + Dashboard + Usuarios + Territorios completado)
**DevOps Progress**: 100% ✅ (GitHub Actions CI + Docker Staging)
**Overall Progress**: 100% ✅🎉
**Siguiente**: Semana 3 - Actividades + Gamificación

**Archivos Frontend Creados en esta sesión:**
- `apps/web/src/components/layout/Sidebar.tsx`
- `apps/web/src/components/layout/Navbar.tsx`
- `apps/web/src/components/layout/DashboardLayout.tsx`
- `apps/web/src/app/(dashboard)/layout.tsx`
- `apps/web/src/app/(dashboard)/usuarios/page.tsx`
- `apps/web/src/components/users/UserFormModal.tsx`
- `apps/web/src/app/(dashboard)/territorios/page.tsx` ✨ NUEVO
- `apps/web/src/components/territories/TerritoryFormModal.tsx` ✨ NUEVO
- `apps/web/src/components/territories/TerritoryTreeView.tsx` ✨ NUEVO
- `apps/web/src/components/territories/TerritorySelector.tsx`
- `apps/web/src/components/users/AssignTerritoriesModal.tsx`

**Archivos Backend Creados en esta sesión:**
- `apps/backend/src/modules/users/*` (6 archivos)
- `apps/backend/src/modules/territories/*` (6 archivos)
- `apps/backend/src/database/seed/seed-territories.ts`

## ✨ Nuevas Funcionalidades Completadas

### Página de Territorios (/territorios)
- ✅ Tabla completa con filtros por tipo y búsqueda
- ✅ Cards de estadísticas (Total, Departamentos, Municipios, Comunas, Barrios)
- ✅ Botón de importación de datos de Colombia
- ✅ Vista de árbol territorial (toggle entre tabla y árbol)
- ✅ Acciones de edición y eliminación
- ✅ Validación de eliminación (no permite eliminar si tiene hijos o usuarios)

### Componentes de Territorios
- ✅ **TerritoryFormModal**: Modal para crear/editar territorios con validación jerárquica
- ✅ **TerritoryTreeView**: Vista de árbol con expand/collapse, estadísticas y acciones
- ✅ **TerritorySelector**: Selector con búsqueda y vista jerárquica para asignación
- ✅ **AssignTerritoriesModal**: Modal para asignar territorios a usuarios

## ✨ DevOps Completado

### GitHub Actions CI
- ✅ Workflow completo con lint, test, build y type-check
- ✅ Matrix strategy con Node.js 20.x
- ✅ Cache de npm para builds más rápidos
- ✅ Upload de artifacts (backend y frontend builds)
- ✅ Jobs paralelos para optimizar tiempo de CI

### Docker Staging
- ✅ `docker-compose.staging.yml` con configuración de producción
- ✅ Nginx reverse proxy con SSL support
- ✅ Variables de entorno configurables (.env.staging.example)
- ✅ Health checks para todos los servicios
- ✅ Restart policies y resource limits
- ✅ README.md de infraestructura completo

**Archivos DevOps Creados:**
- `.github/workflows/ci.yml`
- `infrastructure/docker/docker-compose.staging.yml`
- `infrastructure/docker/nginx/nginx.conf`
- `infrastructure/docker/README.md`
- `.env.staging.example`

## 🎯 Preparación Semana 3

### Base de Datos Lista
- ✅ Schema de Prisma actualizado con:
  - Modelos de Actividades (ActivityType, Activity)
  - Sistema de Puntos (PointsTransaction)
  - Sistema de Rangos (Rank)
  - Sistema de Insignias (Badge, UserBadge)
  - Relaciones completamente definidas

**Archivo Actualizado:**
- `apps/backend/prisma/schema.prisma` - Entidades de Actividades y Gamificación

### Documentación Creada
- ✅ `SEMANA3-PLAN.md` - Plan completo de implementación
  - Tipos de actividades definidos
  - Sistema de rangos jerárquicos
  - Catálogo de insignias
  - Flujos de usuario
  - Criterios de aceptación
  - Estructura de módulos backend y frontend

**Próximos pasos para iniciar Semana 3:**
1. Ejecutar migraciones de Prisma
2. Crear seeds de ActivityTypes, Ranks y Badges
3. Implementar módulos backend (Activities, Gamification)
4. Crear páginas frontend (/actividades, /gamificacion)
