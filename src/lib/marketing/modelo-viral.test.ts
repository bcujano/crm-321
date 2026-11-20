import { describe, expect, it } from 'vitest'
import { conObjetivo, entrenarTodo, franja, gancho, predecir, validar, type FilaEntreno } from './modelo-viral'

// Datos sintéticos: 2 cuentas, 14 semanas, 14 piezas por semana. El estilo «bueno» multiplica el alcance ×3; el gancho con pregunta ×0,5.
function sinteticos(efecto = true, semilla = 3): FilaEntreno[] {
  let s = semilla; const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  const out: FilaEntreno[] = []
  for (let d = 0; d < 98; d += 0.5) {
    const fecha = new Date(Date.UTC(2026, 6, 1) + d * 86400e3).toISOString()
    const estilo = azar() < 0.4 ? 'bueno' : azar() < 0.5 ? 'normal' : 'otro'
    const pregunta = azar() < 0.4
    const cuenta = azar() < 0.5 ? 'A' : 'B'
    const mult = efecto ? (estilo === 'bueno' ? 3 : 1) * (pregunta ? 0.5 : 1) : 1
    const alcance = Math.round((cuenta === 'A' ? 400 : 1500) * mult * Math.exp((azar() - 0.5) * 0.6))
    out.push({ id: String(out.length), cuenta, tipo: 'reel', estilo, motor: 'hyperframes', fecha, segundos: 30, texto: pregunta ? '¿Sabías esto?' : 'Medí el baño tarde',
      palabra_clave: 'CASA', alcance, compartidos: Math.round(alcance / 100), guardados: 1, seg_promedio: 5, salto_pct: 50 })
  }
  return out
}

describe('variables', () => {
  it('franja en hora de Quito', () => {
    expect(franja('2026-11-19T13:00:00Z')).toBe('mañana')     // 08:00 Quito
    expect(franja('2026-11-20T01:00:00Z')).toBe('noche')      // 20:00 Quito
  })
  it('gancho: pregunta, número, «tú» y explicador en la primera línea', () => {
    expect(gancho('¿Cómo mides tu baño?\nresto')).toMatchObject({ pregunta: true, tu: true, explicador: true })
    expect(gancho('3 metros que no tienes')).toMatchObject({ numero: true, pregunta: false })
  })
})

describe('objetivo sin mirar el futuro', () => {
  it('compara cada pieza solo con la mediana de las ANTERIORES de su cuenta y formato', () => {
    const f = (i: number, alcance: number): FilaEntreno => ({ id: String(i), cuenta: 'A', tipo: 'reel', fecha: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(), alcance, compartidos: 0, guardados: 0, seg_promedio: null, salto_pct: null })
    const r = conObjetivo([f(0, 100), f(1, 100), f(2, 100), f(3, 1000), f(4, 1)], 'alcance')
    expect(r.map((x) => x.id)).toEqual(['3', '4'])            // las 3 primeras no tienen previas suficientes
    expect(r[0].base).toBe(100)
    expect(r[1].base).toBe(100)                                // mediana de 100,100,100,1000 = 100: la pieza 4 no ve su propio dato
  })
})

describe('modelo', () => {
  it('encuentra los efectos conocidos y le gana a la base', () => {
    const m = entrenarTodo(sinteticos(), new Date('2026-12-31'))
    const v = m.objetivos.alcance!.validacion
    expect(v.usar).toBe(true)
    expect(v.error_modelo).toBeLessThan(v.error_base)
    const bueno = predecir(m, { cuenta: 'A', tipo: 'reel', estilo: 'bueno', motor: 'hyperframes', fecha: '2026-12-01T15:00:00Z', segundos: 30, texto: 'Medí el baño tarde', palabra_clave: 'CASA' })!
    const malo = predecir(m, { cuenta: 'A', tipo: 'reel', estilo: 'otro', motor: 'hyperframes', fecha: '2026-12-01T15:00:00Z', segundos: 30, texto: '¿Sabías esto?', palabra_clave: 'CASA' })!
    expect(bueno.veces / malo.veces).toBeGreaterThan(3)       // real: ×3 ÷ ×0,5 = ×6; con penalización queda algo menos
    expect(bueno.sube.map((s) => s.variable)).toContain('estilo:bueno')
    expect(malo.baja.map((s) => s.variable)).toContain('pregunta')
    expect(bueno.rango[0]).toBeLessThan(bueno.veces)
    expect(bueno.rango[1]).toBeGreaterThan(bueno.veces)
  })
  it('sin efectos reales, no se declara útil', () => {
    const m = entrenarTodo(sinteticos(false, 11), new Date('2026-12-31'))
    expect(m.objetivos.alcance!.validacion.usar).toBe(false)
  })
  it('con pocas piezas no entrena', () => {
    expect(entrenarTodo(sinteticos().slice(0, 50), new Date('2026-12-31')).objetivos.alcance).toBeUndefined()
  })
  it('las piezas de los últimos días no entran (el alcance todavía crece)', () => {
    const fs = sinteticos()
    const ultima = fs[fs.length - 1].fecha
    const m = entrenarTodo(fs, new Date(Date.parse(ultima) + 86400e3))
    expect(m.hasta < ultima).toBe(true)
  })
  it('validación con pocas piezas de prueba no se usa', () => {
    const con = conObjetivo(sinteticos().slice(0, 40), 'alcance')
    expect(validar(con).usar).toBe(false)
  })
})

describe('modelo guardado', () => {
  it('predice con las columnas con las que se entrenó, aunque cambie cómo se arman', async () => {
    const { entrenarTodo: e, predecir: p } = await import('./modelo-viral')
    const filas: FilaEntreno[] = []
    let s = 9; const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
    for (let d = 0; d < 98; d += 0.5) {
      const estilo = azar() < 0.5 ? 'bueno' : 'otro'
      filas.push({ id: String(d), cuenta: 'A', tipo: 'reel', estilo, fecha: new Date(Date.UTC(2026, 6, 1) + d * 86400e3).toISOString(), alcance: Math.round(500 * (estilo === 'bueno' ? 3 : 1) * Math.exp((azar() - 0.5) * 0.6)), compartidos: 1, guardados: 1, seg_promedio: null, salto_pct: null })
    }
    const m = e(filas, new Date('2026-12-31'))
    const viejo = { ...m, objetivos: { alcance: { ...m.objetivos.alcance!, ajuste: { ...m.objetivos.alcance!.ajuste, cols: [...m.objetivos.alcance!.ajuste.cols].reverse(),
      coefs: [...m.objetivos.alcance!.ajuste.coefs].reverse(), medias: [...m.objetivos.alcance!.ajuste.medias].reverse(), escalas: [...m.objetivos.alcance!.ajuste.escalas].reverse() } } } }
    const pz = { cuenta: 'A', tipo: 'reel', estilo: 'bueno', fecha: '2026-12-01T15:00:00Z' }
    expect(p(viejo, pz)!.veces).toBeCloseTo(p(m, pz)!.veces, 6)   // mismo resultado con las columnas en otro orden
  })
})
