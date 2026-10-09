# ArmaRedes - Configuración de Producción

## 🚀 Estado del Proyecto

**Versión**: 1.0.0
**Estado**: ✅ LISTO PARA PRODUCCIÓN
**Fecha de preparación**: 26 de Diciembre, 2024

---

## 📁 Archivos de Configuración Creados

### 1. Variables de Entorno
- **`.env.production`**: Plantilla de variables de entorno para producción
  - Contiene todos los valores necesarios
  - Requiere reemplazar valores marcados con "CHANGE_THIS" o "YOUR_"

### 2. Scripts de Despliegue
- **`deploy.sh`**: Script automatizado de despliegue
  - Construye imágenes Docker
  - Ejecuta migraciones
  - Inicia todos los servicios

- **`check-production-ready.sh`**: Script de verificación pre-despliegue
  - Verifica configuración
  - Valida dependencias
  - Comprueba certificados SSL

### 3. Documentación
- **`DEPLOYMENT.md`**: Guía completa de despliegue paso a paso
- **`PRODUCTION-CHECKLIST.md`**: Lista de verificación exhaustiva
- **`PRODUCTION-README.md`**: Este archivo

---

## 🏗️ Arquitectura de Producción

```
┌─────────────────────────────────────────────────────────────┐
│                         Internet                             │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
            ┌────────────────┐
            │  Nginx Proxy   │  (Puerto 80/443)
            │  + SSL/TLS     │
            └───┬────────┬───┘
                │        │
        ┌───────┘        └───────┐
        ▼                        ▼
┌──────────────┐        ┌──────────────┐
│   Frontend   │        │   Backend    │
│  (Next.js)   │◄──────►│   (NestJS)   │
│  Port 3000   │        │  Port 3000   │
└──────────────┘        └──────┬───────┘
                               │
                    ┌──────────┼──────────┐
                    ▼          ▼          ▼
            ┌──────────┐ ┌─────────┐ ┌──────────┐
            │PostgreSQL│ │  Redis  │ │ Object   │
            │          │ │         │ │ Storage  │
            └──────────┘ └─────────┘ └──────────┘
```

---

## 📦 Servicios Docker

### Contenedores en Producción

| Servicio | Puerto Interno | Puerto Expuesto | Descripción |
|----------|---------------|-----------------|-------------|
| `nginx` | 80, 443 | 80, 443 | Reverse proxy y SSL |
| `frontend` | 3000 | - | Aplicación Next.js |
| `backend` | 3000 | - | API NestJS |
| `postgres` | 5432 | - | Base de datos |
| `redis` | 6379 | - | Cache y sesiones |

**Nota**: Solo Nginx expone puertos públicamente. El resto está en red interna.

---

## 🔐 Configuración de Seguridad

### Variables Críticas a Configurar

#### 1. Secrets de Autenticación
```bash
# Generar con: openssl rand -base64 64
JWT_SECRET="[GENERAR_SECRETO_ÚNICO]"
JWT_REFRESH_SECRET="[GENERAR_SECRETO_ÚNICO]"

# Generar con: openssl rand -hex 16
ENCRYPTION_KEY="[GENERAR_CLAVE_32_CHARS]"
```

#### 2. Contraseñas de Base de Datos
```bash
DB_PASSWORD="[CONTRASEÑA_FUERTE_ÚNICA]"
REDIS_PASSWORD="[CONTRASEÑA_FUERTE_ÚNICA]"
```

#### 3. APIs Externas
```bash
# WhatsApp Business
WHATSAPP_ACCESS_TOKEN="[TOKEN_DE_FACEBOOK]"
WHATSAPP_PHONE_NUMBER_ID="[ID_DE_NÚMERO]"

# Twilio SMS
TWILIO_ACCOUNT_SID="[SID_DE_CUENTA]"
TWILIO_AUTH_TOKEN="[TOKEN_AUTH]"

# SendGrid Email
SENDGRID_API_KEY="[API_KEY_DE_SENDGRID]"

# Firebase Push
FIREBASE_PROJECT_ID="[PROJECT_ID]"
FIREBASE_PRIVATE_KEY="[PRIVATE_KEY_COMPLETA]"

# Mapbox
MAPBOX_ACCESS_TOKEN="[TOKEN_DE_MAPBOX]"

# Contabo Storage
S3_ACCESS_KEY_ID="[ACCESS_KEY]"
S3_SECRET_ACCESS_KEY="[SECRET_KEY]"
```

---

## 🚀 Proceso de Despliegue Rápido

### Opción 1: Despliegue Automatizado (Recomendado)

```bash
# 1. Clonar repositorio
git clone https://github.com/tu-org/armaredes.git
cd armaredes

# 2. Configurar variables de entorno
cp .env.production .env.production.local
nano .env.production.local  # Editar con valores reales

# 3. Verificar preparación
chmod +x check-production-ready.sh
./check-production-ready.sh

# 4. Desplegar
chmod +x deploy.sh
./deploy.sh
```

