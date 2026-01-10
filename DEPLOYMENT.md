# Guía de Despliegue a Producción - ArmaRedes

Esta guía detalla el proceso completo para desplegar ArmaRedes en un ambiente de producción.

## 📋 Requisitos Previos

### Infraestructura
- Servidor con Docker y Docker Compose instalados
- Mínimo 4GB RAM, 2 CPU cores
- 50GB de almacenamiento
- Dominio configurado (ej: armaredes.com)

### Servicios Externos Requeridos
1. **Contabo Object Storage** (almacenamiento de archivos)
2. **WhatsApp Business API** (mensajería)
3. **Twilio** (SMS)
4. **SendGrid** (email)
5. **Firebase** (push notifications)
6. **Mapbox** (mapas)

## 🔐 Paso 1: Configurar Variables de Entorno

### 1.1 Copiar archivo de ejemplo
```bash
cp .env.production .env.production.local
```

### 1.2 Configurar variables críticas

Editar `.env.production.local` y cambiar:

#### Base de Datos
```bash
DATABASE_URL="postgresql://armaredes_prod:STRONG_PASSWORD_HERE@postgres:5432/armaredes_prod?schema=public"
DB_PASSWORD="STRONG_PASSWORD_HERE"
```

#### Redis
```bash
REDIS_PASSWORD="STRONG_REDIS_PASSWORD_HERE"
```

#### JWT Secrets (Generar con: `openssl rand -base64 64`)
```bash
JWT_SECRET="YOUR_GENERATED_SECRET_HERE"
JWT_REFRESH_SECRET="YOUR_GENERATED_REFRESH_SECRET_HERE"
```

#### Encryption Key (Generar con: `openssl rand -hex 16`)
```bash
ENCRYPTION_KEY="YOUR_32_CHAR_ENCRYPTION_KEY"
```

#### WhatsApp Business
```bash
WHATSAPP_ENABLED="true"
WHATSAPP_ACCESS_TOKEN="YOUR_FACEBOOK_ACCESS_TOKEN"
WHATSAPP_PHONE_NUMBER_ID="YOUR_PHONE_NUMBER_ID"
```

#### Twilio
```bash
TWILIO_ACCOUNT_SID="YOUR_TWILIO_SID"
TWILIO_AUTH_TOKEN="YOUR_TWILIO_TOKEN"
TWILIO_PHONE_NUMBER="+1234567890"
```

#### SendGrid
```bash
SENDGRID_API_KEY="YOUR_SENDGRID_API_KEY"
SENDGRID_FROM_EMAIL="noreply@armaredes.com"
```

#### Firebase
```bash
FIREBASE_PROJECT_ID="your-project-id"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk@your-project.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
```

#### Contabo Object Storage
```bash
S3_ACCESS_KEY_ID="YOUR_CONTABO_ACCESS_KEY"
S3_SECRET_ACCESS_KEY="YOUR_CONTABO_SECRET_KEY"
S3_BUCKET_NAME="armaredes-prod"
```

#### Mapbox
```bash
MAPBOX_ACCESS_TOKEN="pk.YOUR_MAPBOX_TOKEN"
NEXT_PUBLIC_MAPBOX_TOKEN="pk.YOUR_MAPBOX_PUBLIC_TOKEN"
```

#### URLs de Producción
```bash
FRONTEND_URL="https://app.armaredes.com"
NEXT_PUBLIC_API_URL="https://api.armaredes.com/api/v1"
NEXT_PUBLIC_APP_URL="https://app.armaredes.com"
CORS_ORIGIN="https://app.armaredes.com"
```

## 🔒 Paso 2: Configurar SSL/TLS

### 2.1 Opción A: Let's Encrypt (Recomendado)

```bash
# Instalar Certbot
sudo apt-get update
sudo apt-get install certbot

# Generar certificados
sudo certbot certonly --standalone -d armaredes.com -d app.armaredes.com -d api.armaredes.com

# Copiar certificados a la carpeta de nginx
sudo cp /etc/letsencrypt/live/armaredes.com/fullchain.pem infrastructure/docker/nginx/ssl/
sudo cp /etc/letsencrypt/live/armaredes.com/privkey.pem infrastructure/docker/nginx/ssl/
```

### 2.2 Opción B: Certificado Propio

```bash
# Crear directorio para certificados
mkdir -p infrastructure/docker/nginx/ssl

# Copiar certificados
cp /path/to/fullchain.pem infrastructure/docker/nginx/ssl/
cp /path/to/privkey.pem infrastructure/docker/nginx/ssl/
```

## 🚀 Paso 3: Desplegar con Docker

### 3.1 Usando script de despliegue (Recomendado)

```bash
# Dar permisos de ejecución
chmod +x deploy.sh

# Ejecutar despliegue
./deploy.sh
```

### 3.2 Despliegue manual

