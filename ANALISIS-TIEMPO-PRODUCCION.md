# 📊 ANÁLISIS: TIEMPO ESTIMADO PARA PRODUCCIÓN Y COMERCIALIZACIÓN

**Fecha de Análisis**: 24 de Diciembre de 2025
**Estado Actual del Proyecto**: 40% - 45% Completado
**Tiempo Estimado para Producción**: 6-8 semanas
**Tiempo Estimado para Comercialización**: 8-10 semanas

---

## 🎯 RESUMEN EJECUTIVO

Basado en un análisis exhaustivo del código actual, funcionalidades implementadas y requisitos faltantes, **ArmaRedes necesita entre 6-8 semanas adicionales de desarrollo para estar listo para producción**, y 8-10 semanas para comercialización activa.

### Estado Actual: 40-45% Completado

**Lo que está COMPLETO (100%)**:
- ✅ Sistema Genealógico Inmutable
- ✅ WhatsApp Invitations con tokens criptográficos
- ✅ Árbol de Poder (D3.js)
- ✅ Estadísticas genealógicas
- ✅ Cron jobs de alertas
- ✅ Testing (40+ tests)
- ✅ Arquitectura multi-tenant
- ✅ Autenticación JWT

**Lo que está PARCIALMENTE COMPLETO (30-70%)**:
- 🟡 Módulo de Usuarios (70%)
- 🟡 Módulo de Territorios (60%)
- 🟡 Módulo de Gamificación (50%)
- 🟡 Módulo de Actividades (60%)
- 🟡 Módulo Electoral (40%)
- 🟡 Frontend UI/UX (50%)

**Lo que FALTA POR IMPLEMENTAR (0%)**:
- ❌ Módulo de Pagos/Billing
- ❌ Módulo de Notificaciones Push
- ❌ Analytics Dashboard completo
- ❌ Sistema de Permisos granular
- ❌ WhatsApp Business API integration
- ❌ PWA offline-first completo
- ❌ Auditoría y compliance legal
- ❌ Exportación de reportes
- ❌ Panel de SuperAdmin
- ❌ Onboarding de campañas

---

## 📈 DESGLOSE DETALLADO POR MÓDULOS

### 1. MÓDULO DE USUARIOS (70% Completo)

**Implementado**:
- ✅ CRUD básico de usuarios
- ✅ Roles y jerarquía
- ✅ Asignación de territorios
- ✅ Genealogía inmutable
- ✅ Estadísticas básicas

**Faltante**:
- ❌ Importación masiva de usuarios (CSV/Excel)
- ❌ Sistema de permisos granulares por rol
- ❌ Historial de cambios de usuario
- ❌ Bloqueo/desbloqueo de cuentas
- ❌ Gestión de sesiones activas
- ❌ Cambio de contraseña con verificación
- ❌ Recuperación de contraseña por email

**Tiempo Estimado**: 3-4 días

---

### 2. MÓDULO DE TERRITORIOS (60% Completo)

**Implementado**:
- ✅ CRUD de territorios
- ✅ Jerarquía territorial (árbol)
- ✅ Asignación de usuarios a territorios
- ✅ Importación de datos de Colombia

**Faltante**:
- ❌ Visualización de mapas con Mapbox
- ❌ Dibujar polígonos en mapa
- ❌ Heatmap de actividad por territorio
- ❌ Estadísticas geográficas avanzadas
- ❌ Exportación de territorios

**Tiempo Estimado**: 5-6 días

---

### 3. MÓDULO DE ACTIVIDADES (60% Completo)

**Implementado**:
- ✅ CRUD de actividades
- ✅ Tipos de actividades predefinidos
- ✅ Aprobación/rechazo de actividades
- ✅ Asignación de puntos
- ✅ Evidencia fotográfica

**Faltante**:
- ❌ Calendario interactivo de actividades
- ❌ Recordatorios automáticos
- ❌ Check-in GPS para actividades presenciales
- ❌ Validación de ubicación
- ❌ Feed en tiempo real de actividades
- ❌ Comentarios y reacciones
- ❌ Reportes de actividades por territorio/usuario

**Tiempo Estimado**: 4-5 días

---

### 4. MÓDULO DE GAMIFICACIÓN (50% Completo)

**Implementado**:
- ✅ Sistema de puntos
- ✅ Rangos/niveles
- ✅ Insignias básicas
- ✅ Leaderboard

