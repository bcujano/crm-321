// Cotización formal (propuesta económica) de un lead: un solo lugar para su forma y sus cuentas.
//
// Antes la pantalla /cotizacion/[id] solo guardaba en el lead número, monto y fecha: los ítems, el alcance y las
// condiciones se perdían al cerrar la página. Ahora la propuesta completa vive en la tabla `cotizaciones` (SQL 072)
// y la pantalla, la ficha y el PDF leen de aquí.
//
// Dos reglas que no se negocian:
//  · Guardar un borrador NO toca el lead. `lib/pipeline.ts` pasa a «Cotizado» todo lead con número o monto de
//    cotización y eso activa su seguimiento; por eso esos campos del lead se escriben solo al marcarla «enviada».
//  · Ningún precio lo pone un modelo de lenguaje: cada ítem lleva su `origen` (Catálogo 321, CAMICON o la cuenta)
//    y lo que falta va como «[A CONFIRMAR POR BYRON]» o con `por_confirmar`, y se lista antes de enviar.
import { totalTarjeta } from '@/lib/academy/precios'

export const IVA_RATE = 0.15
export const MARCA_CONFIRMAR = '[A CONFIRMAR'

export type EstadoCotizacion = 'borrador' | 'enviada' | 'aceptada' | 'rechazada'
export const ESTADOS_COTIZACION: Record<EstadoCotizacion, string> = {
  borrador: 'Borrador', enviada: 'Enviada', aceptada: 'Aceptada', rechazada: 'Rechazada',
}

export interface ItemCotizacion {
  id: string
  concepto: string
  descripcion: string
  cantidad: number
  precio_unitario: number
  /** De dónde sale el precio. Interno: no se imprime en el PDF. */
  origen?: string
  /** Motivo por el que el precio todavía no está confirmado. Interno: cuenta como pendiente. */
  por_confirmar?: string
}

export interface OpcionCotizacion {
  id: string
  nombre: string
  /** Una o dos líneas para el cliente: qué es esta opción. */
  resumen: string
  recomendada: boolean
  items: ItemCotizacion[]
}

export interface SeccionCotizacion { titulo: string; texto: string }
export interface HitoPago { nombre: string; pct: number }

export interface Cotizacion {
  id?: string
  lead_id: string
  numero: string
  fecha: string
  validez_dias: number
  estado: EstadoCotizacion
  titulo: string
  opciones: OpcionCotizacion[]
  secciones: SeccionCotizacion[]
  hitos: HitoPago[]
  iva_modo: 'incluido' | 'adicional'
  costo_tarjeta_pct: number | null
  notas_internas: string
  monto_referencia?: number | null
  enviada_at?: string | null
  creado_por?: string | null
  created_at?: string
  updated_at?: string
}

const r2 = (n: number) => Math.round(n * 100) / 100

export const nuevoId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2)

export function nuevoItem(): ItemCotizacion {
  return { id: nuevoId(), concepto: '', descripcion: '', cantidad: 1, precio_unitario: 0, origen: '' }
}

export function generarNumero(fecha = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `COT-${fecha.getFullYear()}${p(fecha.getMonth() + 1)}${p(fecha.getDate())}-${Math.floor(Math.random() * 900 + 100)}`
}

/** Cotización vacía con las condiciones de siempre (las que tenía la pantalla antes). */
export function cotizacionNueva(leadId: string): Cotizacion {
  const hoy = new Date()
  return {
    lead_id: leadId, numero: generarNumero(hoy), fecha: hoy.toISOString().slice(0, 10), validez_dias: 15,
    estado: 'borrador', titulo: '',
    opciones: [{ id: nuevoId(), nombre: 'Propuesta', resumen: '', recomendada: true, items: [nuevoItem()] }],
    secciones: [
      { titulo: 'Condiciones', texto: '• Los precios incluyen materiales y mano de obra.\n• Plazo de ejecución sujeto a condiciones climáticas.\n• Cotización válida por el período indicado.' },
    ],
    hitos: [{ nombre: 'Anticipo', pct: 60 }, { nombre: 'Avance de obra', pct: 30 }, { nombre: 'Entrega', pct: 10 }],
    iva_modo: 'adicional', costo_tarjeta_pct: null, notas_internas: '',
  }
}

export interface TotalesOpcion {
  subtotal: number
  iva: number
  /** El total de la propuesta: lo que paga el cliente en efectivo o transferencia. */
  total: number
  /** Lo que paga con tarjeta: total × (1 + costo %). null si el costo no está fijado. */
  tarjeta: number | null
  hitos: { nombre: string; pct: number; monto: number }[]
}

/** Cuentas de una opción. Con IVA incluido, el precio ya lo trae y se desglosa; con IVA adicional, se suma. */
export function totalesOpcion(o: OpcionCotizacion, c: Pick<Cotizacion, 'iva_modo' | 'costo_tarjeta_pct' | 'hitos'>): TotalesOpcion {
  const bruto = r2(o.items.reduce((s, i) => s + (Number(i.cantidad) || 0) * (Number(i.precio_unitario) || 0), 0))
  const incluido = c.iva_modo === 'incluido'
  const subtotal = incluido ? r2(bruto / (1 + IVA_RATE)) : bruto
  const iva = incluido ? r2(bruto - subtotal) : r2(bruto * IVA_RATE)
  const total = incluido ? bruto : r2(bruto + iva)
  const pct = Number(c.costo_tarjeta_pct)
  // Total en dólares enteros (Byron, 28/10: «sin centavos»): tarjeta redondeada hacia arriba al dólar y pagos en dólares
  // enteros; el último pago se lleva la diferencia para que la suma dé exacta.
  const entero = Number.isInteger(total)
  const tarjeta = pct > 0 ? (entero ? Math.ceil(r2(total * (1 + pct / 100))) : totalTarjeta(total, pct)) : null
  const hs = c.hitos || []
  let acum = 0
  const hitos = hs.map((h, i) => {
    const monto = !entero ? r2((total * (Number(h.pct) || 0)) / 100)
      : i === hs.length - 1 && hs.reduce((s, x) => s + (Number(x.pct) || 0), 0) === 100 ? total - acum
      : Math.round((total * (Number(h.pct) || 0)) / 100)
    acum += monto
    return { ...h, monto }
  })
  return { subtotal, iva, total, tarjeta, hitos }
}

