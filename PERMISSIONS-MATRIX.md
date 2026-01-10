# Sistema de Permisos Granulares - ArmaRedes

## Visión General

El sistema de permisos granulares permite definir accesos específicos a nivel de usuario más allá de los roles predefinidos. Esto proporciona flexibilidad para asignar responsabilidades específicas sin cambiar el rol principal del usuario.

## Categorías de Permisos

### 1. USERS (Gestión de Usuarios)
- `users.view` - Ver lista de usuarios
- `users.create` - Crear nuevos usuarios
- `users.edit` - Editar información de usuarios
- `users.delete` - Eliminar/suspender usuarios
- `users.assign_territories` - Asignar territorios a usuarios
- `users.manage_permissions` - Gestionar permisos de otros usuarios
- `users.view_hierarchy` - Ver jerarquía completa
- `users.export` - Exportar datos de usuarios
- `users.import` - Importar usuarios masivamente

### 2. TERRITORIES (Gestión de Territorios)
- `territories.view` - Ver territorios
- `territories.create` - Crear territorios
- `territories.edit` - Editar territorios
- `territories.delete` - Eliminar territorios
- `territories.assign` - Asignar territorios a usuarios
- `territories.import` - Importar territorios
- `territories.export` - Exportar territorios
- `territories.view_map` - Acceder a visualización de mapas

### 3. ACTIVITIES (Gestión de Actividades)
- `activities.view` - Ver actividades
- `activities.create` - Crear actividades
- `activities.edit` - Editar propias actividades
- `activities.edit_all` - Editar cualquier actividad
- `activities.delete` - Eliminar actividades
- `activities.approve` - Aprobar actividades
- `activities.reject` - Rechazar actividades
- `activities.assign` - Asignar actividades a usuarios
- `activities.export` - Exportar reporte de actividades

### 4. GAMIFICATION (Gamificación y Puntos)
- `gamification.view` - Ver puntos y rankings
- `gamification.manage_points` - Gestionar puntos manualmente
- `gamification.manage_ranks` - Gestionar rangos
- `gamification.manage_badges` - Gestionar insignias
- `gamification.manage_rewards` - Gestionar recompensas
- `gamification.approve_claims` - Aprobar reclamaciones de premios

### 5. ELECTORAL (Sistema Electoral)
- `electoral.view` - Ver información electoral
- `electoral.manage_polling_stations` - Gestionar mesas de votación
- `electoral.assign_witnesses` - Asignar testigos electorales
- `electoral.record_results` - Registrar resultados
- `electoral.consolidate` - Consolidar resultados
- `electoral.export` - Exportar reportes electorales
- `electoral.manage_incidents` - Gestionar incidentes

### 6. REPORTS (Reportes y Análisis)
- `reports.view_dashboard` - Ver dashboard general
- `reports.view_analytics` - Ver análisis avanzados
- `reports.export_all` - Exportar todos los reportes
- `reports.custom` - Crear reportes personalizados

### 7. CAMPAIGN (Configuración de Campaña)
- `campaign.view_settings` - Ver configuración
- `campaign.edit_settings` - Editar configuración
- `campaign.manage_branding` - Gestionar marca/branding
- `campaign.view_billing` - Ver facturación
- `campaign.manage_integrations` - Gestionar integraciones

### 8. COMMUNICATIONS (Comunicaciones)
- `communications.send_notifications` - Enviar notificaciones
- `communications.send_whatsapp` - Enviar mensajes WhatsApp
- `communications.view_templates` - Ver plantillas
- `communications.manage_templates` - Gestionar plantillas

## Matriz de Permisos por Rol

### CAMPAIGN_ADMIN
**Descripción**: Administrador total de la campaña
**Permisos**: TODOS los permisos habilitados por defecto

### COMANDO_CENTRAL
**Descripción**: Comando estratégico de la campaña
**Permisos Habilitados**:
- users.* (todos excepto manage_permissions)
- territories.*
- activities.* (todos excepto delete)
- gamification.* (todos)
- electoral.*
- reports.*
- communications.*

**Permisos Denegados**:
- campaign.edit_settings
- campaign.manage_branding
- campaign.view_billing

### LIDER_NODO
**Descripción**: Líder de nodo territorial
**Permisos Habilitados**:
- users.view, users.create, users.edit, users.assign_territories
- territories.view, territories.assign
- activities.* (todos)
- gamification.view, gamification.manage_points
- electoral.view, electoral.assign_witnesses, electoral.manage_incidents
- reports.view_dashboard, reports.view_analytics

**Permisos Denegados**:
- users.delete, users.manage_permissions
- territories.create, territories.edit, territories.delete
- campaign.*

### COORDINADOR
**Descripción**: Coordinador de zona
**Permisos Habilitados**:
- users.view, users.create
- territories.view
- activities.view, activities.create, activities.approve, activities.reject
- gamification.view
- electoral.view, electoral.assign_witnesses
- reports.view_dashboard

**Permisos Denegados**:
- users.edit, users.delete
- territories.* (gestión)
- activities.delete
- electoral.record_results, electoral.consolidate

### ACTIVISTA
**Descripción**: Activista de base
**Permisos Habilitados**:
- users.view (solo su red)
- territories.view
- activities.view, activities.create, activities.edit (propias)
- gamification.view
- electoral.view
- reports.view_dashboard (limitado)

**Permisos Denegados**:
- users.* (gestión)
- territories.* (gestión)
- activities.approve, activities.reject, activities.delete
- electoral.* (gestión)

