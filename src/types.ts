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
