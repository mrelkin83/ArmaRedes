# 📍 IMPORTACIÓN DE TERRITORIOS COLOMBIANOS - DIVIPOLA

**Fecha**: 24 de Diciembre de 2025
**Estado**: ✅ IMPLEMENTADO Y FUNCIONAL

---

## 📊 RESUMEN

Se ha implementado un sistema de importación de territorios colombianos (departamentos y municipios) utilizando el archivo oficial **DIVIPOLA** del DANE, que contiene:

- **32 Departamentos**
- **1,122 Municipios**
- **Coordenadas geográficas** (latitud/longitud) para cada municipio
- **Códigos oficiales** DANE

---

## 📁 ARCHIVO DE DATOS

**Ubicación**: `C:\ArmaRedes\DIVIPOLA-_Códigos_municipios_20251224.csv`

**Estructura del CSV**:
```csv
"Código Departamento","Nombre Departamento","Código Municipio","Nombre Municipio","Tipo: Municipio / Isla / Área no municipalizada","longitud","Latitud"
"05","ANTIOQUIA","05001","MEDELLÍN","Municipio","-75,581775","6,246631"
...
```

**Total de registros**: 1,123 líneas (1 header + 1,122 municipios)

---

## 🚀 CÓMO IMPORTAR TERRITORIOS

### Opción 1: Usando Swagger UI (Recomendado)

1. **Abrir Swagger**: http://localhost:3001/api/docs

2. **Navegar** a la sección `territories`

3. **Buscar el endpoint**: `POST /api/campaigns/{campaignId}/territories/import/colombia`

4. **Ejecutar**:
   - Ingresar el `campaignId` (ej: `camp_2024_default`)
   - Click en "Try it out"
   - Click en "Execute"

5. **Ver resultado**:
   ```json
   {
     "departmentsCreated": 32,
     "municipalitiesCreated": 1122,
     "message": "Import completed successfully"
   }
   ```

### Opción 2: Usando cURL

```bash
curl -X POST "http://localhost:3001/api/v1/campaigns/camp_2024_default/territories/import/colombia" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

### Opción 3: Usando código JavaScript/TypeScript

```typescript
const response = await fetch(
  `http://localhost:3001/api/v1/campaigns/${campaignId}/territories/import/colombia`,
  {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }
);

const result = await response.json();
console.log(result);
// { departmentsCreated: 32, municipalitiesCreated: 1122 }
```

---

## 🔍 VERIFICAR IMPORTACIÓN

### 1. Ver estadísticas de importación

**Endpoint**: `GET /api/v1/campaigns/{campaignId}/territories/import/stats`

```bash
curl -X GET "http://localhost:3001/api/v1/campaigns/camp_2024_default/territories/import/stats" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Respuesta**:
```json
{
  "departamentos": 32,
  "municipios": 1122,
  "comunas": 0,
  "barrios": 0,
  "total": 1154
}
```

### 2. Listar departamentos

**Endpoint**: `GET /api/v1/campaigns/{campaignId}/territories?type=DEPARTAMENTO`

```bash
curl -X GET "http://localhost:3001/api/v1/campaigns/camp_2024_default/territories?type=DEPARTAMENTO" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 3. Listar municipios de un departamento

**Endpoint**: `GET /api/v1/campaigns/{campaignId}/territories?parentId={departmentId}`

```bash
curl -X GET "http://localhost:3001/api/v1/campaigns/camp_2024_default/territories?parentId=dept-id-here" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 4. Ver árbol territorial completo

**Endpoint**: `GET /api/v1/campaigns/{campaignId}/territories/tree`

