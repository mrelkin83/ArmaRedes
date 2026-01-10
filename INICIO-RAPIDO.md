# 🚀 Inicio Rápido - ArmaRedes

## ✅ Todo Configurado

**Base de Datos**: ✅ Neon PostgreSQL
**Migraciones**: ✅ Aplicadas
**Seeds**: ✅ 15 actividades, 8 rangos, 11 badges
**IDs Creados**:
- **Campaign ID**: `camp_2024_default`
- **Organization ID**: `org_armaredes_2024`

---

## 🎮 Iniciar Aplicación

### Terminal 1 - Backend
```bash
cd apps/backend
npm run dev
```
✅ Espera ver: `Application is running on: http://localhost:3000`

### Terminal 2 - Frontend
```bash
cd apps/web
npm run dev
```
✅ Espera ver: `Ready on http://localhost:3001`

---

## 🌐 Acceder a la Aplicación

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **API Docs (Swagger)**: http://localhost:3000/api/docs

---

## 🎯 Primeros Pasos

### 1. Registrarse
1. Ve a http://localhost:3001
2. Crea una cuenta nueva
3. Usa el **Campaign ID**: `camp_2024_default`

### 2. Explorar el Dashboard
- `/dashboard` - Vista general
- `/usuarios` - Gestión de usuarios (si eres admin)
- `/territorios` - Gestión territorial
- `/actividades` - 🎯 **NUEVO** - Crear y ver actividades
- `/gamificacion` - 🎯 **NUEVO** - Ver perfil, puntos, ranking

### 3. Crear Primera Actividad
1. Ve a `/actividades`
2. Clic en "Nueva Actividad"
3. Selecciona tipo (ej: "Contacto Registrado" - 5 pts)
4. Llena el formulario
5. ¡Crea!

### 4. Ver Gamificación
1. Ve a `/gamificacion`
2. Verás:
   - 🏅 Tu rango actual
   - 📊 Tus puntos
   - 🏆 Leaderboard
   - 🎖️ Tus badges
   - 📈 Progreso hacia badges

---

## 📋 Tipos de Actividades Disponibles

| Tipo | Puntos | Requiere Aprobación | Requiere Evidencia |
|------|--------|---------------------|-------------------|
| 📝 Contacto Registrado | 5 | ❌ | ❌ |
| 🚪 Puerta a Puerta | 10 | ✅ | ✅ |
| 📞 Llamada Telefónica | 3 | ❌ | ❌ |
| 💬 Mensaje WhatsApp | 2 | ❌ | ❌ |
| 🎉 Asistencia a Evento | 15 | ✅ | ✅ |
| 🎪 Evento Organizado | 50 | ✅ | ✅ |
| 📢 Asistencia a Mitin | 20 | ✅ | ✅ |
| 📱 Publicación en Redes | 8 | ❌ | ✅ |
| 🔄 Compartir Contenido | 5 | ❌ | ❌ |
| ✅ Intención de Voto | 10 | ✅ | ❌ |
| 🤝 Compromiso de Voto | 20 | ✅ | ✅ |
| 👥 Reclutó Activista | 30 | ❌ | ❌ |
| ⭐ Reclutó Coordinador | 100 | ✅ | ❌ |
| 📚 Capacitación Completada | 25 | ❌ | ❌ |
| 📦 Material Distribuido | 15 | ✅ | ✅ |

---

## 🏅 Sistema de Rangos

| Rango | Puntos Min | Puntos Max | Color |
|-------|------------|------------|-------|
| 🌱 Novato | 0 | 49 | Gris |
| ⚡ Activista | 50 | 199 | Azul |
| 🔥 Comprometido | 200 | 499 | Verde |
| 🌟 Líder Emergente | 500 | 999 | Amarillo |
| 👑 Líder Reconocido | 1000 | 2499 | Naranja |
| 🏆 Líder Destacado | 2500 | 4999 | Rojo |
| 💎 Líder Élite | 5000 | 9999 | Púrpura |
| ⚡👑 Leyenda | 10000+ | ∞ | Oro |

---

## 🎖️ Insignias Disponibles

### Red (Reclutamiento)
- 🥉 Reclutador Bronce - 5 reclutas
- 🥈 Reclutador Plata - 20 reclutas
- 🥇 Reclutador Oro - 50 reclutas

### Actividad
- 🚪 Visitador 100 - 100 puertas tocadas
- 🎪 Maestro de Eventos - 10 eventos organizados
- 📱 Influencer Social - 500 publicaciones

### Consistencia
- 🔥 Semana Perfecta - 7 días consecutivos
- ⚡ Mes Imparable - 30 días consecutivos

### Especiales
- 🎯 Primera Sangre - Primera actividad
- 💯 Centenario - 100 actividades
- 🏆 Milenio - 1000 actividades

---

## 🔧 Comandos Útiles

### Ver Logs del Backend
```bash
cd apps/backend
npm run dev
```

### Ver Logs del Frontend
```bash
cd apps/web
npm run dev
```

### Acceder a Prisma Studio (DB Visual)
```bash
cd apps/backend
npx prisma studio
```
Abre en: http://localhost:5555

### Ver Documentación API
http://localhost:3000/api/docs

---

## 🆘 Solución de Problemas

### Backend no inicia
- Verifica que el `.env` tenga la `DATABASE_URL` correcta
- Verifica que Neon esté accesible
- Verifica puerto 3000 disponible

### Frontend no inicia
- Verifica puerto 3001 disponible
- Ejecuta `npm install` en `apps/web`

### No veo los tipos de actividades
- Verifica que el backend esté corriendo
- Verifica el endpoint: http://localhost:3000/api/v1/campaigns/camp_2024_default/activities/types
- Revisa la consola del navegador para errores

### Error de autenticación
- Registra un nuevo usuario
- Verifica que uses el `CAMPAIGN_ID` correcto: `camp_2024_default`

---

## 📚 Recursos

- **Código Fuente**: `C:\ArmaRedes`
- **Documentación Semana 3**: `SEMANA3-PROGRESO.md`
- **Integración Backend**: `INTEGRACION-BACKEND-FRONTEND.md`
- **Base de Datos**: Neon Dashboard - https://console.neon.tech

---

## 🎉 ¡Listo para Usar!

El sistema está 100% funcional. Puedes:
- ✅ Crear actividades
- ✅ Ganar puntos automáticamente
- ✅ Subir de rango
- ✅ Desbloquear insignias
- ✅ Competir en el leaderboard
- ✅ Aprobar actividades (si eres coordinador+)

**¡Disfruta tu aplicación de gamificación política! 🚀**
