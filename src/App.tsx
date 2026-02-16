import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'
import { createModuleRequest, listModuleRequests, type ModuleRequest } from './services/modules.service'
import { createPase, listPasesByMatricula } from './services/pases.service'
import type { PaseRequest, Role, UserSession } from './types'

const ADMIN_MATRICULA = '99032103'
const ADMIN_NAME = 'Moisés Beltrán Castro'

type ActiveSession = UserSession & {
  isSuperUser: boolean
  displayName: string
}

type ModuleDef = {
  key: string
  label: string
  area: 'trabajador' | 'jefeServicio' | 'personal' | 'ooad'
}

const moduleDefs: ModuleDef[] = [
  { key: 'licencia', label: 'Solicitud de Licencia', area: 'trabajador' },
  { key: 'vacaciones', label: 'Solicitud de día a cuenta de vacaciones', area: 'trabajador' },
  { key: 'estatusReclamaciones', label: 'Estatus de entrega y reclamaciones', area: 'trabajador' },
  { key: 'tiempoExtra', label: 'Solicitud de Tiempo Extra', area: 'jefeServicio' },
  { key: 'guardiaFestiva', label: 'Solicitud de Pago de Guardia Festiva', area: 'jefeServicio' },
  { key: 'sustitucion', label: 'Solicitud de Sustitución', area: 'jefeServicio' },
  { key: 'nivelacion', label: 'Solicitud de Nivelación', area: 'jefeServicio' },
  { key: 'recepcionDocs', label: 'Recepción de documentos', area: 'personal' },
  { key: 'reclamaciones', label: 'Solicitud de reclamaciones', area: 'personal' },
  { key: 'xlsx', label: 'Actualización masiva (XLSX)', area: 'personal' },
  { key: 'catalogos', label: 'Catálogos: categorías y tipos de documento', area: 'personal' },
  { key: 'gestionGlobal', label: 'Gestión global de reclamaciones y críticas de nómina', area: 'ooad' },
  { key: 'seguimientoQr', label: 'Recepción/seguimiento global por QR', area: 'ooad' },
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

  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [motivo, setMotivo] = useState('')
  const [misPases, setMisPases] = useState<PaseRequest[]>([])

  const [moduleRecords, setModuleRecords] = useState<Record<string, ModuleRequest[]>>({})
  const [detalleByModule, setDetalleByModule] = useState<Record<string, string>>({})
  const [fechaByModule, setFechaByModule] = useState<Record<string, string>>({})

  const availableModules = useMemo(() => {
    if (!session) return []
    if (session.isSuperUser) return moduleDefs

    const areasByRole: Record<Role, ModuleDef['area'][]> = {
      trabajador: ['trabajador'],
      jefeServicio: ['jefeServicio'],
      personal: ['personal'],
      ooad: ['ooad'],
    }

    return moduleDefs.filter((m) => areasByRole[session.role].includes(m.area))
  }, [session])

  useEffect(() => {
    async function loadData() {
      if (!session) return

      const pases = await listPasesByMatricula(session.matricula)
      setMisPases(pases)

      const records: Record<string, ModuleRequest[]> = {}
      for (const moduleDef of availableModules) {
        records[moduleDef.key] = await listModuleRequests(session.matricula, moduleDef.key)
      }
      setModuleRecords(records)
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
    setLoginError('')
  }

  function onLogout() {
    setSession(null)
    setFechaInicio('')
    setFechaFin('')
    setMotivo('')
    setModuleRecords({})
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

    setMisPases((current) => [created, ...current])
    setFechaInicio('')
    setFechaFin('')
    setMotivo('')
  }

  async function onCreateModuleRequest(moduleKey: string) {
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

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>SICIP</h1>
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
          <section className="card">
            <h2>Panel</h2>
            <p>
              Sesión activa: <strong>{session.displayName}</strong> · matrícula <strong>{session.matricula}</strong> ·{' '}
              <strong>{session.isSuperUser ? 'Acceso Máximo' : roleLabel[session.role]}</strong>
            </p>
          </section>

          <section className="card">
            <h2>Solicitudes de Pases</h2>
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
              <button type="submit">Crear solicitud</button>
            </form>
            <ul>
              {misPases.map((pase) => (
                <li key={pase.id}>
                  {pase.fechaInicio} → {pase.fechaFin} · {pase.motivo} · {pase.status}
                </li>
              ))}
            </ul>
          </section>

          {availableModules.map((moduleDef) => (
            <section className="card" key={moduleDef.key}>
              <h2>{moduleDef.label}</h2>
              <div className="form">
                <label>
                  Fecha
                  <input
                    type="date"
                    value={fechaByModule[moduleDef.key] ?? ''}
                    onChange={(e) => setFechaByModule((current) => ({ ...current, [moduleDef.key]: e.target.value }))}
                  />
                </label>
                <label>
                  Detalle
                  <textarea
                    rows={3}
                    value={detalleByModule[moduleDef.key] ?? ''}
                    onChange={(e) => setDetalleByModule((current) => ({ ...current, [moduleDef.key]: e.target.value }))}
                  />
                </label>
                <button type="button" onClick={() => onCreateModuleRequest(moduleDef.key)}>
                  Registrar
                </button>
              </div>

              <ul>
                {(moduleRecords[moduleDef.key] ?? []).map((item) => (
                  <li key={item.id}>
                    {item.fecha || 'Sin fecha'} · {item.detalle} · {item.status}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </main>
  )
}

export default App
