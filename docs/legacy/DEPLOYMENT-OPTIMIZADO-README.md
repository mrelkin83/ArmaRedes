# 🚀 Deployment Optimizado - ArmaRedes

**Para tu VPS**: 12GB RAM, 6 vCPU, 100GB NVMe

---

## 🎯 Respuesta a tu Pregunta

### "¿Los 500 usuarios son genealogía o campañas?"

**Respuesta**: Son usuarios en la **genealogía** (padre-hijo-nieto), NO campañas independientes.

### Con tu VPS puedes tener:

```
✅ 20,000-50,000 usuarios genealógicos TOTALES
✅ 50-100 campañas simultáneas
✅ 1,000-2,000 usuarios activos concurrentes
✅ 5-10 organizaciones independientes
```

### Ejemplo Práctico:

```
Organización: "Partido Nacional"
  │
  ├── Campaña Presidencial 2024: 8,000 usuarios en genealogía
  │   ├── Nivel 0: 1 candidato
  │   ├── Nivel 1: 20 coordinadores
  │   ├── Nivel 2: 200 líderes regionales
  │   ├── Nivel 3: 2,000 líderes municipales
  │   └── Nivel 4: 5,779 activistas
  │
  ├── Campaña Senado: 4,000 usuarios
  ├── 15 Campañas Departamentales: 7,500 usuarios (500 c/u)
  └── 30 Campañas Municipales: 6,000 usuarios (200 c/u)

TOTAL: 25,500 usuarios genealógicos en 47 campañas ✅✅✅
```

---

## 🚀 Deployment en 3 Pasos

### Paso 1: Conectar al Servidor

```bash
ssh root@TU_IP_SERVIDOR
```

### Paso 2: Descargar Script Optimizado

```bash
# Opción A: Desde repositorio
cd ~
git clone https://github.com/tu-usuario/ArmaRedes.git
cd ArmaRedes
chmod +x deploy-server-optimized.sh

# Opción B: Descarga directa
wget https://raw.githubusercontent.com/tu-repo/ArmaRedes/main/deploy-server-optimized.sh
chmod +x deploy-server-optimized.sh
```

### Paso 3: Ejecutar Deployment

```bash
./deploy-server-optimized.sh
```

**El script te pedirá**:
1. Tu dominio (ej: armaredes.com)
2. URL del repositorio Git
3. Si deseas editar el .env

**Tiempo total**: 30-45 minutos ⏱️

---

## 💪 Qué Hace el Script Optimizado

### 1. Verifica tu Hardware
```
✓ Detecta 12GB RAM
✓ Detecta 6 CPU cores
✓ Optimiza configuración automáticamente
```

### 2. Instala Todo
```
✓ Node.js 20
✓ PostgreSQL 15
✓ Redis
✓ Nginx
✓ PM2
✓ Certbot (SSL)
```

### 3. Configura para Alta Capacidad
```
✓ PostgreSQL: 3GB shared_buffers, 200 conexiones
✓ Redis: 512MB cache
✓ PM2: 4 workers backend + 2 frontend
✓ Nginx: Cache agresivo para assets
```

### 4. Seguridad
```
✓ SSL/HTTPS automático
✓ Firewall configurado
✓ Secretos generados aleatoriamente
✓ Passwords de 64 caracteres
```

---

## 📊 Capacidad de Tu VPS

### Usuarios por Escenario

| Escenario | Usuarios | Campañas | RAM Usado | Estado |
|-----------|----------|----------|-----------|--------|
| **Pequeño** | 5,000 | 10 | 4 GB | ✅✅✅ Sobrado |
| **Mediano** | 15,000 | 30 | 7.5 GB | ✅✅ Cómodo |
| **Grande** | 25,000 | 50 | 10 GB | ✅ Bien |
| **Muy Grande** | 40,000 | 80 | 11 GB | ⚠️ Al límite |

### Costo por Usuario

```
$30/mes (VPS) ÷ 25,000 usuarios = $0.0012 por usuario/mes

¡Esto es EXTREMADAMENTE económico! 🎉
```

---

## 🔍 Diferencia: Usuario vs Campaña

### Usuario Genealógico

```sql
-- Tabla: camp_2024_default.users

{
  id: "uuid",
  fullName: "Juan Pérez",
  role: "ACTIVISTA",
  recruitedBy: "uuid-de-maria",  -- ← Genealogía (padre)
  hierarchyLevel: 3,              -- ← Nivel en árbol
  email: "juan@example.com"
}
```

**Es una PERSONA** dentro del árbol de reclutamiento.

### Campaña

```sql
-- Tabla: public.campaigns

{
  id: "uuid",
  name: "Campaña Presidencial 2024",
  schemaName: "camp_2024_default",  -- ← Schema PostgreSQL
  organizationId: "uuid",
  status: "ACTIVE"
}
```

**Es un CONTENEDOR** independiente con su propio schema (base de datos).

---

## 📁 Archivos Clave

### Scripts de Deployment

```
deploy-server-optimized.sh      Script principal (usar este)
deploy-server.sh                Script estándar (2GB RAM)
update-server.sh                Actualizar después
```

### Documentación

