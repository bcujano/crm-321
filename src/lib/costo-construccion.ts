// F2 · COSTO DE CONSTRUCCIÓN POR m², derivado de CAMICON y no puesto a mano.
//
// Byron, 2026-09-28: «analiza y parea bien los rubros que usas, hay muchos rubros casi idénticos».
// CAMICON publica un presupuesto referencial (rubros y cantidades de una vivienda tipo). Aquí cada rubro
// de ese presupuesto se empareja con su precio vigente en `catalogo_rubros` y se suma.
//
// Cómo se empareja (y por qué así):
//   · Por DESCRIPCIÓN EXACTA (sin tildes ni signos) y, si hay varias, por UNIDAD. El código NO sirve solo:
//     CAMICON reutiliza el mismo código para rubros distintos (160101 es «ducha» y «punto de agua»).
//   · Nada de parecidos: en la base hay 242 pares «casi idénticos» que solo cambian la resistencia del
//     hormigón o el espesor (f'c 180 contra 210). Un emparejamiento aproximado elegiría el equivocado.
//   · Si un rubro no tiene par exacto, se usa el precio con que lo publicó la fuente y se marca.
// Resultado: costo DIRECTO por m² (sin utilidad, administración, imprevistos ni terreno, como CAMICON).
import { getServiceClient } from './supabase'

export type RubroEmparejado = {
  capitulo: string | null; descripcion: string; unidad: string | null; cantidad: number
  precio: number; total: number
  origen: 'vigente' | 'fuente'
  cambio_pct: number | null
  unidad_distinta: boolean
}
export type CostoReferencial = {
  modelo: string; area_m2: number; total: number; costo_m2: number
  periodo_precios: string | null; fuente: string
  rubros: RubroEmparejado[]
  emparejados: number; sin_par: number; con_unidad_distinta: number
  por_capitulo: { capitulo: string; total: number; pct: number }[]
}

export const normalizar = (s: unknown) =>
  String(s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()

type Rubro = { descripcion: string; unidad: string | null; costo_directo: number | null; periodo: string | null }
type Fila = { modelo: string; area_m2: number; capitulo: string | null; descripcion: string; unidad: string | null; cantidad: number; precio_fuente: number | null; fuente: string }

/** Empareja y suma. Función pura: la usa la ruta y se puede probar con datos reales. */
export function costoDesde(filas: Fila[], catalogo: Rubro[]): CostoReferencial | null {
  if (!filas.length) return null
  const porDesc = new Map<string, Rubro[]>()
  for (const r of catalogo) {
    if (!(Number(r.costo_directo) > 0)) continue
    const k = normalizar(r.descripcion)
    porDesc.set(k, [...(porDesc.get(k) || []), r])
  }
  const rubros: RubroEmparejado[] = filas.map((f) => {
    const cands = porDesc.get(normalizar(f.descripcion)) || []
    const mismaUnidad = cands.filter((c) => normalizar(c.unidad) === normalizar(f.unidad))
    const par = mismaUnidad[0] || (cands.length === 1 ? cands[0] : null)
    const precio = par ? Number(par.costo_directo) : Number(f.precio_fuente) || 0
    return {
      capitulo: f.capitulo, descripcion: f.descripcion, unidad: f.unidad, cantidad: Number(f.cantidad),
      precio, total: Math.round(precio * Number(f.cantidad) * 100) / 100,
      origen: par ? 'vigente' : 'fuente',
      cambio_pct: par && Number(f.precio_fuente) > 0 ? Math.round((precio / Number(f.precio_fuente) - 1) * 1000) / 10 : null,
      unidad_distinta: !!par && !mismaUnidad.length,
    }
  })
  const total = rubros.reduce((s, r) => s + r.total, 0)
  const caps = new Map<string, number>()
  for (const r of rubros) caps.set(r.capitulo || 'Otros', (caps.get(r.capitulo || 'Otros') || 0) + r.total)
  const periodos = [...new Set(catalogo.map((c) => c.periodo).filter(Boolean))] as string[]
  return {
    modelo: filas[0].modelo, area_m2: Number(filas[0].area_m2),
    total: Math.round(total * 100) / 100, costo_m2: Math.round((total / Number(filas[0].area_m2)) * 100) / 100,
    periodo_precios: periodos.join(', ') || null, fuente: filas[0].fuente, rubros,
    emparejados: rubros.filter((r) => r.origen === 'vigente').length,
    sin_par: rubros.filter((r) => r.origen === 'fuente').length,
    con_unidad_distinta: rubros.filter((r) => r.unidad_distinta).length,
    por_capitulo: [...caps.entries()].map(([capitulo, t]) => ({ capitulo, total: Math.round(t), pct: Math.round((t / total) * 1000) / 10 })),
  }
}

/** Costo por m² del primer presupuesto referencial cargado. null si todavía no hay (falta el SQL 042). */
export async function costoReferencial(): Promise<CostoReferencial | null> {
  const s = getServiceClient()
  const [{ data: filas, error }, { data: catalogo }] = await Promise.all([
    s.from('presupuesto_referencial').select('modelo,area_m2,capitulo,descripcion,unidad,cantidad,precio_fuente,fuente').order('id'),
    s.from('catalogo_rubros').select('descripcion,unidad,costo_directo,periodo').eq('fuente', 'CAMICON').limit(5000),
  ])
  if (error || !filas?.length) return null
  const modelo = filas[0].modelo
  return costoDesde(filas.filter((f) => f.modelo === modelo) as Fila[], (catalogo || []) as Rubro[])
}