### TESTIGO_ELECTORAL
**Descripción**: Testigo electoral en mesa de votación
**Permisos Habilitados**:
- electoral.view
- electoral.record_results
- electoral.manage_incidents
- reports.view_dashboard (limitado)

**Permisos Denegados**:
- users.*
- territories.*
- activities.*
- gamification.*
- electoral.assign_witnesses, electoral.consolidate

### AUDITOR
**Descripción**: Auditor de procesos
**Permisos Habilitados**:
- users.view
- territories.view
- activities.view
- gamification.view
- electoral.view
- reports.* (todos en modo solo lectura)

**Permisos Denegados**:
- Todos los permisos de escritura/gestión

## Estructura de Base de Datos

### Tabla: permissions
Define los permisos disponibles en el sistema

```prisma
model Permission {
  id          String   @id @default(cuid())
  code        String   @unique // e.g., "users.create"
  category    String   // e.g., "USERS"
  name        String   // e.g., "Crear Usuarios"
  description String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  rolePermissions RolePermission[]
  userPermissions UserPermission[]
}
```

### Tabla: role_permissions
Permisos asignados a cada rol (configuración por defecto)

```prisma
model RolePermission {
  id           String     @id @default(cuid())
  role         Role
  permissionId String
  permission   Permission @relation(fields: [permissionId], references: [id])
  granted      Boolean    @default(true)
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  @@unique([role, permissionId])
}
```

### Tabla: user_permissions
Permisos específicos asignados a usuarios (override de rol)

```prisma
model UserPermission {
  id           String     @id @default(cuid())
  userId       String
  user         User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  permissionId String
  permission   Permission @relation(fields: [permissionId], references: [id])
  granted      Boolean    // true = conceder, false = denegar
  grantedBy    String?    // Usuario que otorgó el permiso
  reason       String?    // Razón del cambio
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  @@unique([userId, permissionId])
}
```

## Lógica de Evaluación de Permisos

1. **Obtener permisos del rol**: Cargar permisos por defecto del rol del usuario
2. **Aplicar overrides de usuario**: Sobrescribir con permisos específicos del usuario
3. **Evaluación final**:
   - Si existe permiso de usuario: usar ese valor (granted = true/false)
   - Si no existe permiso de usuario: usar valor del rol
   - Si no existe en ninguno: denegar por defecto

## Ejemplos de Uso

### Ejemplo 1: Coordinador con permiso especial
Un COORDINADOR normalmente no puede eliminar usuarios, pero se le otorga `users.delete` temporalmente para limpiar su zona.

```json
{
  "userId": "user_123",
  "role": "COORDINADOR",
  "customPermissions": [
    {
      "permission": "users.delete",
      "granted": true,
      "reason": "Limpieza temporal de usuarios inactivos en su zona"
    }
  ]
}
```

### Ejemplo 2: Líder de Nodo con restricción
Un LIDER_NODO que normalmente puede aprobar actividades, pero se le restringe temporalmente por auditoría.

```json
{
  "userId": "user_456",
  "role": "LIDER_NODO",
  "customPermissions": [
    {
      "permission": "activities.approve",
      "granted": false,
      "reason": "En proceso de auditoría"
    }
  ]
}
```

## API de Permisos

### Verificar permiso
```typescript
// Backend
const hasPermission = await permissionsService.hasPermission(
  userId,
  'users.create'
);

// Frontend hook
const { hasPermission } = usePermissions();
if (hasPermission('users.create')) {
  // Mostrar botón crear
}
```

### Asignar permiso personalizado
```typescript
await permissionsService.assignUserPermission({
  userId: 'user_123',
  permissionCode: 'users.delete',
  granted: true,
  grantedBy: currentUserId,
  reason: 'Limpieza temporal'
});
```

### Revocar permiso personalizado
```typescript
await permissionsService.removeUserPermission(
  userId,
  permissionCode
);
```

## Componentes de UI

### PermissionsManager
Modal para gestionar permisos de un usuario específico

**Características**:
- Vista de permisos por categoría
- Indicador de permisos heredados del rol vs personalizados
- Toggle para conceder/denegar permisos
- Campo de razón obligatorio
- Historial de cambios de permisos

### PermissionGuard
Componente wrapper para proteger secciones de la UI

```tsx
<PermissionGuard permission="users.create">
  <Button>Crear Usuario</Button>
</PermissionGuard>
```

## Seguridad

1. **Registro de cambios**: Todos los cambios de permisos se registran con timestamp, usuario que hizo el cambio y razón
2. **Validación jerárquica**: Un usuario solo puede otorgar permisos que él mismo posee
3. **Protección de CAMPAIGN_ADMIN**: Solo CAMPAIGN_ADMIN puede modificar permisos de otros CAMPAIGN_ADMIN
4. **Auditoría**: Tabla de audit log para cambios de permisos críticos

## Migración

Para implementar el sistema:

1. Crear tablas de permisos en schema
2. Poblar permisos iniciales (seed)
3. Crear permisos por defecto para cada rol
4. Actualizar guards y decoradores
5. Migrar vistas de frontend
6. Actualizar documentación de API

## Próximos Pasos

1. Implementar Permission, RolePermission, UserPermission en Prisma
2. Crear PermissionsService con lógica de evaluación
3. Crear PermissionsGuard para rutas protegidas
4. Crear hook usePermissions para frontend
5. Crear componente PermissionsManager
6. Integrar en módulo de usuarios
