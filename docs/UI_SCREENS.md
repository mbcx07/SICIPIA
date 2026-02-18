# SICIP UI Screens Spec v1.0

Documento de especificación funcional/visual para implementación React de las pantallas prioritarias.

**Patrón común de layout:**
- Header de página: título + descripción corta + acciones primarias
- Barra de filtros/contexto
- Contenido principal (cards, tabla, formulario o stepper)
- Panel lateral opcional para detalle rápido

---

## 1) Dashboard de módulos

## 1.1 Objetivo
Ofrecer una visión ejecutiva de carga operativa, estados de trámite y accesos directos a módulos.

## 1.2 Estructura

1. **Header**
   - Título: `Panel SICIP`
   - Subtexto: fecha/hora de último corte
   - Acciones: `Nueva solicitud`, `Ir a bandeja`

2. **Fila KPI (4 cards)**
   - Solicitudes activas
   - Pendientes de revisión
   - Aprobadas (mes)
   - Tiempo promedio de resolución

3. **Mosaico de módulos (3 tarjetas grandes)**
   - Pases
   - Vacaciones
   - Licencia
   - Cada card: resumen + CTA `Gestionar`

4. **Bloque inferior (2 columnas)**
   - Izq: `Actividad reciente` (timeline)
   - Der: `Alertas y vencimientos` (lista priorizada)

## 1.3 Comportamientos

- KPI con skeleton al cargar.
- Card módulo en hover muestra mini acciones (`Crear`, `Ver bandeja`).
- Alertas críticas con borde `danger-600`.

---

## 2) Flujo transaccional: Pases

## 2.1 Patrón de flujo
**Stepper de 4 pasos** (superior fijo):
1. Datos del pase
2. Sustento/documentos
3. Validación y resumen
4. Confirmación

## 2.2 Layout por paso

### Paso 1: Datos del pase
- Form en 2 columnas (desktop)
- Campos mínimos:
  - Tipo de pase
  - Fecha inicio/fin
  - Motivo
  - Unidad/área
- Panel lateral: reglas de negocio y topes

### Paso 2: Sustento/documentos
- Dropzone principal
- Lista de archivos con estado (subiendo/ok/error)
- Validaciones de formato/tamaño visibles

### Paso 3: Validación y resumen
- Resumen de datos editables por sección (`Editar`)
- Check de declaración/aceptación

### Paso 4: Confirmación
- Mensaje de éxito + número de solicitud
- Acciones: `Ver en bandeja`, `Crear otra`

## 2.3 Estados específicos
- Si faltan campos obligatorios: bloquear avance + foco al primer error.
- Si archivo falla: mantener paso y ofrecer `Reintentar`.

---

## 3) Flujo transaccional: Vacaciones

## 3.1 Diferenciadores funcionales
Incluye cálculo de saldo y segmentación de periodos.

## 3.2 Estructura

**Stepper de 5 pasos:**
1. Saldo y periodo
2. Fechas solicitadas
3. Reemplazo / cobertura
4. Revisión integral
5. Confirmación

### Paso 1: Saldo y periodo
- Card destacada: `Saldo disponible` (días)
- Selector de periodo fiscal
- Histórico resumido (tabla compacta)

### Paso 2: Fechas solicitadas
- Calendario doble panel
- Cálculo automático de días hábiles
- Alertas por solapamiento o feriados

### Paso 3: Reemplazo / cobertura
- Selección de personal de reemplazo
- Campo de observaciones para continuidad operativa

### Paso 4: Revisión integral
- Panel resumen + advertencias
- Simulación de saldo post-aprobación

### Paso 5: Confirmación
- Ticket generado + SLA estimado
- CTA seguimiento en bandeja

## 3.3 UX clave
- Recalcular saldo en tiempo real al cambiar fechas.
- Tooltip en reglas de acumulación/arrastre.

---

## 4) Flujo transaccional: Licencia

## 4.1 Diferenciadores funcionales
Mayor carga documental y validación normativa por tipo de licencia.

## 4.2 Estructura

**Stepper de 5 pasos:**
1. Tipo de licencia
2. Datos del solicitante
3. Documentación sustentatoria
4. Declaración y revisión
5. Confirmación

