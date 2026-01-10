# Scheduler Module - Cron Jobs

Este módulo gestiona todas las tareas programadas (cron jobs) del sistema ArmaRedes.

## 📋 Jobs Implementados

### 1. Event Reminders (`process-event-reminders`)
**Frecuencia**: Cada 5 minutos
**Cron**: `*/5 * * * *`

Procesa y envía recordatorios de eventos pendientes según la configuración de cada usuario.

**Funcionalidad**:
- Obtiene todos los recordatorios cuyo `reminderTime <= NOW()`
- Envía notificaciones por el canal configurado (Email, SMS, WhatsApp, Push)
- Marca el recordatorio como enviado (`sent = true`)
- Procesa hasta 100 recordatorios por ejecución por campaña

**Canales soportados**:
- `EMAIL`: Email transaccional
- `SMS`: Twilio SMS
- `IN_APP`: Notificación in-app
- `PUSH`: Push notification (Firebase)

**Logs**:
```
[SchedulerService] Starting event reminders processing...
[SchedulerService] Campaign abc123: Processed 15 reminders
[SchedulerService] Event reminders processing completed
```

---

### 2. Witness 24h Notifications (`witness-24h-notifications`)
**Frecuencia**: Diaria a las 9:00 AM
**Cron**: `0 9 * * *`

Envía recordatorios a testigos electorales 24 horas antes de su asignación.

**Funcionalidad**:
- Busca testigos con estado `CONFIRMED`
- Filtra por `assignedDate` entre NOW+23h y NOW+24h
- Envía notificación con detalles del centro y mesa electoral
- Marca como notificado (`notified24h = true`)

**Ejemplo de mensaje**:
```
Hola Juan Pérez, recordatorio de tu asignación como testigo electoral
mañana en Centro Electoral Norte, mesa 15A. Por favor confirma tu asistencia.
```

---

### 3. Witness 1h Notifications (`witness-1h-notifications`)
**Frecuencia**: Cada hora
**Cron**: `0 * * * *`

Envía alertas a testigos 1 hora antes de su asignación.

**Funcionalidad**:
- Busca testigos con estado `CONFIRMED`
- Filtra por `assignedDate` entre NOW y NOW+1h
- Envía notificación urgente
- Marca como notificado (`notified1h = true`)

**Ejemplo de mensaje**:
```
Hola Juan Pérez, recordatorio de tu asignación como testigo electoral
en 1 hora en Centro Electoral Norte, mesa 15A. Por favor confirma tu asistencia.
```

---

### 4. Daily Leaderboard Update (`update-daily-leaderboards`)
**Frecuencia**: Diaria a las 6:00 PM
**Cron**: `0 18 * * *`

Actualiza el ranking diario de usuarios por puntos ganados.

**Funcionalidad**:
- Calcula puntos ganados en las últimas 24 horas
- Genera top 20 usuarios
- Envía notificaciones a top 3 performers (futuro)
- Cachea resultados en Redis (futuro)

**Datos calculados**:
```typescript
{
  position: 1,
  userId: "...",
  fullName: "Juan Pérez",
  currentPoints: 1500,
  earnedPoints: 250, // últimas 24h
  rank: { name: "Oro", color: "#FFD700" }
}
```

---

### 5. Weekly Leaderboard Update (`update-weekly-leaderboards`)
**Frecuencia**: Lunes a las 9:00 AM
**Cron**: `0 9 * * 1`

Actualiza el ranking semanal de usuarios.

**Funcionalidad**:
- Calcula puntos ganados en los últimos 7 días
- Genera top 20 usuarios
- Reinicia competencias semanales
- Otorga badges especiales (futuro)

---

### 6. Clean Old Notifications (`clean-old-notifications`)
**Frecuencia**: Diaria a las 2:00 AM
**Cron**: `0 2 * * *`

Limpia notificaciones antiguas para optimizar la base de datos.

**Funcionalidad**:
- Elimina notificaciones leídas con más de 30 días
- Mantiene notificaciones no leídas indefinidamente
- Libera espacio en disco

**Criterios de eliminación**:
```sql
WHERE createdAt < NOW() - INTERVAL '30 days'
  AND readAt IS NOT NULL
```

---

### 7. User Re-engagement (`user-reengagement`)
**Frecuencia**: Diaria a las 10:00 AM
**Cron**: `0 10 * * *`

Envía mensajes de re-engagement a usuarios inactivos.

**Funcionalidad**:
- Identifica usuarios sin actividades en 7+ días
- Envía mensaje personalizado de reactivación
- Sugiere actividades disponibles
- Procesa hasta 50 usuarios por ejecución

**Ejemplo de mensaje**:
```
¡Hola Juan! Te extrañamos en la campaña. Tenemos nuevas actividades
y eventos. ¡Vuelve y sigue sumando puntos!
```

