import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'
import { createModuleRequest, listModuleRequests, type ModuleRequest } from './services/modules.service'
import { createPase, listPasesByMatricula } from './services/pases.service'
import type { Role, UserSession } from './types'

const ADMIN_MATRICULA = '99032103'
const ADMIN_NAME = 'Moisés Beltrán Castro'

type ActiveSession = UserSession & {
  isSuperUser: boolean
  displayName: string
}

type ModuleKey = 'pases' | 'vacaciones' | 'licencia'
type ViewKey = 'dashboard' | ModuleKey

type UiStatus = 'draft' | 'enviado' | 'revision' | 'aprobado' | 'rechazado'

type DraftRecord = {
  id: string
  moduleKey: ModuleKey
  detalle: string
  fecha: string
  createdAt: string
}

type ListRecord = {
  id: string
  folio: string
  detalle: string
  fecha: string
  createdAt: string
  uiStatus: UiStatus
}

type ModuleDef = {
  key: ModuleKey
  title: string
  shortTitle: string
  description: string
  formatKey: string
  legalReference: string
  legalReferenceIsPlaceholder?: boolean
  allowedRoles: Role[]
  menu: Array<{ key: string; label: string }>
}

const moduleDefs: ModuleDef[] = [
  {
    key: 'pases',
    title: 'Módulo normativo de Pases',
    shortTitle: 'Pases',
    description: 'Gestión integral de solicitudes de pase con validación y seguimiento de estatus.',
    formatKey: 'F-SICIP-PAS-01 (placeholder)',
    legalReference: 'Referencia normativa en validación por Área de Personal (placeholder etiquetado).',
    legalReferenceIsPlaceholder: true,
    allowedRoles: ['trabajador', 'jefeServicio', 'personal', 'ooad'],
    menu: [
      { key: 'captura', label: 'Captura transaccional' },
      { key: 'historial', label: 'Bandeja y estatus' },
      { key: 'normatividad', label: 'Normatividad' },
    ],
  },
  {
    key: 'vacaciones',
    title: 'Módulo normativo de Vacaciones',
    shortTitle: 'Vacaciones',
    description: 'Solicitud de periodos vacacionales con control por días, observaciones y seguimiento.',
    formatKey: 'F-SICIP-VAC-01 (placeholder)',
    legalReference: 'Contrato Colectivo IMSS y lineamientos internos (placeholder etiquetado).',
    legalReferenceIsPlaceholder: true,
    allowedRoles: ['trabajador', 'personal', 'ooad'],
    menu: [
      { key: 'captura', label: 'Solicitud transaccional' },
      { key: 'historial', label: 'Bandeja y estatus' },
      { key: 'normatividad', label: 'Fundamento' },
    ],
  },
  {
    key: 'licencia',
    title: 'Módulo normativo de Licencia',
    shortTitle: 'Licencia',
    description: 'Registro de licencias con trazabilidad, soporte y criterio normativo.',
    formatKey: 'F-SICIP-LIC-01 (placeholder)',
    legalReference: 'Reglamento Interior de Trabajo y normativa aplicable (placeholder etiquetado).',
    legalReferenceIsPlaceholder: true,
    allowedRoles: ['trabajador', 'jefeServicio', 'personal', 'ooad'],
    menu: [
      { key: 'captura', label: 'Solicitud transaccional' },
      { key: 'historial', label: 'Bandeja y estatus' },
      { key: 'normatividad', label: 'Criterios normativos' },
    ],
  },
]

const roleLabel: Record<Role, string> = {
  trabajador: 'Trabajador',
  jefeServicio: 'Jefe de servicio',
  personal: 'Área de personal',
  ooad: 'OOAD',
}

const statusLabel: Record<UiStatus, string> = {
  draft: 'Draft',
  enviado: 'Enviado',
  revision: 'Revisión',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
}

