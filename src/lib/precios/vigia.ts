// Vigía de precios (docs/47 §3): cada día compara todo precio visible contra la Lista de precios y avisa en la campana con el
// lugar exacto. Corre dentro del vigía diario (/api/cron/vigia) y a pedido desde la pantalla Lista de precios.
//
// Lugares que revisa:
//   · el agente de WhatsApp (el mismo texto que recibe n8n en /api/agente/contexto),
//   · el sitio de 321 (precios de los entregables: del catálogo o escritos a mano),
//   · las landings (publicadas y en borrador),
//   · las piezas sin publicar (captions de carruseles y reels por aprobar o programados),
//   · el cálculo de la cargotectura del repo frente a lo publicado (de ahí salen la página, la calculadora y el PDF),
//   · cotiza.321archlab.com (precios por m² en su código).
// La revisión de textos es una cuenta (regla C): un monto que no está en la lista es un hallazgo. Nada lo decide un modelo.
import { getServiceClient } from '@/lib/supabase'
import { contextoAgente } from '@/lib/anuncios'
import { PROMPT_AGENTE } from '@/lib/agente-prompt'
import { appUrl } from '@/lib/empresa'
import linea from '@/data/cargotectura-productos.json'
import { listaDePrecios } from './servidor'
import { montoValido, montosEn, montosValidos, type FilaPrecio } from './lista'

export interface Hallazgo { lugar: string; enlace: string | null; texto: string; detalle: string }

/** Montos de un texto que no salen de la lista. `minimo` deja fuera cifras chicas que no son precios (p. ej. «$5 de pauta»). */
export function revisarTexto(lugar: string, enlace: string | null, texto: string, filas: FilaPrecio[], opciones: { minimo?: number; soloM2?: boolean } = {}): Hallazgo[] {
  const validos = montosValidos(filas)
  const out: Hallazgo[] = []
  for (const m of montosEn(texto)) {
    if (opciones.soloM2 && !m.m2) continue
    if (m.valor < (opciones.minimo ?? 100) && !m.m2) continue
    if (montoValido(m.valor, m.m2, validos)) continue
    const i = texto.indexOf(m.texto)
    // No es un precio nuestro: una cifra marcada como ejemplo o una noticia en millones («$300 millones»).
    const cerca = texto.slice(Math.max(0, i - 50), i + m.texto.length + 30)
    if (/ejemplo|ilustrativ/i.test(cerca) || /^\s*(millones|mil millones|millón|M\b|MM\b|billones)/i.test(texto.slice(i + m.texto.length))) continue
    const cita = texto.slice(Math.max(0, i - 60), i + m.texto.length + 40).replace(/\s+/g, ' ').trim()
    out.push({ lugar, enlace, texto: cita, detalle: `${m.texto} no está en la Lista de precios` })
  }
  // El acabado «Alto» dejó de ofrecerse (2026-11-02): ninguna pieza lo menciona como opción de cargotectura.
  if (/acabado\s+alto|acabado\s+«alto»|nivel\s+alto\b/i.test(texto) && /contenedor|cargotectura|suite|m²|m2/i.test(texto)) {
    out.push({ lugar, enlace, texto: texto.match(/.{0,60}(acabado|nivel)\s+«?alto»?.{0,40}/i)?.[0] || 'acabado Alto', detalle: 'Ofrece el acabado Alto, que ya no se vende (solo Lujo)' })
  }
  return out
}

/** El cálculo del repo (src/data/cargotectura-productos.json) y lo publicado en el catálogo deben coincidir en Lujo. */
export function revisarCargotectura(filas: FilaPrecio[]): Hallazgo[] {
  const publicados = new Map(filas.filter((f) => f.calculado && f.producto).map((f) => [f.producto!, f]))
  const out: Hallazgo[] = []
  for (const p of linea.productos) {
    const f = publicados.get(p.id)
    const enlace = '/precios'
    if (!f) { out.push({ lugar: 'Cargotectura', enlace, texto: p.nombre, detalle: 'Calculado en el repo pero no publicado en el catálogo: correr scripts/presupuesto/publicar-cargotectura.mjs' }); continue }
    for (const z of ['sierra', 'costa', 'oriente'] as const) {
      const calc = Math.round(p.precios.lujo[z].precio * 100) / 100, pub = Number(f.regiones?.[z] || 0)
      if (Math.abs(calc - pub) > 0.5) out.push({ lugar: 'Cargotectura', enlace, texto: `${p.nombre} · ${z}`, detalle: `El cálculo dice $${calc} y el catálogo publica $${pub}: volver a publicar` })
      const vc = Number((p.precios.lujo[z] as { volumen?: number }).volumen || 0), vp = Number(f.volumen?.regiones?.[z] || 0)
      if (Math.abs(vc - vp) > 0.5) out.push({ lugar: 'Cargotectura', enlace, texto: `${p.nombre} · ${z} · desde ${f.volumen?.desde || 3} unidades`, detalle: `El precio por volumen calculado es $${vc} y el catálogo publica $${vp}: volver a publicar` })
    }
  }
  return out
}