**Faltante**:
- ❌ Sistema de achievements (logros desbloqueables)
- ❌ Misiones/desafíos temporales
- ❌ Streak/racha de días activos
- ❌ Bonus de cumpleaños/aniversario
- ❌ Competencias entre equipos
- ❌ Recompensas no monetarias (reconocimientos)
- ❌ Dashboard de progreso personal
- ❌ Notificaciones de logros

**Tiempo Estimado**: 4-5 días

---

### 5. MÓDULO ELECTORAL (40% Completo)

**Implementado**:
- ✅ CRUD de puestos de votación
- ✅ CRUD de testigos electorales
- ✅ Reportes de incidencias
- ✅ Dashboard básico

**Faltante**:
- ❌ PWA offline-first completa
- ❌ Caché local con Service Workers
- ❌ Sincronización automática cuando hay internet
- ❌ Check-in/Check-out con GPS
- ❌ Captura de actas (E-14)
- ❌ OCR de actas escaneadas
- ❌ Validación cruzada de resultados
- ❌ Dashboard en tiempo real (día electoral)
- ❌ Mapa de cobertura de testigos
- ❌ Alertas críticas (SMS/WhatsApp)
- ❌ Exportación para MOE/Registraduría

**Tiempo Estimado**: 8-10 días

---

### 6. MÓDULO DE NOTIFICACIONES (0% - NO IMPLEMENTADO)

**Requerimientos**:
- ❌ Push notifications (web + PWA)
- ❌ Preferencias de notificación por usuario
- ❌ Plantillas de notificaciones
- ❌ Canal de notificaciones (in-app)
- ❌ Integración con WhatsApp Business API
- ❌ Integración con SMS provider
- ❌ Email notifications
- ❌ Notificaciones programadas
- ❌ Centro de notificaciones
- ❌ Marca como leído/no leído

**Tiempo Estimado**: 5-6 días

---

### 7. MÓDULO DE EVENTOS (0% - NO IMPLEMENTADO)

**Requerimientos**:
- ❌ CRUD de eventos (mítines, reuniones, capacitaciones)
- ❌ Calendario de eventos
- ❌ RSVP/Confirmación de asistencia
- ❌ Recordatorios automáticos (24h, 1h antes)
- ❌ Check-in en evento con QR
- ❌ Galería de fotos del evento
- ❌ Evaluaciones post-evento
- ❌ Estadísticas de asistencia

**Tiempo Estimado**: 4-5 días

---

### 8. MÓDULO DE REPORTES Y ANALYTICS (30% Completo)

**Implementado**:
- ✅ Estadísticas genealógicas
- ✅ Dashboard básico
- ✅ Métricas de invitaciones

**Faltante**:
- ❌ Dashboard ejecutivo completo
- ❌ Reportes predefinidos (PDF/Excel)
- ❌ Constructor de reportes custom
- ❌ Gráficos avanzados (Chart.js/Recharts)
- ❌ Métricas de engagement
- ❌ Análisis de crecimiento predictivo
- ❌ Funnel de conversión
- ❌ ROI de actividades
- ❌ Exportación programada de reportes
- ❌ Comparativas entre territorios
- ❌ Heatmap de actividad temporal

**Tiempo Estimado**: 6-7 días

---

### 9. MÓDULO DE BILLING Y PAGOS (0% - NO IMPLEMENTADO)

**Requerimientos**:
- ❌ Integración con Stripe/Mercado Pago
- ❌ Planes de suscripción (FREE, STARTER, PRO, ENTERPRISE)
- ❌ Facturación automática mensual
- ❌ Tracking de uso (usuarios activos)
- ❌ Límites por plan
- ❌ Upgrade/downgrade de planes
- ❌ Portal de facturación
- ❌ Historial de pagos
- ❌ Gestión de métodos de pago

**Tiempo Estimado**: 6-7 días

---

### 10. MÓDULO DE AUDITORÍA Y COMPLIANCE (20% Completo)

**Implementado**:
- ✅ Audit logs básicos
- ✅ Tracking de creación de usuarios

