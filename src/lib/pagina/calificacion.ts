// Calificación de quien se registra en la página personal. Es una cuenta sobre lo que la persona respondió,
// con los cortes que Byron fija en el panel; ninguna IA decide (regla C). El motivo se guarda para poder revisarlo.
import type { Cortes, Perfil } from './tipos'

export interface Respuestas {
  obras_anio?: number        // constructor
  ventas_anio?: number       // agente
  ingresos_anio?: number     // agente, USD
  empleados?: number         // empresario / dueño de negocio
  monto_inversion?: number   // inversionista, USD
}

export interface Resultado { califica: boolean; motivo: string }

const num = (v: unknown) => {
  // El primer número que aparezca («12 personas» → 12; «$24.000» → 24000). Negativos o nada → 0.
  const m = String(v ?? '').replace(/[$,\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').match(/-?\d+(\.\d+)?/)
  const n = m ? Number(m[0]) : 0
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** Limpia lo que llega del formulario: solo números no negativos. */
export function normalizarRespuestas(r: Record<string, unknown> | null | undefined): Respuestas {
  const x = r || {}
  return {
    obras_anio: num(x.obras_anio), ventas_anio: num(x.ventas_anio), ingresos_anio: num(x.ingresos_anio),
    empleados: num(x.empleados), monto_inversion: num(x.monto_inversion),
  }
}

const usd = (n: number) => `$${n.toLocaleString('es-EC')}`

export function calificar(perfil: Perfil, r: Respuestas, c: Cortes): Resultado {
  switch (perfil) {
    case 'constructor': {
      const n = r.obras_anio || 0
      return n >= c.constructor_obras
        ? { califica: true, motivo: `Constructor con ${n} obras al año (mínimo ${c.constructor_obras}).` }
        : { califica: false, motivo: `Constructor con ${n} obras al año; el mínimo es ${c.constructor_obras}.` }
    }
    case 'agente': {
      const v = r.ventas_anio || 0, i = r.ingresos_anio || 0
      if (v >= c.agente_ventas) return { califica: true, motivo: `Agente con ${v} ventas al año (mínimo ${c.agente_ventas}).` }
      if (i > c.agente_ingresos) return { califica: true, motivo: `Agente con ingresos de ${usd(i)} al año (más de ${usd(c.agente_ingresos)}).` }
      return { califica: false, motivo: `Agente con ${v} ventas y ${usd(i)} al año; pide ${c.agente_ventas} ventas o más de ${usd(c.agente_ingresos)}.` }
    }
    case 'empresario': {
      const e = r.empleados || 0
      return e >= c.empresario_empleados
        ? { califica: true, motivo: `Negocio con ${e} empleados (mínimo ${c.empresario_empleados}).` }
        : { califica: false, motivo: `Negocio con ${e} empleados; el mínimo es ${c.empresario_empleados}.` }
    }
    case 'inversionista': {
      const m = r.monto_inversion || 0
      return m >= c.inversionista_monto
        ? { califica: true, motivo: `Inversionista con ${usd(m)} para invertir (mínimo ${usd(c.inversionista_monto)}).` }
        : { califica: false, motivo: `Inversionista con ${usd(m)}; el mínimo es ${usd(c.inversionista_monto)}.` }
    }
    default:
      return { califica: false, motivo: 'No eligió un perfil de los que califican.' }
  }
}

/** RUC de Ecuador: 13 dígitos. Solo forma; la existencia la confirma el SRI. */
export const rucConForma = (ruc: string) => /^\d{13}$/.test(ruc) && ruc.endsWith('001')
