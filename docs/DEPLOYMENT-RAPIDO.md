# 🚀 Deployment Rápido - ArmaRedes

**Guía práctica para desplegar ArmaRedes en producción**

**Tiempo estimado**: 2-3 horas
**Nivel**: Intermedio

---

## 📋 Opciones de Deployment

### Opción 1: VPS Económico (Recomendado para empezar)
- **Proveedor**: DigitalOcean, Linode, Contabo
- **Costo**: $6-12/mes
- **Para**: 100-500 usuarios
- **Características**: 2GB RAM, 1 CPU, 50GB SSD

### Opción 2: Cloud Profesional
- **Proveedor**: AWS, Google Cloud, Azure
- **Costo**: $20-50/mes
- **Para**: 500-5,000 usuarios
- **Características**: Auto-scaling, load balancing

### Opción 3: Serverless (Avanzado)
- **Proveedor**: Vercel (frontend) + Railway/Render (backend)
- **Costo**: $0-20/mes (plan free disponible)
- **Para**: Startups, MVP

---

## 🎯 Opción 1 Detallada: VPS con Docker

Esta es la opción más económica y sencilla.

### Paso 1: Preparar el Servidor (15 min)

#### 1.1 Comprar VPS
**Proveedores recomendados**:
- **DigitalOcean**: $6/mes - https://digitalocean.com
- **Contabo**: €3.99/mes - https://contabo.com
- **Linode**: $5/mes - https://linode.com

**Especificaciones mínimas**:
```
- 2GB RAM
- 1 vCPU
- 50GB SSD
- Ubuntu 22.04 LTS
```

#### 1.2 Conectar al servidor
```bash
ssh root@YOUR_SERVER_IP
```

#### 1.3 Actualizar sistema
```bash
apt update && apt upgrade -y
```

#### 1.4 Instalar Docker
```bash
# Instalar Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Instalar Docker Compose
apt install docker-compose -y

# Verificar instalación
docker --version
docker-compose --version
```

#### 1.5 Crear usuario (seguridad)
```bash
# Crear usuario
adduser armaredes
usermod -aG sudo armaredes
usermod -aG docker armaredes

# Cambiar a usuario
su - armaredes
```

---

### Paso 2: Configurar Dominio (10 min)

#### 2.1 Comprar dominio
- **Namecheap**: $8-12/año
- **GoDaddy**: $10-15/año
- **Cloudflare**: $8-10/año

Ejemplo: `armaredes.com`

#### 2.2 Configurar DNS
En tu proveedor de dominio, crea estos registros:

```
Tipo  | Nombre | Valor           | TTL
------|--------|-----------------|-----
A     | @      | YOUR_SERVER_IP  | 3600
A     | api    | YOUR_SERVER_IP  | 3600
A     | www    | YOUR_SERVER_IP  | 3600
CNAME | app    | @               | 3600
```

**Resultado**:
- `armaredes.com` → Frontend
- `api.armaredes.com` → Backend API
- `www.armaredes.com` → Frontend

---

### Paso 3: Clonar Proyecto (5 min)

```bash
# Instalar Git
sudo apt install git -y

# Clonar repositorio
cd ~
git clone https://github.com/tu-usuario/ArmaRedes.git
cd ArmaRedes
```

---

### Paso 4: Configurar Variables de Entorno (20 min)

#### 4.1 Copiar archivo de producción
```bash
cp .env.production .env
```

#### 4.2 Generar secretos
```bash
# JWT Secret
openssl rand -base64 64

# JWT Refresh Secret
openssl rand -base64 64

# Encryption Key (debe ser 32 caracteres)
openssl rand -hex 16

# Database Password
openssl rand -base64 32
```

#### 4.3 Editar .env
```bash
nano .env
```

**Configuración mínima**:
```env
# ====================
# BÁSICO (OBLIGATORIO)
# ====================

# Base de datos
DATABASE_URL="postgresql://armaredes:TU_PASSWORD_DB@postgres:5432/armaredes?schema=public"

# JWT
JWT_SECRET="TU_SECRET_GENERADO_64_CHARS"
JWT_REFRESH_SECRET="TU_REFRESH_SECRET_GENERADO_64_CHARS"

# Encryption
ENCRYPTION_KEY="TU_ENCRYPTION_KEY_32_CHARS"

# URLs
FRONTEND_URL="https://armaredes.com"
NEXT_PUBLIC_API_URL="https://api.armaredes.com/api/v1"
BACKEND_URL="https://api.armaredes.com"
CORS_ORIGIN="https://armaredes.com"

# Redis
REDIS_PASSWORD="TU_REDIS_PASSWORD"

# ====================
# SERVICIOS EXTERNOS
# ====================

# SendGrid (Email)
EMAIL_ENABLED="true"
SENDGRID_API_KEY="SG.tu_key_aqui"
SENDGRID_FROM_EMAIL="noreply@armaredes.com"

# Mapbox (Mapas)
MAPBOX_ACCESS_TOKEN="pk.tu_token_aqui"
NEXT_PUBLIC_MAPBOX_TOKEN="pk.tu_token_aqui"

# Firebase (Push Notifications)
PUSH_ENABLED="true"
FIREBASE_PROJECT_ID="tu-project-id"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk@tu-project.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nTU_PRIVATE_KEY_AQUI\n-----END PRIVATE KEY-----"

# ====================
# OPCIONALES
# ====================

# WhatsApp Business
WHATSAPP_ENABLED="false"
WHATSAPP_ACCESS_TOKEN=""
WHATSAPP_PHONE_NUMBER_ID=""

# Twilio SMS
SMS_ENABLED="false"
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_PHONE_NUMBER=""

# S3/Contabo Storage
S3_ACCESS_KEY_ID=""
S3_SECRET_ACCESS_KEY=""
S3_BUCKET_NAME="armaredes-prod"
```

