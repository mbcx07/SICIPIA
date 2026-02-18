# UX Transaccional Normativo (SICIP)

## 1) Alcance
Este documento define flujos transaccionales **no básicos** para tres trámites del SICIP:
- Pase
- Vacaciones
- Licencia

Incluye:
- etapas UX (captura, validación, envío, revisión/autorización, estatus final)
- reglas de negocio mínimas por trámite
- errores de validación y mensajes sugeridos

> Nota: Diseño funcional/documental. **No se implementa app aún**.

---

## 2) Principios UX transaccionales
1. **Trazabilidad total:** cada cambio de estado debe quedar registrado (fecha, actor, motivo).
2. **Validación temprana:** validar en captura antes de permitir envío.
3. **Corrección guiada:** cuando hay observaciones, devolver al solicitante con campos/motivos explícitos.
4. **Consistencia normativa:** reglas por tipo de trámite, evitando aprobaciones fuera de política.
5. **Estado visible:** el usuario siempre ve estado actual, siguiente paso y responsable.

---

## 3) Flujo por trámite

## 3.1 Trámite: Pase
### A. Captura
Campos mínimos:
- Tipo de pase (personal/médico/oficial, según catálogo)
- Fecha
- Hora salida
- Hora regreso estimada
- Motivo
- Evidencia adjunta (si aplica por tipo)

Comportamiento UX:
- Guardado en borrador automático
- Cálculo de duración (horas)
- Indicador de obligatoriedad por campo

### B. Validación (antes de envío)
Validaciones clave:
- Fecha no puede ser anterior al día actual (salvo roles autorizados)
- Hora regreso > hora salida
- Duración máxima por política (ej. <= 4h para pase personal)
- Si tipo exige soporte, adjunto obligatorio

### C. Envío
- Acción: “Enviar a revisión”
- Se congela edición libre (excepto retiro/cancelación de solicitud antes de revisión, si política lo permite)
- Se registra folio y marca temporal

### D. Revisión / Autorización
Actores:
- Revisor inmediato (jefatura)
- (Opcional) segundo aprobador en casos excepcionales

Decisiones:
- Aprobar
- Rechazar (motivo obligatorio)
- Solicitar corrección (observaciones obligatorias)

### E. Estatus final
- Aprobado
- Rechazado

Si hay “requiere corrección”, retorna al solicitante para ajustar y reenviar.

### Reglas de negocio mínimas (Pase)
- Límite de pases por periodo (ej. 2 por semana, configurable)
- No permitir traslape con vacaciones/licencia aprobadas
- Para tipo médico: soporte documental obligatorio
- Si excede duración permitida, requiere nivel adicional de autorización o rechazo automático (según política)

### Errores de validación (Pase)
- `PASE_FECHA_INVALIDA`: “La fecha del pase no puede ser anterior a hoy.”
- `PASE_HORARIO_INVALIDO`: “La hora de regreso debe ser mayor a la hora de salida.”
- `PASE_DURACION_EXCESIVA`: “La duración excede el máximo permitido para este tipo de pase.”
- `PASE_ADJUNTO_REQUERIDO`: “Debes adjuntar el documento de soporte para este tipo de pase.”
- `PASE_TRASLAPE`: “El pase se traslapa con otro trámite autorizado.”

---

## 3.2 Trámite: Vacaciones
### A. Captura
Campos mínimos:
- Periodo inicio
- Periodo fin
- Días solicitados (cálculo automático)
- Saldo disponible (visible)
- Motivo/observaciones (opcional)
- Plan de cobertura/entrega (opcional o requerido por área)

Comportamiento UX:
- Mostrar calendario con feriados/no hábiles
- Previsualización de días descontables
- Guardado en borrador

### B. Validación (antes de envío)
Validaciones clave:
- Fecha inicio <= fecha fin
- Fecha inicio con anticipación mínima (ej. 5 días hábiles)
- Días solicitados <= saldo disponible
- No traslape con otros trámites aprobados/en revisión
- Respetar reglas de fraccionamiento (mínimo continuo si aplica)

### C. Envío
- Acción: “Enviar solicitud de vacaciones”
- Se genera folio y snapshot de saldo al momento de envío
- Bloqueo de edición directa

### D. Revisión / Autorización
Actores:
- Jefe directo
- RRHH (validación de política/saldo)

