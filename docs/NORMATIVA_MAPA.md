# NORMATIVA_MAPA — SICIP V1

## Objetivo
Mapeo normativo ejecutable derivado de `docs/SICIP_V1_BLUEPRINT.md` para convertir reglas operativas en controles funcionales por módulo/trámite.

## Tabla de mapeo normativo

| modulo | tramite | formato/anexo | clave | numeral/politica | validaciones obligatorias | rol responsable |
|---|---|---|---|---|---|---|
| Acceso y registro | Registro de usuario | Formulario de alta + validación contra `matriculero` | REG-001 | Reglas de registro (1) | Matrícula debe existir en `matriculero`; si no existe, rechazar alta | personal (operación de padrón) / trabajador (solicitante) |
| Acceso y registro | Registro de usuario duplicado | Mensaje normativo de bloqueo | REG-002 | Reglas de registro (2) | Si matrícula ya registrada en `users`, bloquear y mostrar texto oficial de aclaración | personal |
| Acceso y registro | Recuperación de contraseña | Flujo informativo (sin auto-reset abierto) | REG-003 | Reglas de registro (3) | Prohibir autorrecuperación abierta; redirigir al área de personal | personal |
| Seguridad y autorización | Control de acceso por rol | Matriz RBAC SICIP | ROL-001 | Roles + Módulos por rol | Validar rol en sesión (`trabajador`, `jefe_servicio`, `personal`, `ooad`) antes de habilitar módulo | personal / ooad |
| Seguridad y autorización | Restricción por adscripción | Política de acceso por unidad/adscripción | ROL-002 | Siguiente sprint (3) | Aplicar reglas Firestore por rol + adscripción en lectura/escritura | ooad |
| Identificación de trámite | Generación de folio único | Estructura `{UNIDAD}-{ANIO}-{MODULO}-{CONSECUTIVO}` | FOL-001 | Folio único | Folio obligatorio, único e inmutable por trámite; validar unidad inicial permitida (01, 05, 35 en v1) | sistema / personal |
| Trazabilidad documental | Emisión de QR de trámite | Payload QR (folio, matrícula, tipo_trámite, estado, timestamp) | QR-001 | QR | Todo documento debe incluir QR con campos mínimos obligatorios completos | sistema / personal |
| Trabajador | Solicitudes de pases | Formato de solicitud de pase | TRA-001 | Módulos por rol (Trabajador) | Solo rol `trabajador` (o superior autorizado); folio y estado obligatorios | trabajador |
| Trabajador | Solicitud de licencia | Formato de licencia + anexos requeridos | TRA-002 | Módulos por rol (Trabajador) | Validar identidad por matrícula; folio único; estado y trazabilidad de eventos | trabajador / personal |
| Trabajador | Solicitud de día a cuenta de vacaciones | Formato de día a cuenta | TRA-003 | Módulos por rol (Trabajador) | Folio único; consistencia de datos de usuario; registro en `tramites` | trabajador |
| Trabajador | Consulta de estatus de entrega y reclamaciones | Vista de seguimiento | TRA-004 | Módulos por rol (Trabajador) | Acceso solo a sus propios trámites/reclamaciones (segregación por matrícula/adscripción) | trabajador |
| Jefe de servicio | Solicitud de tiempo extra | Formato de tiempo extra | JEF-001 | Módulos por rol (Jefe de servicio) | Acceso exclusivo `jefe_servicio`; folio único; trazabilidad completa | jefe_servicio |
| Jefe de servicio | Solicitud de pago de guardia festiva | Formato de guardia festiva | JEF-002 | Módulos por rol (Jefe de servicio) | Validación de rol; registro en `tramites`; estado de aprobación | jefe_servicio |
| Jefe de servicio | Solicitud de sustitución | Formato de sustitución | JEF-003 | Módulos por rol (Jefe de servicio) | Validar rol y adscripción; folio único; historial en `trazabilidad_eventos` | jefe_servicio / personal |
| Jefe de servicio | Solicitud de nivelación | Formato de nivelación | JEF-004 | Módulos por rol (Jefe de servicio) | Validación de rol; integridad de datos de categoría/plaza cuando aplique | jefe_servicio / personal |
| Área de personal | Recepción de documentos | Acuse/recepción con QR | PER-001 | Módulos por rol (Área de personal) + Siguiente sprint (4) | Registrar recepción en `recepciones_documentos`; escaneo/lectura de QR; cambio de estado | personal |
| Área de personal | Solicitud de reclamaciones | Formato de reclamación | PER-002 | Módulos por rol (Área de personal) | Alta en `reclamaciones`; vínculo obligatorio a folio y matrícula | personal |
| Área de personal | Carga masiva matriculero | Plantilla XLSX de matriculero | PER-003 | Módulos por rol (Área de personal) | Validación de esquema XLSX; control de duplicados; bitácora de importación | personal |
| Área de personal | Carga masiva balance de plazas | Plantilla XLSX de balance de plazas | PER-004 | Módulos por rol (Área de personal) | Validación de columnas/categorías; integridad referencial con catálogos | personal |
| Área de personal | Catálogos de categorías | Catálogo maestro | PER-005 | Módulos por rol (Área de personal) | CRUD restringido a `personal`; trazabilidad de cambios | personal |
| Área de personal | Catálogos de tipos de documento | Catálogo maestro | PER-006 | Módulos por rol (Área de personal) | CRUD restringido a `personal`; no permitir claves vacías/duplicadas | personal |
| OOAD | Vista global de módulos | Dashboard global | OOA-001 | Módulos por rol (OOAD) | Lectura transversal por rol `ooad`; filtros por unidad y módulo | ooad |
| OOAD | Gestión de reclamaciones/críticas de nómina | Bandeja global de reclamaciones | OOA-002 | Módulos por rol (OOAD) | Acceso global de seguimiento; trazabilidad de cambios de estado | ooad / personal |
| OOAD | Seguimiento global de trazabilidad | Bitácora central | OOA-003 | Módulos por rol (OOAD) | Todo evento crítico debe persistir en `trazabilidad_eventos` con timestamp | ooad |

## Prioridad de implementación (P1/P2/P3)

### P1 (crítico para operación mínima)
- REG-001, REG-002, REG-003 (control de identidad y acceso seguro).
- ROL-001, ROL-002 (autorización por rol/adscripción, reglas Firestore).
- FOL-001, QR-001 (identificador único + trazabilidad documental).
- PER-001 (Recepción de documentos MVP, prioridad explícita en blueprint).

### P2 (operación funcional por áreas)
- TRA-001 a TRA-004 (flujo base del trabajador).
- JEF-001 a JEF-004 (trámites de jefatura).
- PER-002 (reclamaciones desde personal).
- OOA-001 y OOA-003 (visibilidad y trazabilidad global).

### P3 (madurez operativa y calidad de datos)
- PER-003 y PER-004 (cargas masivas XLSX con validaciones robustas).
- PER-005 y PER-006 (gobierno de catálogos).
- OOA-002 (gestión avanzada de reclamaciones/críticas de nómina).

## Notas de ejecución
- Colecciones objetivo v1: `users`, `matriculero`, `balance_plazas`, `categorias`, `tipos_documento`, `tramites`, `recepciones_documentos`, `reclamaciones`, `trazabilidad_eventos`.
- Las claves de control (`REG-*`, `ROL-*`, etc.) están pensadas para usarse como checklist de cumplimiento y criterios de aceptación en historias técnicas.