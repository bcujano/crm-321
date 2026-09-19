// Opinión de Valor Referencial de Mercado (OVR). NO es un avalúo: en Ecuador un avalúo solo lo emite
// un perito calificado (SB, SCVS o Judicatura). Marco legal completo en listapro/docs/09-marco-legal-avaluos.md.
//  - Los cálculos son DETERMINÍSTICOS (fórmulas, no IA). La IA solo redacta y hace una segunda revisión.
//  - Mínimo 3 comparables con fuente; si no, no se emite y se deriva a perito.
//  - El resultado siempre es un RANGO, nunca una cifra única.
import { getServiceClient } from '@/lib/supabase'

export const AVISO_LEGAL = `**AVISO LEGAL — LEER ANTES DE USAR ESTE DOCUMENTO**

Este documento es una **Opinión de Valor Referencial de Mercado** elaborada por 321 Soluciones Inmobiliarias con fines exclusivamente comerciales y de orientación para fijar un precio de oferta.

**NO es un avalúo.** No constituye un avalúo comercial, una tasación ni un informe pericial, y no fue elaborado por un perito valuador calificado por la Superintendencia de Bancos, la Superintendencia de Compañías, Valores y Seguros ni el Consejo de la Judicatura.

**No es válido** para respaldar una garantía hipotecaria, un crédito con el BIESS o con una institución financiera, un proceso judicial, una partición o sucesión, un aporte en especie a una compañía, un trámite de seguros, una expropiación ni ningún efecto tributario.

Se basa en información proporcionada por el propietario y en ofertas públicas del mercado vigentes a la fecha indicada, sin inspección pericial estructural ni verificación de linderos, cabida, gravámenes o estado legal del inmueble. El valor catastral municipal, si se cita, es únicamente informativo.

El resultado se expresa como un **rango estimado**, no como un valor cierto, y no garantiza que el inmueble se venda o se arriende en ese monto ni en ningún plazo.

**Vigencia de esta opinión: 90 días** desde la fecha de emisión.

Para cualquier uso legal, financiero, tributario o judicial se requiere un avalúo elaborado por un perito calificado vigente. 321 Soluciones Inmobiliarias puede referir peritos calificados.

*Tratamiento de datos: Ley Orgánica de Protección de Datos Personales (R.O. 459, 26-05-2021). Responsable: 321 Soluciones Inmobiliarias.*`

// Casos en los que el sistema corta y deriva a un perito calificado (docs/09 §6.4).
export const MOTIVOS_PERITO = [
  { clave: 'credito', etiqueta: 'Crédito hipotecario, banco, cooperativa o BIESS' },
  { clave: 'judicial', etiqueta: 'Juicio, partición, divorcio, sucesión, herencia o remate' },
  { clave: 'societario', etiqueta: 'Aporte a una compañía o estados financieros (NIIF)' },
  { clave: 'expropiacion', etiqueta: 'Expropiación o reclamo de avalúo municipal' },
  { clave: 'seguro', etiqueta: 'Seguro, garantía o dación en pago' },
  { clave: 'atipico', etiqueta: 'Inmueble atípico: industrial, hotelero, agrícola, patrimonial o en planos' },
  { clave: 'legal', etiqueta: 'Gravámenes, litigios, posesión sin título o linderos discutidos' },
]

export type Comparable = {
  fuente: string; url?: string; descripcion?: string; ubicacion?: string
  metros: number; precio: number; dormitorios?: number; banos?: number
  antiguedad?: number; estado_conservacion?: string
}

const MEDIA_ESTADO: Record<string, number> = { nuevo: 1.05, muy_bueno: 1.0, bueno: 0.95, regular: 0.88, malo: 0.75 }
const mediana = (xs: number[]) => {
  const o = [...xs].sort((a, b) => a - b)
  return o.length % 2 ? o[(o.length - 1) / 2] : (o[o.length / 2 - 1] + o[o.length / 2]) / 2
}

/** Homologación: ajusta cada comparable al inmueble (área, antigüedad y estado). Factores explícitos y acotados. */
export function homologar(c: Comparable, inmueble: { metros: number; antiguedad?: number; estado?: string }) {
  const precioM2 = c.precio / c.metros
  // Área: a mayor superficie, menor precio por m² (elasticidad clásica 0,10 acotada a ±15 %).
  const fArea = Math.min(1.15, Math.max(0.85, Math.pow(c.metros / inmueble.metros, 0.10)))
  // Antigüedad: 0,8 % por año de diferencia, hasta ±20 %.
  const dif = (c.antiguedad ?? inmueble.antiguedad ?? 0) - (inmueble.antiguedad ?? 0)
  const fEdad = Math.min(1.2, Math.max(0.8, 1 + dif * 0.008))
  // Estado de conservación.
  const fEstado = (MEDIA_ESTADO[inmueble.estado || 'bueno'] || 1) / (MEDIA_ESTADO[c.estado_conservacion || 'bueno'] || 1)
  const factor = fArea * fEdad * fEstado
  return { precio_m2: Number(precioM2.toFixed(2)), factores: { area: Number(fArea.toFixed(3)), antiguedad: Number(fEdad.toFixed(3)), estado: Number(fEstado.toFixed(3)) }, precio_m2_homologado: Number((precioM2 * factor).toFixed(2)) }
}

