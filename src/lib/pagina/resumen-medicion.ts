// Tablero de medición de la página personal (panel → Mi página → Medición). Cuentas sobre las visitas guardadas (SQL 072) y las
// compras: nada estimado (regla C). Si falta el dato, la cifra no aparece.
import type { Lectura } from '@/lib/hoy-lectura'
import type { EventoSesion } from './medicion'

export interface SesionFila {
  id: string; anonimo: string; visitante_id: string | null; visita_n: number; inicio: string; ultimo: string; segundos: number
  pagina: string; red: string; utm: Record<string, string>; referer: string | null; pais: string | null; region: string | null; ciudad: string | null
  dispositivo: string | null; navegador: string | null; sistema: string | null; idioma: string | null; profundidad: number
  secciones: string[]; eventos: EventoSesion[]; convirtio: string[]
  pagina_visitantes?: { nombre: string; telefono: string; califica: boolean } | null
}
export interface CompraMedida { monto: number; estado: string; created_at: string; visitante_id: string | null; codigo: string }

const PAGADA = new Set(['pagado', 'entregado', 'error_entrega'])
const contar = <T,>(xs: T[], k: (x: T) => string | null | undefined) => {
  const m = new Map<string, number>()
  for (const x of xs) { const v = k(x) || 'Sin dato'; m.set(v, (m.get(v) || 0) + 1) }
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}
const hora = (iso: string) => Number(new Date(iso).toLocaleString('en-US', { timeZone: 'America/Guayaquil', hour: 'numeric', hour12: false })) % 24
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0)
const vioPrecios = (s: SesionFila) => !!s.pagina && s.pagina !== 'links' || s.secciones.some((x) => ['sistema', 'modulos', 'servicios'].includes(x))
const abrioProducto = (s: SesionFila) => (!!s.pagina && s.pagina !== 'links') || s.eventos.some((e) => e.e === 'clic' && /→ \/[a-z0-9]+\/[a-z0-9-]+$/.test(e.d || ''))
const pidio = (s: SesionFila) => s.convirtio.includes('whatsapp') || s.eventos.some((e) => ['lo_quiero', 'clic_whatsapp', 'pedido'].includes(e.e))

export interface Persona { clave: string; nombre: string | null; telefono: string | null; califica: boolean | null; visitas: number; ultima: string; primera: string; segundos: number; ciudad: string | null; red: string; paginas: string[]; convirtio: string[]; dinero: number }

export function resumirMedicion(sesiones: SesionFila[], compras: CompraMedida[]) {
  const n = sesiones.length
  const personas = new Map<string, Persona>()
  for (const s of [...sesiones].sort((a, b) => a.inicio.localeCompare(b.inicio))) {
    const clave = s.visitante_id || `anon:${s.anonimo}`
    const p = personas.get(clave) || { clave, nombre: s.pagina_visitantes?.nombre || null, telefono: s.pagina_visitantes?.telefono || null, califica: s.pagina_visitantes?.califica ?? null, visitas: 0, ultima: s.inicio, primera: s.inicio, segundos: 0, ciudad: s.ciudad, red: s.red, paginas: [], convirtio: [], dinero: 0 }
    p.visitas++; p.ultima = s.inicio; p.segundos += s.segundos; p.ciudad = s.ciudad || p.ciudad
    if (s.pagina && !p.paginas.includes(s.pagina)) p.paginas.push(s.pagina)
    for (const c of s.convirtio) if (!p.convirtio.includes(c)) p.convirtio.push(c)
    personas.set(clave, p)
  }
  const pagadas = compras.filter((c) => PAGADA.has(c.estado))
  for (const c of pagadas) { const p = c.visitante_id && personas.get(c.visitante_id); if (p) { p.dinero += Number(c.monto) || 0; if (!p.convirtio.includes('compra')) p.convirtio.push('compra') } }
  const ingresos = pagadas.reduce((a, c) => a + (Number(c.monto) || 0), 0)
  const registrados = new Set(sesiones.filter((s) => s.visitante_id).map((s) => s.visitante_id)).size
  const rebote = sesiones.filter((s) => s.segundos < 10 && s.secciones.length <= 1).length
  const embudo = [
    { paso: 'Visitas', n },
    { paso: 'Vieron precios', n: sesiones.filter(vioPrecios).length },
    { paso: 'Abrieron un producto', n: sesiones.filter(abrioProducto).length },
    { paso: 'Pidieron (WhatsApp o «Lo quiero»)', n: sesiones.filter(pidio).length },
    { paso: 'Se registraron', n: sesiones.filter((s) => s.convirtio.includes('registro')).length },
    { paso: 'Pagaron', n: pagadas.length },
  ]
  const portada = sesiones.filter((s) => !s.pagina)
  const alcance = contar(portada.flatMap((s) => s.secciones), (x) => x).map(([sec, k]) => [sec, pct(k, portada.length)] as const)
  const horas = Array.from({ length: 24 }, (_, h) => sesiones.filter((s) => hora(s.inicio) === h).length)
  const mediana = (xs: number[]) => { if (!xs.length) return 0; const o = [...xs].sort((a, b) => a - b); return o[Math.floor(o.length / 2)] }
  return {
    visitas: n, personas: personas.size, registrados, ingresos, compras: pagadas.length,
    rebotePct: pct(rebote, n), segundosMediana: mediana(sesiones.map((s) => s.segundos)), profundidadMediana: mediana(sesiones.map((s) => s.profundidad)),
    vuelven: [...personas.values()].filter((p) => p.visitas > 1).length,
    embudo, alcance,
    redes: contar(sesiones, (s) => s.red), ciudades: contar(sesiones, (s) => [s.ciudad, s.pais].filter(Boolean).join(', ')), dispositivos: contar(sesiones, (s) => s.dispositivo),
    navegadores: contar(sesiones, (s) => s.navegador), paginas: contar(sesiones.filter((s) => s.pagina), (s) => s.pagina), horas,
    campanas: contar(sesiones.filter((s) => s.utm?.utm_campaign), (s) => s.utm.utm_campaign),
    lista: [...personas.values()].sort((a, b) => b.ultima.localeCompare(a.ultima)),
  }
}
export type Resumen = ReturnType<typeof resumirMedicion>

