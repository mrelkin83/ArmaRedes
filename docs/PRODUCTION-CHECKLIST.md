# Lista de Verificación para Producción - ArmaRedes

## ✅ Pre-Despliegue

### Configuración de Seguridad
- [ ] Generar JWT_SECRET único (mínimo 32 caracteres)
- [ ] Generar JWT_REFRESH_SECRET único
- [ ] Generar ENCRYPTION_KEY de 32 caracteres
- [ ] Configurar contraseña fuerte para PostgreSQL
- [ ] Configurar contraseña fuerte para Redis
- [ ] Cambiar todas las variables que contengan "CHANGE_THIS"

### Certificados SSL
- [ ] Obtener certificados SSL (Let's Encrypt o comercial)
- [ ] Colocar fullchain.pem en infrastructure/docker/nginx/ssl/
- [ ] Colocar privkey.pem en infrastructure/docker/nginx/ssl/
- [ ] Configurar renovación automática de certificados

### Servicios Externos
- [ ] Configurar cuenta de Contabo Object Storage
- [ ] Obtener credenciales de WhatsApp Business API
- [ ] Configurar cuenta de Twilio para SMS
- [ ] Obtener API Key de SendGrid
- [ ] Configurar proyecto de Firebase
- [ ] Obtener token de Mapbox
- [ ] Verificar acceso a API de datos de Colombia

### DNS y Dominios
- [ ] Configurar registros A para dominio principal
- [ ] Configurar subdominio app.armaredes.com
- [ ] Configurar subdominio api.armaredes.com
- [ ] Verificar propagación de DNS (usar dig o nslookup)

### Infraestructura
- [ ] Servidor con mínimo 4GB RAM disponible
- [ ] 50GB de almacenamiento libre
- [ ] Docker instalado (versión 20.10+)
- [ ] Docker Compose instalado (versión 2.0+)
- [ ] Firewall configurado (permitir puertos 80, 443)
- [ ] Configurar usuario no-root para Docker

## 🔨 Durante el Despliegue

### Preparación
- [ ] Clonar repositorio en servidor de producción
- [ ] Copiar .env.production con valores reales
- [ ] Ejecutar script de verificación: `./check-production-ready.sh`
- [ ] Revisar que no haya errores críticos

### Build y Despliegue
- [ ] Ejecutar `./deploy.sh` o seguir pasos manuales
- [ ] Verificar que todas las imágenes Docker se construyan correctamente
- [ ] Verificar que PostgreSQL inicie correctamente
- [ ] Verificar que Redis inicie correctamente
- [ ] Ejecutar migraciones de base de datos
- [ ] Verificar que backend inicie sin errores
- [ ] Verificar que frontend inicie sin errores
- [ ] Verificar que Nginx inicie correctamente

### Inicialización de Datos
- [ ] Ejecutar seeds de base de datos (si aplica)
- [ ] Crear usuario administrador inicial
- [ ] Crear campaña de prueba
- [ ] Verificar estructura de base de datos
- [ ] Probar creación de esquema de campaña

## 🧪 Post-Despliegue

### Verificaciones Funcionales
- [ ] Frontend accesible en https://app.armaredes.com
- [ ] Backend API responde en https://api.armaredes.com/api/v1/health
- [ ] Login de usuario funciona correctamente
- [ ] Redirección HTTP a HTTPS funciona
- [ ] Certificados SSL válidos y sin warnings

### Pruebas de Integración
- [ ] Envío de WhatsApp funciona
- [ ] Envío de SMS funciona
- [ ] Envío de Email funciona
- [ ] Push notifications funcionan
- [ ] Carga de archivos a Object Storage funciona
- [ ] Mapas de Mapbox cargan correctamente
- [ ] Integración con API de Colombia funciona

### Rendimiento
- [ ] Tiempo de carga de frontend < 3 segundos
- [ ] Tiempo de respuesta de API < 500ms
- [ ] Imágenes y assets cargan correctamente
- [ ] Caching de Nginx funciona
- [ ] Compresión gzip activa

### Seguridad
- [ ] Headers de seguridad presentes
- [ ] CORS configurado correctamente
- [ ] Rate limiting activo
- [ ] Tokens JWT funcionando
- [ ] Sesiones expiran correctamente
- [ ] No hay endpoints públicos sin autenticación

### Monitoreo
- [ ] Logs de backend siendo generados
- [ ] Logs de frontend siendo generados
- [ ] Logs de Nginx siendo generados
- [ ] Configurar alertas de errores
- [ ] Configurar monitoreo de recursos (CPU, RAM, Disco)

## 🔄 Configuración de Backups

### Base de Datos
- [ ] Script de backup automático configurado
- [ ] Cron job para backup diario activo
- [ ] Verificar que backups se generan correctamente
- [ ] Probar restauración de backup
- [ ] Configurar retención de backups (30 días)

### Archivos
- [ ] Backup de certificados SSL
- [ ] Backup de archivos de configuración
- [ ] Backup de volúmenes Docker
- [ ] Almacenamiento externo de backups configurado

## 📊 Monitoreo Continuo

### Diario
- [ ] Revisar logs de errores
- [ ] Verificar uso de recursos
- [ ] Verificar backups del día anterior

### Semanal
- [ ] Revisar métricas de rendimiento
- [ ] Verificar espacio en disco
- [ ] Revisar logs de seguridad
- [ ] Verificar certificados SSL (próxima renovación)

### Mensual
- [ ] Actualizar dependencias de seguridad
- [ ] Revisar y limpiar logs antiguos
- [ ] Revisar y limpiar backups antiguos
- [ ] Actualizar documentación si hubo cambios

## 🆘 Plan de Contingencia

### Rollback
- [ ] Procedimiento de rollback documentado
- [ ] Backups disponibles para rollback
- [ ] Tiempo estimado de rollback: < 30 minutos

### Contactos de Emergencia
- [ ] Lista de contactos técnicos actualizada
- [ ] Procedimientos de escalamiento definidos
- [ ] Accesos de emergencia configurados

## 📝 Documentación

### Actualizar
- [ ] README.md con información de producción
- [ ] DEPLOYMENT.md con pasos reales ejecutados
- [ ] Credenciales documentadas en gestor seguro (1Password, LastPass)
- [ ] Diagrama de arquitectura actualizado
- [ ] Documentación de API actualizada

## ✨ Optimizaciones Opcionales

### Rendimiento
- [ ] Configurar CDN para assets estáticos
- [ ] Implementar cache de Redis para sesiones
- [ ] Configurar índices adicionales en base de datos
- [ ] Implementar lazy loading en frontend

### Escalabilidad
- [ ] Configurar auto-scaling (si aplica)
- [ ] Configurar load balancer (si múltiples instancias)
- [ ] Implementar read replicas de PostgreSQL
- [ ] Configurar Redis Cluster

### Monitoreo Avanzado
- [ ] Integrar Sentry para tracking de errores
- [ ] Configurar Google Analytics
- [ ] Implementar APM (Application Performance Monitoring)
- [ ] Configurar alertas por Slack/Email

---

**Última actualización**: 2024-12-26
**Versión**: 1.0.0
**Estado**: ✅ Listo para producción
