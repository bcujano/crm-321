// Lo que ve un visitante de la página personal al consultar un predio (doc 35 §5): la normativa normal del sistema,
// sin los datos valiosos. Lo oculto NO viaja al navegador (difuminar en pantalla no basta): se manda solo la etiqueta
// «bloqueado» y el botón «Descubrir» lleva a comprar el informe del predio.
import type { NormativaPredio } from '@/lib/geoquito'

export interface PredioDemo {
  ubicado: string | null
  clave_catastral: string | null
  parroquia: string | null
  area_lote_m2: number | null
  zonificacion: {
    codigo: string | null; clasificacion: string | null; uso_principal: string | null; forma_ocupacion: string | null
    pisos_maximos: number | null; altura_maxima_m: number | null; lote_minimo_m2: number | null; retiros: unknown
  }
  /** Forma del lote en metros, centrada en (0,0): solo para dibujarlo en 3D (sin coordenadas reales). */
  forma: { x: number; y: number }[] | null
  /** Lo que solo trae el informe pagado. */
  bloqueado: { propietario: boolean; avaluo_municipal: boolean; valor_suelo: boolean; capacidad_edificatoria: boolean; costo_m2_construible: boolean; riesgos: number; empresa_sri: boolean }
}

/** Pasa el polígono del catastro (lat/lng) a metros locales centrados; sin la ubicación real. Máximo 60 vértices. */
export function formaLocal(poligono: unknown): { x: number; y: number }[] | null {
  if (!Array.isArray(poligono) || poligono.length < 3) return null
  const pts = poligono.map((p) => ({ lat: Number(p?.lat), lng: Number(p?.lng) })).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
  if (pts.length < 3) return null
  const lat0 = pts.reduce((s, p) => s + p.lat, 0) / pts.length, lng0 = pts.reduce((s, p) => s + p.lng, 0) / pts.length
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180), ky = 110540
  const paso = Math.ceil(pts.length / 60)
  const forma = pts.filter((_, i) => i % paso === 0).map((p) => ({ x: Math.round((p.lng - lng0) * kx * 10) / 10, y: Math.round(-(p.lat - lat0) * ky * 10) / 10 }))
  return forma.length >= 3 ? forma : null
}

export function predioParaDemo(body: Record<string, unknown>): PredioDemo {
  const n = body.normativa as NormativaPredio
  const c = n.catastro
  const z = n.zonificacion
  return {
    ubicado: (body.ubicado as string | null) || null,
    clave_catastral: c?.clave_catastral || null,
    parroquia: c?.parroquia || n.valoracion_municipal?.parroquia || null,
    area_lote_m2: c?.area_terreno_lote_m2 || c?.area_terreno_grafica_m2 || null,
    zonificacion: {
      codigo: z.codigo, clasificacion: z.clasificacion, uso_principal: z.uso_principal || z.uso_general, forma_ocupacion: z.forma_ocupacion,
      pisos_maximos: z.pisos_maximos, altura_maxima_m: z.altura_maxima_m, lote_minimo_m2: z.lote_minimo_m2, retiros: z.retiros,
    },
    forma: formaLocal(body.poligono),
    bloqueado: {
      propietario: !!c?.propietario,
      avaluo_municipal: !!c?.avaluo_municipal?.total,
      valor_suelo: !!n.valoracion_municipal?.valor_m2_suelo,
      capacidad_edificatoria: !!body.capacidad,
      costo_m2_construible: body.costo_m2_construible != null,
      riesgos: n.riesgos.length,
      empresa_sri: c?.propietario?.tipo === 'juridica',
    },
  }
}
