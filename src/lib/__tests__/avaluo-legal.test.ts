// Marco legal del informe (B1, B2, B4, B7): modo corredor u perito, propósitos que exigen perito, aviso legal, vigencia y rastro de la firma.
import { describe, expect, it } from 'vitest'
import { PROPOSITOS, datosFaltantes, marcoInforme, requierePerito, sumarDias, validarFirmante } from '@/lib/avaluo-legal'
import { estable, hashContenido, integridad, permiteAnular, permiteFirmar } from '@/lib/avaluo-firma'

const empresa = { nombre: '321 Soluciones Inmobiliarias', contacto: 'hola@321.test' }

describe('B1 · el nombre del entregable depende de quién firma', () => {
  const corredor = marcoInforme({ modo: 'corredor', lugar: 'Cumbayá', fecha: '2026-11-03', empresa, responsable: 'Byron' })
  it('la OVR no se llama avalúo en su título ni en su pie', () => {
    expect(corredor.titulo).toMatch(/Opinión de Valor Referencial de Mercado \(OVR\)/)
    expect(corredor.titulo).not.toMatch(/aval[uú]o/i)
    expect(corredor.pie).not.toMatch(/Avalúo elaborado/)
  })
  it('lleva el aviso legal completo, que dice «NO es un avalúo»', () => {
    expect(corredor.aviso).toMatch(/AVISO LEGAL/)
    expect(corredor.aviso).toMatch(/NO es un avalúo/)
    expect(corredor.aviso).toMatch(/perito calificado/)
    expect(corredor.aviso).toContain('321 Soluciones Inmobiliarias')
  })
  it('vigencia de 90 días contada desde la emisión, impresa en el pie', () => {
    expect(corredor.vigencia).toBe('2027-02-01')
    expect(corredor.pie).toMatch(/Vigencia: 90 días, hasta el 2027-02-01/)
  })
  it('el modo perito sí se llama avalúo, trae los datos del firmante y no lleva aviso de OVR', () => {
    const p = marcoInforme({ modo: 'perito', lugar: 'Cumbayá', fecha: '2026-11-03', empresa, responsable: 'Byron', firmante: { nombre: 'Ana Perito', entidad: 'SB', registro: 'PA-2003-550', vigencia: '2027-06-30' } })
    expect(p.titulo).toMatch(/Avalúo comercial/)
    expect(p.aviso).toBe('')
    expect(p.pie).toMatch(/Superintendencia de Bancos N\.º PA-2003-550/)
    expect(p.pie).toMatch(/no los verifica/)
  })
  it('sumarDias cruza fin de año', () => expect(sumarDias('2026-12-31', 90)).toBe('2027-03-31'))
})

describe('B2 · casos que se derivan a un perito calificado (docs/09 §6.4)', () => {
  it.each(PROPOSITOS.filter((p) => p.requiere_perito).map((p) => [p.texto]))('«%s» exige perito', (texto) => {
    expect(requierePerito({ proposito: texto }).length).toBeGreaterThan(0)
  })
  it.each(PROPOSITOS.filter((p) => !p.requiere_perito).map((p) => [p.texto]))('«%s» no exige perito', (texto) => {
    expect(requierePerito({ proposito: texto })).toEqual([])
  })
  it('un propósito escrito a mano que menciona banco o herencia también exige perito', () => {
    expect(requierePerito({ proposito: 'Para el Banco Pichincha' }).length).toBe(1)
    expect(requierePerito({ proposito: 'sucesión de mi padre' }).length).toBe(1)
  })
  it('un galpón (industrial) o una obra en construcción exigen perito', () => {
    expect(requierePerito({ tipologia: 'galpón' }).join(' ')).toMatch(/atípico/)
    expect(requierePerito({ avance_obra_pct: 60 }).join(' ')).toMatch(/construcción/)
  })
  it('menos de 3 comparables exige perito solo si se usa el comparativo', () => {
    expect(requierePerito({ usa_comparativo: true, comparables_validos: 2 }).join(' ')).toMatch(/menos de 3/)
    expect(requierePerito({ usa_comparativo: false, comparables_validos: 0 })).toEqual([])
  })
  it('gravámenes declarados exigen perito; «Ninguno» no', () => {
    expect(requierePerito({ gravamenes: 'Hipoteca a favor del banco' }).length).toBe(1)
    expect(requierePerito({ gravamenes: 'Ninguno' })).toEqual([])
    expect(requierePerito({ gravamenes: 'Libre de gravámenes' })).toEqual([])
  })
})

