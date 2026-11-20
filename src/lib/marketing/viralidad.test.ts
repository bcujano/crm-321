import { describe, expect, it } from 'vitest'
import { analizar, resumenTarjeta } from './viralidad'
import { entrenarTodo, type FilaEntreno } from './modelo-viral'

function modelo() {
  let s = 5; const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  const filas: FilaEntreno[] = []
  for (let d = 0; d < 98; d += 0.5) {
    const estilo = azar() < 0.4 ? 'bueno' : 'otro', pregunta = azar() < 0.4
    const seg = 5 * (pregunta ? 2 : 1) * Math.exp((azar() - 0.5) * 0.4)
    filas.push({ id: String(d), cuenta: 'A', tipo: 'reel', estilo, fecha: new Date(Date.UTC(2026, 6, 1) + d * 86400e3).toISOString(), segundos: 30, texto: pregunta ? '¿Sabías?' : 'Medí tarde',
      alcance: 500, compartidos: 5, guardados: 1, seg_promedio: seg, salto_pct: 50 })
  }
  return entrenarTodo(filas, new Date('2026-12-31'))
}

describe('analizar (una función para todo)', () => {
  it('sin modelo ni medición: dice qué falta y revisa el gancho', () => {
    const a = analizar(null, { cuenta: 'A', tipo: 'reel', fecha: '2026-12-01T15:00:00Z', texto: 'Cómo calcular el presupuesto de una obra pequeña sin errores en tres pasos' })
    expect(a.predicciones).toEqual([])
    expect(a.sin_dato.join(' ')).toContain('no se ha entrenado')
    expect(a.sugerencias.map((s) => s.texto).join(' ')).toContain('explicador')
    expect(a.sugerencias.map((s) => s.texto).join(' ')).toContain('12 palabras')
  })
  it('con la medición del video: criterios con fuente y una sugerencia por cada uno que no cumple', () => {
    const a = analizar(null, { cuenta: 'A', tipo: 'reel', fecha: '2026-12-01T15:00:00Z' }, {
      duracion_s: 140, primera_frase: 'Me pagaron con un cheque sin fondos',
      criterios: [{ id: 'arranca_en_situacion', cumple: true, cita: 'Me pagaron con un cheque' }, { id: 'duracion', cumple: false, valor: '140 s' }, { id: 'momento_top_youtube', cumple: null }],
    })
    expect(a.criterios).toHaveLength(11)
    expect(a.criterios.find((c) => c.id === 'duracion')).toMatchObject({ cumple: false, valor: '140 s' })
    expect(a.puntaje).toEqual({ cumplidos: 1, evaluables: 2, total: 11 })
    expect(a.sugerencias.some((s) => s.texto.includes('entre 15 y 90'))).toBe(true)
    expect(a.sugerencias.some((s) => s.texto.includes('Empieza en la situación'))).toBe(false)
  })
  it('con modelo: predice solo donde le gana a la base y la tarjeta lo resume', () => {
    const m = modelo()
    const a = analizar(m, { cuenta: 'A', tipo: 'reel', estilo: 'bueno', fecha: '2026-12-01T15:00:00Z', segundos: 30, texto: '¿Sabías?' })
    const seg = a.predicciones.find((p) => p.objetivo === 'seg_promedio')!
    expect(seg.usar).toBe(true)
    expect(resumenTarjeta(a)).toContain('Segundos vistos')
    expect(a.predicciones.find((p) => p.objetivo === 'alcance')?.usar).toBe(false)   // el alcance sintético es constante: no le gana a la base
  })
})
