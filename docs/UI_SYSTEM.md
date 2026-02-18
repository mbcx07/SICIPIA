# SICIP UI System v1.0

**Objetivo:** establecer un sistema visual institucional (base verde) consistente, accesible y escalable para implementar en React.

**Referencia de ideación:** patrones de claridad, jerarquía y densidad controlada inspirados en Google AI Studio (paneles limpios, navegación evidente, feedback inmediato), adaptados a contexto gubernamental/administrativo.

---

## 1) Principios de diseño

1. **Claridad operativa:** siempre debe quedar claro qué hacer, qué estado tiene un trámite y qué falta.
2. **Consistencia transaccional:** mismos patrones para Pases, Vacaciones y Licencia.
3. **Feedback inmediato:** cada acción debe devolver estado (cargando, éxito, error, pendiente).
4. **Accesibilidad por defecto:** contraste AA, foco visible, navegación por teclado.
5. **Escalabilidad modular:** componentes reutilizables para crecimiento por módulos.

---

## 2) Tokens de diseño (institucional verde)

> Recomendación React: exponer tokens como CSS variables en `:root` + tipado TS para temas.

### 2.1 Paleta de color

```css
:root {
  /* Marca */
  --sicip-green-900: #0B3D2E;
  --sicip-green-800: #0F5A43;
  --sicip-green-700: #127355;
  --sicip-green-600: #178B65;
  --sicip-green-500: #22A06B; /* principal */
  --sicip-green-400: #4DBB86;
  --sicip-green-300: #7FD0A8;
  --sicip-green-200: #B6E5CE;
  --sicip-green-100: #E5F6EE;
  --sicip-green-050: #F4FBF7;

  /* Neutros */
  --neutral-900: #111827;
  --neutral-800: #1F2937;
  --neutral-700: #374151;
  --neutral-600: #4B5563;
  --neutral-500: #6B7280;
  --neutral-400: #9CA3AF;
  --neutral-300: #D1D5DB;
  --neutral-200: #E5E7EB;
  --neutral-100: #F3F4F6;
  --neutral-050: #F9FAFB;
  --white: #FFFFFF;

  /* Estado */
  --info-600: #2563EB;
  --info-100: #DBEAFE;
  --warning-600: #B45309;
  --warning-100: #FEF3C7;
  --danger-600: #B91C1C;
  --danger-100: #FEE2E2;
  --success-600: #15803D;
  --success-100: #DCFCE7;
}
```

### 2.2 Semánticos

```css
:root {
  --bg-page: var(--neutral-050);
  --bg-surface: var(--white);
  --bg-surface-alt: var(--sicip-green-050);
  --text-primary: var(--neutral-900);
  --text-secondary: var(--neutral-600);
  --text-inverse: var(--white);
  --border-default: var(--neutral-200);
  --border-strong: var(--neutral-300);

  --action-primary-bg: var(--sicip-green-600);
  --action-primary-bg-hover: var(--sicip-green-700);
  --action-primary-text: var(--white);

  --focus-ring: #0EA5E9;
}
```

### 2.3 Tipografía

- **Familia:** `Inter` (fallback: `system-ui, Segoe UI, Roboto, Arial`)
- **Escala recomendada:**
  - Display (solo dashboard): 32/40 semibold
  - H1: 28/36 semibold
  - H2: 24/32 semibold
  - H3: 20/28 semibold
  - Título sección: 18/26 medium
  - Body: 14/22 regular
  - Body compact: 13/20 regular
  - Caption: 12/18 medium

### 2.4 Espaciado, radios y sombras

- **Grid base:** múltiplos de 4
- **Escala spacing:** 4, 8, 12, 16, 20, 24, 32, 40, 48
- **Radius:**
  - XS 6px (inputs)
  - SM 8px (botones)
  - MD 12px (cards)
  - LG 16px (paneles)
- **Sombras:**
  - `shadow-1`: `0 1px 2px rgba(16,24,40,.06)`
  - `shadow-2`: `0 8px 24px rgba(16,24,40,.08)`

### 2.5 Breakpoints

- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px
- `2xl`: 1536px

---

## 3) Componentes base

## 3.1 Navegación y layout

- **AppShell**
  - Header superior (logo SICIP, buscador opcional, usuario)
  - Sidebar de módulos (colapsable)
  - Contenedor principal con breadcrumbs
- **Sidebar Item**
  - icono + etiqueta
  - estado `active` con barra izquierda verde y fondo `green-050`

## 3.2 Cards

- **Card Base**: padding 16/20, radius 12, borde neutro, sombra 1.
- **Card KPI**: título, valor principal, delta (↑↓), sparkline opcional.
- **Card Estado Trámite**: número expediente, etapa actual, badge de estado, CTA.