### Opción 2: Despliegue Manual

Ver documentación completa en `DEPLOYMENT.md`

---

## 📊 Verificación Post-Despliegue

### Health Checks

```bash
# Backend
curl https://api.armaredes.com/api/v1/health

# Frontend
curl https://app.armaredes.com

# SSL
openssl s_client -connect app.armaredes.com:443 -servername app.armaredes.com
```

### Logs

```bash
# Ver todos los logs
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs -f

# Logs específicos
docker logs armaredes-backend -f
docker logs armaredes-frontend -f
docker logs armaredes-nginx -f
```

### Estado de Servicios

```bash
# Ver contenedores
docker-compose -f infrastructure/docker/docker-compose.prod.yml ps

# Recursos
docker stats
```

---

## 🔄 Mantenimiento

### Actualizaciones

```bash
# 1. Hacer backup
./backup-db.sh

# 2. Pull de cambios
git pull origin main

# 3. Reconstruir imágenes
docker build -t armaredes-backend:latest -f apps/backend/Dockerfile apps/backend
docker build -t armaredes-frontend:latest -f apps/web/Dockerfile apps/web

# 4. Actualizar servicios
cd infrastructure/docker
docker-compose -f docker-compose.prod.yml up -d --force-recreate
```

### Backups Automáticos

```bash
# Crear script de backup
cat > /usr/local/bin/backup-armaredes.sh << 'EOF'
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/armaredes"
mkdir -p $BACKUP_DIR

# Backup PostgreSQL
docker exec armaredes-postgres pg_dump -U armaredes_prod armaredes_prod | \
  gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Mantener últimos 30 días
find $BACKUP_DIR -type f -mtime +30 -delete
EOF

chmod +x /usr/local/bin/backup-armaredes.sh

# Agregar a crontab (backup diario a las 2 AM)
(crontab -l 2>/dev/null; echo "0 2 * * * /usr/local/bin/backup-armaredes.sh") | crontab -
```

---

## 🔧 Troubleshooting Común

### Problema: Error de Conexión a Base de Datos

```bash
# Verificar que PostgreSQL está corriendo
docker ps | grep postgres

# Ver logs de PostgreSQL
docker logs armaredes-postgres

# Conectar manualmente
docker exec -it armaredes-postgres psql -U armaredes_prod -d armaredes_prod
```

### Problema: Frontend no carga

```bash
# Ver logs del frontend
docker logs armaredes-frontend -f

# Verificar que el contenedor está corriendo
docker ps | grep frontend

# Reiniciar frontend
docker-compose -f infrastructure/docker/docker-compose.prod.yml restart frontend
```

### Problema: Error 502 Bad Gateway

```bash
# Verificar logs de Nginx
docker logs armaredes-nginx

# Verificar configuración
docker exec armaredes-nginx nginx -t

# Reiniciar Nginx
docker-compose -f infrastructure/docker/docker-compose.prod.yml restart nginx
```

---

## 📈 Monitoreo

### Métricas Clave

- **Disponibilidad**: > 99.9%
- **Tiempo de respuesta API**: < 500ms
- **Tiempo de carga frontend**: < 3s
- **Uso de CPU**: < 70%
- **Uso de RAM**: < 80%
- **Uso de Disco**: < 85%

### Configurar Alertas

Se recomienda integrar:
- Sentry para tracking de errores
- Grafana para visualización de métricas
- Prometheus para recolección de métricas
- Alertmanager para notificaciones

---

## 📞 Soporte

### Contactos
- **Email técnico**: support@armaredes.com
- **Documentación**: https://docs.armaredes.com
- **Issues**: https://github.com/armaredes/issues

### Escalamiento

1. **Nivel 1**: Consultar documentación
2. **Nivel 2**: Revisar logs y troubleshooting
3. **Nivel 3**: Abrir issue en GitHub
4. **Nivel 4**: Contactar soporte técnico

---

## 📝 Notas Importantes

### Antes del Primer Despliegue

1. ✅ Verificar que todas las variables de entorno están configuradas
2. ✅ Obtener certificados SSL válidos
3. ✅ Configurar DNS correctamente
4. ✅ Configurar servicios externos (WhatsApp, Twilio, etc.)
5. ✅ Realizar backup antes de migraciones
6. ✅ Probar en ambiente de staging primero (recomendado)

### Seguridad

- ⚠️ NUNCA commitear .env.production con valores reales
- ⚠️ Rotar secrets periódicamente (cada 90 días)
- ⚠️ Mantener certificados SSL actualizados
- ⚠️ Revisar logs de seguridad regularmente
- ⚠️ Mantener dependencias actualizadas

### Performance

- 🚀 Configurar CDN para assets estáticos
- 🚀 Implementar cache de Redis
- 🚀 Optimizar queries de base de datos
- 🚀 Monitorear uso de recursos

---

**Última actualización**: 26 de Diciembre, 2024
**Versión de documentación**: 1.0.0
**Estado**: ✅ Listo para producción
