// Bonos de cargotectura para el agente de WhatsApp, el setter de redes y el supervisor (Byron, 2026-11-11: bonos en dos capas).
// La lista única la arma bf-web (lib/bonos-cargotectura.ts → leerReserva().bonos + promo.bonos, la misma de /api/publico/reserva):
// aquí solo se convierte en instrucciones y en el control fijo. Ningún bono, valor ni condición se escribe a mano.
import { ETAPAS, valorBono, type Etapa } from '@/lib/bonos-cargotectura'

export type BonoAgente = {
  texto: string; valor: string; condicion: string | null; etapa: Etapa; miedo: string | null; detalle: string | null; puntos: string[]
  capa: 'permanente' | 'promocion'; promo: string | null; termina: string | null
}

const txt = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)

/** De la lista de bf-web (BonoListo[]) a lo que necesita el agente. Descarta lo que no traiga texto. */
export function bonosParaAgente(lista: unknown): BonoAgente[] {
  return (Array.isArray(lista) ? lista : []).map((x) => (x && typeof x === 'object' ? x : {}) as Record<string, unknown>).map((b) => ({
    texto: txt(b.texto) || '', valor: valorBono({ precio: txt(b.precio), etiqueta: txt(b.etiqueta) ?? undefined }), condicion: txt(b.condicion),
    etapa: (ETAPAS.some((e) => e.id === b.etapa) ? b.etapa : 'firma') as Etapa, miedo: txt(b.miedo), detalle: txt(b.detalle),
    puntos: Array.isArray(b.puntos) ? b.puntos.map(txt).filter((p): p is string => !!p) : [],
    capa: (b.capa === 'promocion' ? 'promocion' : 'permanente') as BonoAgente['capa'], promo: txt(b.promo), termina: txt(b.termina),
  })).filter((b) => b.texto)
}

const finPromo = (iso: string | null) => {
  const d = iso ? Date.parse(iso) : NaN
  if (!Number.isFinite(d)) return null
  // `termina` es exclusivo (00:00 del día siguiente): el último día es el anterior.
  return new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(d - 1)).replace(',', '')
}

/** Instrucciones de bonos para el agente: por etapa del camino, con la duda que quita cada uno. Vacío si no hay bonos. */
export function bloqueBonos(bonos: BonoAgente[]): string {
  if (!bonos.length) return ''
  const linea = (b: BonoAgente) => {
    const extra = [b.detalle, b.puntos.length ? `(${b.puntos.join('; ')})` : null].filter(Boolean).join(' ')
    const promo = b.capa === 'promocion' ? ` [solo ${b.promo || 'promoción'}${finPromo(b.termina) ? `, hasta el ${finPromo(b.termina)}` : ''}]` : ''
    return `  · ${b.texto} — ${b.valor}${b.condicion ? `, solo ${b.condicion}` : ''}${promo}${b.miedo ? ` · quita la duda «${b.miedo}»` : ''}${extra ? ` · ${extra}` : ''}`
  }
  const etapas = ETAPAS.map((e) => ({ ...e, bonos: bonos.filter((b) => b.etapa === e.id) })).filter((e) => e.bonos.length)
  return [
    'BONOS DE CARGOTECTURA (solo para proyectos en contenedor; son los ÚNICOS que puedes nombrar, con su valor tal cual):',
    ...etapas.map((e) => `- ${e.titulo} (${e.nota}):\n${e.bonos.map(linea).join('\n')}`),
    '- Úsalos para quitar miedos: cuando el cliente tenga una duda, dale el bono que la responde, en su momento. No los recites todos de una vez.',
    '- No prometas más de lo que dice cada bono. Un bono con fecha deja de existir al terminar su promoción.',
    '- Si el cliente pide un bono que no está aquí citando una publicación nuestra («en el reel decía…»), se le cumple; no se lo ofrezcas a nadie más.',
  ].join('\n')
}

// ── Control fijo: una promesa de algo gratis o de regalo que no corresponde a ningún bono se quita ──
const PROMESA = /\b(gratis|de regalo|regal\w*|sin costo|sin cargo|bonos?|cortes[ií]a|obsequi\w*|sin comisi[oó]n|te incluimos)\b/i
const clave = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const CITA_PIEZA = /\b(reel|post|publicaci\w*|anuncio|carrusel|video|historia|story|vi que|vi en|dec[ií]a|dice|dijeron|ofrec[ií]an|ofrecen|promet\w*)\b/i
// Palabras con significado (4 letras o más, sin conectores ni las propias palabras de promesa): así «Tu obra en vivo» se reconoce.
const VACIAS = new Set(['para', 'como', 'este', 'esta', 'esto', 'estos', 'estas', 'todo', 'todos', 'toda', 'todas', 'tiene', 'tienes', 'tener',
  'cada', 'desde', 'hasta', 'sobre', 'entre', 'donde', 'cuando', 'porque', 'pero', 'solo', 'tambien', 'nuestro', 'nuestra', 'ustedes',
  'puedes', 'puede', 'hace', 'hacer', 'eres', 'unos', 'unas', 'sino', 'ante', 'menos', 'otro', 'otra', 'tuyo', 'tuya', 'aqui', 'ahora',
  'gratis', 'costo', 'cargo', 'regalo', 'regalamos', 'incluido', 'incluida', 'incluidos', 'incluimos', 'bono', 'bonos', 'cortesia',
  'obsequio', 'comision', 'dale', 'claro', 'perfecto', 'proyecto'])