**Faltante**:
- ❌ Audit logs completos de TODAS las acciones
- ❌ Visualización de logs con filtros
- ❌ Exportación de logs para autoridades
- ❌ Cumplimiento Habeas Data (Ley 1581/2012 Colombia)
- ❌ Formulario de consentimiento de datos
- ❌ Política de privacidad
- ❌ Términos y condiciones
- ❌ Sistema de PQRS (peticiones, quejas, reclamos)
- ❌ Exportación de datos de usuario (GDPR-like)
- ❌ Anonimización de datos

**Tiempo Estimado**: 5-6 días

---

### 11. PANEL DE SUPERADMIN (0% - NO IMPLEMENTADO)

**Requerimientos**:
- ❌ Dashboard de todas las organizaciones
- ❌ Gestión de organizaciones
- ❌ Gestión de campañas
- ❌ Creación automática de schemas
- ❌ Migración de schemas
- ❌ Monitoreo de uso por campaña
- ❌ Gestión de facturación
- ❌ Suspensión/activación de campañas
- ❌ Logs del sistema
- ❌ Configuración global

**Tiempo Estimado**: 5-6 días

---

### 12. FRONTEND UI/UX (50% Completo)

**Implementado**:
- ✅ Layout principal
- ✅ Navegación
- ✅ Componentes básicos
- ✅ Árbol de Poder (D3.js)
- ✅ Páginas principales (dashboard, usuarios, territorios)

**Faltante**:
- ❌ Diseño responsive completo (mobile-first)
- ❌ Dark mode
- ❌ Onboarding inicial (tour guiado)
- ❌ Estados de carga (skeletons)
- ❌ Manejo de errores mejorado
- ❌ Toasts/notificaciones in-app
- ❌ Modales confirmación
- ❌ Validación de formularios visual
- ❌ Feedback visual de acciones
- ❌ Animaciones y transiciones
- ❌ Accesibilidad (WCAG 2.1)
- ❌ Internacionalización (i18n) - Español/Inglés

**Tiempo Estimado**: 8-10 días

---

### 13. PWA Y OFFLINE-FIRST (30% Completo)

**Implementado**:
- ✅ Manifest.json
- ✅ Service Worker básico
- ✅ Iconos PWA

**Faltante**:
- ❌ Estrategia de caché avanzada
- ❌ Background sync para datos
- ❌ IndexedDB para almacenamiento local
- ❌ Queue de acciones offline
- ❌ Conflict resolution al sincronizar
- ❌ Indicador de conexión
- ❌ Modo offline completo
- ❌ Push notifications
- ❌ Actualización automática de app

**Tiempo Estimado**: 5-6 días

---

### 14. TESTING Y QA (40% Completo)

**Implementado**:
- ✅ 40+ tests unitarios y E2E
- ✅ Tests de módulos críticos (genealogy, invitations)

**Faltante**:
- ❌ Tests de todos los módulos
- ❌ Tests de integración
- ❌ Tests de carga/performance
- ❌ Tests de seguridad
- ❌ Tests de UI con Playwright/Cypress
- ❌ Cobertura >80% en todo el backend
- ❌ CI/CD pipeline completo
- ❌ QA manual de todos los flujos

**Tiempo Estimado**: 5-6 días

---

### 15. DEPLOYMENT Y DEVOPS (10% Completo)

**Implementado**:
- ✅ Configuración básica de variables de entorno
- ✅ Docker Compose local

**Faltante**:
- ❌ Dockerfile optimizado (multi-stage build)
- ❌ Docker Compose para producción
- ❌ Configuración de Nginx
- ❌ SSL/TLS con Let's Encrypt
- ❌ CI/CD con GitHub Actions
- ❌ Deploy automatizado a VPS (Contabo/AWS)
- ❌ Configuración de dominio
- ❌ Monitoreo con Sentry
- ❌ Logs centralizados
- ❌ Backups automáticos de BD
- ❌ Health checks
- ❌ Rate limiting
- ❌ CDN para assets

**Tiempo Estimado**: 4-5 días

---

### 16. DOCUMENTACIÓN (60% Completo)

**Implementado**:
- ✅ Documentación técnica del contrato genealógico
- ✅ Swagger API docs
- ✅ README básico

**Faltante**:
- ❌ Manual de usuario completo
- ❌ Guías de onboarding por rol
- ❌ FAQ
- ❌ Tutoriales en video
- ❌ Documentación de arquitectura
- ❌ Runbooks de operación
- ❌ Guía de troubleshooting
- ❌ Changelog

**Tiempo Estimado**: 3-4 días