```bash
# 1. Detener servicios de desarrollo
docker-compose down

# 2. Construir imágenes
docker build -t armaredes-backend:latest -f apps/backend/Dockerfile apps/backend
docker build -t armaredes-frontend:latest -f apps/web/Dockerfile apps/web

# 3. Iniciar PostgreSQL y Redis
cd infrastructure/docker
docker-compose -f docker-compose.prod.yml up -d postgres redis

# Esperar 10 segundos
sleep 10

# 4. Ejecutar migraciones
docker run --rm \
  --network armaredes-network \
  --env-file ../../.env.production.local \
  armaredes-backend:latest \
  sh -c "npx prisma migrate deploy"

# 5. Iniciar todos los servicios
docker-compose -f docker-compose.prod.yml up -d

# 6. Verificar estado
docker-compose -f docker-compose.prod.yml ps
```

## 📊 Paso 4: Inicializar Base de Datos

### 4.1 Crear campaña inicial

```bash
# Acceder al contenedor del backend
docker exec -it armaredes-backend sh

# Ejecutar seed de datos iniciales (si existe)
npx prisma db seed
```

### 4.2 Crear usuario administrador

Usando la API:
```bash
curl -X POST https://api.armaredes.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@armaredes.com",
    "password": "SecurePassword123!",
    "name": "Administrador",
    "phone": "+57300123456",
    "role": "ADMIN"
  }'
```

## 🔍 Paso 5: Verificación del Despliegue

### 5.1 Verificar servicios

```bash
# Estado de contenedores
docker-compose -f infrastructure/docker/docker-compose.prod.yml ps

# Logs en tiempo real
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs -f

# Logs específicos
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs backend
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs frontend
```

### 5.2 Health Checks

```bash
# Backend health check
curl https://api.armaredes.com/api/v1/health

# Frontend
curl https://app.armaredes.com
```

### 5.3 Verificar base de datos

```bash
# Conectar a PostgreSQL
docker exec -it armaredes-postgres psql -U armaredes_prod -d armaredes_prod

# Verificar tablas
\dt

# Verificar usuarios
SELECT id, email, role FROM users;
```

## 📝 Paso 6: Configuración de DNS

Configurar los siguientes registros DNS:

```
A     @                 123.456.789.0  (IP del servidor)
A     app               123.456.789.0
A     api               123.456.789.0
CNAME www               armaredes.com
```

## 🔄 Paso 7: Configurar Backups Automáticos

### 7.1 Backup de Base de Datos

Crear script `backup-db.sh`:

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/postgres"
mkdir -p $BACKUP_DIR

docker exec armaredes-postgres pg_dump -U armaredes_prod armaredes_prod | gzip > $BACKUP_DIR/backup_$DATE.sql.gz

# Mantener solo últimos 30 días
find $BACKUP_DIR -type f -mtime +30 -delete
```

### 7.2 Agregar a crontab

```bash
# Ejecutar backup diario a las 2 AM
0 2 * * * /path/to/backup-db.sh
```

## 📈 Paso 8: Monitoreo

### 8.1 Logs centralizados

```bash
# Ver todos los logs
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs -f

# Filtrar por servicio
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs -f backend
```

### 8.2 Métricas de recursos

```bash
# Uso de recursos
docker stats

# Específico por contenedor
docker stats armaredes-backend armaredes-frontend
```

## 🔧 Mantenimiento

### Actualizar aplicación

```bash
# 1. Hacer pull del código actualizado
git pull origin main

# 2. Re-construir imágenes
docker build -t armaredes-backend:latest -f apps/backend/Dockerfile apps/backend
docker build -t armaredes-frontend:latest -f apps/web/Dockerfile apps/web

# 3. Detener y actualizar servicios
cd infrastructure/docker
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d
```

### Ejecutar migraciones

```bash
docker exec armaredes-backend npx prisma migrate deploy
```

### Reiniciar servicios

```bash
# Todos los servicios
docker-compose -f infrastructure/docker/docker-compose.prod.yml restart

# Servicio específico
docker-compose -f infrastructure/docker/docker-compose.prod.yml restart backend
```

## 🛡️ Seguridad

### Lista de verificación de seguridad

- [ ] Variables de entorno con valores seguros
- [ ] Certificados SSL configurados
- [ ] Firewall configurado (solo puertos 80, 443)
- [ ] Backups automáticos configurados
- [ ] Contraseñas de base de datos fuertes
- [ ] JWT secrets únicos y aleatorios
- [ ] Rate limiting configurado en Nginx
- [ ] Headers de seguridad habilitados
- [ ] CORS configurado correctamente
- [ ] Logs siendo monitoreados

## 🆘 Troubleshooting

### Problema: Contenedor no inicia

```bash
# Ver logs del contenedor
docker logs armaredes-backend

# Verificar configuración
docker-compose -f infrastructure/docker/docker-compose.prod.yml config
```

### Problema: Error de conexión a base de datos

```bash
# Verificar que PostgreSQL esté corriendo
docker ps | grep postgres

# Verificar conexión
docker exec armaredes-backend psql -h postgres -U armaredes_prod -d armaredes_prod
```

### Problema: Error 502 Bad Gateway

```bash
# Verificar que backend esté corriendo
docker logs armaredes-backend

# Verificar configuración de Nginx
docker exec armaredes-nginx nginx -t

# Reiniciar Nginx
docker-compose -f infrastructure/docker/docker-compose.prod.yml restart nginx
```

## 📞 Soporte

Para problemas o consultas:
- Email: support@armaredes.com
- Documentación: https://docs.armaredes.com
- Issues: https://github.com/armaredes/issues