Decisiones:
- Aprobar
- Rechazar (motivo obligatorio)
- Requiere corrección (ej. ajuste de fechas)

### E. Estatus final
- Aprobado (saldo impactado)
- Rechazado (sin impacto de saldo)

### Reglas de negocio mínimas (Vacaciones)
- No aprobar si no hay saldo suficiente
- Anticipación mínima configurable
- Evitar superposición con periodos críticos del área (ventanas restringidas)
- Si excede umbral de días (ej. >10), escalar a segundo autorizador

### Errores de validación (Vacaciones)
- `VAC_FECHAS_INVALIDAS`: “La fecha de inicio debe ser menor o igual a la fecha final.”
- `VAC_ANTICIPACION_INSUFICIENTE`: “La solicitud no cumple la anticipación mínima requerida.”
- `VAC_SALDO_INSUFICIENTE`: “No cuentas con saldo suficiente para los días solicitados.”
- `VAC_TRASLAPE`: “Las fechas solicitadas se traslapan con otro trámite.”
- `VAC_VENTANA_RESTRINGIDA`: “No se permiten vacaciones en el periodo seleccionado por política de operación.”

---

## 3.3 Trámite: Licencia
### A. Captura
Campos mínimos:
- Tipo de licencia (médica, maternidad/paternidad, sin goce, etc.)
- Fecha inicio
- Fecha fin o duración
- Motivo
- Documento probatorio obligatorio (según tipo)
- Institución emisora / folio de documento (si aplica)

Comportamiento UX:
- Plantillas de campos por tipo de licencia
- Validación de formato de adjuntos
- Guardado en borrador

### B. Validación (antes de envío)
Validaciones clave:
- Tipo de licencia obligatorio y válido
- Fechas válidas y coherentes
- Documento obligatorio presente y legible (metadatos mínimos)
- Duración dentro de límites normativos por tipo
- No duplicidad con licencia existente del mismo periodo

### C. Envío
- Acción: “Enviar licencia a revisión”
- Se bloquea edición
- Folio y sello de tiempo

### D. Revisión / Autorización
Actores:
- Jefatura
- RRHH / Control normativo
- (Opcional) médico laboral/comité según tipo

Decisiones:
- Aprobar
- Rechazar (motivo)
- Requiere corrección (documento inválido/incompleto, fechas)

### E. Estatus final
- Aprobado
- Rechazado

### Reglas de negocio mínimas (Licencia)
- Adjuntos obligatorios por tipo
- Validar vigencia y congruencia documental
- Límites de duración por tipo de licencia
- Prohibir traslape con vacaciones/pases aprobados
- Algunos tipos requieren doble validación (jefe + RRHH)

### Errores de validación (Licencia)
- `LIC_TIPO_INVALIDO`: “Debes seleccionar un tipo de licencia válido.”
- `LIC_FECHAS_INVALIDAS`: “Revisa las fechas capturadas de la licencia.”
- `LIC_ADJUNTO_REQUERIDO`: “Este tipo de licencia requiere documento probatorio.”
- `LIC_DOCUMENTO_INVALIDO`: “El documento no cumple formato o vigencia requerida.”
- `LIC_DURACION_EXCESIVA`: “La duración excede el máximo permitido para este tipo de licencia.”
- `LIC_TRASLAPE`: “La licencia se traslapa con otro trámite registrado.”

---

## 4) Estados UX visibles para cualquier trámite
Estados comunes mostrados al usuario:
- **Borrador**: editable por solicitante.
- **Enviado**: entregado formalmente, pendiente de toma por revisor.
- **En revisión**: siendo evaluado por uno o más autorizadores.
- **Requiere corrección**: regresado al solicitante con observaciones.
- **Aprobado**: resolución positiva final.
- **Rechazado**: resolución negativa final.

Metadatos UX por estado:
- Fecha/hora de cambio
- Actor responsable
- Comentario/motivo
- Acción disponible siguiente

---

## 5) Recomendaciones de implementación posterior (sin ejecutar ahora)
- Catálogo parametrizable de reglas por trámite (duración, anticipación, adjuntos).
- Motor de validación reutilizable por etapa (captura/envío/revisión).
- Bandejas por rol: solicitante, revisor, RRHH.
- Auditoría de transiciones para cumplimiento normativo.
- Mensajería de errores con código técnico + mensaje claro de usuario.