---

## 📅 CRONOGRAMA DETALLADO

### FASE 1: COMPLETAR MÓDULOS CORE (Semanas 1-2)

**Semana 1**:
- Día 1-2: Completar Módulo de Usuarios (importación, permisos)
- Día 3-4: Completar Módulo de Territorios (mapas, heatmap)
- Día 5: Completar Módulo de Actividades (calendario, GPS)

**Semana 2**:
- Día 1-2: Completar Módulo de Gamificación (achievements, misiones)
- Día 3-5: Avanzar Módulo Electoral (PWA offline, captura actas)

**Entregables**:
- ✅ Usuarios: importación CSV, permisos granulares
- ✅ Territorios: mapas interactivos con Mapbox
- ✅ Actividades: calendario, check-in GPS
- ✅ Gamificación: sistema de logros completo
- ✅ Electoral: modo offline funcional (70%)

---

### FASE 2: NUEVOS MÓDULOS CRÍTICOS (Semanas 3-4)

**Semana 3**:
- Día 1-3: Implementar Módulo de Notificaciones completo
- Día 4-5: Implementar Módulo de Eventos

**Semana 4**:
- Día 1-3: Implementar Dashboard de Analytics avanzado
- Día 4-5: Completar Módulo Electoral (OCR, validación)

**Entregables**:
- ✅ Notificaciones: push, WhatsApp, SMS, email
- ✅ Eventos: CRUD, RSVP, recordatorios, QR check-in
- ✅ Analytics: dashboard ejecutivo con 20+ métricas
- ✅ Electoral: 100% funcional con offline-first

---

### FASE 3: BILLING, COMPLIANCE Y ADMIN (Semana 5)

**Semana 5**:
- Día 1-2: Implementar Módulo de Billing (Stripe/MercadoPago)
- Día 2-3: Completar Auditoría y Compliance legal
- Día 4-5: Implementar Panel de SuperAdmin

**Entregables**:
- ✅ Billing: planes, facturación automática
- ✅ Compliance: Habeas Data, PQRS, exportación
- ✅ SuperAdmin: gestión multi-campaña

---

### FASE 4: POLISH, TESTING Y DEPLOYMENT (Semanas 6-8)

**Semana 6**:
- Día 1-3: Frontend UI/UX refinamiento
- Día 4-5: PWA offline-first completo

**Semana 7**:
- Día 1-3: Testing exhaustivo (todos los módulos)
- Día 4-5: Configuración de DevOps y deployment

**Semana 8**:
- Día 1-2: QA final y bug fixing
- Día 3-4: Documentación de usuario
- Día 5: Deploy a producción (staging)

**Entregables**:
- ✅ UI/UX: responsive, dark mode, accesibilidad
- ✅ PWA: 100% funcional offline
- ✅ Testing: cobertura >80%
- ✅ DevOps: CI/CD, monitoreo, backups
- ✅ Documentación: manual completo

---

## 💰 ESTIMACIÓN DE COSTOS (Desarrollo)

### Opción 1: Equipo In-House (Colombia)

**Equipo mínimo recomendado**:
- 1 Full-stack Senior Developer: $8,000,000 COP/mes
- 1 Frontend Developer: $6,000,000 COP/mes
- 1 QA Engineer: $4,500,000 COP/mes
- 1 UI/UX Designer (part-time): $3,000,000 COP/mes

**Total mensual**: $21,500,000 COP (~$5,400 USD)

**Costo total 2 meses** (desarrollo intensivo): $43,000,000 COP (~$10,800 USD)

### Opción 2: Freelancers Especializados

**Distribución de trabajo**:
- Backend specialist (4 semanas): $16,000,000 COP
- Frontend specialist (4 semanas): $14,000,000 COP
- UI/UX designer (2 semanas): $6,000,000 COP
- QA tester (2 semanas): $4,000,000 COP

**Total**: $40,000,000 COP (~$10,000 USD)

### Opción 3: Agencia de Desarrollo

**Estimación**: $50,000,000 - $80,000,000 COP (~$12,500 - $20,000 USD)

---

## 🚀 ROADMAP PARA COMERCIALIZACIÓN

### SEMANA 9-10: PRE-LANZAMIENTO

