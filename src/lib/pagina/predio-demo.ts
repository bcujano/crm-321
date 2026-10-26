// Lo que ve un visitante de la página personal al consultar un predio (doc 35 §5): la normativa normal del sistema,
// sin los datos valiosos. Lo oculto NO viaja al navegador (difuminar en pantalla no basta): se manda solo la etiqueta
// «bloqueado» y el botón «Descubrir» lleva a comprar el informe del lote.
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
  /** Lo que solo trae el informe pagado. */
  bloqueado: { propietario: boolean; avaluo_municipal: boolean; valor_suelo: boolean; capacidad_edificatoria: boolean; costo_m2_construible: boolean; riesgos: number; empresa_sri: boolean }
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
