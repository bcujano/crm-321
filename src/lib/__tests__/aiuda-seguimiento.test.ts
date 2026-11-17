import { describe, expect, it } from 'vitest'
import { decidir, dentroDeHorario, empresaDe, enlacePropuesta, esLeadAiuda, primerNombre, rellenarTexto, variablesDeLead, type ConfigAiuda, type HistoriaAiuda, type LeadAiuda } from '../aiuda/seguimiento-reglas'
import { esClienteAiuda } from '../cadencia'

const DIA = 86400e3
const ahora = Date.parse('2026-11-09T15:00:00Z') // lunes 10:00 de Ecuador
const cfg: ConfigAiuda = {
  pausa_tras_respuesta_dias: 3, nutricion_dias: 30,
  pasos: [{ dias: 2, plantilla: 'aiuda_retomar_propuesta', texto: 'a' }, { dias: 4, plantilla: 'aiuda_seguimiento_cliente', texto: 'b' }],
}
const lead = (x: Partial<LeadAiuda> = {}): LeadAiuda => ({
  id: 'l1', nombre: 'VICTOR JOUVE · DKB courier', telefono: '+593999383702', stage: 'negociacion', familia: 'servicios_ia',
  cotizacion_numero: 'AIU-2026-0127', cotizacion_fecha: '2026-09-26T17:54:23Z', created_at: '2026-09-26T17:54:24Z',
  notas: 'Propuesta: http://localhost:3000/p/abc\nPropuesta: https://creator.example.com/p/xyz\nPresupuesto: $4.200', ...x,
})
const nada: HistoriaAiuda = { enviados: 0, ultimoEnvio: null, ultimoInbound: null, ultimoFallo: null }

describe('seguimiento AiUDA: datos del lead', () => {
  it('saca nombre, empresa y el enlace real de la propuesta (no el de prueba local)', () => {
    expect(primerNombre('VICTOR JOUVE · DKB courier')).toBe('Victor')
    expect(empresaDe('VICTOR JOUVE · DKB courier')).toBe('DKB courier')
    expect(enlacePropuesta(lead().notas)).toBe('https://creator.example.com/p/xyz')
    expect(variablesDeLead(lead({ nombre: 'Ana' }), 'AiUDA')).toMatchObject({ nombre: 'Ana', empresa: 'tu empresa', propuesta: 'AIU-2026-0127' })
  })
  it('rellena sin inventar lo que falta', () => {
    expect(rellenarTexto('Hola {nombre}, {enlace}.', { nombre: 'Victor', enlace: '' })).toBe('Hola Victor,.')
  })
  it('solo la línea IA va por AiUDA, y queda fuera del seguimiento de 321', () => {
    expect(esLeadAiuda({ familia: 'servicios_ia' })).toBe(true)
    expect(esLeadAiuda({ familia: 'remodelacion' })).toBe(false)
    expect(esClienteAiuda({ familia: 'servicios_ia', tags: [] })).toBe(true)
    expect(esClienteAiuda({ familia: 'remodelacion', tags: ['aiuda'] })).toBe(true)
    expect(esClienteAiuda({ familia: 'remodelacion', tags: [] })).toBe(false)
  })
})

describe('seguimiento AiUDA: qué toca', () => {
  it('a un alumno de Academy no le escribe: lo sigue Academy', () => {
    expect(decidir(lead({ tags: ['aiuda', 'academy'], cotizacion_numero: null }), nada, cfg, ahora)).toMatchObject({ toca: false, motivo: 'alumno de Academy: lo sigue Academy' })
  })
  it('primer toque: plantilla de retomar la propuesta (fuera de las 24 h)', () => {
    const d = decidir(lead(), nada, cfg, ahora)
    expect(d).toMatchObject({ toca: true, numero: 1, enVentana: false, paso: { plantilla: 'aiuda_retomar_propuesta' } })
  })
  it('respeta cierre, baja, prueba y pausa', () => {
    expect(decidir(lead({ stage: 'cerrado_ganado' }), nada, cfg, ahora).toca).toBe(false)
    expect(decidir(lead({ no_contactar: true }), nada, cfg, ahora).toca).toBe(false)
    expect(decidir(lead({ es_prueba: true }), nada, cfg, ahora).toca).toBe(false)
    expect(decidir(lead({ pausa_hasta: new Date(ahora + DIA).toISOString() }), nada, cfg, ahora).toca).toBe(false)
  })
  it('si el cliente respondió, no se le escribe solo por 3 días (lo atiende una persona)', () => {
    expect(decidir(lead(), { ...nada, ultimoInbound: ahora - 2 * DIA }, cfg, ahora)).toMatchObject({ toca: false, motivo: expect.stringContaining('persona') })
  })
  it('paso 2 a los 4 días del primero; después nutrición cada 30 días con el último paso, sin soltarlo', () => {
    expect(decidir(lead(), { ...nada, enviados: 1, ultimoEnvio: ahora - 3 * DIA }, cfg, ahora).toca).toBe(false)
    expect(decidir(lead(), { ...nada, enviados: 1, ultimoEnvio: ahora - 4 * DIA }, cfg, ahora)).toMatchObject({ toca: true, numero: 2 })
    expect(decidir(lead(), { ...nada, enviados: 2, ultimoEnvio: ahora - 29 * DIA }, cfg, ahora).toca).toBe(false)
    expect(decidir(lead(), { ...nada, enviados: 7, ultimoEnvio: ahora - 30 * DIA }, cfg, ahora)).toMatchObject({ toca: true, numero: 8, paso: { plantilla: 'aiuda_seguimiento_cliente' } })
  })
  it('sin propuesta usa los pasos para retomar la conversación', () => {
    const c = { ...cfg, pasos_sin_propuesta: [{ dias: 2, plantilla: 'aiuda_retomar_conversacion', texto: 'c' }] }
    expect(decidir(lead({ cotizacion_numero: null }), nada, c, ahora)).toMatchObject({ toca: true, paso: { plantilla: 'aiuda_retomar_conversacion' } })
    expect(decidir(lead(), nada, c, ahora)).toMatchObject({ toca: true, paso: { plantilla: 'aiuda_retomar_propuesta' } })
  })
  it('un fallo espera un día antes de reintentar', () => {
    expect(decidir(lead(), { ...nada, ultimoFallo: ahora - 3600e3 }, cfg, ahora).toca).toBe(false)
  })
  it('horario de Ecuador: lunes a sábado de 9:00 a 18:00', () => {
    expect(dentroDeHorario(new Date(ahora))).toBe(true)
    expect(dentroDeHorario(new Date('2026-11-09T13:30:00Z'))).toBe(false) // 8:30
    expect(dentroDeHorario(new Date('2026-11-08T15:00:00Z'))).toBe(false) // domingo
  })
})