**Guardar**: `Ctrl+X`, luego `Y`, luego `Enter`

---

### Paso 5: Instalar SSL (HTTPS) (10 min)

#### 5.1 Instalar Certbot
```bash
sudo apt install certbot python3-certbot-nginx -y
```

#### 5.2 Obtener certificados
```bash
# Para el frontend
sudo certbot certonly --standalone -d armaredes.com -d www.armaredes.com

# Para el API
sudo certbot certonly --standalone -d api.armaredes.com
```

Responde las preguntas:
- Email: tu-email@example.com
- Aceptar términos: Y
- Compartir email: N (opcional)

**Certificados guardados en**:
```
/etc/letsencrypt/live/armaredes.com/
/etc/letsencrypt/live/api.armaredes.com/
```

---

### Paso 6: Configurar Nginx (15 min)

#### 6.1 Crear configuración
```bash
sudo nano /etc/nginx/sites-available/armaredes
```

**Contenido**:
```nginx
# Backend API
server {
    listen 80;
    server_name api.armaredes.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.armaredes.com;

    ssl_certificate /etc/letsencrypt/live/api.armaredes.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.armaredes.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Frontend
server {
    listen 80;
    server_name armaredes.com www.armaredes.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name armaredes.com www.armaredes.com;

    ssl_certificate /etc/letsencrypt/live/armaredes.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/armaredes.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

#### 6.2 Activar configuración
```bash
sudo ln -s /etc/nginx/sites-available/armaredes /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

### Paso 7: Construir y Ejecutar (20 min)

#### 7.1 Instalar dependencias
```bash
cd ~/ArmaRedes

# Backend
cd apps/backend
npm install
npm run build

# Frontend
cd ../web
npm install
npm run build

cd ../..
```

#### 7.2 Ejecutar migraciones
```bash
cd apps/backend
npx prisma generate
npx prisma db push
npx prisma db seed
cd ../..
```

#### 7.3 Crear archivo de servicio (systemd)

**Backend**:
```bash
sudo nano /etc/systemd/system/armaredes-backend.service
```

```ini
[Unit]
Description=ArmaRedes Backend
After=network.target

[Service]
Type=simple
User=armaredes
WorkingDirectory=/home/armaredes/ArmaRedes/apps/backend
ExecStart=/usr/bin/npm start
Restart=on-failure
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

**Frontend**:
```bash
sudo nano /etc/systemd/system/armaredes-frontend.service
```

```ini
[Unit]
Description=ArmaRedes Frontend
After=network.target

[Service]
Type=simple
User=armaredes
WorkingDirectory=/home/armaredes/ArmaRedes/apps/web
ExecStart=/usr/bin/npm start
Restart=on-failure
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

#### 7.4 Iniciar servicios
```bash
# Recargar systemd
sudo systemctl daemon-reload

# Iniciar servicios
sudo systemctl start armaredes-backend
sudo systemctl start armaredes-frontend

# Habilitar inicio automático
sudo systemctl enable armaredes-backend
sudo systemctl enable armaredes-frontend

# Verificar estado
sudo systemctl status armaredes-backend
sudo systemctl status armaredes-frontend
```

---

### Paso 8: Verificar Deployment (5 min)

#### 8.1 Verificar servicios
```bash
# Backend
curl https://api.armaredes.com/api/v1/health

# Frontend
curl https://armaredes.com
```

#### 8.2 Ver logs
```bash
# Backend
sudo journalctl -u armaredes-backend -f

# Frontend
sudo journalctl -u armaredes-frontend -f
```

#### 8.3 Probar en navegador
1. Abrir: https://armaredes.com
2. Login: superadmin@armaredes.com / SuperAdmin123!
3. ✅ Si funciona: ¡Deployment exitoso!

---

## 🔄 Actualizar la Aplicación

