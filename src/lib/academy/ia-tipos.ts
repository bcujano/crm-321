// Tipos y nombres de las acciones de IA de Academy (sin código de servidor: se usa también en el navegador).
export type AccionIA = 'malla' | 'contenido' | 'presentacion' | 'manual_instructor' | 'manual_alumno' | 'tarjetas' | 'estilo'
export type NivelModelo = 'economico' | 'premium'

export const NOMBRE_ACCION: Record<AccionIA, string> = {
  malla: 'Malla del curso', contenido: 'Contenido, landing y anuncios', presentacion: 'Presentación', manual_instructor: 'Manual del instructor',
  manual_alumno: 'Manual del alumno', tarjetas: 'Tarjetas del speaker', estilo: 'Estilo desde una referencia',
}

export interface Estimacion {
  accion: AccionIA; modelo: NivelModelo; modelo_id: string
  entrada_tokens: number; salida_tipica_tokens: number; salida_max_tokens: number
  costo_tipico_usd: number; costo_maximo_usd: number
  gasto_mes_usd: number; tope_mes_usd: number
}