## 3.3 Tablas

- Altura fila: 44px (desktop), 52px (touch)
- Encabezado sticky en bandejas extensas
- Estados de fila: hover suave (`neutral-050`), seleccionada (`green-050`)
- Acciones por fila: menú kebab + acción primaria contextual
- Paginación inferior con conteo visible

## 3.4 Badges / Chips de estado

- **Pendiente:** fondo warning-100 / texto warning-600
- **En revisión:** fondo info-100 / texto info-600
- **Aprobado:** fondo success-100 / texto success-600
- **Rechazado/Observado:** fondo danger-100 / texto danger-600
- **Borrador:** fondo neutral-100 / texto neutral-700

## 3.5 Formularios

- **Input/Select/Datepicker/Textarea**
  - Altura 40px (compact) / 44px (default)
  - Label siempre visible
  - Ayuda contextual bajo campo
  - Error inline + icono
- **Reglas UX**
  - Validación al `blur` + previa al submit
  - Campos obligatorios marcados con `*`
  - Agrupar campos en secciones lógicas (Datos personales, Fechas, Sustento)
- **Carga documental**
  - Dropzone con estados: vacío, arrastre, cargando, subido, error

## 3.6 Botones

- **Primary:** acción principal del paso
- **Secondary:** acción alternativa
- **Tertiary/Ghost:** acciones de baja jerarquía
- **Danger:** solo acciones destructivas (anular/eliminar)

---

## 4) Estados UX transversales

## 4.1 Cargando

- Skeletons para tarjetas y tabla (evitar spinners largos aislados)
- Botones bloqueados con texto contextual: `Guardando...`, `Enviando...`
- Si > 8s, mostrar mensaje de progreso: `Estamos procesando su solicitud`.

## 4.2 Vacío

- Mensaje orientado a acción (no solo “sin datos”)
- Incluir CTA primario
- Ejemplo: `Aún no tiene solicitudes de vacaciones. Cree la primera para iniciar el flujo.`

## 4.3 Error

- Error inline por campo + resumen superior en formularios largos
- Toast para errores no bloqueantes
- Panel de error bloqueante con botón `Reintentar`
- Texto humano + código técnico colapsable

## 4.4 Éxito

- Confirmación clara: número de trámite/expediente generado
- Próximo paso explícito: `Puede hacer seguimiento en Bandeja > Mis solicitudes`
- Animación breve de confirmación (200–300ms)

---

## 5) Microinteracciones recomendadas

1. **Hover en filas y cards** con elevación mínima (shadow-1 → shadow-2 suave).
2. **Transición de estado de badge** (150ms) al aprobar/rechazar.
3. **Progress stepper** con avance animado en flujos transaccionales.
4. **Autoguardado visual** en formularios extensos (`Guardado hace 12s`).
5. **Toast apilable** con autocierre 4s + opción “Ver detalle”.
6. **Confirmación segura** en acciones críticas (doble intención).

**Motion tokens sugeridos**
- duración rápida: 120ms
- duración base: 180ms
- easing: `cubic-bezier(.2,.8,.2,1)`

---

## 6) Accesibilidad y calidad

- Contraste mínimo AA en texto y controles.
- Foco visible de 2px (`--focus-ring`) en todos los elementos interactivos.
- Navegación completa con teclado (tab/shift+tab/enter/space).
- Labels asociadas a inputs (`for`/`id` o `aria-labelledby`).
- Mensajes de error compatibles con lectores (`aria-live="polite"`).

---

## 7) Guía de implementación en React (sin tocar código aún)

## 7.1 Estructura recomendada

- `src/design/tokens.ts` (tipado de tokens)
- `src/design/theme.css` (variables CSS)
- `src/components/ui/*` (Button, Badge, Card, Table, FormField)
- `src/features/*` (Pases, Vacaciones, Licencia, Revisión)

## 7.2 Convención de componentes

- Componente visual puro + contenedor de lógica por feature
- Props semánticas (`status="approved"`, `variant="primary"`)
- Evitar estilos inline; centralizar en sistema de tokens

## 7.3 Criterios de aceptación UI

1. Misma semántica de color/estado en todos los módulos
2. Formularios consistentes en labels, validación y mensajes
3. Responsivo funcional desde 1024px (mínimo operativo) y móvil consultivo
4. Todas las pantallas con estados: loading, empty, error, success

---

## 8) Checklist de adopción

- [ ] Tokens aplicados globalmente
- [ ] Componentes base homologados
- [ ] Estados UX implementados en pantallas críticas
- [ ] Contrast/accessibility audit básico superado
- [ ] Manual breve de uso para equipo de desarrollo