**Actividades**:
- Setup de infraestructura de producción
- Migración de datos de prueba
- Beta testing con 3-5 campañas reales
- Ajustes basados en feedback
- Preparación de material de marketing
- Creación de página de aterrizaje
- Videos demo del producto
- Pricing final

**Entregables**:
- ✅ Sistema en producción (beta)
- ✅ 5 campañas beta activas
- ✅ Landing page completa
- ✅ Videos demostrativos
- ✅ Documentación de ventas

---

## 📊 INDICADORES CLAVE ANTES DE COMERCIALIZACIÓN

### Técnicos
- [ ] Uptime >99.5% durante 2 semanas consecutivas
- [ ] Tiempo de respuesta API <200ms (p95)
- [ ] Cobertura de tests >80%
- [ ] 0 bugs críticos
- [ ] Documentación completa al 100%
- [ ] PWA funcional en 5 dispositivos móviles

### Funcionales
- [ ] 10 módulos principales 100% funcionales
- [ ] Dashboard electoral probado en elección real (simulacro)
- [ ] Árbol genealógico con >1000 usuarios sin degradación
- [ ] Notificaciones funcionando en todos los canales
- [ ] Billing automatizado testeado

### Negocio
- [ ] Pricing definido (3-4 planes)
- [ ] Material de ventas listo
- [ ] 3-5 casos de éxito (beta testers)
- [ ] ROI calculado para clientes
- [ ] Estrategia de marketing definida

---

## 🎯 CONCLUSIONES Y RECOMENDACIONES

### Tiempo Total Estimado

| Fase | Duración | Descripción |
|------|----------|-------------|
| **Desarrollo Core** | 2 semanas | Completar módulos existentes |
| **Nuevos Módulos** | 2 semanas | Notificaciones, eventos, analytics |
| **Billing & Admin** | 1 semana | Pagos, compliance, superadmin |
| **Polish & Testing** | 3 semanas | UI/UX, PWA, QA, deployment |
| **Pre-lanzamiento** | 2 semanas | Beta testing, marketing |

**TOTAL: 10 semanas (2.5 meses)**

### Escenarios

#### Escenario Optimista (6 semanas)
- Equipo dedicado full-time
- Pocas iteraciones de cambios
- Infraestructura simple
- Beta testing limitado
- **Riesgo**: Bugs en producción, UX no pulido

#### Escenario Realista (8-10 semanas) ⭐ **RECOMENDADO**
- Equipo balanceado
- Iteraciones de feedback
- Testing exhaustivo
- Beta testing con 5+ campañas
- **Beneficio**: Producto robusto y pulido

#### Escenario Conservador (12-14 semanas)
- Desarrollo iterativo
- Multiple rondas de QA
- Compliance legal riguroso
- Onboarding personalizado por cliente
- **Beneficio**: Máxima calidad, 0 sorpresas

---

### Recomendaciones Estratégicas

#### 1. Priorización de Features para MVP Comercial

**MUST HAVE (Crítico para vender)**:
- ✅ Módulo Genealógico (Ya completo)
- ✅ WhatsApp Invitations (Ya completo)
- 🔴 Módulo Electoral completo con PWA
- 🔴 Notificaciones multi-canal
- 🔴 Dashboard Analytics ejecutivo
- 🔴 Billing y facturación

**NICE TO HAVE (Diferenciadores)**:
- 🟡 Gamificación avanzada
- 🟡 OCR de actas electorales
- 🟡 WhatsApp Business API
- 🟡 Predicción de crecimiento con ML

**CAN WAIT (Post-launch)**:
- 🟢 Dark mode
- 🟢 Internacionalización
- 🟢 App móvil nativa
- 🟢 Integraciones con redes sociales

#### 2. Estrategia Go-to-Market

**Fase 1: Beta Privada (Semana 9-10)**
- Invitar 3-5 campañas políticas activas
- Ofrecer 50% descuento primer año
- Recolectar feedback intensivo
- Casos de éxito documentados

**Fase 2: Lanzamiento Limitado (Mes 3)**
- Abrir a 20 campañas máximo
- Pricing inicial: FREE (500 usuarios), STARTER ($500k/mes), PRO ($1.5M/mes)
- Soporte dedicado para cada cliente
- Webinars de onboarding

**Fase 3: Comercialización Activa (Mes 4+)**
- Marketing digital (Google Ads, Facebook)
- Outreach a partidos políticos
- Asistencia a eventos políticos
- Alianzas con consultoras políticas

