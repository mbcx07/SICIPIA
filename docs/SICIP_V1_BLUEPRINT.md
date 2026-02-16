# SICIP V1 Blueprint

## Nombre
SICIP — Sistema Integral de Captura de Información de Personal

## Stack
- Frontend: React + Vite + TypeScript
- Backend: Firebase (Auth, Firestore, Storage, Functions)
- Carga masiva: XLSX

## Reglas de registro
1. Solo se puede registrar quien exista en `matriculero`.
2. Si matrícula ya está registrada, bloquear y mostrar:
   - "Ese usuario ya está registrado; acuda al área de personal más cercana para su aclaración."
3. Recuperación de contraseña: flujo informativo hacia área de personal (sin autorrecuperación abierta).

## Roles
- trabajador
- jefe_servicio
- personal
- ooad

## Módulos por rol
### Trabajador
- Solicitudes de pases
- Solicitud de licencia
- Solicitud de día a cuenta de vacaciones
- Estatus de entrega y reclamaciones

### Jefe de servicio (adicional)
- Solicitud de tiempo extra
- Solicitud de pago de guardia festiva
- Solicitud de sustitución
- Solicitud de nivelación

### Área de personal (adicional)
- Recepción de documentos
- Solicitud de reclamaciones
- Actualización masiva XLSX de matriculero y balance de plazas
- Catálogos de categorías y tipos de documento

### OOAD (adicional)
- Vista global de módulos
- Gestión de reclamaciones/críticas de nómina
- Seguimiento global de trazabilidad

## Folio único
Formato recomendado:
`{UNIDAD}-{ANIO}-{MODULO}-{CONSECUTIVO}`

Unidades iniciales:
- 01
- 05
- 35

## QR
Cada documento tendrá QR con:
- folio_unico
- matricula
- tipo_tramite
- estado
- timestamp

## Colecciones Firestore (v1)
- `users`
- `matriculero`
- `balance_plazas`
- `categorias`
- `tipos_documento`
- `tramites`
- `recepciones_documentos`
- `reclamaciones`
- `trazabilidad_eventos`

## Siguiente sprint
1. Integrar Firebase SDK
2. Implementar login/registro validado por matrícula
3. Reglas Firestore por rol + adscripción
4. Módulo recepción de documentos (MVP)