const palabras = (x: string) => (clave(x).match(/[a-z]{4,}/g) || []).filter((w) => !VACIAS.has(w))

/** Oraciones (punto, signo o salto; «CBR.» no corta). */
const oraciones = (t: string) => t.match(/(?:\bCBR\.\s|[^.!?\n]|[.!?](?=\S))+[.!?]*[ \t]*|\n+/g) || [t]

/**
 * Quita las oraciones que prometen un bono que no está en `bonos`. Excepción (Byron, 2026-11-11): si el cliente lo pide citando una
 * pieza ya publicada («en el reel decía…»), se le cumple. Si quitar dejaría el mensaje vacío, no se toca.
 */
export function quitarBonosAjenos(t: string, mensajeCliente: string, bonos: string[]): { texto: string; quitado: boolean } {
  const pedidas = CITA_PIEZA.test(mensajeCliente) ? palabras(mensajeCliente) : []
  const permitidas = new Set(['reserva', ...bonos.flatMap(palabras), ...pedidas])
  const ajeno = (s: string) => PROMESA.test(s) && !palabras(s).some((w) => permitidas.has(w))
  const partes = oraciones(t)
  if (!partes.some(ajeno)) return { texto: t, quitado: false }
  const limpio = partes.filter((s) => !ajeno(s)).join('').replace(/\s{2,}/g, ' ').trim()
  return limpio.length >= 8 ? { texto: limpio, quitado: true } : { texto: t, quitado: false }
}

// ── Reserva solo en promoción (Byron, 2026-11-11: «esta metodología solo por Black Friday»). Fuera de ella vale la condición normal
// del catálogo (anticipo y reparto los fija Byron ahí: el 2026-11-12 corrigió a «50.30.10.10»); aquí nunca se escriben cifras. ──
export type CondicionesReserva = { reservable: boolean; condiciones: string | null }

/** Sin promoción: no hay reserva; al cliente listo se le dice la condición normal tal cual del catálogo. Con reserva abierta: vacío. */
export function bloqueCondiciones(c: CondicionesReserva, bonos: BonoAgente[] = []): string {
  if (c.reservable) return ''
  const llamada = bonos.find((b) => /videollamada/i.test(b.texto))
  return [
    'CONDICIONES DE CARGOTECTURA (hoy no hay promoción):',
    '- No existe reserva: no la ofrezcas, no des enlace de reserva ni hables de devolución, precio congelado o descuentos.',
    c.condiciones ? `- Al cliente listo (terreno, presupuesto y arrancar en menos de 3 meses) dile tal cual: «${c.condiciones}»`
      : '- Las condiciones de pago: sin dato; si pregunta, las explica Byron en la llamada.',
    llamada ? `- Si todavía duda, ofrécele: ${llamada.texto} (${llamada.valor}).` : '',
  ].filter(Boolean).join('\n')
}

// Una oración que ofrece la reserva: «reserva/reservar» con su monto, su enlace o lo que solo existe con la promo.
const OFRECE_RESERVA = /\breserv\w*\b[^\n]*(\$\s?\d|black-friday|cupo|congel|devol|reembols|se descuenta)|(\$\s?\d|black-friday|cupo|congel|devol|reembols|se descuenta)[^\n]*\breserv\w*\b/i

/** Sin promoción: quita las oraciones que ofrecen la reserva. Si no queda nada, deja la condición normal. */
export function quitarReserva(t: string, c: CondicionesReserva): { texto: string; quitado: boolean } {
  if (c.reservable) return { texto: t, quitado: false }
  // Una pregunta («¿…?») es su propia oración aunque la anterior termine en un enlace sin punto.
  const partes = t.split(/(?=¿)/).flatMap(oraciones)
  if (!partes.some((s) => OFRECE_RESERVA.test(s))) return { texto: t, quitado: false }
  const limpio = partes.filter((s) => !OFRECE_RESERVA.test(s)).join('').replace(/\s{2,}/g, ' ').trim()
  return { texto: limpio.length >= 8 ? limpio : (c.condiciones || 'Cuéntame, ¿qué proyecto tienes en mente y en qué zona sería?'), quitado: true }
}
