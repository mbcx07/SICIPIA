# Máquina de Estados de Trámites (SICIP)

## 1) Objetivo
Definir una máquina de estados única para trámites (Pase, Vacaciones, Licencia), con transiciones controladas, actores y reglas mínimas de consistencia.

Estados objetivo:
- `BORRADOR`
- `ENVIADO`
- `EN_REVISION`
- `REQUIERE_CORRECCION`
- `APROBADO`
- `RECHAZADO`

`APROBADO` y `RECHAZADO` son estados terminales.

---

## 2) Actores
- **Solicitante**: crea, edita borrador, corrige y reenvía.
- **Revisor/Jefatura**: evalúa y dicta resolución inicial.
- **RRHH/Control normativo**: validación de política (cuando aplique).
- **Sistema**: ejecuta validaciones automáticas, sellos de tiempo y auditoría.

---

## 3) Transiciones permitidas

## 3.1 Tabla de transición
| Estado actual | Evento/acción | Estado siguiente | Actor | Condiciones/guardas |
|---|---|---|---|---|
| BORRADOR | Guardar borrador | BORRADOR | Solicitante | Datos parciales permitidos |
| BORRADOR | Enviar solicitud | ENVIADO | Solicitante | Validación completa OK |
| ENVIADO | Tomar para revisión | EN_REVISION | Revisor/Sistema | Asignación válida |
| EN_REVISION | Solicitar corrección | REQUIERE_CORRECCION | Revisor/RRHH | Observaciones obligatorias |
| EN_REVISION | Aprobar | APROBADO | Revisor/RRHH | Reglas normativas cumplidas |
| EN_REVISION | Rechazar | RECHAZADO | Revisor/RRHH | Motivo obligatorio |
| REQUIERE_CORRECCION | Guardar ajustes | REQUIERE_CORRECCION | Solicitante | Mantiene observaciones abiertas |
| REQUIERE_CORRECCION | Reenviar | ENVIADO | Solicitante | Correcciones completas + validación OK |

## 3.2 Transiciones prohibidas (ejemplos)
- BORRADOR → APROBADO (salto no permitido)
- ENVIADO → APROBADO (debe pasar por EN_REVISION)
- APROBADO → cualquier otro estado (terminal)
- RECHAZADO → cualquier otro estado (terminal)

---

## 4) Reglas de consistencia por transición
1. **Toda transición requiere auditoría**:
   - `from_state`, `to_state`, `actor_id`, `rol`, `timestamp`, `comentario`.
2. **Validación obligatoria antes de ENVIADO**:
   - campos requeridos
   - reglas de negocio por tipo de trámite
   - integridad de adjuntos (cuando aplique)
3. **Requiere corrección con observación estructurada**:
   - motivo
   - campo/criterio afectado
   - acción esperada del solicitante
4. **Aprobación condicionada**:
   - cumplimiento normativo y de disponibilidad/saldo/umbrales
   - autorizadores requeridos completos según tipo
5. **Rechazo con motivo obligatorio**:
   - motivo seleccionable + comentario libre

---

## 5) Eventos de dominio sugeridos
- `TRAMITE_BORRADOR_GUARDADO`
- `TRAMITE_ENVIADO`
- `TRAMITE_ASIGNADO_REVISION`
- `TRAMITE_CORRECCION_SOLICITADA`
- `TRAMITE_CORREGIDO_REENVIADO`
- `TRAMITE_APROBADO`
- `TRAMITE_RECHAZADO`

Estos eventos facilitan historial, notificaciones y analítica.

---

## 6) Errores de transición y validación de estado
Códigos sugeridos:
- `STATE_TRANSITION_INVALID`: transición no permitida desde el estado actual.
- `STATE_TERMINAL_LOCKED`: intento de modificar trámite terminal (aprobado/rechazado).
- `STATE_MISSING_REVIEW_ASSIGNMENT`: no existe revisor asignado para pasar a revisión.
- `STATE_CORRECTION_REQUIRED_COMMENT`: falta observación obligatoria para solicitar corrección.
- `STATE_APPROVAL_POLICY_FAILED`: no se cumplen condiciones normativas para aprobar.

Mensaje base UX:
- “No fue posible completar la acción por reglas del estado del trámite. Revisa el detalle e inténtalo nuevamente.”

---

## 7) Diagrama textual de la máquina
```text
BORRADOR
  ├─(enviar, validación OK)──────────────▶ ENVIADO
  │                                         └─(tomar revisión)────────▶ EN_REVISION
  │                                                                        ├─(solicitar corrección)──▶ REQUIERE_CORRECCION
  │                                                                        │                              └─(reenviar)────────▶ ENVIADO
  │                                                                        ├─(aprobar)────────────────▶ APROBADO [terminal]
  │                                                                        └─(rechazar)───────────────▶ RECHAZADO [terminal]
  └─(guardar)────────────────────────────▶ BORRADOR
```

---

## 8) Contrato mínimo de estado (referencial)
```json
{
  "id": "tramite-uuid",
  "tipo": "PASE|VACACIONES|LICENCIA",
  "estado": "BORRADOR|ENVIADO|EN_REVISION|REQUIERE_CORRECCION|APROBADO|RECHAZADO",
  "folio": "string|null",
  "solicitanteId": "uuid",
  "revisorActualId": "uuid|null",
  "observaciones": [
    {
      "actorId": "uuid",
      "rol": "SOLICITANTE|REVISOR|RRHH|SISTEMA",
      "texto": "string",
      "timestamp": "ISO-8601"
    }
  ],
  "historialEstados": [
    {
      "from": "estado",
      "to": "estado",
      "actorId": "uuid",
      "timestamp": "ISO-8601",
      "motivo": "string|null"
    }
  ]
}
```

---

## 9) Criterios de aceptación funcional (para implementación futura)
1. No existe transición fuera de la tabla permitida.
2. Toda acción de cambio de estado genera registro auditable.
3. Correcciones regresan de `REQUIERE_CORRECCION` a `ENVIADO` (nunca directo a aprobado).
4. Estados terminales son inmutables para flujo normal.
5. Las validaciones de negocio se ejecutan antes de envío y antes de aprobación.