#### 3. Modelo de Pricing Sugerido

**Plan FREE**:
- Hasta 500 usuarios
- 1 campaña
- Features básicos (usuarios, territorios, actividades)
- Sin soporte
- **Objetivo**: Lead generation

**Plan STARTER**: $500,000 COP/mes
- Hasta 2,000 usuarios
- 3 campañas simultáneas
- Todos los módulos excepto Electoral
- Soporte por email
- **Objetivo**: Campañas locales

**Plan PROFESSIONAL**: $1,500,000 COP/mes
- Hasta 10,000 usuarios
- 10 campañas
- Todos los módulos incluido Electoral
- WhatsApp Business API
- Soporte prioritario (chat)
- **Objetivo**: Campañas regionales

**Plan ENTERPRISE**: Contactar
- Usuarios ilimitados
- Campañas ilimitadas
- Personalización
- Onboarding dedicado
- Soporte 24/7
- SLA garantizado
- **Objetivo**: Partidos nacionales, consultoras

---

## 🏁 HOJA DE RUTA FINAL

### Enero 2026: Desarrollo Intensivo
- ✅ Semana 1-2: Core modules completion
- ✅ Semana 3-4: New critical modules

### Febrero 2026: Polish & Testing
- ✅ Semana 1: Billing & Compliance
- ✅ Semana 2-4: UI/UX, Testing, DevOps

### Marzo 2026: Pre-Launch & Beta
- ✅ Semana 1-2: Beta testing privado
- ✅ Semana 3-4: Ajustes y preparación comercial

### Abril 2026: LANZAMIENTO COMERCIAL 🚀
- ✅ Producto listo para venta
- ✅ Primeros 10 clientes pagos
- ✅ Revenue inicial

---

## 📋 CHECKLIST ANTES DE LANZAMIENTO

### Técnico
- [ ] Todos los tests pasando (>80% cobertura)
- [ ] Performance optimizado (<200ms API)
- [ ] Seguridad auditada (penetration testing)
- [ ] Backups automáticos configurados
- [ ] Monitoreo 24/7 activo
- [ ] CDN configurado
- [ ] SSL/TLS válido
- [ ] Rate limiting implementado

### Funcional
- [ ] 12 módulos principales completos
- [ ] PWA instalable en móviles
- [ ] Offline mode funcional
- [ ] Notificaciones multi-canal
- [ ] Reportes exportables
- [ ] Dashboard electoral tiempo real

### Legal y Compliance
- [ ] Política de privacidad
- [ ] Términos y condiciones
- [ ] Consentimiento de datos (Habeas Data)
- [ ] Cumplimiento ley electoral colombiana
- [ ] PQRS implementado

### Negocio
- [ ] Pricing definido
- [ ] Landing page activa
- [ ] Videos demo listos
- [ ] Manual de usuario completo
- [ ] 5 casos de éxito documentados
- [ ] Estrategia de marketing aprobada
- [ ] Equipo de soporte capacitado

### Operacional
- [ ] Proceso de onboarding definido
- [ ] SLA documentado
- [ ] Runbooks de soporte
- [ ] Escalation matrix
- [ ] Billing automatizado
- [ ] Contratos preparados

---

## 🎯 RESUMEN EJECUTIVO FINAL

**Estado Actual**: 40-45% completo
**Tiempo para Producción**: **6-8 semanas** (Escenario realista)
**Tiempo para Comercialización**: **8-10 semanas**
**Inversión Estimada**: $40-50 millones COP (~$10,000-12,500 USD)
**Revenue Potencial Año 1**: $100-200 millones COP con 20-40 clientes

**Riesgo Principal**: Módulo Electoral es complejo y crítico. Recomendado testing exhaustivo en elecciones reales (JAC, juntas estudiantiles) antes de vender a campañas políticas mayores.

**Oportunidad Principal**: Sistema genealógico único en el mercado. WhatsApp como canal principal es diferenciador clave. Timing perfecto para elecciones 2026 en Colombia.

**Recomendación Final**: Ejecutar desarrollo con equipo dedicado durante 8 semanas, beta privado con 5 campañas, lanzamiento comercial en Marzo 2026.

---

**Fecha de Documento**: 24 de Diciembre de 2025
**Próxima Revisión**: Cada 2 semanas durante desarrollo