describe('B4 · datos mínimos antes de emitir (docs/09 §6.5)', () => {
  it('lista lo que falta', () => {
    const f = datosFaltantes({}).join(' | ')
    expect(f).toMatch(/dirección/); expect(f).toMatch(/código catastral/); expect(f).toMatch(/gravámenes/)
  })
  it('en propiedad horizontal exige la alícuota', () => {
    expect(datosFaltantes({ direccion: 'x', codigo_catastral: '1', gravamenes: 'Ninguno', fotos_reales: true, propiedad_horizontal: true }).join(' ')).toMatch(/alícuota/)
    expect(datosFaltantes({ direccion: 'x', codigo_catastral: '1', gravamenes: 'Ninguno', fotos_reales: true, propiedad_horizontal: true, alicuota_pct: 17.28 })).toEqual([])
  })
  it('no exige alícuota si el catastro no dice el régimen (null)', () => {
    expect(datosFaltantes({ direccion: 'x', codigo_catastral: '1', gravamenes: 'Ninguno', fotos_reales: true, propiedad_horizontal: null })).toEqual([])
  })
  it('exige confirmar que el expediente incluye fotos reales (docs/09 §6.5 punto 8)', () => {
    expect(datosFaltantes({ direccion: 'x', codigo_catastral: '1', gravamenes: 'Ninguno' }).join(' ')).toMatch(/fotos reales/)
    expect(datosFaltantes({ direccion: 'x', codigo_catastral: '1', gravamenes: 'Ninguno', fotos_reales: false }).join(' ')).toMatch(/fotos reales/)
  })
})

describe('firmante perito', () => {
  const ok = { nombre: 'Ana', entidad: 'SB', registro: 'PA-1', vigencia: '2027-01-01' }
  it('en modo corredor no se pide nada', () => expect(validarFirmante('corredor', null, '2026-11-03')).toEqual([]))
  it('en modo perito pide nombre, entidad, registro y vigencia', () => {
    expect(validarFirmante('perito', {}, '2026-11-03').length).toBe(4)
    expect(validarFirmante('perito', ok, '2026-11-03')).toEqual([])
  })
  it('una calificación vencida se rechaza', () => {
    expect(validarFirmante('perito', { ...ok, vigencia: '2026-10-01' }, '2026-11-03').join(' ')).toMatch(/venció/)
  })
})

describe('B7 · integridad y rastro de la firma', () => {
  const fila = { informe_md: '# x', resultados: { b: 2, a: 1 }, valor_min: 90, valor_sugerido: 100, valor_max: 110, estado: 'emitido' }
  it('el hash no depende del orden de las claves', () => {
    expect(hashContenido(fila)).toBe(hashContenido({ ...fila, resultados: { a: 1, b: 2 } }))
    expect(estable({ b: 1, a: [2, { d: 1, c: 2 }] })).toBe('{"a":[2,{"c":2,"d":1}],"b":1}')
  })
  it('cualquier cambio cambia el hash y se detecta', () => {
    const firmado = { ...fila, estado: 'firmado', datos: { firma: { hash: hashContenido(fila) } } }
    expect(integridad(firmado)).toEqual({ firmado: true, hash_coincide: true })
    expect(integridad({ ...firmado, valor_sugerido: 101 })).toEqual({ firmado: true, hash_coincide: false })
    expect(integridad({ ...firmado, informe_md: '# x editado' })?.hash_coincide).toBe(false)
  })
  it('un informe sin firmar no tiene integridad que reportar', () => expect(integridad(fila)).toBeNull())
  it('no se firma dos veces ni se firma uno anulado', () => {
    expect(permiteFirmar({ estado: 'emitido' })).toBeNull()
    expect(permiteFirmar({ estado: 'firmado' })).toMatch(/ya está firmado/)
    expect(permiteFirmar({ estado: 'anulado' })).toMatch(/anulado/)
  })
  it('anular exige motivo y deja rastro', () => {
    expect(permiteAnular({ estado: 'firmado' }, '')).toMatch(/motivo/)
    expect(permiteAnular({ estado: 'firmado' }, 'Error en la superficie declarada')).toBeNull()
    expect(permiteAnular({ estado: 'anulado' }, 'otra vez más')).toMatch(/ya está anulado/)
  })
})