export const opcionRecomendada = (c: Pick<Cotizacion, 'opciones'>) => c.opciones.find((o) => o.recomendada) || c.opciones[0]

export interface Pendiente { donde: string; texto: string }

/** Todo lo que falta confirmar antes de enviar. Si la lista no está vacía, la propuesta no está lista. */
export function pendientesDe(c: Cotizacion): Pendiente[] {
  const out: Pendiente[] = []
  const marca = (donde: string, texto: string) => {
    for (const linea of String(texto || '').split('\n')) if (linea.includes(MARCA_CONFIRMAR)) out.push({ donde, texto: linea.replace(/^[•\-\s]+/, '').trim() })
  }
  marca('Título', c.titulo)
  for (const o of c.opciones) {
    marca(`${o.nombre} · resumen`, o.resumen)
    for (const i of o.items) {
      marca(`${o.nombre} · ${i.concepto || 'ítem'}`, `${i.concepto}\n${i.descripcion}`)
      if (i.por_confirmar) out.push({ donde: `${o.nombre} · ${i.concepto || 'ítem'}`, texto: i.por_confirmar })
      else if (!(Number(i.precio_unitario) > 0)) out.push({ donde: `${o.nombre} · ${i.concepto || 'ítem'}`, texto: `Falta el precio de «${i.concepto || 'un ítem'}» (${o.nombre}).` })
    }
  }
  for (const s of c.secciones) marca(s.titulo, s.texto)
  const sumaHitos = (c.hitos || []).reduce((s, h) => s + (Number(h.pct) || 0), 0)
  if (c.hitos.length && Math.abs(sumaHitos - 100) > 0.001) out.push({ donde: 'Forma de pago', texto: `Los hitos suman ${sumaHitos} %, no 100 %.` })
  if (!(Number(c.costo_tarjeta_pct) > 0)) out.push({ donde: 'Pago con tarjeta', texto: 'Falta el costo del cobro con tarjeta: sin él no se calcula el precio con tarjeta ni el descuento por efectivo.' })
  return out
}

/** Dólares; sin «.00» cuando la cifra es entera (las propuestas en dólares enteros se ven sin centavos). */
export const usd = (n: number) => {
  const d = Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
}

/** Lo que se guarda del cuerpo que manda el navegador: solo campos conocidos y con su tipo. */
export function limpiarCotizacion(b: any, leadId: string): Omit<Cotizacion, 'id' | 'created_at' | 'updated_at' | 'enviada_at' | 'creado_por'> {
  const txt = (v: unknown, max = 20000) => String(v ?? '').slice(0, max)
  const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0)
  const opciones: OpcionCotizacion[] = (Array.isArray(b?.opciones) ? b.opciones : []).slice(0, 6).map((o: any) => ({
    id: txt(o?.id, 64) || nuevoId(), nombre: txt(o?.nombre, 120), resumen: txt(o?.resumen, 2000), recomendada: !!o?.recomendada,
    items: (Array.isArray(o?.items) ? o.items : []).slice(0, 80).map((i: any) => ({
      id: txt(i?.id, 64) || nuevoId(), concepto: txt(i?.concepto, 300), descripcion: txt(i?.descripcion, 2000),
      cantidad: num(i?.cantidad), precio_unitario: num(i?.precio_unitario), origen: txt(i?.origen, 2000),
      ...(i?.por_confirmar ? { por_confirmar: txt(i.por_confirmar, 1000) } : {}),
    })),
  }))
  const estado = (['borrador', 'enviada', 'aceptada', 'rechazada'] as const).includes(b?.estado) ? b.estado : 'borrador'
  const c = {
    lead_id: leadId, numero: txt(b?.numero, 60) || generarNumero(), fecha: /^\d{4}-\d{2}-\d{2}$/.test(String(b?.fecha)) ? String(b.fecha) : new Date().toISOString().slice(0, 10),
    validez_dias: Math.max(1, Math.min(365, Math.round(num(b?.validez_dias)) || 15)), estado: estado as EstadoCotizacion,
    titulo: txt(b?.titulo, 300), opciones,
    secciones: (Array.isArray(b?.secciones) ? b.secciones : []).slice(0, 30).map((s: any) => ({ titulo: txt(s?.titulo, 200), texto: txt(s?.texto) })),
    hitos: (Array.isArray(b?.hitos) ? b.hitos : []).slice(0, 10).map((h: any) => ({ nombre: txt(h?.nombre, 120), pct: num(h?.pct) })),
    iva_modo: (b?.iva_modo === 'incluido' ? 'incluido' : 'adicional') as 'incluido' | 'adicional',
    costo_tarjeta_pct: Number(b?.costo_tarjeta_pct) > 0 ? Math.min(50, Number(b.costo_tarjeta_pct)) : null,
    notas_internas: txt(b?.notas_internas),
  }
  const rec = opcionRecomendada(c)
  return { ...c, monto_referencia: rec ? totalesOpcion(rec, c).total : null }
}
