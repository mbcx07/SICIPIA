import { addDoc, collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { TramiteDocumento, TramiteEstado, TramiteNormativa, TramiteRecord } from '../types'

const STORAGE_KEY = 'sicip:tramites:v1'
const FOLIO_COUNTER_KEY = 'sicip:folio:counters:v1'

type CreateTramiteInput = {
  modulo: string
  tipoTramite: string
  matricula: string
  unidad: string
  estado?: TramiteEstado
  normativa?: Partial<TramiteNormativa>
  documentos?: TramiteDocumento[]
}

function normalizeToken(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, '-')
}

function readLocal(): TramiteRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as TramiteRecord[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocal(items: TramiteRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

function readFolioCounters(): Record<string, number> {
  try {
    const raw = localStorage.getItem(FOLIO_COUNTER_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, number>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeFolioCounters(counters: Record<string, number>) {
  localStorage.setItem(FOLIO_COUNTER_KEY, JSON.stringify(counters))
}

function toIsoString(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value.trim()) return value
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString()
  }
  return fallback
}

function toTramiteRecord(id: string, data: Record<string, unknown>): TramiteRecord {
  const now = new Date().toISOString()
  return {
    id,
    folio: String(data.folio ?? ''),
    modulo: String(data.modulo ?? data.moduleKey ?? ''),
    tipoTramite: String(data.tipoTramite ?? 'general'),
    matricula: String(data.matricula ?? ''),
    unidad: String(data.unidad ?? 'SIN_UNIDAD'),
    estado: (data.estado as TramiteEstado) ?? 'pendiente',
    normativa: {
      clave: String((data.normativa as { clave?: string } | undefined)?.clave ?? ''),
      numeral: String((data.normativa as { numeral?: string } | undefined)?.numeral ?? ''),
    },
    documentos: Array.isArray(data.documentos) ? (data.documentos as TramiteDocumento[]) : [],
    createdAt: toIsoString(data.createdAt, now),
    updatedAt: toIsoString(data.updatedAt, now),
  }
}

function nextConsecutive(unidad: string, anio: string, modulo: string): number {
  const key = `${unidad}-${anio}-${modulo}`
  const counters = readFolioCounters()
  const next = (counters[key] ?? 0) + 1
  counters[key] = next
  writeFolioCounters(counters)
  return next
}

export function generateTramiteFolio(input: { unidad: string; modulo: string; date?: Date; consecutive?: number }): string {
  const now = input.date ?? new Date()
  const anio = String(now.getUTCFullYear())
  const unidad = normalizeToken(input.unidad || 'SIN_UNIDAD')
  const modulo = normalizeToken(input.modulo || 'GENERAL')
  const consecutive = input.consecutive ?? nextConsecutive(unidad, anio, modulo)
  return `${unidad}-${anio}-${modulo}-${String(consecutive).padStart(4, '0')}`
}

export async function listTramitesByMatricula(matricula: string, modulo?: string): Promise<TramiteRecord[]> {
  try {
    if (!db) throw new Error('firebase-not-configured')
    let q = query(collection(db, 'tramites'), where('matricula', '==', matricula), orderBy('createdAt', 'desc'))
    if (modulo) {
      q = query(collection(db, 'tramites'), where('matricula', '==', matricula), where('modulo', '==', modulo), orderBy('createdAt', 'desc'))
    }

    const snapshot = await getDocs(q)
    const items = snapshot.docs.map((doc) => toTramiteRecord(doc.id, doc.data()))
    if (items.length > 0) {
      const current = readLocal().filter((item) => item.matricula !== matricula)
      writeLocal([...items, ...current])
    }
    return items
  } catch {
    return readLocal()
      .filter((item) => item.matricula === matricula && (!modulo || item.modulo === modulo))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  }
}

export async function createTramite(input: CreateTramiteInput): Promise<TramiteRecord> {
  const now = new Date().toISOString()
  const folio = generateTramiteFolio({ unidad: input.unidad, modulo: input.modulo })

  const payload = {
    folio,
    modulo: input.modulo,
    tipoTramite: input.tipoTramite,
    matricula: input.matricula,
    unidad: input.unidad,
    estado: input.estado ?? 'pendiente',
    normativa: {
      clave: input.normativa?.clave ?? '',
      numeral: input.normativa?.numeral ?? '',
    },
    documentos: input.documentos ?? [],
    createdAt: now,
    updatedAt: now,
  }

  try {
    if (!db) throw new Error('firebase-not-configured')
    const ref = collection(db, 'tramites')
    const docRef = await addDoc(ref, payload)

    const created: TramiteRecord = { id: docRef.id, ...payload }
    const all = readLocal().filter((item) => item.id !== created.id)
    all.unshift(created)
    writeLocal(all)
    return created
  } catch {
    const created: TramiteRecord = { id: crypto.randomUUID(), ...payload }
    const all = readLocal()
    all.unshift(created)
    writeLocal(all)
    return created
  }
}