/** Qué decisión sale de los números (plegado en el panel). Cada lectura es una cuenta sobre las visitas. */
export function lecturasMedicion(r: Resumen): Lectura[] {
  const out: Lectura[] = []
  const fuente = 'Visitas medidas en tu página y sus landings (últimos días elegidos)'
  if (r.visitas < 20) return out
  const [v, precios, producto, pidieron, registro] = r.embudo.map((x) => x.n)
  if (precios / v < 0.35) out.push({ titulo: 'La mayoría se va antes de ver tus precios', texto: `Solo ${Math.round((precios / v) * 100)} de cada 100 visitas llegan a los sistemas o a una landing. Pon un enlace directo a una landing en tu bio y en tus anuncios, en vez de la portada.`, fuente, tono: 'alerta', para: 'Byron', cruzar: { texto: 'Landings de tus productos', href: '/marketing/mi-pagina' } })
  if (producto > 0 && pidieron / producto < 0.1) out.push({ titulo: 'Abren productos pero casi nadie pide', texto: `De ${producto} visitas que abrieron un producto, ${pidieron} tocaron «Lo quiero» o WhatsApp. Revisa la landing más vista: el precio o lo que trae no está convenciendo.`, fuente, tono: 'alerta', para: 'Byron' })
  if (pidieron > 0 && registro / pidieron < 0.3) out.push({ titulo: 'Piden por WhatsApp sin dejar sus datos', texto: `${pidieron} visitas pidieron y ${registro} se registraron. Responde rápido los WhatsApp de la página: son los más calientes y no los tienes en el CRM hasta que escriben.`, fuente, tono: 'oportunidad', para: 'Ventas', cruzar: { texto: 'Leads', href: '/leads' } })
  const red = r.redes[0]
  if (red && red[1] / r.visitas >= 0.4) out.push({ titulo: `${red[0][0].toUpperCase()}${red[0].slice(1)} trae casi la mitad de tus visitas`, texto: `Es tu canal principal (${red[1]} de ${r.visitas}). Lo que publiques ahí mueve la página; si se cae, se cae todo.`, fuente, tono: 'dato', para: 'Marketing' })
  if (r.vuelven > 0) out.push({ titulo: `${r.vuelven} personas volvieron más de una vez`, texto: 'Quien vuelve está decidiendo. En la lista de personas, las que tienen nombre y varias visitas son para llamar hoy.', fuente, tono: 'oportunidad', para: 'Byron' })
  return out
}
