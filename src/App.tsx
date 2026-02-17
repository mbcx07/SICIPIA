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
    description: 'Gestión de solicitudes de pase del personal y seguimiento de estatus.',
    formatKey: 'F-SICIP-PAS-01 (placeholder)',
    legalReference: 'Referencia normativa en validación por Área de Personal (placeholder etiquetado).',
    legalReferenceIsPlaceholder: true,
    allowedRoles: ['trabajador', 'jefeServicio', 'personal', 'ooad'],
    menu: [
      { key: 'captura', label: 'Captura de pase' },
      { key: 'historial', label: 'Historial de pases' },
      { key: 'normatividad', label: 'Normatividad' },
    ],
  },
  {
    key: 'vacaciones',
    title: 'Módulo normativo de Vacaciones',
    shortTitle: 'Vacaciones',
    description: 'Solicitud y control de días a cuenta de vacaciones del trabajador.',
    formatKey: 'F-SICIP-VAC-01 (placeholder)',
    legalReference: 'Contrato Colectivo IMSS y lineamientos internos (placeholder etiquetado).',
    legalReferenceIsPlaceholder: true,
    allowedRoles: ['trabajador', 'personal', 'ooad'],
    menu: [
      { key: 'captura', label: 'Nueva solicitud' },
      { key: 'seguimiento', label: 'Seguimiento' },
      { key: 'normatividad', label: 'Fundamento' },
    ],
  },
  {
    key: 'licencia',
    title: 'Módulo normativo de Licencia',
    shortTitle: 'Licencia',
    description: 'Registro de solicitudes de licencia con evidencia y motivo.',
    formatKey: 'F-SICIP-LIC-01 (placeholder)',
    legalReference: 'Reglamento Interior de Trabajo y normativa aplicable (placeholder etiquetado).',
    legalReferenceIsPlaceholder: true,
    allowedRoles: ['trabajador', 'jefeServicio', 'personal', 'ooad'],
    menu: [
      { key: 'captura', label: 'Solicitar licencia' },
      { key: 'validacion', label: 'Validación interna' },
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

function App() {
  const [session, setSession] = useState<ActiveSession | null>(null)
  const [loginError, setLoginError] = useState('')
  const [activeView, setActiveView] = useState<'dashboard' | ModuleKey>('dashboard')

  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [motivo, setMotivo] = useState('')

  const [moduleRecords, setModuleRecords] = useState<Record<string, ModuleRequest[]>>({})
  const [detalleByModule, setDetalleByModule] = useState<Record<string, string>>({})
  const [fechaByModule, setFechaByModule] = useState<Record<string, string>>({})
  const [activeMenuByModule, setActiveMenuByModule] = useState<Record<string, string>>({})

  const availableModules = useMemo(() => {
    if (!session) return []
    if (session.isSuperUser) return moduleDefs
    return moduleDefs.filter((m) => m.allowedRoles.includes(session.role))
  }, [session])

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
            detalle: `${item.motivo} (${item.fechaInicio} a ${item.fechaFin})`,
            fecha: item.fechaInicio,
            createdAt: item.createdAt,
            status: item.status,
          }))
        } else {
          records[moduleDef.key] = await listModuleRequests(session.matricula, moduleDef.key)
        }
      }
      setModuleRecords(records)

      const nextMenu: Record<string, string> = {}
      for (const mod of availableModules) {
        nextMenu[mod.key] = mod.menu[0]?.key ?? 'captura'
      }
      setActiveMenuByModule((current) => ({ ...nextMenu, ...current }))
    }

    void loadData()
  }, [session, availableModules])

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
    setFechaInicio('')
    setFechaFin('')
    setMotivo('')
    setModuleRecords({})
    setActiveView('dashboard')
  }

  async function onCreatePase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session || !fechaInicio || !fechaFin || !motivo.trim()) return

    const created = await createPase({
      matricula: session.matricula,
      fechaInicio,
      fechaFin,
      motivo,
    })

    const asModuleRequest: ModuleRequest = {
      id: created.id,
      folio: `PASE-${created.id.slice(0, 8).toUpperCase()}`,
      moduleKey: 'pases',
      tipoTramite: 'pase',
      matricula: created.matricula,
      unidad: 'UNIDAD-SIN-DEFINIR',
      detalle: `${created.motivo} (${created.fechaInicio} a ${created.fechaFin})`,
      fecha: created.fechaInicio,
      createdAt: created.createdAt,
      status: created.status,
    }

    setModuleRecords((current) => ({
      ...current,
      pases: [asModuleRequest, ...(current.pases ?? [])],
    }))

    setFechaInicio('')
    setFechaFin('')
    setMotivo('')
  }

  async function onCreateModuleRequest(moduleKey: Exclude<ModuleKey, 'pases'>) {
    if (!session) return
    const detalle = (detalleByModule[moduleKey] ?? '').trim()
    const fecha = fechaByModule[moduleKey] ?? ''
    if (!detalle) return

    const created = await createModuleRequest({
      moduleKey,
      matricula: session.matricula,
      detalle,
      fecha,
    })

    setModuleRecords((current) => ({
      ...current,
      [moduleKey]: [created, ...(current[moduleKey] ?? [])],
    }))
    setDetalleByModule((current) => ({ ...current, [moduleKey]: '' }))
    setFechaByModule((current) => ({ ...current, [moduleKey]: '' }))
  }

  const activeModule = activeView === 'dashboard' ? null : availableModules.find((m) => m.key === activeView) ?? null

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
        <section className="card">
          <h2>Ingreso</h2>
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
            <section className="card">
              <h2>Dashboard de módulos</h2>
              <div className="dashboard-grid">
                {availableModules.map((moduleDef) => (
                  <article key={moduleDef.key} className="module-card">
                    <h3>{moduleDef.shortTitle}</h3>
                    <p>{moduleDef.description}</p>
                    <button type="button" onClick={() => setActiveView(moduleDef.key)}>
                      Entrar al módulo
                    </button>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            activeModule && (
              <section className="card module-layout">
                <aside className="module-sidebar">
                  <button type="button" className="secondary" onClick={() => setActiveView('dashboard')}>
                    ← Volver al dashboard
                  </button>
                  <h3>{activeModule.shortTitle}</h3>
                  <nav className="module-menu">
                    {activeModule.menu.map((menuItem) => (
                      <button
                        type="button"
                        key={menuItem.key}
                        className={activeMenuByModule[activeModule.key] === menuItem.key ? 'active' : 'secondary'}
                        onClick={() =>
                          setActiveMenuByModule((current) => ({
                            ...current,
                            [activeModule.key]: menuItem.key,
                          }))
                        }
                      >
                        {menuItem.label}
                      </button>
                    ))}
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
                        Esta sección concentra la clave del formato, fundamento legal y notas de actualización para{' '}
                        {activeModule.shortTitle}.
                      </p>
                    </article>
                  ) : (
                    <>
                      {activeModule.key === 'pases' ? (
                        <form className="form" onSubmit={onCreatePase}>
                          <label>
                            Fecha inicio
                            <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} />
                          </label>
                          <label>
                            Fecha fin
                            <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} />
                          </label>
                          <label>
                            Motivo
                            <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={3} />
                          </label>
                          <button type="submit">Registrar solicitud de pase</button>
                        </form>
                      ) : (
                        <div className="form">
                          <label>
                            Fecha
                            <input
                              type="date"
                              value={fechaByModule[activeModule.key] ?? ''}
                              onChange={(e) =>
                                setFechaByModule((current) => ({ ...current, [activeModule.key]: e.target.value }))
                              }
                            />
                          </label>
                          <label>
                            Detalle de la solicitud
                            <textarea
                              rows={3}
                              value={detalleByModule[activeModule.key] ?? ''}
                              onChange={(e) =>
                                setDetalleByModule((current) => ({ ...current, [activeModule.key]: e.target.value }))
                              }
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              if (activeModule.key !== 'pases') {
                                void onCreateModuleRequest(activeModule.key)
                              }
                            }}
                          >
                            Registrar solicitud de {activeModule.shortTitle.toLowerCase()}
                          </button>
                        </div>
                      )}

                      <article className="panel-subcard">
                        <h4>Historial</h4>
                        <ul>
                          {(moduleRecords[activeModule.key] ?? []).map((item) => (
                            <li key={item.id}>
                              {item.fecha || 'Sin fecha'} · {item.detalle} · {item.status}
                            </li>
                          ))}
                        </ul>
                      </article>
                    </>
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
