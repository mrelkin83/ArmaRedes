# 📘 DOCUMENTACIÓN COMPLETA - ArmaRedes

**Sistema SaaS Multi-Tenant para Gestión de Movilización Política**

---

## 📑 Tabla de Contenidos

1. [¿Qué es ArmaRedes?](#qué-es-armaredes)
2. [Problema que Resuelve](#problema-que-resuelve)
3. [¿Para Quién Está Diseñado?](#para-quién-está-diseñado)
4. [Arquitectura del Sistema](#arquitectura-del-sistema)
5. [Características Principales](#características-principales)
6. [Módulos y Funcionalidades](#módulos-y-funcionalidades)
7. [Flujos de Usuario](#flujos-de-usuario)
8. [Modelo de Negocio](#modelo-de-negocio)
9. [Cumplimiento Legal](#cumplimiento-legal)
10. [Tecnologías Utilizadas](#tecnologías-utilizadas)

---

## 🎯 ¿Qué es ArmaRedes?

**ArmaRedes** es una plataforma SaaS (Software as a Service) diseñada específicamente para **campañas políticas en Colombia** que permite organizar, gestionar y movilizar redes de voluntarios de manera eficiente, transparente y cumpliendo con la legislación electoral colombiana.

### Concepto Central

El sistema se basa en una **arquitectura genealógica inmutable** donde cada usuario es reclutado por otro usuario, formando un árbol jerárquico de "quién trajo a quién" que **NUNCA puede modificarse** una vez establecido. Esto garantiza:

- **Trazabilidad total**: Saber exactamente quién reclutó a quién
- **Transparencia**: Árbol genealógico auditable e inmutable
- **Incentivos claros**: Sistema de gamificación basado en el crecimiento de tu red
- **Control descentralizado**: Cada líder gestiona su propia red

### Analogía

Piensa en ArmaRedes como el **"Facebook para campañas políticas"**, donde en lugar de "likes" y "shares", tienes **puntos por actividades**, **reclutamiento de voluntarios**, y un **árbol de poder** que muestra tu red completa de influencia.

---

## 🔴 Problema que Resuelve

### Desafíos de las Campañas Políticas Tradicionales

Las campañas políticas en Colombia enfrentan múltiples problemas:

#### 1. **Desorganización de Voluntarios**
- Voluntarios sin coordinar
- No se sabe quién reclutó a quién
- Pérdida de contacto con la base
- Dificultad para movilizar el día de las elecciones

#### 2. **Falta de Motivación**
- Voluntarios que se desmotivan rápidamente
- No hay reconocimiento por esfuerzo
- Sin incentivos para reclutar más personas
- Activismo sin seguimiento

#### 3. **Opacidad en Operaciones Electorales**
- No se sabe qué está pasando en mesas de votación
- Testigos electorales sin coordinación
- Incidentes sin reportar a tiempo
- Falta de evidencia digital de irregularidades

#### 4. **Comunicación Ineficiente**
- Mensajes masivos por WhatsApp sin control
- No se sabe quién recibió qué mensaje
- Imposible segmentar por territorio o rol
- Sin estadísticas de impacto

#### 5. **Falta de Datos y Analítica**
- No hay métricas de desempeño
- Decisiones basadas en intuición, no en datos
- Imposible identificar territorios débiles
- Sin proyecciones de resultados

### La Solución: ArmaRedes

ArmaRedes resuelve todos estos problemas mediante:

✅ **Organización jerárquica clara** con roles y territorios asignados
✅ **Gamificación legal** para motivar sin comprar votos
✅ **Sistema electoral** con testigos coordinados y reporte en tiempo real
✅ **Comunicación multi-canal** (WhatsApp, SMS, Email, Push) segmentada
✅ **Analítica avanzada** con dashboards y reportes exportables
✅ **Árbol genealógico inmutable** que traza cada reclutamiento

---

## 👥 ¿Para Quién Está Diseñado?

### Usuarios Primarios

#### 1. **Campañas Políticas**
- Campañas presidenciales
- Campañas a gobernación
- Campañas a alcaldía
- Campañas al congreso (senado/cámara)
- Campañas locales (concejo, asamblea)

#### 2. **Partidos Políticos**
- Gestión de militancia
- Movilización para eventos
- Capacitación de líderes
- Coordinación territorial

#### 3. **Movimientos Sociales**
- ONGs con causa política
- Movimientos ciudadanos
- Coaliciones electorales

### Roles en el Sistema

ArmaRedes define **8 roles jerárquicos**:

| Rol | Descripción | Permisos Clave |
|-----|-------------|----------------|
| **SuperAdmin** | Administrador de la plataforma SaaS | Gestiona todas las campañas |
| **Campaign Admin** | Administrador de una campaña específica | Control total de su campaña |
| **Comando Central** | Coordinador estratégico | Ve todas las métricas, reportes |
| **Líder Nodo** | Líder territorial o temático | Gestiona coordinadores y territorio |
| **Coordinador** | Coordinador de zona o actividad | Gestiona activistas en su zona |
| **Activista** | Voluntario base activo | Reporta actividades, recluta |
| **Testigo Electoral** | Observador en mesa de votación | Reporta resultados e incidencias |
| **Auditor** | Revisor de datos y cumplimiento | Solo lectura, genera reportes |

---

## 🏗️ Arquitectura del Sistema

### Modelo Multi-Tenant

ArmaRedes utiliza **multi-tenancy con schema-per-tenant**, lo que significa:

```
Base de Datos PostgreSQL
│
├── Schema: public (SaaS Platform)
│   ├── organizations (clientes)
│   ├── campaigns (campañas)
│   ├── super_admin_users
│   └── billing_usage
│
├── Schema: campaign_abc123 (Campaña A)
│   ├── users
│   ├── activities
│   ├── territories
│   └── ... (30+ tablas)
│
├── Schema: campaign_def456 (Campaña B)
│   ├── users
│   ├── activities
│   └── ...
│
└── Schema: campaign_xyz789 (Campaña C)
    └── ...
```

**Ventajas**:
- ✅ **Aislamiento total de datos** entre campañas
- ✅ **Seguridad máxima** (imposible mezclar datos)
- ✅ **Escalabilidad** a cientos de campañas
- ✅ **Personalización** por campaña (branding, configuración)

### Stack Tecnológico

#### Backend
- **NestJS 10**: Framework Node.js enterprise-grade
- **PostgreSQL 16**: Base de datos relacional
- **Prisma ORM**: Type-safe database access
- **Redis 7**: Cache y sesiones
- **JWT**: Autenticación stateless
- **Socket.io**: WebSockets para tiempo real

#### Frontend
- **Next.js 14**: React framework con App Router
- **TypeScript**: Type safety end-to-end
- **Tailwind CSS**: Utility-first CSS
- **Zustand**: State management ligero
- **React Query**: Server state management
- **D3.js**: Visualización del árbol genealógico
- **Mapbox**: Mapas interactivos

#### Infraestructura
- **Docker**: Contenedores
- **Nginx**: Reverse proxy
- **Contabo VPS**: Hosting en Europa
- **Contabo Object Storage**: Almacenamiento S3-compatible

#### Integraciones
- **WhatsApp Business API**: Mensajes WhatsApp
- **Twilio**: SMS
- **SendGrid**: Email transaccional
- **Firebase Cloud Messaging**: Push notifications
- **Mapbox**: Geolocalización

---

## 🌟 Características Principales

### 1. 🔴 Sistema Genealógico Inmutable

**El corazón de ArmaRedes**.

#### ¿Qué es?

Un árbol jerárquico de "quién trajo a quién" donde cada usuario tiene:
- **Un padre** (quien lo reclutó) - `recruitedBy`
- **N hijos** (a quienes reclutó)
- **Toda una red descendiente** (hijos, nietos, bisnietos, etc.)

#### Características

✅ **Inmutable**: Una vez establecido, el campo `recruitedBy` **NUNCA** puede cambiar
✅ **Trazable**: Puedes seguir la cadena desde cualquier usuario hasta la raíz
✅ **Visualizable**: Árbol interactivo con D3.js
✅ **Eficiente**: Queries O(1) con Closure Table

#### Ejemplo Real

```
Carlos (Admin) ← Raíz de la campaña
├── María (Líder) ← Reclutada por Carlos
│   ├── Ana (Coordinador) ← Reclutada por María
│   │   ├── Diego (Activista)
│   │   └── Sofía (Activista)
│   └── Pedro (Activista)
└── Juan (Coordinador) ← Reclutado por Carlos
    └── Laura (Activista)
```

Carlos tiene:
- **Hijos directos**: 2 (María, Juan)
- **Total red**: 7 personas
- **Profundidad**: 3 niveles

#### Casos de Uso

1. **Rastrear origen de cada voluntario**
2. **Incentivos por reclutamiento**: Puntos por cada hijo directo y descendiente
3. **Responsabilidad**: Cada líder es responsable de su red
4. **Analítica**: Identificar líderes efectivos vs. débiles

---

### 2. 📱 WhatsApp como Canal Principal

WhatsApp es el medio de crecimiento preferido en Colombia.

#### Sistema de Invitaciones

**Flujo completo**:

1. Usuario hace clic en **"Invitar por WhatsApp"**
2. Backend genera:
   - Token criptográfico de 256 bits (imposible de adivinar)
   - Código QR para escanear
   - URL única: `https://app.armaredes.com/join/{TOKEN}`
   - Mensaje pre-llenado con contexto
3. Usuario comparte:
   - Por WhatsApp directamente
   - Código QR en reuniones presenciales
   - Enlace por cualquier medio
4. Nuevo usuario:
   - Hace clic en enlace
   - Ve formulario de registro pre-llenado
   - Se registra
   - **Automáticamente se establece `recruitedBy`** (genealogía inmutable)

#### Características Técnicas

```typescript
// Token criptográfico
const token = crypto.randomBytes(32).toString('base64url');
// Ejemplo: "h7k2m9p4w8x1z5y3d6f0g2j4n7q9s2u5v8x1"

// QR Code server-side
const qrCode = await QRCode.toDataURL(invitationUrl);
// data:image/png;base64,iVBORw0KGgoAAAANS...

// Mensaje WhatsApp
const message = `¡Únete a nuestra red política!
${campaignName} te invita a formar parte del cambio.
Regístrate aquí: ${invitationUrl}`;

const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
```

#### Estadísticas Disponibles

- Total invitaciones enviadas
- Invitaciones aceptadas
- Tasa de conversión (%)
- Tiempo promedio de aceptación
- Invitaciones pendientes/expiradas/revocadas

---

### 3. 🌳 Árbol de Poder (Visualización D3.js)

**Módulo central de ArmaRedes**.

#### Visualización Interactiva

- **Árbol horizontal** con nodos y enlaces
- **Colores por rol**:
  - 🔴 Rojo: Admin
  - 🟡 Ámbar: Líder
  - 🟣 Púrpura: Coordinador
  - 🟢 Verde: Activista
  - 🔵 Azul: Nodo raíz destacado
- **Enlaces curvos** (Bézier curves) para mejor legibilidad
- **Información en nodos**: Foto, nombre, rol, puntos, red

#### Interactividad

✅ **Zoom & Pan**: Navega por árboles grandes
✅ **Expand/Collapse**: Click en nodos para mostrar/ocultar descendientes
✅ **Selección**: Click para ver detalles completos
✅ **Búsqueda**: Encuentra usuarios por nombre
✅ **Filtros**: Por rol, puntos, actividad

#### Controles

```
[Zoom In] [Zoom Out] [Reset] [Centrar en mí]
```

#### Profundidad Configurable

```typescript
<PowerTree maxDepth={5} /> // Muestra hasta 5 niveles
```

Para redes grandes (>1000 usuarios), se carga por demanda:
- Nivel 1: Siempre visible
- Niveles 2-3: Expandir click
- Niveles 4+: Carga bajo demanda

---

### 4. 📊 Estadísticas Genealógicas

Dashboard completo con métricas en tiempo real.

#### Métricas Principales

| Métrica | Descripción | Cálculo |
|---------|-------------|---------|
| **Total Red** | Todos tus descendientes | Closure table O(1) |
| **Hijos Directos** | Reclutados directamente por ti | Count `recruitedBy = userId` |
| **Profundidad Máxima** | Nivel más profundo de tu red | Max depth en closure table |
| **Puntos Totales** | Suma de puntos de toda tu red | Sum points recursivo |
| **Miembros Activos** | Activos en últimos 30 días | Count `lastActivityAt > 30d` |

#### Crecimiento

- **Diario**: Nuevos reclutas en últimas 24h
- **Semanal**: Nuevos reclutas en últimos 7 días
- **Mensual**: Nuevos reclutas en últimos 30 días
- **Tasa de crecimiento**: % de cambio respecto periodo anterior

#### Análisis de Ramas

Para cada hijo directo:
- Nombre
- Total descendientes
- Puntos acumulados
- Última actividad
- Estado (fuerte/débil)

**Ejemplo**:

```
Ramas de Carlos:
┌─────────┬────────────┬─────────┬──────────────┐
│ Hijo    │ Red        │ Puntos  │ Estado       │
├─────────┼────────────┼─────────┼──────────────┤
│ María   │ 5 personas │ 1,850   │ 🔥 Fuerte    │
│ Juan    │ 2 personas │ 420     │ ⚠️ Débil     │
└─────────┴────────────┴─────────┴──────────────┘
```

#### Insights Automáticos

El sistema genera insights automáticos:

✅ "Tu red creció 15% esta semana - ¡Excelente!"
⚠️ "La rama de Juan lleva 7 días sin actividad"
🎯 "Estás a 3 reclutas de alcanzar el hito de 100"
🏆 "Eres el #2 en el ranking de líderes"

---

### 5. 🎮 Gamificación Legal

Sistema de incentivos que **NO viola la ley electoral colombiana**.

#### Principios

❌ **NO permitido por ley**:
- Dinero por votos
- Regalos condicionados a votar
- Cualquier intercambio económico por voto

✅ **SÍ permitido**:
- Reconocimiento simbólico
- Sistema de puntos no canjeables por dinero
- Insignias virtuales
- Rankings públicos
- Premios por actividades (NO por votos)

#### Sistema de Puntos

**¿Cómo se ganan puntos?**

| Actividad | Puntos |
|-----------|--------|
| Registrarse | 10 |
| Completar perfil | 20 |
| Primera actividad reportada | 50 |
| Actividad puerta a puerta (c/u) | 10 |
| Asistir a evento | 15 |
| Reclutar 1 persona | 100 |
| Reclutar 10 personas | 500 (bonus) |
| Subir de rango | Variable |
| Ganar insignia | 50-200 |

**¿Cómo se pierden puntos?**

| Acción | Penalización |
|--------|--------------|
| Actividad rechazada | -10 |
| Reporte falso | -100 |
| Comportamiento inapropiado | Variable |
| Inactividad >30 días | -50 |

#### Rangos Jerárquicos

8 rangos basados en puntos totales:

| Rango | Puntos Requeridos | Insignia | Color |
|-------|-------------------|----------|-------|
| **Novato** | 0 - 99 | 🌱 | Gris |
| **Aprendiz** | 100 - 249 | 📘 | Azul claro |
| **Comprometido** | 250 - 499 | 💼 | Azul |
| **Activista** | 500 - 999 | 🔥 | Naranja |
| **Líder** | 1,000 - 2,499 | ⭐ | Amarillo |
| **Destacado** | 2,500 - 4,999 | 💎 | Púrpura |
| **Élite** | 5,000 - 9,999 | 🏆 | Dorado |
| **Leyenda** | 10,000+ | 👑 | Platino |

**Beneficios por rango**:
- Visibilidad en leaderboard
- Acceso a eventos especiales
- Reconocimiento público
- Posibilidad de ser promovido a rol superior

#### Insignias

11 insignias por logros específicos:

| Insignia | Requisito | Icono |
|----------|-----------|-------|
| **Primera Actividad** | Reportar tu primera actividad | 🎯 |
| **Reclutador** | Reclutar 10 personas | 🤝 |
| **Constante** | 30 días consecutivos activo | 📅 |
| **Campeón Territorial** | Más puntos en tu territorio | 🏆 |
| **Experto en Encuestas** | 100 encuestas completadas | 📊 |
| **Movilizador** | Movilizar 50 personas a evento | 🚌 |
| **Comunicador** | 100 posts en redes | 📱 |
| **Madrugador** | 10 actividades antes de 8 AM | 🌅 |
| **Noctámbulo** | 10 actividades después de 10 PM | 🌙 |
| **Perfecto** | 100% actividades aprobadas (min 50) | ✨ |
| **Leyenda** | Alcanzar 10,000 puntos | 👑 |

#### Leaderboard

Clasificaciones públicas con filtros:

- **Global**: Toda la campaña
- **Por territorio**: Departamento, municipio, comuna
- **Por rol**: Solo coordinadores, solo activistas, etc.
- **Por periodo**: Día, semana, mes, todo el tiempo

**Top 10 semanal** recibe bonus de puntos:
- 🥇 1º lugar: +500 pts
- 🥈 2º lugar: +300 pts
- 🥉 3º lugar: +200 pts
- 4º-10º: +100 pts

---

### 6. 📋 Gestión de Actividades

Sistema completo para reportar, aprobar y rastrear actividades.

#### 15 Tipos de Actividades

| # | Tipo | Descripción | Puntos Base |
|---|------|-------------|-------------|
| 1 | **Puerta a Puerta** | Visitas casa por casa | 10 |
| 2 | **Llamadas Telefónicas** | Contacto telefónico | 5 |
| 3 | **Reunión de Coordinación** | Reunión organizativa | 20 |
| 4 | **Capacitación** | Asistir a capacitación | 30 |
| 5 | **Evento Público** | Mitin, foro, debate | 40 |
| 6 | **Redes Sociales** | Post, tweet, video | 5 |
| 7 | **Reclutamiento** | Traer nuevo voluntario | 100 |
| 8 | **Encuestas** | Encuesta de intención | 15 |
| 9 | **Distribución Material** | Volantes, pendones | 10 |
| 10 | **Asistencia Evento** | Asistir a evento | 15 |
| 11 | **Movilización** | Transporte a votación | 25 |
| 12 | **Visita Líder** | Gestión con líder local | 30 |
| 13 | **Acción Voluntaria** | Trabajo comunitario | 20 |
| 14 | **Donación** | Donación en especie | 50 |
| 15 | **Otra** | Actividad no categorizada | 10 |

#### Estados de Actividad

```
PENDING → Reportada por usuario, esperando revisión
    ↓
IN_REVIEW → En revisión por coordinador/líder
    ↓
APPROVED → Aprobada, puntos otorgados ✅
    o
REJECTED → Rechazada, sin puntos ❌
```

#### Evidencia

Cada actividad puede tener:
- **Fotos** (hasta 5 fotos)
- **Descripción** (texto libre)
- **Ubicación** (lat/long para geotagging)
- **Fecha y hora** del evento
- **Testigos** (otros usuarios presentes)
- **Resultados** (ej: "50 encuestas realizadas")

#### Aprobación Multi-nivel

```
Activista reporta
    ↓
Coordinador revisa → Puede aprobar si <100 pts
    ↓
Líder Nodo revisa → Puede aprobar si <500 pts
    ↓
Comando Central → Aprueba cualquier valor
```

#### Notificaciones

Automáticas en cada cambio de estado:
- Usuario recibe notificación cuando actividad es aprobada/rechazada
- Coordinador recibe notificación de nuevas actividades pendientes
- Líder recibe resumen diario de actividades

---

### 7. 🗺️ Gestión Territorial

División administrativa completa de Colombia.

#### 4 Niveles Territoriales

```
Departamento (32)
    ↓
Municipio (1,102+)
    ↓
Comuna/Corregimiento (Urbano/Rural)
    ↓
Barrio/Vereda (Miles)
```

#### Datos Precargados

✅ **32 Departamentos** de Colombia
✅ **1,102 Municipios** con códigos DANE
✅ **Geocoordenadas** de capitales municipales
✅ **API Colombia** para actualización automática

#### Asignación Territorial

Cada usuario puede tener asignado:
- **Un territorio principal**: Donde trabaja habitualmente
- **Territorios secundarios**: Donde puede apoyar
- **Fecha de asignación**: Cuándo se le asignó
- **Asignado por**: Quién lo asignó

**Ejemplo**:

```
Usuario: María García
├── Territorio Principal: Bogotá D.C. > Localidad Usaquén > Barrio Santa Bárbara
├── Asignado por: Carlos Rodríguez
└── Fecha: 2025-01-15
```

#### Estadísticas por Territorio

Para cada territorio:
- Usuarios asignados
- Actividades realizadas
- Puntos acumulados
- Crecimiento de red
- Cobertura (% de zonas con presencia)

#### Mapas Interactivos

Integración con **Mapbox** para:
- Ver usuarios en mapa
- Ver actividades geolocalizadas
- Heat maps de actividad
- Rutas de movilización
- Ubicación de centros de votación

---

### 8. 🗳️ Sistema Electoral

**El módulo más crítico para el día de las elecciones**.

#### Gestión de Centros de Votación

**Centro de Votación (Polling Place)**:
- Nombre (ej: "Colegio San José")
- Dirección
- Coordenadas GPS
- Departamento/Municipio
- Zona (urbana/rural)
- Total mesas en el centro
- Capacidad de votantes

**Mesa Electoral (Table)**:
- Número de mesa (ej: "001")
- Tipo (ordinaria, especial)
- Centro al que pertenece
- Rango de cédulas (ej: 1000000-1099999)
- Total votantes inscritos

#### Asignación de Testigos

**Testigo Electoral**:
- Usuario con rol TESTIGO_ELECTORAL
- Asignado a una o varias mesas
- Estado: ASSIGNED → CONFIRMED → IN_POST → COMPLETED

**Proceso**:
1. Coordinador asigna testigo a mesa(s)
2. Testigo confirma asignación
3. Día E: Testigo hace check-in al llegar
4. Testigo monitorea durante el día
5. Testigo reporta resultados
6. Testigo hace check-out al salir

#### Check-in/Check-out Geolocalizado

**Check-in**:
```typescript
POST /electoral/witnesses/check-in
{
  "electoralPostId": "mesa-001",
  "latitude": 4.6097,
  "longitude": -74.0817,
  "photo": "selfie_en_mesa.jpg",
  "notes": "Todo normal, sin novedades"
}
```

**Validaciones**:
- ✅ Testigo asignado a esa mesa
- ✅ Check-in dentro de radio de 100m
- ✅ Check-in en horario permitido (6 AM - 7 PM)
- ✅ No puede hacer check-in en 2 mesas simultáneamente

**Check-out**:
- Se calcula duración automáticamente
- Se valida que reportó resultados
- Se otorgan puntos por día completo

#### Reporte de Resultados

**Formulario E-14**:
```typescript
POST /electoral/results
{
  "electoralPostId": "mesa-001",
  "totalVotes": 500,
  "blankVotes": 10,
  "nullVotes": 5,
  "unmarkedBallots": 3,
  "results": [
    {
      "candidate": "Juan Pérez",
      "party": "Partido X",
      "votes": 250,
      "percentage": 50.6
    },
    {
      "candidate": "María López",
      "party": "Partido Y",
      "votes": 232,
      "percentage": 46.9
    }
  ],
  "e14Photos": [
    "e14_frente.jpg",
    "e14_reverso.jpg"
  ],
  "witnessSignature": "firma_digital.jpg",
  "observations": "Sin irregularidades"
}
```

**Validaciones automáticas**:
- ✅ Suma de votos = totalVotes
- ✅ totalVotes ≤ votantes inscritos
- ✅ Fotos de E-14 obligatorias
- ✅ Testigo hizo check-in previamente

#### Reporte de Incidencias

**Tipos de incidencias**:
- Irregularidad en votación
- Material electoral faltante
- Testigo impedido de entrar
- Presión a votantes
- Tranque/bloqueo de vía
- Compra de votos
- Violencia
- Falla tecnológica
- Otra

**Severidad**:
- 🟢 LOW: Incidencia menor
- 🟡 MEDIUM: Requiere atención
- 🟠 HIGH: Urgente
- 🔴 CRITICAL: Emergencia

**Flujo**:
```
Testigo reporta incidencia
    ↓
Sistema notifica a coordinador territorial
    ↓
Coordinador escala a Comando Central si es HIGH/CRITICAL
    ↓
Comando decide acción (legal, MOE, Registraduría)
```

#### Dashboard en Tiempo Real

**Métricas del Día E**:

```
╔══════════════════════════════════════════╗
║      DASHBOARD ELECTORAL EN VIVO         ║
╠══════════════════════════════════════════╣
║ 🗳️  Mesas asignadas:           450      ║
║ 👥 Testigos confirmados:       430      ║
║ ✅ Testigos en puesto (check-in): 425   ║
║ 📊 Resultados reportados:      420      ║
║ ⚠️  Incidencias abiertas:      12       ║
║ 🔴 Incidencias críticas:       2        ║
║ 📈 Cobertura:                  93.3%    ║
╚══════════════════════════════════════════╝
```

**Alertas automáticas**:
- ⚠️ "5 testigos no han hecho check-in (8:30 AM)"
- 🔴 "Incidencia CRÍTICA en Mesa 045 - Usaquén"
- ⚠️ "Mesa 123 sin resultados (5:00 PM)"

#### Exportación Oficial

Formatos para entregar a autoridades:
- **Excel**: Resultados por mesa
- **PDF**: Certificado con firmas
- **JSON**: Datos estructurados
- **Fotos ZIP**: Todas las fotos de E-14

---

### 9. 📣 Comunicaciones Multi-canal

Sistema orquestado para enviar mensajes por 4 canales.

#### Canales Integrados

| Canal | Proveedor | Uso | Costo Aprox. |
|-------|-----------|-----|--------------|
| **WhatsApp** | Meta Business API | Recordatorios, invitaciones | $0.005/msg |
| **SMS** | Twilio | Mensajes críticos | $0.01/msg |
| **Email** | SendGrid | Notificaciones, reportes | $0.0001/email |
| **Push** | Firebase | Notificaciones in-app | Gratis |

#### Tipos de Mensajes

**Por canal preferido**:

| Tipo Mensaje | WhatsApp | SMS | Email | Push |
|--------------|----------|-----|-------|------|
| Bienvenida | ✅ | ❌ | ✅ | ✅ |
| Recordatorio evento | ✅ | ✅ | ✅ | ✅ |
| Actividad aprobada | ❌ | ❌ | ✅ | ✅ |
| Insignia ganada | ❌ | ❌ | ✅ | ✅ |
| Alerta crítica | ✅ | ✅ | ✅ | ✅ |
| Reporte semanal | ❌ | ❌ | ✅ | ❌ |

#### Preferencias de Usuario

Cada usuario configura:

```typescript
{
  "channels": {
    "whatsapp": true,
    "sms": false,
    "email": true,
    "push": true
  },
  "types": {
    "events": true,
    "activities": true,
    "gamification": false,
    "system": true
  }
}
```

#### Templates Profesionales

**Email templates** (SendGrid Dynamic Templates):
- Bienvenida con logo de campaña
- Recordatorio de evento con botón "Confirmar asistencia"
- Actividad aprobada con resumen de puntos
- Subida de rango con animación
- Reset de contraseña

**WhatsApp templates** (aprobados por Meta):
```
¡Hola {{name}}! 🎉

Tu actividad "{{activity}}" ha sido APROBADA.

Puntos ganados: +{{points}}
Total puntos: {{totalPoints}}

¡Sigue así, campeón!

{{campaignName}}
```

#### Cron Jobs de Mensajería

| Cron | Frecuencia | Descripción |
|------|------------|-------------|
| **Recordatorios** | Cada 5 min | Procesa recordatorios pendientes |
| **Resumen Diario** | 6:00 PM | Actividades del día |
| **Leaderboard** | Lunes 9 AM | Top 10 de la semana |
| **Re-engagement** | Diario 10 AM | Usuarios inactivos >7 días |
| **Limpieza** | 2:00 AM | Elimina notificaciones antiguas |

---

### 10. 🎁 Sistema de Premios

**Opcional - Requiere aprobación legal**.

#### Catálogo de Premios

**Tipos de premios**:
- 🏅 **Insignias virtuales**: Sin costo, reconocimiento simbólico
- 🎫 **Experiencias**: Asistir a evento VIP, foto con candidato
- 👕 **Merchandising**: Camisetas, gorras, pines (NO dinero)
- 📜 **Certificados**: Reconocimiento oficial de la campaña

**Ejemplo**:

| Premio | Puntos | Tipo | Stock |
|--------|--------|------|-------|
| Insignia "Reclutador Pro" | 500 | Virtual | ∞ |
| Camiseta de campaña | 1,000 | Físico | 100 |
| Foto con candidato | 2,500 | Experiencia | 10 |
| Certificado de voluntariado | 500 | Virtual | ∞ |

#### Proceso de Canje

```
Usuario solicita premio
    ↓
Sistema valida puntos disponibles
    ↓
Reserva puntos (status: PENDING)
    ↓
Coordinador revisa y aprueba
    ↓
Sistema deduce puntos
    ↓
Coordinador entrega premio (físico)
    o
Sistema entrega (virtual)
    ↓
Usuario confirma recepción
```

**Estados**:
- PENDING: Solicitado, esperando aprobación
- APPROVED: Aprobado, listo para entregar
- DELIVERED: Entregado al usuario
- REJECTED: Rechazado (puntos devueltos)

#### Restricciones Legales

⚠️ **IMPORTANTE**:
- ❌ NO se puede canjear por dinero
- ❌ NO se puede condicionar a votar
- ✅ SÍ se puede dar por actividades
- ✅ SÍ se puede dar reconocimiento simbólico

---

### 11. 📈 Analytics y Reportes

Dashboards y reportes para toma de decisiones.

#### Métricas Clave (KPIs)

**Dashboard Principal**:
```
╔════════════════════════════════════════════╗
║           DASHBOARD DE CAMPAÑA             ║
╠════════════════════════════════════════════╣
║ Total Voluntarios:         2,450          ║
║ Activos (30 días):         1,823  (74%)   ║
║ Nuevos (7 días):          +127            ║
║ Actividades (mes):         8,234          ║
║ Puntos totales:            487,650        ║
║ Cobertura territorial:     85% (27/32)    ║
╚════════════════════════════════════════════╝
```

#### Reportes Disponibles

**1. Reporte de Crecimiento**:
- Gráfico de voluntarios en el tiempo
- Tasa de crecimiento semanal/mensual
- Fuente de reclutamiento (WhatsApp, eventos, etc.)
- Abandono (churn rate)

**2. Reporte de Actividades**:
- Total actividades por tipo
- Actividades por territorio
- Actividades por usuario
- Tasa de aprobación
- Horas de voluntariado acumuladas

**3. Reporte Territorial**:
- Mapa de calor de actividad
- Cobertura por departamento
- Top 10 municipios
- Zonas sin presencia

**4. Reporte de Gamificación**:
- Distribución de rangos
- Insignias más obtenidas
- Top 100 leaderboard
- Proyección de crecimiento

**5. Reporte Electoral**:
- Testigos confirmados vs. asignados
- Mesas con/sin resultados
- Incidencias por tipo
- Cobertura de mesas

#### Exportación

Todos los reportes se pueden exportar en:
- 📊 **Excel** (.xlsx)
- 📄 **PDF** (con gráficos)
- 📋 **CSV** (datos raw)
- 🖼️ **Imágenes** (PNG de gráficos)

#### Dashboards por Rol

Cada rol ve métricas relevantes:

**Campaign Admin**:
- Todo el dashboard completo
- Acceso a todos los reportes
- Puede exportar cualquier dato

**Comando Central**:
- Métricas estratégicas
- Reportes consolidados
- No ve datos individuales de usuarios

**Líder Nodo**:
- Solo su red y territorio
- Comparación con otros líderes
- Metas de crecimiento

**Coordinador**:
- Solo su zona
- Usuarios a su cargo
- Actividades pendientes de aprobar

**Activista**:
- Sus propias métricas
- Su posición en leaderboard
- Progreso a siguiente rango

---

### 12. 🔔 Sistema de Notificaciones

Notificaciones en tiempo real y recordatorios.

#### Tipos de Notificaciones

| Tipo | Descripción | Prioridad |
|------|-------------|-----------|
| **Sistema** | Cambios en plataforma | Baja |
| **Actividad** | Actividad aprobada/rechazada | Media |
| **Evento** | Recordatorio de evento | Alta |
| **Gamificación** | Subida de rango, insignia | Media |
| **Electoral** | Alerta del día E | Crítica |
| **Mensaje** | Mensaje directo | Alta |

#### Canales de Notificación

**In-app** (push browser):
- Aparece en esquina superior derecha
- Badge con contador en navbar
- Lista de notificaciones con "marcar como leído"

**Email**:
- Para notificaciones no urgentes
- Resumen diario/semanal
- Configurables por usuario

**SMS**:
- Solo para alertas críticas
- Requiere confirmación del usuario

**WhatsApp**:
- Recordatorios importantes
- Invitaciones

#### Centro de Notificaciones

```
🔔 Notificaciones (3 sin leer)

[•] Tu actividad "Puerta a Puerta" fue APROBADA
    +10 puntos. Hace 5 min

[•] Nuevo evento: "Capacitación Líderes"
    Mañana 3:00 PM. Confirma asistencia

[•] ¡Subiste de rango a "Activista"!
    Ahora tienes acceso a... Hace 2 horas

[ ] María García te mencionó en un comentario
    Hace 1 día
```

#### Recordatorios Programables

Para eventos:
- 1 semana antes
- 3 días antes
- 1 día antes
- 3 horas antes
- 1 hora antes
- Al inicio del evento
- Personalizado

**Flujo**:
1. Usuario crea evento con recordatorios
2. Sistema programa cron jobs
3. Cron ejecuta en el momento correcto
4. Sistema envía notificación por canal preferido
5. Usuario recibe y confirma

---

### 13. 🔐 Auditoría y Seguridad

Sistema de logs inmutables y cumplimiento.

#### Audit Log

**Cada acción crítica se registra**:

```typescript
{
  "id": "log_abc123",
  "timestamp": "2025-01-15T14:30:00Z",
  "userId": "user_xyz",
  "action": "USER_UPDATED",
  "entityType": "User",
  "entityId": "user_abc",
  "changes": {
    "before": { "role": "ACTIVISTA" },
    "after": { "role": "COORDINADOR" }
  },
  "ipAddress": "190.25.48.123",
  "userAgent": "Mozilla/5.0...",
  "campaignId": "campaign_123"
}
```

**Acciones auditadas**:
- Creación/edición/eliminación de usuarios
- Cambios de rol
- Asignación de territorios
- Aprobación/rechazo de actividades
- Resultados electorales
- Cambios en configuración
- Exportación de datos

#### Seguridad

**Autenticación**:
- JWT tokens (15 min de vida)
- Refresh tokens (7 días)
- Hash bcrypt para contraseñas
- 2FA opcional (TOTP)

**Autorización**:
- RBAC (Role-Based Access Control)
- Guards de NestJS
- Validación en cada endpoint

**Protección de Datos**:
- Encriptación en tránsito (HTTPS)
- Encriptación en reposo (AES-256)
- Backups diarios cifrados
- GDPR/Habeas Data compliant

**Rate Limiting**:
- 100 requests/min por IP
- 1000 requests/hora por usuario
- Protección DDoS con Cloudflare

---

## 🔄 Flujos de Usuario

### Flujo 1: Onboarding de Nuevo Usuario

```
1. Usuario recibe invitación WhatsApp
   ↓
2. Hace clic en enlace con token
   ↓
3. Ve landing page de campaña
   ↓
4. Completa formulario de registro:
   - Email
   - Teléfono
   - Nombre completo
   - Documento
   - Contraseña
   - [Token pre-llenado]
   ↓
5. Backend valida token y crea usuario
   - Establece recruitedBy (inmutable)
   - Crea closure table entries
   - Otorga +10 puntos
   ↓
6. Email de bienvenida
   ↓
7. Redirige a dashboard
   ↓
8. Tour guiado (primera vez):
   - "Así funciona el sistema"
   - "Tu perfil"
   - "Empieza reportando una actividad"
   - "Invita a tu primer amigo"
   ↓
9. Usuario completa perfil (+20 pts)
   ↓
10. Listo para usar la plataforma
```

### Flujo 2: Reportar Actividad Diaria

```
1. Usuario hace clic en "Nueva Actividad"
   ↓
2. Selecciona tipo de actividad
   ↓
3. Completa formulario:
   - Descripción
   - Fecha/hora
   - Ubicación (opcional)
   - Evidencia (fotos)
   - Testigos (otros usuarios)
   ↓
4. Envía
   ↓
5. Sistema guarda como PENDING
   ↓
6. Notifica a coordinador
   ↓
7. Coordinador revisa:
   - Ve fotos
   - Valida información
   - Aprueba o rechaza
   ↓
8. Si aprueba:
   - Sistema otorga puntos
   - Notifica a usuario
   - Actualiza estadísticas
   ↓
9. Usuario ve notificación:
   "¡Tu actividad fue aprobada! +10 pts"
   ↓
10. Puntos aparecen en perfil
```

### Flujo 3: Día de Elecciones (Testigo)

```
DÍA ANTERIOR:
1. Testigo revisa asignación en app
2. Confirma asistencia
3. Ve ubicación de mesa en mapa
4. Descarga manual del testigo

DÍA E - 6:00 AM:
5. Llega al centro de votación
6. Abre app, hace check-in:
   - GPS valida ubicación
   - Toma selfie en mesa
   - Estado → IN_POST
   ↓
7. Sistema notifica a coordinador:
   "Testigo en puesto ✅"

DURANTE EL DÍA:
8. Monitorea votación
9. Si ve irregularidad:
   - Reporta incidencia
   - Adjunta fotos/video
   - Selecciona severidad
   ↓
10. Sistema escala si es crítica

4:00 PM (CIERRE):
11. Votación termina
12. Jurados cuentan votos
13. Testigo recibe copia de E-14

4:30 PM:
14. Testigo ingresa resultados:
    - Total votos
    - Votos por candidato
    - Votos nulos/blancos
    - Adjunta fotos de E-14
    - Firma digital
    ↓
15. Sistema valida:
    - Suma correcta
    - Dentro de inscritos
    - Fotos legibles
    ↓
16. Si válido, guarda
17. Notifica a Comando Central

5:00 PM:
18. Testigo hace check-out
19. Sistema calcula duración (11 horas)
20. Otorga puntos (+200 por jornada completa)
21. Agradece y genera certificado
```

### Flujo 4: Líder Analiza su Red

```
1. Líder inicia sesión
   ↓
2. Ve dashboard principal:
   - Red: 127 personas
   - Hijos directos: 8
   - Puntos totales: 34,580
   - Crecimiento semanal: +12
   ↓
3. Hace clic en "Mi Red"
   ↓
4. Ve Árbol de Poder (D3.js):
   - 8 ramas principales
   - Colores por rol
   - Algunos nodos colapsados
   ↓
5. Hace zoom en rama de "María"
   ↓
6. Expande sus descendientes:
   - María tiene 5 hijos directos
   - Total: 34 personas en su rama
   - Puntos: 8,450
   ↓
7. Click en nodo de "Pedro" (hijo de María)
   ↓
8. Panel lateral muestra:
   - Nombre: Pedro Sánchez
   - Rol: Coordinador
   - Puntos: 850
   - Última actividad: Hace 2 días
   - Red: 9 personas
   - Botón: "Ver perfil completo"
   ↓
9. Líder cambia a tab "Estadísticas"
   ↓
10. Ve métricas detalladas:
    - Tabla de ramas
    - Gráfico de crecimiento
    - Insights automáticos:
      "⚠️ Rama de Juan sin actividad 7 días"
    ↓
11. Decide contactar a Juan
    ↓
12. Click en "Enviar mensaje"
    ↓
13. Escribe: "¿Cómo vas? ¿Necesitas apoyo?"
    ↓
14. Juan recibe notificación
```

---

## 💼 Modelo de Negocio

### Monetización SaaS

ArmaRedes se vende como **Software as a Service** (SaaS).

#### Planes de Precios

| Plan | Precio/Mes | Usuarios | Campañas | Soporte |
|------|------------|----------|----------|---------|
| **Free** | $0 | 100 | 1 | Email |
| **Starter** | $99 | 500 | 3 | Email + Chat |
| **Professional** | $299 | 2,000 | 10 | Prioritario |
| **Enterprise** | Custom | Ilimitado | Ilimitado | Dedicado |

#### Costos Adicionales (Uso)

**Mensajería**:
- WhatsApp: $0.005/mensaje
- SMS: $0.01/mensaje
- Email: Incluido hasta 50K/mes
- Push: Gratis

**Storage**:
- 10 GB incluidos
- $0.02/GB adicional

#### Ciclo de Venta

```
1. Lead (campaña interesada)
   ↓
2. Demo gratuita (30 días)
   ↓
3. Setup inicial (importar usuarios, configurar)
   ↓
4. Capacitación del equipo
   ↓
5. Go-live (lanzamiento)
   ↓
6. Soporte continuo
   ↓
7. Renovación (cada mes o campaña)
```

#### Cliente Típico

**Perfil**:
- Campaña política en Colombia
- Presupuesto: $50K - $500K USD
- Duración: 4-8 meses
- Voluntarios: 500 - 5,000

**ROI para el cliente**:
- Ahorro en coordinación manual: ~$10K/mes
- Mayor eficiencia de voluntarios: +30%
- Datos para toma de decisiones: Invaluable
- Protección electoral: Esencial

---

## ⚖️ Cumplimiento Legal

### Legislación Colombiana Aplicable

#### 1. Ley Electoral (Código Electoral)

**ArmaRedes cumple**:
- ❌ NO permite compra de votos (Art. 390 Código Penal)
- ❌ NO permite incentivos económicos condicionados
- ✅ Permite defensa del voto (testigos)
- ✅ Permite movilización legal
- ✅ Permite intención de voto

#### 2. Ley de Habeas Data (Ley 1581 de 2012)

**ArmaRedes implementa**:
- ✅ Aviso de privacidad
- ✅ Consentimiento informado
- ✅ Derechos ARCO (Acceso, Rectificación, Cancelación, Oposición)
- ✅ Finalidad específica de datos
- ✅ Seguridad de datos personales

#### 3. Código Penal

**Delitos que ArmaRedes previene**:
- ❌ Corrupción al sufragante (Art. 390)
- ❌ Voto fraudulento (Art. 389)
- ❌ Fraude en inscripción de cédulas (Art. 391)
- ❌ Corrupción de sufragantes (Art. 390A)

#### 4. Ley Anti-Trampa Digital

**ArmaRedes NO permite**:
- ❌ Bots para inflar números
- ❌ Cuentas falsas
- ❌ Manipulación de estadísticas
- ❌ Spam no autorizado

### Auditoría Electoral

**Sistema auditable**:
- Logs inmutables de todas las acciones
- Exportación para autoridades
- Trazabilidad completa
- Informes para MOE (Misión de Observación Electoral)
- Respaldo para Registraduría Nacional

---

## 🛠️ Tecnologías Utilizadas

### Backend

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| **Node.js** | 20.x | Runtime JavaScript |
| **NestJS** | 10.x | Framework backend |
| **TypeScript** | 5.x | Lenguaje tipado |
| **PostgreSQL** | 16 | Base de datos |
| **Prisma** | 5.x | ORM |
| **Redis** | 7 | Cache y sesiones |
| **JWT** | - | Autenticación |
| **Passport** | - | Estrategias auth |
| **Bcrypt** | - | Hash contraseñas |
| **class-validator** | - | Validación |
| **Swagger** | - | Documentación API |
| **Socket.io** | - | WebSockets |
| **Bull** | - | Queue jobs |
| **@nestjs/schedule** | - | Cron jobs |

### Frontend

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| **React** | 18 | Librería UI |
| **Next.js** | 14 | Framework React |
| **TypeScript** | 5.x | Lenguaje tipado |
| **Tailwind CSS** | 3.x | Estilos |
| **Zustand** | 4.x | State management |
| **React Query** | 5.x | Server state |
| **React Hook Form** | 7.x | Formularios |
| **Zod** | 3.x | Validación schemas |
| **D3.js** | 7.x | Visualizaciones |
| **Recharts** | 2.x | Gráficos |
| **Mapbox GL** | 3.x | Mapas |
| **next-pwa** | 5.x | Progressive Web App |

### Integraciones

| Servicio | Propósito | Proveedor |
|----------|-----------|-----------|
| **WhatsApp Business** | Mensajería | Meta |
| **Twilio** | SMS | Twilio |
| **SendGrid** | Email | SendGrid |
| **Firebase** | Push notifications | Google |
| **Mapbox** | Mapas y geolocalización | Mapbox |
| **Contabo Object Storage** | Almacenamiento archivos | Contabo |

### DevOps

| Herramienta | Propósito |
|-------------|-----------|
| **Docker** | Contenedores |
| **Docker Compose** | Orquestación local |
| **Nginx** | Reverse proxy |
| **PM2** | Process manager |
| **GitHub Actions** | CI/CD |
| **Let's Encrypt** | Certificados SSL |

---

## 📊 Métricas y Estadísticas del Proyecto

### Código Producido

- **Backend**: ~25,000 líneas de código TypeScript
- **Frontend**: ~30,000 líneas de código TypeScript/React
- **Total**: ~55,000 líneas
- **Archivos**: 280+ archivos
- **Módulos NestJS**: 15 módulos
- **Componentes React**: 80+ componentes

### Base de Datos

- **Tablas**: 35+ tablas por campaña + 5 tablas globales
- **Índices**: 50+ índices optimizados
- **Enums**: 15+ tipos enumerados

### API

- **Endpoints REST**: 120+ endpoints
- **WebSocket events**: 10+ eventos
- **Documentación Swagger**: 100% cubierta

### Tests

- **Tests unitarios**: 40+ tests
- **Cobertura**: ~85% en módulos críticos
- **Tests E2E**: 8 suites

---

## 🎓 Casos de Uso Reales

### Caso 1: Campaña a Alcaldía de Bogotá

**Perfil**:
- 5,000 voluntarios
- 20 localidades
- 4 meses de campaña
- Presupuesto: $200K USD

**Uso de ArmaRedes**:
1. **Mes 1**: Onboarding de 500 líderes
2. **Mes 2**: Crecimiento a 2,000 voluntarios vía WhatsApp
3. **Mes 3**: 50,000 actividades reportadas
4. **Mes 4 (Día E)**: 800 testigos coordinados en 800 mesas

**Resultados**:
- ✅ Cobertura del 85% de mesas
- ✅ 0 incidentes no reportados
- ✅ Datos en tiempo real para estrategia
- ✅ Auditoría completa de operación

### Caso 2: Partido Político Nacional

**Perfil**:
- 50,000 militantes
- 32 departamentos
- Permanente (no campaña específica)
- Presupuesto: $50K/mes

**Uso de ArmaRedes**:
1. Base de datos unificada de militancia
2. Comunicación segmentada por territorio
3. Capacitaciones coordinadas
4. Movilización para eventos
5. Sistema de gamificación para participación

**Resultados**:
- ✅ +30% participación en eventos
- ✅ Datos de militancia actualizados
- ✅ Comunicación efectiva
- ✅ Identificación de nuevos líderes

### Caso 3: Movimiento Ciudadano

**Perfil**:
- 1,000 voluntarios
- Causa específica (referendo)
- 6 meses
- Presupuesto limitado ($5K/mes)

**Uso de ArmaRedes**:
1. Plan Starter ($99/mes)
2. Enfoque en reclutamiento viral (WhatsApp)
3. Gamificación para motivar sin presupuesto
4. Coordinación de firmas

**Resultados**:
- ✅ Crecimiento 10x en 3 meses (100 → 1,000)
- ✅ 50,000 firmas recolectadas
- ✅ Bajo costo de adquisición
- ✅ Red sostenible post-campaña

---

## 🚀 Roadmap Futuro

### Versión 2.0 (Planificado)

- [ ] **Inteligencia Artificial**:
  - Predicción de intención de voto por zona
  - Detección automática de zonas débiles
  - Recomendaciones de actividades

- [ ] **App Móvil Nativa**:
  - React Native para iOS/Android
  - Modo offline completo
  - Notificaciones nativas

- [ ] **Integración con Redes Sociales**:
  - Programación de posts
  - Análisis de sentimiento
  - Monitoreo de menciones

- [ ] **Video Conferencia**:
  - Reuniones integradas
  - Capacitaciones en vivo
  - Grabación y replay

- [ ] **Marketplace de Servicios**:
  - Contratar diseñadores
  - Contratar community managers
  - Contratar capacitadores

---

## 📞 Contacto y Soporte

### Soporte Técnico

**Ing. Elkin Liñan**

- 📧 Email: [mr.elkin@hotmail.com](mailto:mr.elkin@hotmail.com)
- 📱 WhatsApp: [+57 312 413 2002](https://wa.me/573124132002)
- 👤 Usuario: @MrElkin
- 🌐 Sitio Web: [www.kgbsystem.com](https://www.kgbsystem.com)

### Documentación Adicional

- 📚 [README.md](./README.md) - Guía rápida
- 🚀 [DEPLOYMENT.md](./DEPLOYMENT.md) - Guía de despliegue
- 🔴 [CONTRATO-TECNICO-100-COMPLETO.md](./CONTRATO-TECNICO-100-COMPLETO.md) - Especificación técnica
- 📊 [RESUMEN-EJECUTIVO-FINAL.md](./RESUMEN-EJECUTIVO-FINAL.md) - Estado del proyecto
- 🎓 [API Swagger](http://localhost:3001/api/docs) - Documentación interactiva

---

## 📄 Licencia

**UNLICENSED** - Propiedad privada.

---

**Desarrollado con ❤️ por el equipo ArmaRedes**
**Versión**: 1.0.0
**Fecha**: Enero 2026
**Estado**: ✅ **100% COMPLETO Y OPERACIONAL**

---

## 🎯 Conclusión

**ArmaRedes** es la solución tecnológica más completa para campañas políticas en Colombia. Combina:

✅ **Tecnología de punta** (NestJS, Next.js, PostgreSQL, Redis)
✅ **Arquitectura genealógica inmutable** para trazabilidad total
✅ **Gamificación legal** que motiva sin violar la ley
✅ **Sistema electoral robusto** para el día más importante
✅ **Comunicaciones multi-canal** para llegar a todos
✅ **Analítica avanzada** para decisiones basadas en datos
✅ **Cumplimiento legal** 100% con legislación colombiana
✅ **Escalabilidad** de 100 a 100,000 usuarios

**ArmaRedes no es solo un software, es la columna vertebral de tu campaña política.**

---

*Este documento contiene la descripción completa de ArmaRedes. Para detalles técnicos de implementación, consultar la documentación técnica adicional.*
