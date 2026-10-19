// Predios marcados del Municipio: estados de tratamiento y finalidades. Es lo que comparten la pantalla y la API (sin dependencias del servidor).
export const ESTADOS_PREDIO = [
  { id: 'nuevo', nombre: 'Nuevo', color: 'bg-gray-100 text-gray-700' },
  { id: 'interesante', nombre: 'Interesante', color: 'bg-sky-100 text-sky-800' },
  { id: 'investigando', nombre: 'Investigando', color: 'bg-violet-100 text-violet-800' },
  { id: 'contactado', nombre: 'Contactado', color: 'bg-amber-100 text-amber-800' },
  { id: 'negociando', nombre: 'Negociando', color: 'bg-orange-100 text-orange-800' },
  { id: 'lead', nombre: 'Pasó a lead', color: 'bg-emerald-100 text-emerald-800' },
  { id: 'descartado', nombre: 'Descartado', color: 'bg-slate-100 text-slate-500' },
] as const
export type EstadoPredio = (typeof ESTADOS_PREDIO)[number]['id']
export const ORDEN_ESTADO_PREDIO = ESTADOS_PREDIO.map((e) => e.id)
export const nombreEstadoPredio = (id: string) => ESTADOS_PREDIO.find((e) => e.id === id)?.nombre || id

/** Para qué se pide ver el nombre de un propietario persona natural. Queda registrado (quién, cuándo y para qué). */
export const FINALIDADES_PREDIO = [
  { id: 'captacion_terreno', nombre: 'Captar el terreno para un proyecto' },
  { id: 'avaluo', nombre: 'Hacer un avalúo o una consulta del predio' },
  { id: 'factibilidad', nombre: 'Estudio de factibilidad' },
  { id: 'otra', nombre: 'Otra finalidad legítima' },
] as const

export interface NotaPredio { fecha: string; autor: string; texto: string }
export interface PredioMarcado {
  id: string; created_at: string; updated_at: string; clave_catastral: string; origen: 'catastro' | 'reciclaje'
  estado: EstadoPredio; etiquetas: string[]; notas: NotaPredio[]; datos: Record<string, unknown>; lead_id: string | null
}
