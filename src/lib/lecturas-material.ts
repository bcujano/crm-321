// Lecturas del Banco de material propio (regla B): cuentas sobre lo que la PC ya procesó; ninguna la escribe un modelo.
import type { Lectura } from './hoy-lectura'

export interface MaterialLeido {
  id: string
  contenido: {
    estado?: string; clase?: string; url?: string; marcas?: string[]; puntaje?: number | null; tiene_voz?: boolean; motivo_descarte?: string | null
    privacidad?: { requiere?: boolean; bloqueado?: boolean; autorizado?: boolean } | null
    usado_en?: { marca?: string; pieza_id?: string }[]; procesado_at?: string; personas?: string[]; obra?: string | null; propia?: boolean
  }
}
export interface EstadoMaterial {
  ultima_corrida?: string; carpeta?: string; carpeta_url?: string
  que_grabar?: { patron: string; nombre: string; marca: string; fuerza: number | null; disponibles: number; faltan: number; toma: string }[]
}

const MARCA: Record<string, string> = { '321': '321', byron: 'Byron Cujano', aiuda: 'AiUDA' }

export function disponibleMaterial(c: MaterialLeido['contenido']): boolean {
  const p = c.privacidad || {}
  return c.estado === 'listo' && !!c.url && (!p.bloqueado || !!p.autorizado)
}

export function lecturasMaterial(items: MaterialLeido[], estado: EstadoMaterial | null, ahora = Date.now()): Lectura[] {
  const c: Lectura[] = []
  const hechos = items.filter((i) => ['listo', 'descartado'].includes(i.contenido.estado || ''))
  if (estado?.ultima_corrida) {
    const horas = (ahora - new Date(estado.ultima_corrida).getTime()) / 3600000
    if (horas > 3) c.push({
      titulo: 'Tu PC no revisa la carpeta hace más de 3 horas',
      texto: 'Lo que sueltes en «Material 321» no va a aparecer aquí hasta que la PC esté encendida con tu sesión abierta y Drive sincronizando.',
      fuente: `Última revisión: hace ${Math.round(horas)} h`, tono: 'alerta', para: 'Byron' })
  }
  const bloqueados = hechos.filter((i) => i.contenido.privacidad?.bloqueado && !i.contenido.privacidad?.autorizado)
  if (bloqueados.length) c.push({
    titulo: `${bloqueados.length} videos esperan tu permiso`,
    texto: 'Salen caras de clientes, niños o placas. Ninguna fábrica los usa hasta que los autorices; si no tienes el permiso de esas personas, déjalos así.',
    fuente: 'Filtro «Esperan permiso»', tono: 'alerta', para: 'Byron' })
  for (const m of ['321', 'byron', 'aiuda']) {
    const libres = hechos.filter((i) => disponibleMaterial(i.contenido) && (i.contenido.marcas || []).includes(m) && !(i.contenido.usado_en || []).length)
    if (!libres.length) c.push({
      titulo: `${MARCA[m]} no tiene material propio sin usar`,
      texto: 'Sus próximas piezas salen solo con imágenes de IA o referencias. Mira la lista «Qué grabar esta semana» de esa marca.',
      fuente: `Archivos listos, de ${MARCA[m]} y nunca usados: 0`, tono: 'alerta', para: 'Byron' })
  }
  const conVoz = hechos.filter((i) => i.contenido.tiene_voz && (i.contenido.personas || []).includes('byron') && disponibleMaterial(i.contenido))
  if (conVoz.length) c.push({
    titulo: `${conVoz.length} videos tuyos hablando a cámara listos`,
    texto: 'Son la materia prima del patrón «Byron, CEO, hablando a cámara», el único de tu marca personal con virales medidos en tus guardados. Adjúntalos a un reel de Byron o deja que la fábrica los tome.',
    fuente: 'Videos con voz transcrita (6 palabras o más) en los que aparece Byron', tono: 'oportunidad', para: 'Byron',
    cruzar: { texto: 'Pedir un reel', href: '/marketing/animaciones' } })
  const repetidos = hechos.filter((i) => new Set((i.contenido.usado_en || []).map((u) => u.marca)).size > 1)
  if (repetidos.length) c.push({
    titulo: `${repetidos.length} tomas salieron en dos marcas`,
    texto: 'Las adjuntaste a mano en piezas de marcas distintas. La fábrica nunca lo hace sola; revisa que no se vea la misma foto en dos cuentas la misma semana.',
    fuente: 'Archivos con piezas de más de una marca', tono: 'alerta', para: 'Marketing' })
  const desc = hechos.filter((i) => i.contenido.estado === 'descartado')
  if (hechos.length >= 10 && desc.length / hechos.length > 0.4) c.push({
    titulo: 'Casi la mitad de lo que subes se descarta',
    texto: 'Revisa los motivos en «Descartados»: si son fotos movidas u oscuras, graba con más luz y apoyado; si son fotos personales, no hace falta subirlas.',
    fuente: `${desc.length} de ${hechos.length} archivos descartados`, tono: 'dato', para: 'Byron' })
  return c
}
