// Bienvenida de clientes nuevos de AiUDA (parte pura). Byron, 2026-11-08: agradecer la adquisición del sistema por el número de AiUDA
// «para todos los nuevos clientes… debe ajustarse a cada caso automáticamente». Cuando una propuesta de CREATOR queda ACEPTADA, el CRM
// prepara la bienvenida con los componentes del paquete aceptado (editables en la ficha del cliente) y la envía a las 7:00 de Ecuador del
// día siguiente con la plantilla aprobada. Los textos viven en academy_config · «aiuda_bienvenida»; aquí solo se limpia y se calcula.

export interface ConfigBienvenida {
  /** Nombre de la plantilla en Meta (número de AiUDA). Variables en orden: {nombre} {componentes}. */
  plantilla: string
  /** Texto de la plantilla tal como está registrada en Meta, con {nombre} y {componentes}. */
  texto: string
  /** Hora de Ecuador a la que sale (0–23). */
  hora: number
  /** Bandeja de AiUDA en Chatwoot donde queda la nota privada con lo enviado (null: no se deja). */
  chatwoot_bandeja?: number | null
}

export interface Bienvenida {
  /** Actividad del lead que guarda la bienvenida. */
  id: string
  lead_id: string
  estado: 'pendiente' | 'enviada' | 'fallida' | 'cancelada'
  componentes: string[]
  /** ISO: cuándo sale. */
  enviar_en: string
  /** Aprobada por una persona en la ficha. Con el interruptor «bienvenida_aiuda» encendido no hace falta. */
  aprobada: boolean
  propuesta?: string | null
  enviada_en?: string | null
  error?: string | null
}

// Palabras que en mayúsculas pierden la tilde (los entregables de CREATOR vienen así: «FABRICA DE REELS»).
const TILDES: Record<string, string> = {
  fabrica: 'fábrica', fabricas: 'fábricas', gestion: 'gestión', automatizacion: 'automatización', informacion: 'información',
  atencion: 'atención', catalogo: 'catálogo', analisis: 'análisis', metricas: 'métricas', pagina: 'página', paginas: 'páginas',
  publicacion: 'publicación', publicaciones: 'publicaciones', creacion: 'creación', educacion: 'educación', imagenes: 'imágenes',
  diseno: 'diseño', guiones: 'guiones', agenda: 'agenda', cotizacion: 'cotización', cotizaciones: 'cotizaciones', facturacion: 'facturación',
  comunicacion: 'comunicación', calificacion: 'calificación', integracion: 'integración', capacitacion: 'capacitación', tecnico: 'técnico',
  logistica: 'logística', clinica: 'clínica', graficos: 'gráficos', estadisticas: 'estadísticas', electronica: 'electrónica',
}
// Palabras que llevan su forma propia aunque vengan en minúsculas o mayúsculas.
const PROPIAS: Record<string, string> = {
  ia: 'IA', ai: 'IA', whatsapp: 'WhatsApp', wa: 'WhatsApp', iagente: 'iAgente', crm: 'CRM', erp: 'ERP', pdf: 'PDF', seo: 'SEO',
  instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', google: 'Google', aiuda: 'AiUDA',
}

const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** «FABRICA DE REELS» → «fábrica de reels»; «iAgente WA» → «iAgente WhatsApp»; «Plataforma de cursos» → «plataforma de cursos». */
export function limpiarComponente(bruto: string): string {
  const t = String(bruto || '').replace(/\s+/g, ' ').trim().replace(/[.;:,]+$/, '')
  if (!t) return ''
  const todoMayus = t === t.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(t)
  return t.split(' ').map((p, i) => {
    const clave = sinTildes(p).replace(/[^a-z0-9]/g, '')
    if (PROPIAS[clave]) return p.replace(/[A-Za-zÁÉÍÓÚÑáéíóúñ]+/, PROPIAS[clave])
    if (todoMayus) return TILDES[clave] ? p.toLowerCase().replace(/[a-záéíóúñ]+/, TILDES[clave]) : p.toLowerCase()
    // Mezcla de mayúsculas: se respeta, salvo la primera letra de la primera palabra común («Fábrica» → «fábrica»; «CRM» queda).
    if (i === 0 && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(p)) return p[0].toLowerCase() + p.slice(1)
    return p
  }).join(' ')
}

/** Limpia, quita vacíos y repetidos (sin importar tildes ni mayúsculas). */
export function limpiarComponentes(lista: unknown): string[] {
  const vistos = new Set<string>(), out: string[] = []
  for (const x of Array.isArray(lista) ? lista : []) {
    const c = limpiarComponente(String(x ?? ''))
    const k = sinTildes(c)
    if (c && !vistos.has(k)) { vistos.add(k); out.push(c) }
  }
  return out
}

/** ['a', 'b', 'iAgente'] → «a, b e iAgente» (en español, «y» pasa a «e» antes de i/hi). Meta no admite saltos de línea en una variable. */
export function fraseComponentes(lista: string[]): string {
  const l = lista.filter(Boolean)
  if (l.length <= 1) return l[0] || ''
  const ultimo = l[l.length - 1]
  const y = /^h?[iíIÍ](?![aeouáéóú])/.test(ultimo) ? 'e' : 'y'
  return `${l.slice(0, -1).join(', ')} ${y} ${ultimo}`
}

/** Hora de Ecuador (UTC−5, sin horario de verano) del día siguiente a `desde`, como fecha UTC. */
export function siguienteEnvio(desde: Date, hora = 7): Date {
  const local = new Date(desde.getTime() - 5 * 3600e3)
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1, hora + 5, 0, 0))
}

/** ¿Sale ya? Pendiente, con componentes, hora cumplida y aprobada (por la ficha o por el interruptor encendido). */
export function tocaEnviar(b: Pick<Bienvenida, 'estado' | 'componentes' | 'enviar_en' | 'aprobada'>, ahora: number, interruptor: boolean): { toca: boolean; motivo?: string } {
  if (b.estado !== 'pendiente') return { toca: false, motivo: `ya está ${b.estado}` }
  if (!b.componentes.length) return { toca: false, motivo: 'no tiene componentes: agrégalos en la ficha' }
  if (!b.aprobada && !interruptor) return { toca: false, motivo: 'espera tu aprobación en la ficha' }
  if (new Date(b.enviar_en).getTime() > ahora) return { toca: false, motivo: 'todavía no es la hora' }
  return { toca: true }
}

/** {nombre} {componentes} → valores (lo que falte queda vacío; nunca se inventa). */
export const rellenarBienvenida = (texto: string, v: { nombre: string; componentes: string }) =>
  texto.replace(/\{(\w+)\}/g, (_, k: string) => (v as Record<string, string>)[k] ?? '')