```
CAPACIDAD-VPS-ANALISIS.md       Análisis completo de capacidad
DEPLOYMENT-RAPIDO.md            Guía paso a paso manual
RESUMEN-DEPLOYMENT.md           Resumen ejecutivo
```

---

## 🎯 Próximos Pasos

### Ahora Mismo

1. ✅ **Leer**: `CAPACIDAD-VPS-ANALISIS.md` - Entender tu capacidad real
2. ✅ **Preparar**: Comprar dominio si no tienes (ej: armaredes.com)
3. ✅ **Configurar DNS**: Apuntar dominio a IP del servidor

### Mañana

1. ✅ **Ejecutar**: `./deploy-server-optimized.sh`
2. ✅ **Verificar**: Acceder a https://tudominio.com
3. ✅ **Login**: superadmin@armaredes.com / SuperAdmin123!

### Esta Semana

1. ✅ **Configurar servicios externos**:
   - SendGrid (emails): https://sendgrid.com
   - Mapbox (mapas): https://mapbox.com
   - Firebase (notificaciones): https://firebase.google.com

2. ✅ **Backups automáticos**:
   ```bash
   # Configurar cron para backups diarios
   crontab -e
   # Agregar: 0 2 * * * /root/ArmaRedes/backup.sh
   ```

3. ✅ **Monitoreo**:
   ```bash
   pm2 monit              # Ver en tiempo real
   pm2 logs               # Ver logs
   pm2 install pm2-logrotate  # Rotación de logs
   ```

---

## 🆘 Preguntas Frecuentes

### ¿Cuántos usuarios genealógicos puedo tener?

**Respuesta**: 20,000-50,000 usuarios en total distribuidos en todas tus campañas.

### ¿Cuántas campañas puedo crear?

**Respuesta**: 50-100 campañas activas simultáneamente.

### ¿Qué pasa si crezco más allá de 50,000 usuarios?

**Respuesta**: Opciones:
1. Escalar VPS a 16GB RAM (+$10-15/mes)
2. Usar múltiples servidores con load balancer
3. Migrar a cloud con auto-scaling (AWS/GCP)

### ¿Puedo tener múltiples organizaciones?

**Respuesta**: Sí, puedes tener 5-10 organizaciones independientes, cada una con sus propias campañas.

### ¿Necesito conocimientos técnicos?

**Respuesta**:
- Para deployment con script: NO (solo copy/paste)
- Para configuración avanzada: Nivel básico Linux

---

## 📊 Comparación de Opciones

| | VPS Económico | TU VPS | Cloud Enterprise |
|---|---|---|---|
| **RAM** | 2 GB | **12 GB** ✅ | 32 GB |
| **Usuarios** | 500 | **25,000** ✅ | 100,000 |
| **Campañas** | 5 | **50** ✅ | 200 |
| **Costo/mes** | $7 | **$30** ✅ | $200 |
| **Costo/usuario** | $0.014 | **$0.0012** ✅ | $0.002 |

**Tu VPS tiene el mejor costo/rendimiento** 🏆

---

## 🔧 Comandos Útiles

### Ver Estado

```bash
# Estado de servicios
pm2 status

# Monitoreo en tiempo real
pm2 monit

# Logs en vivo
pm2 logs

# Uso de recursos
htop
```

### Reiniciar Servicios

```bash
# Reiniciar todo
pm2 restart all

# Solo backend
pm2 restart armaredes-backend

# Solo frontend
pm2 restart armaredes-frontend
```

### Actualizar Aplicación

```bash
cd ~/ArmaRedes
./update-server.sh
```

### Ver Logs

```bash
# Backend
pm2 logs armaredes-backend --lines 100

# Frontend
pm2 logs armaredes-frontend --lines 100

# Nginx
sudo tail -f /var/log/nginx/error.log
```

---

## ✅ Resumen Ejecutivo

### Tu VPS

```
6 cores vCPU + 12GB RAM + 100GB NVMe = ALTA CAPACIDAD ✅

Capacidad:
  • 20,000-50,000 usuarios genealógicos
  • 50-100 campañas
  • 1,000-2,000 usuarios concurrentes
  • $0.0012 por usuario/mes

Deployment:
  • Script automatizado: deploy-server-optimized.sh
  • Tiempo: 30-45 minutos
  • Optimizaciones: PM2 cluster, PostgreSQL tuned, Redis cache
```

### Deployment

1. ✅ `ssh root@tu-servidor`
2. ✅ `git clone tu-repo && cd ArmaRedes`
3. ✅ `./deploy-server-optimized.sh`
4. ✅ Esperar 30-45 minutos
5. ✅ ¡Listo! Acceder a https://tudominio.com

---

## 📞 Soporte

**Ing. Elkin Liñan**
- 📧 Email: mr.elkin@hotmail.com
- 📱 WhatsApp: +57 312 413 2002
- 🌐 Web: www.kgbsystem.com

---

**Desarrollado con ❤️ por el equipo ArmaRedes**
**Optimizado para**: Tu VPS (12GB RAM, 6 cores)
**Capacidad**: 20,000-50,000 usuarios genealógicos
**Estado**: ✅ Listo para deployment de alta capacidad