### Paso 1: Tipo de licencia
- Tarjetas de selección (médica, personal, maternidad, etc.)
- Al seleccionar, mostrar requisitos dinámicos

### Paso 2: Datos del solicitante
- Datos precargados (read-only donde aplique)
- Campos editables mínimos y contacto

### Paso 3: Documentación sustentatoria
- Checklist de documentos requeridos por tipo
- Validación de obligatoriedad antes de continuar

### Paso 4: Declaración y revisión
- Resumen completo
- Checkbox de declaración jurada
- Botón `Enviar solicitud`

### Paso 5: Confirmación
- Estado inicial `En revisión`
- Número de expediente + tiempo estimado de respuesta

## 4.3 UX clave
- Mostrar barra de completitud documental.
- Si falta documento crítico, explicar por qué no puede enviarse.

---

## 5) Bandeja de revisión

## 5.1 Objetivo
Permitir al revisor gestionar alto volumen con priorización, trazabilidad y decisiones seguras.

## 5.2 Layout

1. **Header**
   - Título: `Bandeja de revisión`
   - Métricas rápidas: total pendiente, vencen hoy, observados

2. **Barra de filtros avanzada**
   - Tipo trámite (Pases/Vacaciones/Licencia)
   - Estado
   - Rango fechas
   - Área
   - Búsqueda por nombre/expediente

3. **Tabla principal**
   - Columnas sugeridas:
     - Expediente
     - Solicitante
     - Tipo
     - Fecha envío
     - Prioridad
     - Estado
     - Acciones

4. **Panel lateral de detalle (drawer)**
   - Resumen expediente
   - Documentos
   - Historial de acciones
   - Botones: `Aprobar`, `Observar`, `Rechazar`

## 5.3 Decisiones y seguridad

- Acciones críticas con modal de confirmación y motivo obligatorio.
- Registro de auditoría al confirmar.
- Evitar doble procesamiento con bloqueo optimista de registro.

---

## 6) Estados UX globales por pantalla

## 6.1 Vacío
- Dashboard: `No hay actividad reciente` + CTA ir a módulo.
- Bandeja: `No se encontraron resultados con estos filtros` + `Limpiar filtros`.

## 6.2 Cargando
- Skeleton de KPI, cards y filas.
- En flujos, mantener stepper visible para preservar contexto.

## 6.3 Error
- Error de red: banner superior + botón reintentar.
- Error de validación: highlight en campo + explicación accionable.

## 6.4 Éxito
- Toast + bloque de confirmación contextual.
- Siempre incluir siguiente acción recomendada.

---

## 7) Microinteracciones aplicadas por pantalla

1. **Dashboard:** transición suave de KPI al actualizar filtros/periodo.
2. **Flujos:** avance del stepper con animación horizontal breve.
3. **Carga documental:** progreso por archivo + check de confirmación.
4. **Bandeja:** apertura de drawer con transición lateral (180ms).
5. **Aprobación/Rechazo:** feedback inmediato en fila (badge + timestamp).

---

## 8) Mapeo sugerido para React (ready-to-build)

- `DashboardPage`
  - `KpiGrid`, `ModuleCards`, `RecentActivity`, `AlertsPanel`
- `PasesFlowPage`
  - `FlowStepper`, `PasesFormStep`, `DocsStep`, `ReviewStep`, `SuccessStep`
- `VacacionesFlowPage`
  - `SaldoCard`, `CalendarRangePicker`, `ReplacementForm`, `ReviewStep`, `SuccessStep`
- `LicenciaFlowPage`
  - `LicenseTypeSelector`, `ApplicantDataStep`, `RequiredDocsChecklist`, `DeclarationStep`, `SuccessStep`
- `ReviewInboxPage`
  - `ReviewFilters`, `ReviewTable`, `ReviewDrawer`, `DecisionModal`

---

## 9) Criterios de aceptación por pantalla

1. Jerarquía visual clara (header > filtros > contenido > acciones).
2. Componentes del UI System usados sin variaciones ad hoc.
3. Estado de trámite visible en todo momento.
4. Flujo transaccional sin ambigüedad de “siguiente paso”.
5. Errores comprensibles y recuperables.
