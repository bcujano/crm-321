import { describe, expect, it } from 'vitest'
import { precalificar } from './aportantes-precalificacion'
import type { PredioDemo } from './pagina/predio-demo'

const base = (o: Partial<PredioDemo['zonificacion']> = {}, area: number | null = 800, riesgos = 0): PredioDemo => ({
  ubicado: 'x', clave_catastral: '1234567890', parroquia: 'Cumbayá', area_lote_m2: area, forma: null,
  zonificacion: { codigo: 'A8', clasificacion: 'Suelo urbano', uso_principal: 'Residencial urbano', forma_ocupacion: 'Aislada', pisos_maximos: 4, altura_maxima_m: 16, lote_minimo_m2: 600, retiros: null, ...o },
  bloqueado: { propietario: true, avaluo_municipal: true, valor_suelo: true, capacidad_edificatoria: true, costo_m2_construible: true, riesgos, empresa_sri: false },
})

describe('precalificar un terreno de aportante', () => {
  it('califica: lote grande y con pisos permitidos', () => expect(precalificar(base()).veredicto).toBe('califica'))
  it('no califica: lote menor al mínimo, con el motivo', () => {
    const r = precalificar(base({}, 150))
    expect(r.veredicto).toBe('no_califica'); expect(r.motivos[0]).toContain("150 m²")
  })
  it('no califica: la normativa no deja edificio', () => expect(precalificar(base({ pisos_maximos: 1 })).veredicto).toBe('no_califica'))
  it('no califica: suelo de protección', () => expect(precalificar(base({ clasificacion: 'Protección ecológica' })).veredicto).toBe('no_califica'))
  it('revisión, nunca rechazo, si falta el dato', () => {
    expect(precalificar(base({}, null)).veredicto).toBe('revision')
    expect(precalificar(base({ pisos_maximos: null })).veredicto).toBe('revision')
    expect(precalificar(null).veredicto).toBe('revision')
  })
  it('los riesgos del Municipio no cambian el veredicto: se anotan para el equipo', () => {
    const r = precalificar(base({}, 800, 2))
    expect(r.veredicto).toBe('califica'); expect(r.notasEquipo[0]).toContain('2 riesgos'); expect(r.motivos.join(' ')).not.toContain('riesgo')
  })
  it('revisión si el uso es rural', () => {
    expect(precalificar(base({ clasificacion: 'Suelo rural agrícola' })).veredicto).toBe('revision')
  })
  it('un motivo de rechazo manda sobre uno de revisión', () => expect(precalificar(base({}, 150, 1)).veredicto).toBe('no_califica'))
  it('no expone propietario ni avalúo en la ficha', () => expect(JSON.stringify(precalificar(base()).ficha)).not.toMatch(/propietario|avaluo/))
})
