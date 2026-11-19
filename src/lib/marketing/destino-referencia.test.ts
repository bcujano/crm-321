import { describe, expect, it } from 'vitest'
import { decidida, destinoDe, limpiarConfiguracion, limpiarDestino, marcasDeContenido, permitidaEn, textoConfiguracion } from './destino-referencia'
import { claveLinea, fichaDesdeForm, limpiarFormMarca } from './alta-marca'
import { reglasDe, type FichaMarca } from './marcas'

const M321 = 'a', AIUDA = 'b', TRADING = 'c'

describe('destino de una referencia', () => {
  it('sin decidir no restringe; decidida solo deja sus cuentas', () => {
    expect(permitidaEn(undefined, M321)).toBeNull()
    expect(permitidaEn([], M321)).toBeNull()
    expect(permitidaEn([M321], M321)).toBe(true)
    expect(permitidaEn([M321], AIUDA)).toBe(false)
    expect(permitidaEn([M321], undefined)).toBe(false)
  })
  it('limpia cuentas inexistentes y tipos repetidos', () => {
    const d = limpiarDestino({ cuentas: [M321, 'falsa', M321], tipos: ['Venta', ' venta ', 'Humor', ''] }, [M321, AIUDA])
    expect(d.cuentas).toEqual([M321])
    expect(d.tipos).toEqual(['Venta', 'venta', 'Humor'])
    expect(decidida({ destino: d })).toBe(true)
    expect(decidida({})).toBe(false)
    expect(destinoDe({ destino: { tipos: ['x'] } })).toBeNull()
  })
  it('las cuentas salen de las fichas con Instagram e identidad', () => {
    const ms = marcasDeContenido([
      { id: M321, nombre: '321 Soluciones', contenido: { cuenta: '@tresdosuno.inmo', redes: { ig_id: '1' }, identidad: {} } },
      { id: 'x', nombre: 'La Chochería', contenido: { redes: { ig_id: '2' } } },
      { id: TRADING, nombre: 'Byron Trading', contenido: { redes: { ig_id: '3' }, identidad: { corto: 'Trading' } } },
    ])
    expect(ms.map((m) => m.corto)).toEqual(['321', 'Trading'])
  })
})

describe('configuración del estilo', () => {
  it('arma el texto completo para la PC, con lo que no se toma y las cuentas', () => {
    const cfg = limpiarConfiguracion({ campos: { forma: { modo: 'tomar', texto: 'dibujo a lápiz' }, ritmo: { modo: 'no' }, inventado: { texto: 'x' } },
      no_copiar: 'la música', notas: 'Que se sienta casero', cuentas: [TRADING, 'falsa'], tipos: ['Educación'] }, [TRADING])
    expect(cfg.cuentas).toEqual([TRADING])
    expect(Object.keys(cfg.campos)).toEqual(['forma', 'ritmo'])
    const t = textoConfiguracion(cfg, { kit: 'reel', referencia: 'Referencia @x', marcas: [{ id: TRADING, nombre: 'Byron Trading', corto: 'Trading', cuenta: '@bt' }] })
    expect(t).toContain('Forma o dibujo [TOMARLO IGUAL]: dibujo a lápiz')
    expect(t).toContain('Ritmo [NO TOMARLO]')
    expect(t).toContain('QUÉ NO COPIAR (prohibido): la música')
    expect(t).toContain('tema de Byron Trading (@bt)')
    expect(t).toContain('Que se sienta casero')
    // En carrusel no hay ritmo ni sonido
    expect(textoConfiguracion(cfg, { kit: 'carrusel' })).not.toContain('Ritmo')
  })
})

describe('alta de marca', () => {
  const estilosKit = new Map<string, 'reel' | 'carrusel'>([['interfaz', 'reel'], ['ficha', 'carrusel']])
  it('acepta una línea nueva (trading) y valida turnos y WhatsApp', () => {
    expect(claveLinea('Bienes Raíces')).toBe('bienes-raices')
    const r = limpiarFormMarca({ nombre: 'Byron Trading', lineas: ['Trading'], lineas_desc: { trading: 'mercados y riesgo' }, whatsapp: '+593 98 566 3057',
      no_nombra: '321, aiuda', no_ofrece: ['Curso'], marca_agua: 'byron.trading', turnos: [{ hora: '18:00', tipo: 'reel', estilos: ['interfaz', 'ficha'] }] }, { estilosKit })
    if ('error' in r) throw new Error(r.error)
    expect(r.form.lineas).toEqual(['trading'])
    expect(r.form.whatsapp).toBe('593985663057')
    expect(r.form.no_nombra).toEqual(['321', 'aiuda'])
    expect(r.form.no_ofrece).toEqual(['curso'])
    expect(r.form.marca_agua).toBe('@byron.trading')
    expect(r.form.turnos![0].estilos).toEqual(['interfaz'])
    expect('error' in limpiarFormMarca({ nombre: 'X', lineas: [] }, { estilosKit })).toBe(true)
    expect('error' in limpiarFormMarca({ nombre: 'Xy', lineas: ['ia'], whatsapp: '123' }, { estilosKit })).toBe(true)
    expect('error' in limpiarFormMarca({ nombre: 'Xy', lineas: ['ia'], turnos: [{ hora: '25:00', tipo: 'reel', estilos: ['interfaz'] }] }, { estilosKit })).toBe(true)
  })
  it('mezcla con la ficha previa sin perder radar, prueba de estilos ni aprobación', () => {
    const r = limpiarFormMarca({ nombre: '321', lineas: ['inmobiliaria'], whatsapp: '593963970078', turnos: [{ hora: '12:00', tipo: 'reel', estilos: ['interfaz'] }], activa: true }, { estilosKit })
    if ('error' in r) throw new Error(r.error)
    const previo = { radar: { pilares: [1] }, redes: { ig_id: '9', ig_usuario: 'tresdosuno.inmo', activo: true, prohibido: ['x'], enlaces: ['wa.me/1', 'https://otra.com'] },
      produccion: { aprobacion: 'automatica', turnos: [{ hora: '12:00', tipo: 'reel', estilos: ['viejo'], prueba: ['nuevo'] }] } }
    const c = fichaDesdeForm({ ...r.form, ig_id: '9' }, previo, { ig_id: '9', usuario: 'tresdosuno.inmo', pagina_id: 'p', pagina_nombre: 'P' }) as Record<string, any>   // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(c.radar).toEqual({ pilares: [1] })
    expect(c.redes.activo).toBe(true)
    expect(c.redes.prohibido).toEqual(['x'])
    expect(c.redes.enlaces).toEqual(['wa.me/593963970078', 'https://otra.com'])
    expect(c.produccion.aprobacion).toBe('automatica')
    expect(c.produccion.turnos[0]).toEqual({ hora: '12:00', tipo: 'reel', estilos: ['interfaz'], prueba: ['nuevo'] })
    expect(c.produccion.activa).toBe(true)
    expect(c.cuenta).toBe('@tresdosuno.inmo')
  })
  it('las reglas de una marca de trading llevan la descripción de su línea para la PC', () => {
    const m: FichaMarca = { id: TRADING, nombre: 'Byron Trading', contenido: { identidad: { lineas: ['trading'], lineas_desc: { trading: 'análisis de mercados' }, no_nombra: ['321'] } } }
    expect(reglasDe(m).linea_texto).toBe('trading (análisis de mercados)')
    expect(reglasDe(m, 'trading').lineas).toEqual(['trading'])
  })
})
