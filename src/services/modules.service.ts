export type ModuleRequest = {
  id: string
  moduleKey: string
  matricula: string
  detalle: string
  fecha: string
  createdAt: string
  status: 'pendiente'
}

const STORAGE_KEY = 'sicip:modules:v1'

function readAll(): ModuleRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ModuleRequest[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeAll(items: ModuleRequest[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

export async function listModuleRequests(matricula: string, moduleKey: string): Promise<ModuleRequest[]> {
  return readAll()
    .filter((item) => item.matricula === matricula && item.moduleKey === moduleKey)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}

export async function createModuleRequest(input: {
  moduleKey: string
  matricula: string
  detalle: string
  fecha: string
}): Promise<ModuleRequest> {
  const item: ModuleRequest = {
    id: crypto.randomUUID(),
    moduleKey: input.moduleKey,
    matricula: input.matricula,
    detalle: input.detalle.trim(),
    fecha: input.fecha,
    createdAt: new Date().toISOString(),
    status: 'pendiente',
  }

  const all = readAll()
  all.unshift(item)
  writeAll(all)

  return item
}