---

## 🔧 Configuración

### Habilitar/Deshabilitar Jobs

Los cron jobs se ejecutan automáticamente al iniciar la aplicación. Para deshabilitar un job específico:

```typescript
// scheduler.service.ts
@Cron(CronExpression.EVERY_5_MINUTES, {
  name: 'process-event-reminders',
  disabled: true, // Agregar esta línea
})
```

### Variables de Entorno

```env
# Cron jobs
ENABLE_CRON_JOBS=true
SCHEDULER_TIMEZONE=America/Bogota
```

### Monitoreo

Ver estado de los jobs:

```bash
# Logs en tiempo real
docker logs -f armaredes-backend --since 5m

# Filtrar por scheduler
docker logs armaredes-backend 2>&1 | grep SchedulerService
```

---

## 📊 Performance

### Tiempos de Ejecución Esperados

| Job | Frecuencia | Tiempo Promedio | Registros Procesados |
|-----|------------|-----------------|----------------------|
| Event Reminders | 5 min | < 2s | 100/campaña |
| Witness 24h | Diaria | < 5s | 50-200 |
| Witness 1h | Cada hora | < 3s | 10-50 |
| Daily Leaderboard | Diaria | < 10s | 20 usuarios |
| Weekly Leaderboard | Semanal | < 10s | 20 usuarios |
| Clean Notifications | Diaria | < 30s | 1000+ |
| Re-engagement | Diaria | < 15s | 50 usuarios |

### Optimizaciones

1. **Batch Processing**: Los jobs procesan en lotes para evitar sobrecarga
2. **Límites**: Cada job tiene límites de registros por ejecución
3. **Error Handling**: Errores individuales no detienen el job completo
4. **Logging**: Logs detallados para debugging

---

## 🚀 Testing

### Ejecutar Jobs Manualmente

Para testing, puedes crear endpoints temporales:

```typescript
@Post('scheduler/trigger/:jobName')
async triggerJob(@Param('jobName') jobName: string) {
  switch (jobName) {
    case 'event-reminders':
      return this.schedulerService.processEventReminders();
    case 'daily-leaderboard':
      return this.schedulerService.updateDailyLeaderboards();
    // ...
  }
}
```

### Testing Local

```bash
# Asegúrate de tener datos de prueba
npm run prisma:seed

# Crear eventos y recordatorios de prueba
curl -X POST http://localhost:3001/api/events \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"title": "Test Event", ...}'

# Esperar a que el cron se ejecute
# O triggerar manualmente vía endpoint
```

---

## 📝 Logs

### Formato de Logs

```
[SchedulerService] Starting event reminders processing...
[EventRemindersService] Processing 15 pending reminders for campaign abc123
[EventRemindersService] Reminder rem_123 sent successfully
[SchedulerService] Campaign abc123: Processed 15 reminders
[SchedulerService] Event reminders processing completed
```

### Niveles de Log

- **LOG**: Ejecución normal
- **WARN**: Situaciones inusuales pero manejables
- **ERROR**: Errores que requieren atención

### Errores Comunes

```
[ERROR] Failed to process reminders for campaign abc123: Campaign not found
→ Solución: Verificar que la campaña existe y está activa

[ERROR] Failed to send reminder rem_123: Notification service unavailable
→ Solución: Verificar proveedores externos (SendGrid, Twilio, etc.)
```

---

## 🔮 Mejoras Futuras

### Corto Plazo
- [ ] Cachear leaderboards en Redis
- [ ] Métricas de Prometheus para monitoreo
- [ ] Dashboard de estado de jobs
- [ ] Retry automático con backoff exponencial

### Mediano Plazo
- [ ] Jobs personalizables por campaña
- [ ] Frecuencias configurables vía UI
- [ ] Notificaciones de fallas a admins
- [ ] Analytics de engagement de notificaciones

### Largo Plazo
- [ ] Machine Learning para optimizar horarios de envío
- [ ] A/B testing de mensajes
- [ ] Predicción de churn de usuarios
- [ ] Auto-scaling de jobs según carga

---

## 🛡️ Seguridad

### Consideraciones

1. **Rate Limiting**: Los jobs respetan límites de APIs externas
2. **Error Isolation**: Errores en una campaña no afectan otras
3. **Data Privacy**: Solo procesa datos de campañas activas
4. **Audit Trail**: Todas las acciones se registran en logs

### Permisos

Los cron jobs se ejecutan con permisos de sistema, sin necesidad de autenticación de usuario.

---

## 📞 Soporte

Para problemas con el scheduler:

1. Revisar logs: `docker logs armaredes-backend | grep SchedulerService`
2. Verificar estado de jobs: Ver métricas en `/health`
3. Contactar equipo de desarrollo

---

**Última actualización**: Diciembre 2025
**Mantenido por**: Equipo ArmaRedes
