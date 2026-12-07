# 🚀 COMANDOS PARA DEPLOYMENT - EJECUTAR AHORA

## 📋 PASO 1: Conectar al VPS

Abre **PowerShell** o **CMD** en Windows y ejecuta:

```bash
ssh root@TU_IP_DEL_VPS
```

**Reemplaza** `TU_IP_DEL_VPS` con la IP real de tu servidor.

Ejemplo:
```bash
ssh root@123.456.789.123
```

Te pedirá la contraseña. Ingrésala (no se verá mientras escribes, es normal).

---

## 📋 PASO 2: Actualizar Sistema

Una vez conectado al VPS, ejecuta estos comandos **UNO POR UNO**:

```bash
apt update
```

Espera a que termine, luego:

```bash
apt upgrade -y
```

Esto puede tardar 3-5 minutos. Espera a que termine.

---

## 📋 PASO 3: Instalar Git

```bash
apt install -y git
```

Espera a que termine.

---

## 📋 PASO 4: Clonar Repositorio

```bash
cd ~
```

Luego (reemplaza con tu URL de GitHub):

```bash
git clone https://github.com/TU-USUARIO/ArmaRedes.git
```

**Ejemplo**:
```bash
git clone https://github.com/elkin/ArmaRedes.git
```

Si te pide usuario/contraseña de GitHub:
- Usuario: tu usuario de GitHub
- Contraseña: usa un **Personal Access Token** (no tu contraseña normal)

### ¿Cómo obtener Personal Access Token?
1. Ve a: https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Selecciona: `repo` (full control)
4. Click "Generate token"
5. Copia el token (guárdalo, no lo volverás a ver)

---

## 📋 PASO 5: Entrar al Directorio

```bash
cd ArmaRedes
```

Verifica que estás en el lugar correcto:

```bash
ls
```

Deberías ver archivos como:
- apps/
- deploy-server-optimized.sh
- package.json
- etc.

---

## 📋 PASO 6: Dar Permisos al Script

```bash
chmod +x deploy-server-optimized.sh
```

---

## 📋 PASO 7: ¡EJECUTAR DEPLOYMENT! 🚀

```bash
./deploy-server-optimized.sh
```

---

## 📝 PASO 8: Responder Preguntas del Script

El script te hará estas preguntas. Ten lista esta información:

### Pregunta 1:
```
? Ingresa tu dominio principal (ej: armaredes.com):
```

**Respuesta**: Escribe tu dominio SIN `https://` y SIN `www`

Ejemplo:
```
midominio.com
```

### Pregunta 2:
```
? URL del repositorio Git:
```

**Respuesta**: La misma URL que usaste en el `git clone`

Ejemplo:
```
https://github.com/TU-USUARIO/ArmaRedes.git
```

### Pregunta 3:
```
¿Deseas editar .env ahora? (s/n):
```

**Respuesta**: Por ahora escribe `n` (lo editaremos después)

```
n
```

---

## ⏳ PASO 9: Esperar

El script ahora hará TODO automáticamente. Verás mensajes como:

```
✓ Instalando Node.js 20...
✓ Instalando Git...
✓ Instalando Nginx...
✓ Instalando Certbot...
✓ Instalando PM2...
✓ Instalando PostgreSQL 15...
✓ Configurando PostgreSQL (optimizado para 12GB RAM)...
✓ Instalando Redis...
✓ Construyendo backend...
✓ Construyendo frontend...
✓ Obteniendo certificados SSL...
✓ Configurando Nginx...
✓ Iniciando servicios en cluster mode...
✓ Configurando firewall...
✓ Cargando datos iniciales...
```

**IMPORTANTE**:
- ⏱️ Esto tarda **30-45 minutos**
- ❌ **NO CIERRES** la terminal/PowerShell
- ☕ Es buen momento para un café

---

## ✅ PASO 10: Verificar Deployment

Cuando veas el mensaje:

```
✅ DEPLOYMENT COMPLETADO
```

Ejecuta:

```bash
pm2 status
```

Deberías ver:

```
┌─────┬───────────────────────┬─────────┬─────────┐
│ id  │ name                  │ status  │ cpu     │
├─────┼───────────────────────┼─────────┼─────────┤
│ 0   │ armaredes-backend     │ online  │ 5%      │
│ 1   │ armaredes-frontend    │ online  │ 3%      │
└─────┴───────────────────────┴─────────┴─────────┘
```

Si ambos están **online**: ✅ ¡Perfecto!

---

## 🌐 PASO 11: Verificar en el Navegador

Abre tu navegador y ve a:

### 1. Frontend
```
https://tudominio.com
```

Debería cargar la **página de login**.

### 2. Backend API
```
https://api.tudominio.com/api/v1/health
```

Debería mostrar:
```json
{"status":"ok"}
```

### 3. API Docs (Swagger)
```
https://api.tudominio.com/api/docs
```

Debería cargar la documentación interactiva.

---

## 🔐 PASO 12: Hacer Login

Ve a:
```
https://tudominio.com
```

Ingresa:
```
Email: superadmin@armaredes.com
Password: SuperAdmin123!
```

Si puedes entrar: 🎉 **¡DEPLOYMENT EXITOSO!**

---

## 🆘 Si Algo Sale Mal

### Si los servicios no están "online":

```bash
# Ver logs de error
pm2 logs armaredes-backend --lines 100
pm2 logs armaredes-frontend --lines 100

# Reintentar
pm2 restart all
```

### Si el frontend no carga:

```bash
# Verificar Nginx
sudo nginx -t
sudo systemctl status nginx

# Ver logs
sudo tail -f /var/log/nginx/error.log
```

### Si el SSL no funciona:

```bash
# Verificar certificados
sudo certbot certificates

# Renovar manualmente
sudo certbot renew --force-renewal
sudo systemctl reload nginx
```

### Si la base de datos no conecta:

```bash
cd ~/ArmaRedes/apps/backend
npx prisma db push
npm run prisma:seed
pm2 restart armaredes-backend
```

---

## 📊 Comandos Útiles

### Ver estado de servicios:
```bash
pm2 status
```

### Ver logs en tiempo real:
```bash
pm2 logs
```

### Monitoreo de recursos:
```bash
pm2 monit
```

### Reiniciar todo:
```bash
pm2 restart all
```

### Ver uso de CPU/RAM:
```bash
htop
```

(Presiona `q` para salir de htop)

---

## 🎯 Siguiente Paso (Después del Deployment)

Una vez que el deployment esté funcionando, podemos configurar:

1. ✅ **Servicios externos** (SendGrid, Mapbox, Firebase)
2. ✅ **Backups automáticos**
3. ✅ **Monitoreo avanzado**
4. ✅ **Optimizaciones adicionales**

---

## 📞 ¿Necesitas Ayuda?

Si encuentras algún error o algo no funciona:

1. **Copia el mensaje de error completo**
2. **Envíamelo**
3. Te ayudaré a resolverlo inmediatamente

---

**¡Éxito en tu deployment!** 🚀

Estoy aquí para ayudarte en cada paso del proceso.