### Actualización rápida
```bash
cd ~/ArmaRedes
git pull
cd apps/backend && npm install && npm run build
cd ../web && npm install && npm run build
sudo systemctl restart armaredes-backend
sudo systemctl restart armaredes-frontend
```

### Con migraciones de BD
```bash
cd ~/ArmaRedes
git pull
cd apps/backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
cd ../web
npm install
npm run build
cd ../..
sudo systemctl restart armaredes-backend
sudo systemctl restart armaredes-frontend
```

---

## 📊 Monitoreo

### Ver logs en tiempo real
```bash
# Backend
sudo journalctl -u armaredes-backend -f --lines=100

# Frontend
sudo journalctl -u armaredes-frontend -f --lines=100

# Nginx
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### Ver uso de recursos
```bash
# CPU y RAM
htop

# Disco
df -h

# Procesos de Node
ps aux | grep node
```

---

## 🔒 Seguridad

### Configurar Firewall
```bash
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
sudo ufw status
```

### Renovar certificados SSL
```bash
# Automático (cada 3 meses)
sudo certbot renew --dry-run

# Manual
sudo certbot renew
sudo systemctl reload nginx
```

### Backups automáticos
```bash
# Crear script de backup
sudo nano /home/armaredes/backup.sh
```

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/home/armaredes/backups"
mkdir -p $BACKUP_DIR

# Backup de base de datos
docker exec postgres pg_dump -U armaredes armaredes > $BACKUP_DIR/db_$DATE.sql

# Backup de archivos
tar -czf $BACKUP_DIR/files_$DATE.tar.gz /home/armaredes/ArmaRedes/uploads

# Eliminar backups antiguos (>7 días)
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
```

```bash
chmod +x /home/armaredes/backup.sh

# Configurar cron (diario a las 2 AM)
crontab -e
# Agregar:
0 2 * * * /home/armaredes/backup.sh
```

---

## 🆘 Troubleshooting

### Backend no inicia
```bash
# Ver logs
sudo journalctl -u armaredes-backend -n 100

# Verificar puerto
sudo netstat -tulpn | grep 3001

# Reiniciar
sudo systemctl restart armaredes-backend
```

### Frontend no carga
```bash
# Ver logs
sudo journalctl -u armaredes-frontend -n 100

# Verificar puerto
sudo netstat -tulpn | grep 3000

# Reiniciar
sudo systemctl restart armaredes-frontend
```

### Error de base de datos
```bash
# Verificar conexión
cd ~/ArmaRedes/apps/backend
npx prisma db push

# Ver logs de PostgreSQL
docker logs postgres
```

### SSL no funciona
```bash
# Verificar certificados
sudo certbot certificates

# Renovar
sudo certbot renew --force-renewal
sudo systemctl reload nginx
```

---

## 💰 Costos Mensuales Estimados

### Configuración Mínima (Demo/Beta)
- VPS: $6/mes (DigitalOcean)
- Dominio: $1/mes ($12/año)
- SendGrid: $0 (gratis hasta 100 emails/día)
- Mapbox: $0 (gratis hasta 50K cargas/mes)
- Firebase: $0 (gratis)
**Total: ~$7/mes**

### Configuración Profesional
- VPS: $12/mes (2GB RAM)
- Dominio: $1/mes
- SendGrid: $19.95/mes (Essentials)
- Mapbox: $0-5/mes
- Firebase: $0
- WhatsApp: $20-50/mes
- Backups: $5/mes
**Total: ~$58-87/mes**

### Configuración Enterprise
- Cloud (AWS/GCP): $50-100/mes
- Dominio: $1/mes
- SendGrid Pro: $89.95/mes
- Mapbox: $10-20/mes
- Firebase: $10-20/mes
- WhatsApp: $100-200/mes
- CDN: $10-20/mes
- Backups: $20/mes
**Total: ~$291-461/mes**

---

## ✅ Checklist de Deployment

- [ ] Servidor VPS configurado
- [ ] Docker y Docker Compose instalados
- [ ] Dominio comprado y DNS configurado
- [ ] Variables de entorno configuradas
- [ ] SSL/HTTPS configurado
- [ ] Nginx configurado
- [ ] Base de datos migrada
- [ ] Servicios iniciados (backend + frontend)
- [ ] Pruebas de funcionalidad realizadas
- [ ] Monitoreo configurado
- [ ] Backups automáticos configurados
- [ ] Firewall configurado
- [ ] Documentación actualizada

---

## 📞 Soporte

**Ing. Elkin Liñan**
- 📧 Email: mr.elkin@hotmail.com
- 📱 WhatsApp: +57 312 413 2002
- 🌐 Web: www.kgbsystem.com

---

**Desarrollado con ❤️ por el equipo ArmaRedes**
**Versión**: 2.0.0
**Última actualización**: Enero 2026