const texto = (v: unknown): string => (typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v as object).map(texto).join(' ') : '')

export async function vigiaPrecios(empresaId?: string): Promise<{ hallazgos: Hallazgo[]; revisados: Record<string, number> }> {
  const s = getServiceClient()
  const filas = await listaDePrecios(empresaId)
  const hallazgos: Hallazgo[] = [], revisados: Record<string, number> = {}

  // 1. Agente de WhatsApp: el catálogo que recibe en cada mensaje.
  try {
    const ctx = await contextoAgente({})
    // Solo el catálogo: las referencias de mercado son datos con fuente, no precios nuestros; lo que sigue (anuncio, seguimiento) no es lista.
    const todo = String(ctx.instrucciones || '')
    const fin = Math.min(...['REFERENCIAS DE MERCADO', 'INTENCIÓN INICIAL', 'El cliente no llegó'].map((k) => (todo.indexOf(k) < 0 ? todo.length : todo.indexOf(k))))
    hallazgos.push(...revisarTexto('Agente de WhatsApp', '/precios', todo.slice(0, fin), filas))
    // Y sus instrucciones fijas (las que se copian a n8n): ahí no va ningún precio escrito.
    hallazgos.push(...revisarTexto('Instrucciones del agente', '/precios', PROMPT_AGENTE, filas)); revisados.agente = 1
  } catch { /* sin contexto no se juzga */ }

  // 2. Sitio de 321: un precio escrito a mano en un entregable es un precio que nadie actualiza.
  const { data: sitio } = await s.from('sitio_empresa').select('contenido,borrador').limit(5)
  for (const fila of sitio || []) {
    for (const [cual, cont] of [['publicado', fila.contenido], ['borrador', fila.borrador]] as const) {
      const items = ((cont as any)?.entregables?.items || []) as { titulo?: string; precio?: string; codigo?: string; visible?: boolean }[]
      for (const e of items.filter((x) => x.visible !== false && x.precio && !x.codigo)) {
        hallazgos.push({ lugar: `Sitio de 321 (${cual}) · Entregables · ${e.titulo}`, enlace: '/marketing/sitio', texto: String(e.precio), detalle: 'Precio escrito a mano: conéctalo a su fila de la Lista de precios («Producto del catálogo»)' })
      }
      revisados.sitio = (revisados.sitio || 0) + items.length
    }
  }

  // 3. Landings (publicadas y en borrador).
  const { data: landings } = await s.from('landings').select('id,titulo,estado,landing,ficha_manual').neq('estado', 'archivado').limit(200)
  for (const l of landings || []) hallazgos.push(...revisarTexto(`Landing «${l.titulo}» (${l.estado})`, `/marketing/landings/${l.id}`, texto(l.landing) + ' ' + texto(l.ficha_manual), filas))
  revisados.landings = (landings || []).length

  // 4. Piezas sin publicar: captions de lo que todavía va a salir.
  const { data: piezas } = await s.from('publicaciones_programadas').select('id,tipo,caption,fecha_programada,estado').in('estado', ['propuesta', 'por_aprobar', 'pendiente']).limit(500)
  for (const p of piezas || []) hallazgos.push(...revisarTexto(`Pieza sin publicar (${p.tipo}, ${String(p.fecha_programada || '').slice(0, 10)})`, '/marketing/contenido', String(p.caption || ''), filas))
  revisados.piezas = (piezas || []).length

  // 5. Cargotectura: cálculo del repo frente a lo publicado (la página, la calculadora y el PDF leen lo publicado).
  hallazgos.push(...revisarCargotectura(filas)); revisados.cargotectura = linea.productos.length

  // 6. cotiza.321archlab.com: los precios por m² escritos en su código (la página y sus scripts).
  const cotiza = process.env.COTIZA_URL || 'https://cotiza.321archlab.com'
  try {
    const html = await (await fetch(cotiza, { signal: AbortSignal.timeout(10000) })).text()
    const scripts = [...html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map((m) => new URL(m[1], cotiza).toString()).slice(0, 25)
    const codigo = [html, ...(await Promise.all(scripts.map((u) => fetch(u, { signal: AbortSignal.timeout(10000) }).then((r) => r.text()).catch(() => ''))))].join('\n')
    hallazgos.push(...revisarTexto('cotiza.321archlab.com', cotiza, codigo, filas, { soloM2: true })); revisados.cotiza = scripts.length + 1
  } catch { revisados.cotiza = 0 }

  // Un hallazgo por lugar y texto (el mismo monto repetido en una pieza cuenta una vez).
  const vistos = new Set<string>()
  return { hallazgos: hallazgos.filter((h) => { const k = `${h.lugar}|${h.detalle}`; if (vistos.has(k)) return false; vistos.add(k); return true }), revisados }
}

export const enlaceListaPrecios = () => `${appUrl()}/precios`
