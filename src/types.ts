export type Role = 'trabajador' | 'jefeServicio' | 'personal' | 'ooad'

export type UserSession = {
  matricula: string
  correo: string
  role: Role
}

export type PaseRequest = {
  id: string
  matricula: string
  fechaInicio: string
  fechaFin: string
  motivo: string
  createdAt: string
  status: 'pendiente'
}

export type TramiteNormativa = {
  clave: string
  numeral: string
}

export type TramiteDocumento = {
  id: string
  nombre: string
  url?: string
  tipo?: string
  metadata?: Record<string, unknown>
}

export type TramiteEstado = 'pendiente' | 'en_revision' | 'aprobado' | 'rechazado'

export type TramiteRecord = {
  id: string
  folio: string
  modulo: string
  tipoTramite: string
  matricula: string
  unidad: string
  estado: TramiteEstado
  normativa: TramiteNormativa
  documentos: TramiteDocumento[]
  createdAt: string
  updatedAt: string
}