// «Cuántos sueldos te ahorras»: cuenta sobre el sueldo básico legal de Ecuador, sin cifras inventadas (regla C). Cada gerente de IA o fábrica
// del plan hace el trabajo de un puesto que otra empresa tendría que contratar. Es un MÍNIMO: se calcula con el sueldo básico (un community
// manager, un editor o un analista reales ganan más) y no cuenta fondos de reserva, equipo ni oficina.
// Fuente del sueldo básico 2026 (USD 482): Consejo Nacional de Trabajo y Salarios, acuerdo del 15-dic-2025 (Vistazo, El Universo).

export const SBU = 482
/** Aporte patronal al IESS (11,15 %). */
export const APORTE_PATRONAL = 0.1115

const r2 = (n: number) => Math.round(n * 100) / 100

/** Lo que cuesta al mes un puesto pagado al sueldo básico: sueldo + aporte patronal + décimo tercero y cuarto (1/12 cada uno) + vacaciones (1/24). */
export function costoMensualDePuesto(sbu = SBU): number {
  return r2(sbu + sbu * APORTE_PATRONAL + sbu / 12 + sbu / 12 + sbu / 24)
}

export interface NivelAhorro { plan: string; etiqueta: string; nuevos: string[] }
/** Puestos que cubre cada nivel (acumulativos): cada uno corresponde a un gerente de IA o a una fábrica que ya está dentro del plan. */
export const NIVELES_AHORRO: NivelAhorro[] = [
  { plan: 'BASICO', etiqueta: 'Básico', nuevos: ['Coordinador de ventas', 'Asistente de seguimiento'] },
  { plan: 'PRO', etiqueta: 'Pro', nuevos: ['Asistente de captación e inventario', 'Administrador de obras', 'Administrador de alquileres Airbnb', 'Analista de datos'] },
  { plan: 'LEYENDA', etiqueta: 'Leyenda', nuevos: ['Asistente de gerencia (Super Agente)', 'Community manager', 'Gestor de anuncios', 'Diseñador gráfico', 'Editor de video', 'Atención por WhatsApp'] },
  { plan: 'EMPRESAS', etiqueta: 'Empresas', nuevos: ['Editor de clips (clipping y yapping)', 'Creador de cursos y ebooks', 'Coordinador de capacitación'] },
]

export interface AhorroDeNivel { plan: string; etiqueta: string; puestos: number; lista: string[]; nuevos: string[]; sueldosMes: number }
export function ahorroPorNivel(sbu = SBU): AhorroDeNivel[] {
  const costo = costoMensualDePuesto(sbu)
  const acumulado: string[] = []
  return NIVELES_AHORRO.map((n) => {
    acumulado.push(...n.nuevos)
    return { plan: n.plan, etiqueta: n.etiqueta, puestos: acumulado.length, lista: [...acumulado], nuevos: n.nuevos, sueldosMes: r2(acumulado.length * costo) }
  })
}
