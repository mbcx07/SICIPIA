import { addDoc, collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { PaseRequest } from '../types'

const STORAGE_KEY = 'sicip:pases:v1'

function readLocal(): PaseRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as PaseRequest[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocal(items: PaseRequest[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

function toPaseRequest(id: string, data: Record<string, unknown>): PaseRequest {
  return {
    id,
    matricula: String(data.matricula ?? ''),
    fechaInicio: String(data.fechaInicio ?? ''),
    fechaFin: String(data.fechaFin ?? ''),
    motivo: String(data.motivo ?? ''),
    createdAt: String(data.createdAt ?? new Date().toISOString()),
    status: 'pendiente',
  }
}

export async function listPasesByMatricula(matricula: string): Promise<PaseRequest[]> {
  try {
    if (!db) throw new Error('firebase-not-configured')
    const ref = collection(db, 'pases')
    const q = query(ref, where('matricula', '==', matricula), orderBy('createdAt', 'desc'))
    const snapshot = await getDocs(q)

    const fromCloud = snapshot.docs.map((doc) => toPaseRequest(doc.id, doc.data()))
    writeLocal(fromCloud)
    return fromCloud
  } catch {
    return readLocal()
      .filter((item) => item.matricula === matricula)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  }
}

export async function createPase(
  input: Pick<PaseRequest, 'matricula' | 'fechaInicio' | 'fechaFin' | 'motivo'>,
): Promise<PaseRequest> {
  const payload = {
    matricula: input.matricula,
    fechaInicio: input.fechaInicio,
    fechaFin: input.fechaFin,
    motivo: input.motivo.trim(),
    createdAt: new Date().toISOString(),
    status: 'pendiente' as const,
  }

  try {
    if (!db) throw new Error('firebase-not-configured')
    const ref = collection(db, 'pases')
    const docRef = await addDoc(ref, payload)

    return {
      id: docRef.id,
      ...payload,
    }
  } catch {
    const newItem: PaseRequest = {
      id: crypto.randomUUID(),
      ...payload,
    }

    const all = readLocal()
    all.unshift(newItem)
    writeLocal(all)

    return newItem
  }
}
