// Enlaces de proyectos en lo que envía el agente: control fijo, sin IA (Byron, 2026-10-30).
//   · Las carpetas de Google Drive no se entregan nunca.
//   · La página de proyectos es solo para casos de cargotectura (contenedores): cuando piden fotos, videos o qué han hecho.
import { appUrl, proyectosUrl } from '@/lib/empresa'
import { clasificarLead } from '@/lib/clasificacion'

const DRIVE = /https?:\/\/(drive|docs)\.google\.com\S*/i
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** true = cargotectura, false = otro servicio, null = todavía no se sabe. */
export function esCargotectura(lead: { service_type?: string | null; servicio_detalle?: string | null } | null): boolean | null {
  if (!lead) return null
  if (lead.service_type === 'cargotectura') return true
  const c = clasificarLead({ servicio_detalle: lead.servicio_detalle })
  if (c.familia !== 'sin_clasificar') return c.service_type === 'cargotectura'
  return lead.service_type && lead.service_type !== 'otro' ? false : null
}

/** Quita la oración que contiene el enlace; si no queda nada útil, quita solo el enlace. */
function quitar(texto: string, enlace: RegExp) {
  const oracion = new RegExp(`[^.!?\\n]*${enlace.source}[^.!?\\n]*[.!?]?`, 'gi')
  const sinOracion = texto.replace(oracion, '').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
  if (sinOracion.length >= 8) return sinOracion
  return texto.replace(new RegExp(enlace.source, 'gi'), '').replace(/[ \t]{2,}/g, ' ').trim()
}

export function ajustarEnlacesProyectos(entrada: string, cargotectura: boolean | null): { texto: string; motivo: string | null } {
  // La página de contenedores pasó de /proyectos a /cargotectura (Byron, 2026-10-31): un enlace viejo se lleva a la nueva.
  const viejo = new RegExp(`${escapar(appUrl())}/proyectos(?![\\w/-])`, 'gi')
  const texto = entrada.replace(viejo, proyectosUrl())
  const actualizado = texto !== entrada
  const pagina = new RegExp(`${escapar(proyectosUrl())}\\S*`, 'i')
  if (cargotectura === true && DRIVE.test(texto)) {
    return { texto: texto.replace(new RegExp(DRIVE.source, 'gi'), proyectosUrl()), motivo: 'Enlace de Drive cambiado por la página de proyectos' }
  }
  if (cargotectura === false && (DRIVE.test(texto) || pagina.test(texto))) {
    return { texto: quitar(quitar(texto, DRIVE), pagina), motivo: 'Enlace de proyectos quitado: no es un caso de cargotectura' }
  }
  if (cargotectura === null && DRIVE.test(texto)) return { texto: quitar(texto, DRIVE), motivo: 'Enlace de Drive quitado' }
  return { texto, motivo: actualizado ? 'Enlace viejo de proyectos cambiado por la página de cargotectura' : null }
}
