import type { EstadoPieza, LineaContenido, OrigenContenido, TipoContenido } from '@/types'

export const ECUADOR_TZ = 'America/Guayaquil'

export const ESTADOS: Record<EstadoPieza, { label: string; chip: string; punto: string }> = {
  propuesta: { label: 'Idea por aprobar', chip: 'bg-violet-50 text-violet-700 border-violet-200', punto: 'bg-violet-400' },
  por_generar: { label: 'En cola', chip: 'bg-slate-100 text-slate-700 border-slate-200', punto: 'bg-slate-400' },
  generando: { label: 'Generando', chip: 'bg-sky-50 text-sky-700 border-sky-200', punto: 'bg-sky-500 animate-pulse' },
  por_aprobar: { label: 'Por aprobar', chip: 'bg-amber-50 text-amber-800 border-amber-300', punto: 'bg-amber-500' },
  pendiente: { label: 'Programada', chip: 'bg-indigo-50 text-indigo-700 border-indigo-200', punto: 'bg-indigo-500' },
  publicando: { label: 'Publicando', chip: 'bg-sky-50 text-sky-700 border-sky-200', punto: 'bg-sky-500 animate-pulse' },
  publicado: { label: 'Publicada', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', punto: 'bg-emerald-500' },
  error: { label: 'Error al publicar', chip: 'bg-red-50 text-red-700 border-red-200', punto: 'bg-red-500' },
  error_generacion: { label: 'Error de IA', chip: 'bg-red-50 text-red-700 border-red-200', punto: 'bg-red-500' },
  cancelado: { label: 'Cancelada', chip: 'bg-gray-50 text-gray-400 border-gray-200 line-through', punto: 'bg-gray-300' },
}

export const LINEAS: Record<LineaContenido, string> = {
  inmobiliario: 'Inmobiliario',
  cargotectura: 'Cargotectura / construcción',
  marca_personal: 'Marca personal',
}

export const TIPOS: Record<TipoContenido, string> = {
  post: 'Post',
  carrusel: 'Carrusel',
  reel: 'Reel',
  story: 'Historia',
}

export const ORIGENES: { id: OrigenContenido; titulo: string; detalle: string; disponible: boolean }[] = [
  { id: 'crm', titulo: 'Propiedad o producto del CRM', detalle: 'Fotos reales de la ficha + textos con sus datos', disponible: true },
  { id: 'creativo_ia', titulo: 'Creativo IA', detalle: 'Imagen conceptual generada con Higgsfield', disponible: true },
  { id: 'marca_personal', titulo: 'Marca personal', detalle: 'Tú con tu Soul ID dando un consejo', disponible: true },
  { id: 'ugc_ia', titulo: 'UGC IA · tú hablando', detalle: 'Tu avatar habla a cámara con guion · 40–75 créditos', disponible: true },
  { id: 'tema', titulo: 'Tema libre · Estudio de reels', detalle: 'Cualquier tema, curso o historia: reel hecho con código, con voz y música · 0 créditos', disponible: true },
  { id: 'manual', titulo: 'Manual', detalle: 'Abre el estudio: tus fotos, tu texto', disponible: true },
]

export const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export function creditosEstimados(origen: OrigenContenido, tipo: TipoContenido, visual: string, duracion: number) {
  if (origen === 'manual' || origen === 'tema') return 0
  if (origen === 'ugc_ia') return duracion >= 15 ? 75 : 40
  let img = 0
  if (origen === 'marca_personal') img = 0.2
  else if (origen === 'creativo_ia' || visual === 'render_ia') img = 2
  const video = tipo === 'reel' ? (duracion >= 10 ? 20 : 10) : 0
  return img + video
}

export function diaEcuador(iso: string) {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: ECUADOR_TZ })
}

export function horaEcuador(iso: string) {
  return new Date(iso).toLocaleTimeString('es-EC', { timeZone: ECUADOR_TZ, hour: '2-digit', minute: '2-digit', hour12: false })
}

export function esVideo(url: string) {
  return /\.(mp4|mov)(\?|$)/i.test(url)
}
