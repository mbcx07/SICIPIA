# Modelo de datos: Trámites normativos

## Objetivo
Estandarizar la estructura de trámites para soportar persistencia en Firestore y fallback local (`localStorage`) sin romper el flujo actual de captura.

## Entidad principal: `TramiteRecord`

```ts
type TramiteRecord = {
  id: string
  folio: string
  modulo: string
  tipoTramite: string
  matricula: string
  unidad: string
  estado: 'pendiente' | 'en_revision' | 'aprobado' | 'rechazado'
  normativa: {
    clave: string
    numeral: string
  }
  documentos: Array<{
    id: string
    nombre: string
    url?: string
    tipo?: string
    metadata?: Record<string, unknown>
  }>
  createdAt: string
  updatedAt: string
}
```

## Campos requeridos
- `folio`: Identificador legible.
- `modulo`: Clave del módulo funcional.
- `tipoTramite`: Tipo de solicitud/trámite.
- `matricula`: Matrícula del solicitante.
- `unidad`: Unidad administrativa/origen.
- `estado`: Estado del trámite.
- `createdAt`, `updatedAt`: Trazabilidad temporal.
- `normativa.clave`, `normativa.numeral`: Referencia normativa.
- `documentos[]`: Soporte documental asociado.

## Formato de folio
`UNIDAD-ANIO-MODULO-CONSECUTIVO`

Ejemplo:
`HGZ1-2026-LICENCIA-0007`

### Generación
Servicio: `src/services/tramites.service.ts` → `generateTramiteFolio()`

Reglas:
1. Normaliza `unidad` y `modulo` a mayúsculas y guiones.
2. Usa año UTC actual.
3. Incrementa consecutivo local por llave `UNIDAD-ANIO-MODULO`.
4. Rellena consecutivo a 4 dígitos.

> Nota: En modo local/fallback el consecutivo se mantiene en `localStorage` (`sicip:folio:counters:v1`).

## Persistencia híbrida (Firestore + local)

### Firestore disponible
- Colección: `tramites`
- Operaciones:
  - `createTramite`: `addDoc` con payload completo
  - `listTramitesByMatricula`: `where(matricula)` + `orderBy(createdAt)` (+ filtro opcional por `modulo`)

### Fallback local
Si Firestore no está configurado o falla:
- Se guarda/consulta en `localStorage` (`sicip:tramites:v1`).
- Se respeta el mismo contrato de `TramiteRecord`.

## Compatibilidad
- `src/services/modules.service.ts` ahora se apoya en `tramites.service`.
- Mantiene API existente (`createModuleRequest`, `listModuleRequests`) para no romper UI actual.
- Se agrega mapeo de detalles/fecha legacy en `localStorage` (`sicip:module-details:v2`) para preservar comportamiento visual actual.

## Archivos impactados
- `src/types.ts`
- `src/services/tramites.service.ts` (nuevo)
- `src/services/modules.service.ts` (ajustado)
- `docs/DATA_MODEL.md` (nuevo)