/** Método comparativo de mercado (el que reconoce la norma SB y exige la Judicatura: mínimo 3 comparables). */
export function metodoComparativo(inmueble: { metros: number; antiguedad?: number; estado?: string }, comparables: Comparable[]) {
  const validos = comparables.filter((c) => Number(c.metros) > 0 && Number(c.precio) > 0)
  if (validos.length < 3) return { aplicable: false, motivo: `Solo ${validos.length} comparables válidos; se necesitan al menos 3 con fuente verificable.` }
  const homologados = validos.map((c) => ({ ...c, ...homologar(c, inmueble) }))
  const valores = homologados.map((h) => h.precio_m2_homologado)
  const med = mediana(valores)
  const desviacion = Math.sqrt(valores.reduce((t, v) => t + (v - med) ** 2, 0) / valores.length)
  const dispersion = desviacion / med
  return {
    aplicable: true, precio_m2: Number(med.toFixed(2)), dispersion: Number((dispersion * 100).toFixed(1)),
    valor: Number((med * inmueble.metros).toFixed(2)),
    rango: [Number((med * inmueble.metros * (1 - Math.min(0.15, Math.max(0.05, dispersion)))).toFixed(2)),
            Number((med * inmueble.metros * (1 + Math.min(0.15, Math.max(0.05, dispersion)))).toFixed(2))],
    comparables: homologados,
  }
}

/** Método de costo o reposición con depreciación lineal + valor del suelo. */
export function metodoCosto(p: { metros_construccion: number; costo_m2: number; antiguedad?: number; vida_util?: number; estado?: string; metros_terreno?: number; precio_m2_terreno?: number }) {
  if (!(p.metros_construccion > 0 && p.costo_m2 > 0)) return { aplicable: false, motivo: 'Falta la superficie de construcción o el costo de reposición por m².' }
  const vida = p.vida_util || 60
  const edad = Math.min(p.antiguedad || 0, vida)
  const depreciacion = Math.min(0.8, (edad / vida) * (1 - (MEDIA_ESTADO[p.estado || 'bueno'] || 1) + 1) * 0.9)
  const construccion = p.metros_construccion * p.costo_m2 * (1 - depreciacion)
  const suelo = (p.metros_terreno || 0) * (p.precio_m2_terreno || 0)
  return { aplicable: true, depreciacion: Number((depreciacion * 100).toFixed(1)), valor_construccion: Number(construccion.toFixed(2)), valor_suelo: Number(suelo.toFixed(2)), valor: Number((construccion + suelo).toFixed(2)) }
}

/** Método de renta o capitalización: ingreso neto anual / tasa. */
export function metodoRenta(p: { renta_mensual: number; gastos_mensuales?: number; vacancia_pct?: number; tasa_capitalizacion_pct: number }) {
  if (!(p.renta_mensual > 0 && p.tasa_capitalizacion_pct > 0)) return { aplicable: false, motivo: 'Falta la renta mensual o la tasa de capitalización.' }
  const bruto = p.renta_mensual * 12 * (1 - (p.vacancia_pct || 8) / 100)
  const noi = bruto - (p.gastos_mensuales || 0) * 12
  return { aplicable: true, ingreso_neto_anual: Number(noi.toFixed(2)), valor: Number((noi / (p.tasa_capitalizacion_pct / 100)).toFixed(2)) }
}

/** Pondera los métodos aplicables y arma el rango final. Comparativo pesa más cuando hay comparables. */
export function ponderar(resultados: Record<string, any>) {
  const pesos: Record<string, number> = { comparativo: 0.6, costo: 0.25, renta: 0.15 }
  const usables = Object.entries(resultados).filter(([, r]) => r?.aplicable && r.valor > 0)
  if (!usables.length) return null
  const total = usables.reduce((t, [k]) => t + (pesos[k] || 0.2), 0)
  const valor = usables.reduce((t, [k, r]) => t + r.valor * ((pesos[k] || 0.2) / total), 0)
  const comp = resultados.comparativo
  const amplitud = comp?.aplicable ? Math.min(0.15, Math.max(0.05, (comp.dispersion || 8) / 100)) : 0.12
  return {
    valor_sugerido: Number(valor.toFixed(2)),
    valor_min: Number((valor * (1 - amplitud)).toFixed(2)),
    valor_max: Number((valor * (1 + amplitud)).toFixed(2)),
    metodos_usados: usables.map(([k]) => k),
  }
}

/** Confianza 0-100: cuántos métodos, cuántos comparables y qué tan dispersos están. */
export function confianza(resultados: Record<string, any>, faltantes: string[]) {
  let p = 40
  if (resultados.comparativo?.aplicable) {
    p += 25
    p += Math.min(15, (resultados.comparativo.comparables.length - 3) * 3)
    p -= Math.min(20, Math.max(0, resultados.comparativo.dispersion - 10))
  }
  if (resultados.costo?.aplicable) p += 10
  if (resultados.renta?.aplicable) p += 10
  p -= faltantes.length * 5
  return Math.max(5, Math.min(95, Math.round(p)))
}

/** Datos mínimos (docs/09 §6.5). Sin ellos no se emite. */
export function faltantesDe(d: any): string[] {
  const f: string[] = []
  if (!d.direccion) f.push('dirección del inmueble')
  if (!(Number(d.metros_construccion) > 0 || Number(d.metros_terreno) > 0)) f.push('superficie de terreno o construcción')
  if (!d.antiguedad && d.antiguedad !== 0) f.push('año de construcción o edad aproximada')
  if (!d.estado_conservacion) f.push('estado de conservación')
  if (!d.origen_superficie) f.push('origen del dato de superficie (escritura, catastro o medición)')
  return f
}

export async function guardarOVR(fila: Record<string, unknown>) {
  const { data, error } = await getServiceClient().from('avaluos').insert(fila).select().single()
  if (error) throw error
  return data
}