function toUiStatus(status: ModuleRequest['status']): UiStatus {
  if (status === 'en_revision') return 'revision'
  if (status === 'aprobado') return 'aprobado'
  if (status === 'rechazado') return 'rechazado'
  return 'enviado'
}

function nowIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

function buildDraftRecord(moduleKey: ModuleKey, detalle: string, fecha: string): DraftRecord {
  const createdAt = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    moduleKey,
    detalle,
    fecha,
    createdAt,
  }
}

function formatDate(value: string) {
  return value || 'Sin fecha'
}

function App() {
  const [session, setSession] = useState<ActiveSession | null>(null)
  const [loginError, setLoginError] = useState('')
  const [activeView, setActiveView] = useState<ViewKey>('dashboard')
  const [activeMenuByModule, setActiveMenuByModule] = useState<Record<string, string>>({})

  const [moduleRecords, setModuleRecords] = useState<Record<string, ModuleRequest[]>>({})
  const [draftRecords, setDraftRecords] = useState<Record<string, DraftRecord[]>>({})
  const [feedbackByModule, setFeedbackByModule] = useState<Record<string, string>>({})

  const [paseForm, setPaseForm] = useState({
    tipoPase: 'ordinario',
    fechaInicio: '',
    fechaFin: '',
    horaSalida: '',
    horaRegreso: '',
    motivo: '',
    cubreGuardia: 'No',
    contacto: '',
    observaciones: '',
  })

  const [vacacionesForm, setVacacionesForm] = useState({
    periodo: '',
    fechaInicio: '',
    fechaFin: '',
    diasSolicitados: '',
    domicilio: '',
    telefono: '',
    observaciones: '',
  })

  const [licenciaForm, setLicenciaForm] = useState({
    tipoLicencia: 'administrativa',
    conGoce: 'No',
    fechaInicio: '',
    fechaFin: '',
    motivo: '',
    fundamento: '',
    documentoSoporte: '',
  })

  const availableModules = useMemo(() => {
    if (!session) return []
    if (session.isSuperUser) return moduleDefs
    return moduleDefs.filter((m) => m.allowedRoles.includes(session.role))
  }, [session])

  useEffect(() => {
    const nextMenu: Record<string, string> = {}
    for (const mod of availableModules) {
      nextMenu[mod.key] = mod.menu[0]?.key ?? 'captura'
    }
    setActiveMenuByModule((current) => ({ ...nextMenu, ...current }))
  }, [availableModules])

  useEffect(() => {
    async function loadData() {
      if (!session) return

      const records: Record<string, ModuleRequest[]> = {}
      for (const moduleDef of availableModules) {
        if (moduleDef.key === 'pases') {
          const pases = await listPasesByMatricula(session.matricula)
          records[moduleDef.key] = pases.map((item) => ({
            id: item.id,
            folio: `PASE-${item.id.slice(0, 8).toUpperCase()}`,
            moduleKey: 'pases',
            tipoTramite: 'pase',
            matricula: item.matricula,
            unidad: 'UNIDAD-SIN-DEFINIR',
            detalle: item.motivo,
            fecha: item.fechaInicio,
            createdAt: item.createdAt,
            status: item.status,
          }))
        } else {
          records[moduleDef.key] = await listModuleRequests(session.matricula, moduleDef.key)
        }
      }
      setModuleRecords(records)
      setDraftRecords({})
    }

    void loadData()
  }, [session, availableModules])

  const activeModule = activeView === 'dashboard' ? null : availableModules.find((m) => m.key === activeView) ?? null

  const dashboardStats = useMemo(() => {
    const totalSent = Object.values(moduleRecords).reduce((acc, items) => acc + items.length, 0)
    const totalDrafts = Object.values(draftRecords).reduce((acc, items) => acc + items.length, 0)
    const aprobados = Object.values(moduleRecords)
      .flat()
      .filter((item) => toUiStatus(item.status) === 'aprobado').length

    return { totalSent, totalDrafts, aprobados }
  }, [moduleRecords, draftRecords])

  function onLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)

    const matricula = String(formData.get('matricula') ?? '').trim()
    const correo = String(formData.get('correo') ?? '').trim().toLowerCase()
    const role = String(formData.get('role') ?? '') as Role

    if (!matricula || !correo || !role) {
      setLoginError('Completa matrícula, correo y rol.')
      return
    }

    const isSuperUser = matricula === ADMIN_MATRICULA
    setSession({
      matricula,
      correo,
      role: isSuperUser ? 'ooad' : role,
      isSuperUser,
      displayName: isSuperUser ? ADMIN_NAME : correo,
    })
    setActiveView('dashboard')
    setLoginError('')
  }

  function onLoginAsAdmin() {
    setSession({
      matricula: ADMIN_MATRICULA,
      correo: 'moises@sicip.local',
      role: 'ooad',
      isSuperUser: true,
      displayName: ADMIN_NAME,
    })
    setActiveView('dashboard')
    setLoginError('')
  }

  function onLogout() {
    setSession(null)
    setModuleRecords({})
    setDraftRecords({})
    setFeedbackByModule({})
    setActiveView('dashboard')
  }

  function updateFeedback(moduleKey: ModuleKey, message: string) {
    setFeedbackByModule((current) => ({ ...current, [moduleKey]: message }))
  }

  function saveDraft(moduleKey: ModuleKey, detalle: string, fecha: string) {
    if (!detalle.trim()) return
    setDraftRecords((current) => ({
      ...current,
      [moduleKey]: [buildDraftRecord(moduleKey, detalle.trim(), fecha), ...(current[moduleKey] ?? [])],
    }))
    updateFeedback(moduleKey, 'Borrador guardado correctamente.')
  }

  async function submitPase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session) return

    const required = [paseForm.fechaInicio, paseForm.fechaFin, paseForm.motivo.trim()]
    if (required.some((item) => !item)) {
      updateFeedback('pases', 'Completa los campos obligatorios de la solicitud de pase.')
      return
    }

    const detail = [
      `Tipo: ${paseForm.tipoPase}`,
      `Rango: ${paseForm.fechaInicio} a ${paseForm.fechaFin}`,
      `Horario: ${paseForm.horaSalida || 'NA'} - ${paseForm.horaRegreso || 'NA'}`,
      `Cubre guardia: ${paseForm.cubreGuardia}`,
      `Motivo: ${paseForm.motivo}`,
      `Contacto: ${paseForm.contacto || 'NA'}`,
      `Obs: ${paseForm.observaciones || 'NA'}`,
    ].join(' | ')

    const created = await createPase({
      matricula: session.matricula,
      fechaInicio: paseForm.fechaInicio,
      fechaFin: paseForm.fechaFin,
      motivo: detail,
    })

    const asModuleRequest: ModuleRequest = {
      id: created.id,
      folio: `PASE-${created.id.slice(0, 8).toUpperCase()}`,
      moduleKey: 'pases',
      tipoTramite: 'pase',
      matricula: created.matricula,
      unidad: 'UNIDAD-SIN-DEFINIR',
      detalle: created.motivo,
      fecha: created.fechaInicio,
      createdAt: created.createdAt,
      status: created.status,
    }

    setModuleRecords((current) => ({
      ...current,
      pases: [asModuleRequest, ...(current.pases ?? [])],
    }))

    setPaseForm({
      tipoPase: 'ordinario',
      fechaInicio: '',
      fechaFin: '',
      horaSalida: '',
      horaRegreso: '',
      motivo: '',
      cubreGuardia: 'No',
      contacto: '',
      observaciones: '',
    })
    updateFeedback('pases', 'Solicitud enviada correctamente.')
  }

  async function submitModuleRequest(moduleKey: 'vacaciones' | 'licencia', detalle: string, fecha: string, tipoTramite: string) {
    if (!session || !detalle.trim()) {
      updateFeedback(moduleKey, 'Completa la información requerida antes de enviar.')
      return
    }

    const created = await createModuleRequest({
      moduleKey,
      matricula: session.matricula,
      detalle,
      fecha,
      tipoTramite,
    })

    setModuleRecords((current) => ({
      ...current,
      [moduleKey]: [created, ...(current[moduleKey] ?? [])],
    }))
    updateFeedback(moduleKey, 'Solicitud enviada correctamente.')
  }

  async function submitVacaciones(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const detalle = [
      `Periodo: ${vacacionesForm.periodo}`,
      `Rango: ${vacacionesForm.fechaInicio} a ${vacacionesForm.fechaFin}`,
      `Días solicitados: ${vacacionesForm.diasSolicitados}`,
      `Domicilio: ${vacacionesForm.domicilio || 'NA'}`,
      `Teléfono: ${vacacionesForm.telefono || 'NA'}`,
      `Obs: ${vacacionesForm.observaciones || 'NA'}`,
    ].join(' | ')

    await submitModuleRequest('vacaciones', detalle, vacacionesForm.fechaInicio, 'solicitud_vacaciones')
    setVacacionesForm({
      periodo: '',
      fechaInicio: '',
      fechaFin: '',
      diasSolicitados: '',
      domicilio: '',
      telefono: '',
      observaciones: '',
    })
  }

  async function submitLicencia(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const detalle = [
      `Tipo: ${licenciaForm.tipoLicencia}`,
      `Con goce: ${licenciaForm.conGoce}`,
      `Rango: ${licenciaForm.fechaInicio} a ${licenciaForm.fechaFin}`,
      `Motivo: ${licenciaForm.motivo}`,
      `Fundamento: ${licenciaForm.fundamento || 'NA'}`,
      `Soporte: ${licenciaForm.documentoSoporte || 'NA'}`,
    ].join(' | ')

    await submitModuleRequest('licencia', detalle, licenciaForm.fechaInicio, 'solicitud_licencia')
    setLicenciaForm({
      tipoLicencia: 'administrativa',
      conGoce: 'No',
      fechaInicio: '',
      fechaFin: '',
      motivo: '',
      fundamento: '',
      documentoSoporte: '',
    })
  }

  function moduleListRecords(moduleKey: ModuleKey): ListRecord[] {
    const sent = (moduleRecords[moduleKey] ?? []).map((item) => ({
      id: item.id,
      folio: item.folio,
      detalle: item.detalle,
      fecha: item.fecha,
      createdAt: item.createdAt,
      uiStatus: toUiStatus(item.status),
    }))

    const drafts = (draftRecords[moduleKey] ?? []).map((item) => ({
      id: item.id,
      folio: `DRAFT-${item.id.slice(0, 8).toUpperCase()}`,
      detalle: item.detalle,
      fecha: item.fecha,
      createdAt: item.createdAt,
      uiStatus: 'draft' as const,
    }))

    return [...drafts, ...sent].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  }

  function renderCapture(moduleKey: ModuleKey) {
    if (moduleKey === 'pases') {
      return (
        <form className="form" onSubmit={submitPase}>
          <div className="form-grid two-cols">
            <label>
              Tipo de pase
              <select
                value={paseForm.tipoPase}
                onChange={(e) => setPaseForm((c) => ({ ...c, tipoPase: e.target.value }))}
              >
                <option value="ordinario">Ordinario</option>
                <option value="extraordinario">Extraordinario</option>
                <option value="comision">Comisión</option>
              </select>
            </label>
            <label>
              Cubre guardia
              <select
                value={paseForm.cubreGuardia}
                onChange={(e) => setPaseForm((c) => ({ ...c, cubreGuardia: e.target.value }))}
              >
                <option value="No">No</option>
                <option value="Sí">Sí</option>
              </select>
            </label>
            <label>
              Fecha inicio
              <input type="date" value={paseForm.fechaInicio} onChange={(e) => setPaseForm((c) => ({ ...c, fechaInicio: e.target.value }))} />
            </label>
            <label>
              Fecha fin
              <input type="date" value={paseForm.fechaFin} onChange={(e) => setPaseForm((c) => ({ ...c, fechaFin: e.target.value }))} />
            </label>
            <label>
              Hora salida
              <input type="time" value={paseForm.horaSalida} onChange={(e) => setPaseForm((c) => ({ ...c, horaSalida: e.target.value }))} />
            </label>
            <label>
              Hora regreso
              <input type="time" value={paseForm.horaRegreso} onChange={(e) => setPaseForm((c) => ({ ...c, horaRegreso: e.target.value }))} />
            </label>
          </div>
          <label>
            Motivo
            <textarea rows={3} value={paseForm.motivo} onChange={(e) => setPaseForm((c) => ({ ...c, motivo: e.target.value }))} />
          </label>
          <div className="form-grid two-cols">
            <label>
              Contacto durante ausencia
              <input value={paseForm.contacto} onChange={(e) => setPaseForm((c) => ({ ...c, contacto: e.target.value }))} placeholder="Teléfono o extensión" />
            </label>
            <label>
              Observaciones adicionales
              <input value={paseForm.observaciones} onChange={(e) => setPaseForm((c) => ({ ...c, observaciones: e.target.value }))} />
            </label>
          </div>
          <div className="actions-row">
            <button type="button" className="secondary" onClick={() => saveDraft('pases', paseForm.motivo, paseForm.fechaInicio || nowIsoDate())}>
              Guardar draft
            </button>
            <button type="submit">Enviar solicitud</button>
          </div>
          {feedbackByModule.pases && <p className="info-msg">{feedbackByModule.pases}</p>}
        </form>
      )
    }

    if (moduleKey === 'vacaciones') {
      return (
        <form className="form" onSubmit={submitVacaciones}>
          <div className="form-grid two-cols">
            <label>
              Periodo laboral
              <input value={vacacionesForm.periodo} onChange={(e) => setVacacionesForm((c) => ({ ...c, periodo: e.target.value }))} placeholder="Ej. 2025-2026" />
            </label>
            <label>
              Días solicitados
              <input type="number" min={1} value={vacacionesForm.diasSolicitados} onChange={(e) => setVacacionesForm((c) => ({ ...c, diasSolicitados: e.target.value }))} />
            </label>
            <label>
              Fecha inicio
              <input type="date" value={vacacionesForm.fechaInicio} onChange={(e) => setVacacionesForm((c) => ({ ...c, fechaInicio: e.target.value }))} />
            </label>
            <label>
              Fecha fin
              <input type="date" value={vacacionesForm.fechaFin} onChange={(e) => setVacacionesForm((c) => ({ ...c, fechaFin: e.target.value }))} />
            </label>
            <label>
              Domicilio durante vacaciones
              <input value={vacacionesForm.domicilio} onChange={(e) => setVacacionesForm((c) => ({ ...c, domicilio: e.target.value }))} />
            </label>
            <label>
              Teléfono de contacto
              <input value={vacacionesForm.telefono} onChange={(e) => setVacacionesForm((c) => ({ ...c, telefono: e.target.value }))} />
            </label>
          </div>
          <label>
            Observaciones
            <textarea rows={3} value={vacacionesForm.observaciones} onChange={(e) => setVacacionesForm((c) => ({ ...c, observaciones: e.target.value }))} />
          </label>
          <div className="actions-row">
            <button type="button" className="secondary" onClick={() => saveDraft('vacaciones', `Periodo ${vacacionesForm.periodo} · ${vacacionesForm.diasSolicitados} días`, vacacionesForm.fechaInicio || nowIsoDate())}>
              Guardar draft
            </button>
            <button type="submit">Enviar solicitud</button>
          </div>
          {feedbackByModule.vacaciones && <p className="info-msg">{feedbackByModule.vacaciones}</p>}
        </form>
      )
    }

    return (
      <form className="form" onSubmit={submitLicencia}>
        <div className="form-grid two-cols">
          <label>
            Tipo de licencia
            <select
              value={licenciaForm.tipoLicencia}
              onChange={(e) => setLicenciaForm((c) => ({ ...c, tipoLicencia: e.target.value }))}
            >
              <option value="administrativa">Administrativa</option>
              <option value="medica">Médica</option>
              <option value="maternidad_paternidad">Maternidad / Paternidad</option>
              <option value="cuidados">Cuidados familiares</option>
            </select>
          </label>
          <label>
            Con goce de sueldo
            <select
              value={licenciaForm.conGoce}
              onChange={(e) => setLicenciaForm((c) => ({ ...c, conGoce: e.target.value }))}
            >
              <option value="No">No</option>
              <option value="Sí">Sí</option>
            </select>
          </label>
          <label>
            Fecha inicio
            <input type="date" value={licenciaForm.fechaInicio} onChange={(e) => setLicenciaForm((c) => ({ ...c, fechaInicio: e.target.value }))} />
          </label>
          <label>
            Fecha fin
            <input type="date" value={licenciaForm.fechaFin} onChange={(e) => setLicenciaForm((c) => ({ ...c, fechaFin: e.target.value }))} />
          </label>
          <label>
            Documento soporte
            <input value={licenciaForm.documentoSoporte} onChange={(e) => setLicenciaForm((c) => ({ ...c, documentoSoporte: e.target.value }))} placeholder="Folio, URL o referencia" />
          </label>
          <label>
            Fundamento normativo
            <input value={licenciaForm.fundamento} onChange={(e) => setLicenciaForm((c) => ({ ...c, fundamento: e.target.value }))} />
          </label>
        </div>
        <label>
          Motivo / justificación
          <textarea rows={3} value={licenciaForm.motivo} onChange={(e) => setLicenciaForm((c) => ({ ...c, motivo: e.target.value }))} />
        </label>
        <div className="actions-row">
          <button type="button" className="secondary" onClick={() => saveDraft('licencia', licenciaForm.motivo, licenciaForm.fechaInicio || nowIsoDate())}>
            Guardar draft
          </button>
          <button type="submit">Enviar solicitud</button>
        </div>
        {feedbackByModule.licencia && <p className="info-msg">{feedbackByModule.licencia}</p>}
      </form>
    )
  }

  function renderHistory(moduleKey: ModuleKey) {
    const records = moduleListRecords(moduleKey)
    if (!records.length) {
      return <p className="muted">Sin movimientos registrados.</p>
    }

    return (
      <div className="table-wrap">
        <table className="status-table">
          <thead>
            <tr>
              <th>Folio</th>
              <th>Fecha</th>
              <th>Detalle</th>
              <th>Estatus</th>
            </tr>
          </thead>
          <tbody>
            {records.map((item) => (
              <tr key={item.id}>
                <td>{item.folio}</td>
                <td>{formatDate(item.fecha)}</td>
                <td>{item.detalle}</td>
                <td>
                  <span className={`status-pill status-${item.uiStatus}`}>{statusLabel[item.uiStatus]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>SICIP · Portal Institucional</h1>
          <p>Sistema Integral de Captura de Información de Personal</p>
        </div>
        {session && (
          <button className="secondary" type="button" onClick={onLogout}>
            Cerrar sesión
          </button>
        )}
      </header>

      {!session ? (
        <section className="card login-card">
          <h2>Ingreso al sistema</h2>
          <form className="form" onSubmit={onLoginSubmit}>
            <label>
              Matrícula
              <input name="matricula" placeholder="Ej. 12345678" />
            </label>
            <label>
              Correo
              <input name="correo" type="email" placeholder="nombre@imss.gob.mx" />
            </label>
            <label>
              Rol
              <select name="role" defaultValue="">
                <option value="" disabled>
                  Selecciona un rol
                </option>
                <option value="trabajador">Trabajador</option>
                <option value="jefeServicio">Jefe de servicio</option>
                <option value="personal">Área de personal</option>
                <option value="ooad">OOAD</option>
              </select>
            </label>
            {loginError && <p className="error">{loginError}</p>}
            <button type="submit">Entrar</button>
            <button className="secondary" type="button" onClick={onLoginAsAdmin}>
              Entrar como Moisés (acceso máximo)
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="card panel-card">
            <h2>Panel de sesión</h2>
            <p>
              Usuario: <strong>{session.displayName}</strong> · matrícula <strong>{session.matricula}</strong> ·{' '}
              <strong>{session.isSuperUser ? 'Acceso Máximo' : roleLabel[session.role]}</strong>
            </p>
          </section>

          {activeView === 'dashboard' ? (
            <>
              <section className="card metrics-grid">
                <article>
                  <h4>Solicitudes enviadas</h4>
                  <strong>{dashboardStats.totalSent}</strong>
                </article>
                <article>
                  <h4>Drafts locales</h4>
                  <strong>{dashboardStats.totalDrafts}</strong>
                </article>
                <article>
                  <h4>Aprobadas</h4>
                  <strong>{dashboardStats.aprobados}</strong>
                </article>
              </section>

              <section className="card">
                <h2>Dashboard de módulos</h2>
                <div className="dashboard-grid">
                  {availableModules.map((moduleDef) => (
                    <article key={moduleDef.key} className="module-card">
                      <div>
                        <h3>{moduleDef.shortTitle}</h3>
                        <p>{moduleDef.description}</p>
                      </div>
                      <button type="button" onClick={() => setActiveView(moduleDef.key)}>
                        Entrar al módulo
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            </>
          ) : (
            activeModule && (
              <section className="card module-layout">
                <aside className="module-sidebar">
                  <button type="button" className="secondary" onClick={() => setActiveView('dashboard')}>
                    ← Volver al dashboard
                  </button>
                  <h3>{activeModule.shortTitle}</h3>
                  <nav className="module-menu">
                    {activeModule.menu.map((menuItem) => {
                      const currentMenu = activeMenuByModule[activeModule.key] ?? activeModule.menu[0]?.key
                      return (
                        <button
                          type="button"
                          key={menuItem.key}
                          className={currentMenu === menuItem.key ? 'active' : 'secondary'}
                          onClick={() => setActiveMenuByModule((current) => ({ ...current, [activeModule.key]: menuItem.key }))}
                        >
                          {menuItem.label}
                        </button>
                      )
                    })}
                  </nav>
                </aside>

                <div className="module-content">
                  <header className="module-header">
                    <h2>{activeModule.title}</h2>
                    <p>
                      <strong>Clave de formato:</strong> {activeModule.formatKey}
                    </p>
                    <p>
                      <strong>Referencia normativa:</strong> {activeModule.legalReference}{' '}
                      {activeModule.legalReferenceIsPlaceholder && <span className="tag">Placeholder</span>}
                    </p>
                  </header>

                  {(activeMenuByModule[activeModule.key] ?? activeModule.menu[0]?.key) === 'normatividad' ? (
                    <article className="panel-subcard">
                      <h4>Ficha normativa del módulo</h4>
                      <p className="muted">
                        Esta sección concentra la clave del formato, fundamento legal y notas de actualización para {activeModule.shortTitle}.
                      </p>
                    </article>
                  ) : (activeMenuByModule[activeModule.key] ?? activeModule.menu[0]?.key) === 'historial' ? (
                    <article className="panel-subcard">
                      <h4>Bandeja de estatus</h4>
                      {renderHistory(activeModule.key)}
                    </article>
                  ) : (
                    <article className="panel-subcard">
                      <h4>Captura transaccional</h4>
                      {renderCapture(activeModule.key)}
                    </article>
                  )}
                </div>
              </section>
            )
          )}
        </>
      )}
    </main>
  )
}

export default App