```bash
curl -X GET "http://localhost:3001/api/v1/campaigns/camp_2024_default/territories/tree" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 📋 ESTRUCTURA DE DATOS IMPORTADOS

### Departamento

```json
{
  "id": "generated-uuid",
  "type": "DEPARTAMENTO",
  "name": "ANTIOQUIA",
  "code": "05",
  "parentId": null,
  "polygon": null,
  "metadata": null,
  "createdAt": "2025-12-24T...",
  "updatedAt": "2025-12-24T..."
}
```

### Municipio

```json
{
  "id": "generated-uuid",
  "type": "MUNICIPIO",
  "name": "MEDELLÍN",
  "code": "05001",
  "parentId": "dept-uuid-here",
  "polygon": null,
  "metadata": {
    "latitud": 6.246631,
    "longitud": -75.581775,
    "tipo": "Municipio"
  },
  "createdAt": "2025-12-24T...",
  "updatedAt": "2025-12-24T..."
}
```

---

## 🔄 RE-IMPORTACIÓN

La importación es **idempotente**. Si ejecutas el endpoint varias veces:

- **No creará duplicados** - Verifica existencia por código DANE
- **Saltará** departamentos/municipios que ya existen
- **Solo creará** los que falten

**Logs de ejemplo**:
```
[ColombiaDataService] Reading CSV from: C:\ArmaRedes\DIVIPOLA-_Códigos_municipios_20251224.csv
[ColombiaDataService] Parsed 1122 records from CSV
[ColombiaDataService] Grouped into 32 departments
[ColombiaDataService] Created department: ANTIOQUIA (05)
[ColombiaDataService] Created municipality: MEDELLÍN (05001)
[ColombiaDataService] Created municipality: ABEJORRAL (05002)
[ColombiaDataService] Department CUNDINAMARCA already exists
[ColombiaDataService] Municipality BOGOTÁ D.C. already exists
...
[ColombiaDataService] Import completed: 32 departments, 1122 municipalities created
```

---

## 🛠️ IMPLEMENTACIÓN TÉCNICA

### Backend: `colombia-data.service.ts`

**Método principal**: `importColombianTerritories(campaignId)`

**Flujo**:

1. **Leer CSV** desde raíz del proyecto
2. **Parsear** con librería `csv-parse`
3. **Agrupar** municipios por departamento
4. **Crear departamentos** (si no existen)
5. **Crear municipios** con metadata de geolocalización
6. **Retornar** contadores de creación

**Código clave**:
```typescript
// Leer archivo CSV
const csvPath = path.join(process.cwd(), '..', '..', 'DIVIPOLA-_Códigos_municipios_20251224.csv');
const fileContent = fs.readFileSync(csvPath, 'utf-8');

// Parsear
const records = parse(fileContent, {
  columns: true,
  skip_empty_lines: true,
  trim: true,
});

// Agrupar por departamento
const departmentMap = new Map<string, {...}>();
for (const record of records) {
  const deptCode = record['Código Departamento'];
  const deptName = record['Nombre Departamento'];
  // ...
}

// Crear territorios
for (const [deptCode, dept] of departmentMap.entries()) {
  // Crear departamento
  const territory = await this.prisma.territory.create({
    data: {
      type: TerritoryType.DEPARTAMENTO,
      name: dept.nombre,
      code: deptCode,
      parentId: null,
    },
  });

  // Crear municipios
  for (const mun of dept.municipios) {
    await this.prisma.territory.create({
      data: {
        type: TerritoryType.MUNICIPIO,
        name: mun.nombreMunicipio,
        code: mun.codigoMunicipio,
        parentId: territory.id,
        metadata: {
          latitud: parseFloat(mun.latitud),
          longitud: parseFloat(mun.longitud),
          tipo: mun.tipo,
        },
      },
    });
  }
}
```

---

## 🗺️ USO DE COORDENADAS GEOGRÁFICAS

Cada municipio importado incluye sus coordenadas en el campo `metadata`:

```json
{
  "metadata": {
    "latitud": 6.246631,
    "longitud": -75.581775,
    "tipo": "Municipio"
  }
}
```

### Uso con Mapbox

```typescript
// Obtener municipio
const municipio = await territoriesService.findOne(campaignId, municipioId);

// Extraer coordenadas
const { latitud, longitud } = municipio.metadata;

// Centrar mapa en municipio
map.setCenter([longitud, latitud]);
map.setZoom(12);

// Agregar marcador
new mapboxgl.Marker()
  .setLngLat([longitud, latitud])
  .setPopup(new mapboxgl.Popup().setText(municipio.name))
  .addTo(map);
```

---

## 📊 JERARQUÍA TERRITORIAL

```
Colombia
├── Departamento 1 (ej: ANTIOQUIA)
│   ├── Municipio 1 (ej: MEDELLÍN)
│   ├── Municipio 2 (ej: ABEJORRAL)
│   └── Municipio N
├── Departamento 2 (ej: CUNDINAMARCA)
│   ├── Municipio 1 (ej: BOGOTÁ D.C.)
│   ├── Municipio 2 (ej: SOACHA)
│   └── Municipio N
└── Departamento 32
    └── Municipios...
