# 🚀 INICIAR DEPLOYMENT AHORA - Guía Paso a Paso

**VPS**: 12GB RAM, 6 vCPU, 100GB NVMe
**Tiempo total**: 45-60 minutos
**Dificultad**: Fácil (copy/paste)

---

## ✅ PRE-REQUISITOS (Verifica que tengas esto)

### 1. Información del VPS
- [ ] **IP del servidor**: ___________________
- [ ] **Usuario SSH**: root (o el que te dieron)
- [ ] **Password SSH**: ___________________
- [ ] **Puerto SSH**: 22 (normalmente)

### 2. Dominio
- [ ] **Dominio comprado**: ___________________
- [ ] **DNS configurado**: A record apuntando a IP del VPS

**Configuración DNS necesaria**:
```
Tipo  | Nombre | Valor (Tu IP)    | TTL
------|--------|------------------|-----
A     | @      | 123.456.789.123  | 3600
A     | www    | 123.456.789.123  | 3600
A     | api    | 123.456.789.123  | 3600
```

### 3. Repositorio Git
- [ ] **Repositorio subido a GitHub/GitLab**: ___________________
- [ ] **URL del repo**: https://github.com/tu-usuario/ArmaRedes.git

---

## 🎯 PASO 1: SUBIR CÓDIGO A GITHUB (Si no lo has hecho)

### En tu computadora Windows (donde estás ahora):

```bash
cd C:\ArmaRedes

# Inicializar git (si no está inicializado)
git init

# Agregar todos los archivos
git add .

# Crear commit
git commit -m "Initial commit - ArmaRedes production ready"

# Agregar remote (crea el repo en GitHub primero)
git remote add origin https://github.com/TU-USUARIO/ArmaRedes.git

# Subir código
git push -u origin main
```

**Si ya tienes el repo, solo actualiza**:
```bash
cd C:\ArmaRedes
git add .
git commit -m "Update deployment scripts"
git push
```

---

## 🔐 PASO 2: CONECTAR AL VPS

### Desde Windows (usando PowerShell o CMD):

```powershell
# Reemplaza con tu IP real
ssh root@TU_IP_DEL_VPS

# Ejemplo:
# ssh root@123.456.789.123

# Te pedirá la contraseña, ingrésala
```

**Si estás en Windows y prefieres PuTTY**:
1. Abre PuTTY
2. Host Name: TU_IP_DEL_VPS
3. Port: 22
4. Click "Open"
5. Login as: root
6. Password: tu_password

---

## 🚀 PASO 3: EJECUTAR DEPLOYMENT AUTOMÁTICO

### Una vez conectado al VPS, ejecuta estos comandos:

```bash
# 1. Actualizar sistema
apt update && apt upgrade -y

# 2. Instalar git (si no está)
apt install -y git

# 3. Clonar repositorio
cd ~
git clone https://github.com/TU-USUARIO/ArmaRedes.git
cd ArmaRedes

# 4. Dar permisos al script
chmod +x deploy-server-optimized.sh

# 5. Ejecutar deployment
./deploy-server-optimized.sh
```

---

## 📝 PASO 4: RESPONDER PREGUNTAS DEL SCRIPT

El script te hará estas preguntas:

### Pregunta 1: Dominio
```
? Ingresa tu dominio principal (ej: armaredes.com):
```
**Respuesta**: `tudominio.com` (sin https://, sin www)

**Ejemplo**: `armaredes.com`

### Pregunta 2: URL del Repositorio (si pide)
```
? URL del repositorio Git:
```
**Respuesta**: `https://github.com/TU-USUARIO/ArmaRedes.git`

### Pregunta 3: Editar .env
```
¿Deseas editar .env ahora? (s/n):
```
**Respuesta**: `n` (por ahora, lo editaremos después)

---

## ⏳ PASO 5: ESPERAR (30-45 minutos)

El script hará automáticamente:

```
✓ Instalando Node.js 20...
✓ Instalando Git...
✓ Instalando Nginx...
✓ Instalando Certbot (SSL)...
✓ Instalando PM2...
✓ Instalando PostgreSQL 15...
✓ Configurando PostgreSQL (12GB RAM optimizado)...
✓ Instalando Redis...
✓ Configurando Redis (512MB cache)...
✓ Construyendo backend...
✓ Construyendo frontend...
✓ Obteniendo certificados SSL...
✓ Configurando Nginx...
✓ Iniciando servicios (4 workers backend, 2 frontend)...
✓ Configurando firewall...
✓ Cargando datos iniciales...

✅ DEPLOYMENT COMPLETADO
```

---

## 🎉 PASO 6: VERIFICAR QUE FUNCIONA

### 6.1 Verificar servicios en el servidor:

```bash
# Ver estado de servicios
pm2 status

# Deberías ver algo como:
# ┌─────┬──────────────────────┬─────────┬─────────┐
# │ id  │ name                 │ status  │ cpu     │
# ├─────┼──────────────────────┼─────────┼─────────┤
# │ 0   │ armaredes-backend    │ online  │ 5%      │
# │ 1   │ armaredes-frontend   │ online  │ 3%      │
# └─────┴──────────────────────┴─────────┴─────────┘
```

### 6.2 Verificar desde tu navegador:

1. **Frontend**: https://tudominio.com
   - Debería cargar la página de login

2. **Backend API**: https://api.tudominio.com/api/v1/health
   - Debería responder: `{"status":"ok"}`

3. **API Docs**: https://api.tudominio.com/api/docs
   - Debería cargar Swagger UI

### 6.3 Hacer login:

```
URL: https://tudominio.com
Email: superadmin@armaredes.com
Password: SuperAdmin123!
```

**Si logras entrar**: ✅ ¡DEPLOYMENT EXITOSO!

---

## 🔧 PASO 7: CONFIGURAR SERVICIOS EXTERNOS (Opcional)

### 7.1 Editar variables de entorno:

```bash
# En el servidor
cd ~/ArmaRedes
nano .env
```

### 7.2 Configurar SendGrid (Emails):

```env
EMAIL_ENABLED="true"
SENDGRID_API_KEY="SG.xxxxxxxxxxxxxxxxxxxx"
SENDGRID_FROM_EMAIL="noreply@tudominio.com"
```

**Obtener API Key**:
1. Crear cuenta en https://sendgrid.com (gratis hasta 100 emails/día)
2. Settings → API Keys → Create API Key
3. Copiar la key

### 7.3 Configurar Mapbox (Mapas):

```env
MAPBOX_ACCESS_TOKEN="pk.xxxxxxxxxxxxxxxxxx"
NEXT_PUBLIC_MAPBOX_TOKEN="pk.xxxxxxxxxxxxxxxxxx"
```

**Obtener Token**:
1. Crear cuenta en https://mapbox.com (gratis hasta 50k cargas/mes)
2. Account → Tokens → Create Token
3. Copiar el token

### 7.4 Configurar Firebase (Notificaciones Push):

```env
PUSH_ENABLED="true"
FIREBASE_PROJECT_ID="tu-project-id"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk@tu-project.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nXXXXX\n-----END PRIVATE KEY-----"
```

**Obtener credenciales**:
1. Ir a https://console.firebase.google.com
2. Crear proyecto
3. Project Settings → Service Accounts → Generate New Private Key
4. Copiar datos del JSON

### 7.5 Guardar y reiniciar:

```bash
# Guardar: Ctrl+X, luego Y, luego Enter

# Reiniciar servicios para aplicar cambios
pm2 restart all

# Verificar que estén online
pm2 status
```

---

## 📊 PASO 8: CONFIGURAR BACKUPS AUTOMÁTICOS

### 8.1 Crear script de backup:

```bash
nano ~/backup-armaredes.sh
```

### 8.2 Contenido del script:

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/root/backups"
mkdir -p $BACKUP_DIR

# Backup de base de datos
sudo -u postgres pg_dump armaredes > $BACKUP_DIR/db_$DATE.sql

# Backup de archivos .env
cp ~/ArmaRedes/.env $BACKUP_DIR/env_$DATE.backup

# Comprimir todo
tar -czf $BACKUP_DIR/armaredes_full_$DATE.tar.gz \
    $BACKUP_DIR/db_$DATE.sql \
    $BACKUP_DIR/env_$DATE.backup

# Limpiar archivos temporales
rm $BACKUP_DIR/db_$DATE.sql
rm $BACKUP_DIR/env_$DATE.backup

# Eliminar backups antiguos (>7 días)
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete

echo "✅ Backup completado: armaredes_full_$DATE.tar.gz"
```

### 8.3 Dar permisos:

```bash
chmod +x ~/backup-armaredes.sh
```

### 8.4 Configurar cron (backup diario a las 2 AM):

```bash
crontab -e

# Agregar esta línea al final:
0 2 * * * /root/backup-armaredes.sh >> /var/log/armaredes-backup.log 2>&1
```

### 8.5 Probar backup:

```bash
~/backup-armaredes.sh

# Verificar que se creó
ls -lh ~/backups/
```

---

## 🔍 PASO 9: MONITOREO

### 9.1 Monitoreo en tiempo real:

```bash
# Ver estado de servicios
pm2 status

# Monitoreo de CPU/RAM
pm2 monit

# Logs en vivo
pm2 logs

# Solo backend
pm2 logs armaredes-backend

# Solo frontend
pm2 logs armaredes-frontend
```

### 9.2 Instalar PM2 Log Rotate:

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 100M
pm2 set pm2-logrotate:retain 7
```

### 9.3 Ver uso de recursos:

```bash
# CPU y RAM
htop

# Disco
df -h

# Procesos Node.js
ps aux | grep node
```

---

## 🆘 TROUBLESHOOTING

### Problema 1: Backend no inicia

```bash
# Ver logs
pm2 logs armaredes-backend --lines 100

# Reiniciar
pm2 restart armaredes-backend

# Si sigue fallando, verificar base de datos
cd ~/ArmaRedes/apps/backend
npx prisma db push
npm run prisma:seed
```

### Problema 2: Frontend no carga

```bash
# Ver logs
pm2 logs armaredes-frontend --lines 100

# Verificar que esté compilado
cd ~/ArmaRedes/apps/web
npm run build

# Reiniciar
pm2 restart armaredes-frontend
```

### Problema 3: SSL no funciona

```bash
# Verificar certificados
sudo certbot certificates

# Renovar manualmente
sudo certbot renew --force-renewal

# Reiniciar Nginx
sudo systemctl restart nginx
```

### Problema 4: Base de datos no conecta

```bash
# Verificar PostgreSQL
sudo systemctl status postgresql

# Reiniciar PostgreSQL
sudo systemctl restart postgresql

# Verificar conexión
cd ~/ArmaRedes/apps/backend
npx prisma db push
```

### Problema 5: Puerto 3001 o 3000 ya en uso

```bash
# Ver qué está usando el puerto
netstat -tulpn | grep 3001
netstat -tulpn | grep 3000

# Matar proceso
kill -9 PID_DEL_PROCESO

# O reiniciar todo PM2
pm2 delete all
cd ~/ArmaRedes
./deploy-server-optimized.sh  # Solo el paso 10 (servicios)
```

---

## 📝 CHECKLIST FINAL

### Pre-Deployment
- [ ] VPS configurado y accesible vía SSH
- [ ] Dominio comprado y DNS configurado
- [ ] Código subido a GitHub/GitLab
- [ ] Datos de acceso anotados

### Durante Deployment
- [ ] Script ejecutado sin errores
- [ ] Servicios PM2 online (pm2 status)
- [ ] Certificados SSL obtenidos
- [ ] Base de datos creada y seeded

### Post-Deployment
- [ ] Frontend carga en https://tudominio.com
- [ ] Backend responde en https://api.tudominio.com
- [ ] Login funciona con credenciales
- [ ] Servicios externos configurados (SendGrid, Mapbox, Firebase)
- [ ] Backups automáticos configurados
- [ ] Monitoreo configurado

---

## 🎯 COMANDOS ÚTILES DE REFERENCIA

### Gestión de Servicios
```bash
pm2 status                    # Ver estado
pm2 restart all               # Reiniciar todo
pm2 logs                      # Ver logs
pm2 monit                     # Monitoreo
pm2 save                      # Guardar configuración
```

### Actualizar Aplicación
```bash
cd ~/ArmaRedes
./update-server.sh
```

### Ver Logs del Sistema
```bash
# Nginx
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

# PostgreSQL
sudo tail -f /var/log/postgresql/postgresql-15-main.log

# Sistema
journalctl -xe
```

### Reiniciar Servicios del Sistema
```bash
sudo systemctl restart nginx
sudo systemctl restart postgresql
sudo systemctl restart redis-server
```

---

## 📞 SOPORTE

Si encuentras algún problema:

**Ing. Elkin Liñan**
- 📧 Email: mr.elkin@hotmail.com
- 📱 WhatsApp: +57 312 413 2002
- 🌐 Web: www.kgbsystem.com

---

## ✅ RESUMEN

### Pasos Rápidos:

1. ✅ Subir código a GitHub
2. ✅ SSH al VPS: `ssh root@TU_IP`
3. ✅ Clonar repo: `git clone ...`
4. ✅ Ejecutar: `./deploy-server-optimized.sh`
5. ✅ Esperar 30-45 minutos
6. ✅ Verificar: https://tudominio.com
7. ✅ Login: superadmin@armaredes.com / SuperAdmin123!
8. ✅ Configurar servicios externos
9. ✅ Configurar backups
10. ✅ ¡Listo! 🎉

### Credenciales por Defecto:

```
Frontend: https://tudominio.com
Backend: https://api.tudominio.com
API Docs: https://api.tudominio.com/api/docs

Email: superadmin@armaredes.com
Password: SuperAdmin123!
```

---

**¡Éxito en tu deployment!** 🚀

**Desarrollado con ❤️ por el equipo ArmaRedes**
**Fecha**: Enero 10, 2026
