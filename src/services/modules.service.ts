import { createTramite, listTramitesByMatricula } from './tramites.service'

export type ModuleRequest = {
  id: string
  folio: string
  moduleKey: string
  tipoTramite: string
  matricula: string
  unidad: string
  detalle: string
  fecha: string
  createdAt: string
  status: 'pendiente' | 'en_revision' | 'aprobado' | 'rechazado'
}

const STORAGE_KEY = 'sicip:module-details:v2'

type ModuleDetail = {
  detalle: string
  fecha: string
}

function readDetails(): Record<string, ModuleDetail> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, ModuleDetail>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeDetails(map: Record<string, ModuleDetail>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
}

function detailKey(id: string) {
  return `detalle:${id}`
}

function toModuleRequest(item: Awaited<ReturnType<typeof createTramite>>, detail?: ModuleDetail): ModuleRequest {
  return {
    id: item.id,
    folio: item.folio,
    moduleKey: item.modulo,
    tipoTramite: item.tipoTramite,
    matricula: item.matricula,
    unidad: item.unidad,
    detalle: detail?.detalle ?? '',
    fecha: detail?.fecha ?? '',
    createdAt: item.createdAt,
    status: item.estado,
  }
}

export async function listModuleRequests(matricula: string, moduleKey: string): Promise<ModuleRequest[]> {
  const tramites = await listTramitesByMatricula(matricula, moduleKey)
  const details = readDetails()
  return tramites.map((item) => toModuleRequest(item, details[detailKey(item.id)]))
}

export async function createModuleRequest(input: {
  moduleKey: string
  matricula: string
  detalle: string
  fecha: string
  unidad?: string
  tipoTramite?: string
}): Promise<ModuleRequest> {
  const created = await createTramite({
    modulo: input.moduleKey,
    tipoTramite: input.tipoTramite ?? 'solicitud_normativa',
    matricula: input.matricula,
    unidad: input.unidad ?? 'UNIDAD-SIN-DEFINIR',
    estado: 'pendiente',
    normativa: {
      clave: input.moduleKey,
      numeral: '',
    },
    documentos: [],
  })

  const details = readDetails()
  details[detailKey(created.id)] = {
    detalle: input.detalle.trim(),
    fecha: input.fecha,
  }
  writeDetails(details)

  return toModuleRequest(created, details[detailKey(created.id)])
}