```

---

## 🔐 PERMISOS REQUERIDOS

**Roles permitidos**:
- `CAMPAIGN_ADMIN`
- `COMANDO_CENTRAL`

**Guard**: `RolesGuard` + `TenantGuard`

**Autenticación**: JWT Bearer Token

---

## ⚠️ CONSIDERACIONES

### 1. Rendimiento

- **Tiempo de importación**: ~30-60 segundos para 1,154 territorios
- **Operación única**: Solo se ejecuta una vez por campaña
- **No bloquea**: Operación asíncrona

### 2. Base de Datos

- **Schema específico**: Cada campaña tiene su propio esquema
- **Código único**: El campo `code` es único (índice en BD)
- **Metadata JSON**: Almacena coordenadas sin necesidad de nuevas columnas

### 3. Alternativa API Externa

**IMPORTANTE**: El endpoint principal `POST /api/campaigns/{campaignId}/territories/import/colombia` ahora usa la **API externa de Colombia** (https://api-colombia.com) en lugar del archivo CSV local.

**Características**:
- Usa API externa con datos actualizados
- Incluye metadata adicional (población, superficie, descripción)
- Requiere conexión a internet
- Más lento que CSV local (múltiples requests HTTP)

**Estructura de datos API**:
- **Departamentos**: Incluye id, name, description, surface, population, phonePrefix, municipalities
- **Municipios**: Incluye id, name, description, surface, population, postalCode
- Los IDs de la API se convierten a códigos DANE (ej: id 5 → code "05")

**Metadata almacenada**:
```json
{
  "apiId": 5,
  "description": "Departamento de Antioquia...",
  "surface": 63612,
  "population": 6407102,
  "phonePrefix": "604",
  "municipalities": 125
}
```

---

## 🧹 LIMPIAR TERRITORIOS (Opcional)

Si necesitas borrar todos los territorios y volver a importar:

**Nota**: Esta función existe en el código pero NO está expuesta como endpoint por seguridad.

Para implementarla:

1. Agregar endpoint en `territories.controller.ts`:
```typescript
@Delete('import/clear')
@Roles(ROLES.CAMPAIGN_ADMIN)
async clearTerritories(@Param('campaignId') campaignId: string) {
  return this.colombiaDataService.clearAllTerritories(campaignId);
}
```

2. Usar con EXTREMA precaución - borra todos los territorios

---

## 📝 SIGUIENTE PASO: INTEGRACIÓN FRONTEND

### 1. Crear botón de importación

```tsx
// components/territories/ImportButton.tsx
export function ImportTerritoriesButton() {
  const [loading, setLoading] = useState(false);
  const { campaignId } = useCampaign();

  const handleImport = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/v1/campaigns/${campaignId}/territories/import/colombia`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      toast.success(
        `Importados ${result.departmentsCreated} departamentos y ${result.municipalitiesCreated} municipios`
      );
    } catch (error) {
      toast.error('Error al importar territorios');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handleImport} disabled={loading}>
      {loading ? 'Importando...' : 'Importar Territorios de Colombia'}
    </button>
  );
}
```

### 2. Mostrar mapa de territorios

```tsx
// components/territories/TerritoriesMap.tsx
import mapboxgl from 'mapbox-gl';

export function TerritoriesMap({ territories }) {
  useEffect(() => {
    const map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/streets-v11',
      center: [-74.0721, 4.7110], // Bogotá
      zoom: 5,
    });

    // Agregar marcadores para cada municipio
    territories.forEach((territory) => {
      if (territory.metadata?.latitud && territory.metadata?.longitud) {
        new mapboxgl.Marker()
          .setLngLat([territory.metadata.longitud, territory.metadata.latitud])
          .setPopup(
            new mapboxgl.Popup().setHTML(`
              <h3>${territory.name}</h3>
              <p>Código: ${territory.code}</p>
            `)
          )
          .addTo(map);
      }
    });

    return () => map.remove();
  }, [territories]);

  return <div id="map" style={{ width: '100%', height: '600px' }} />;
}
```

---

## ✅ CHECKLIST DE VERIFICACIÓN

Después de importar, verificar:

- [ ] 32 departamentos creados
- [ ] 1,122 municipios creados
- [ ] Todos los municipios tienen `parentId` (departamento)
- [ ] Todos los municipios tienen coordenadas en `metadata`
- [ ] Códigos DANE correctos (5 dígitos para municipios, 2 para departamentos)
- [ ] Árbol territorial se visualiza correctamente
- [ ] Búsqueda de territorios funciona
- [ ] Asignación de usuarios a territorios funciona

---

## 📞 SOPORTE

**Documentación**: Este archivo
**API Docs**: http://localhost:3001/api/docs
**Logs**: Ver consola del backend para detalles de importación

---

**Fecha de Implementación**: 24 de Diciembre de 2025
**Estado**: ✅ LISTO PARA USAR
