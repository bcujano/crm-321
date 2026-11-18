// Regla dura (Byron, 2026-11-07): «nunca los agentes se cruzan». Mismo CRM y pipeline; la línea solo decide qué agente y qué número atienden.
import { afterEach, describe, expect, it } from 'vitest'
import { clasificarLead, conservarLinea, lineaDeLead, puedeAtender } from '../clasificacion'
import { opcionesDeLinea } from '../aiuda/canal'
import { esClienteAiuda } from '../cadencia'
import { buscaCursos, instruccionesAiuda, leerSalidaAiuda, montosDe } from '../aiuda/agente-reglas'

const aiuda = { familia: 'servicios_ia' }, inmo = { familia: 'modular' }

describe('líneas AiUDA / 321', () => {
  it('cada canal solo atiende a los de su línea', () => {
    expect(puedeAtender('aiuda', aiuda)).toBe(true)
    expect(puedeAtender('321', aiuda)).toBe(false)
    expect(puedeAtender('321', inmo)).toBe(true)
    expect(puedeAtender('aiuda', inmo)).toBe(false)
    expect(lineaDeLead(null)).toBe('321')
  })
  it('un lead que ya existe no cambia de línea solo al reclasificar; dentro de su línea sí se afina', () => {
    expect(conservarLinea('servicios_ia', 'turistico')).toBe('servicios_ia')
    expect(conservarLinea('modular', 'servicios_ia')).toBe('modular')
    expect(conservarLinea('modular', 'vivienda')).toBe('vivienda')
    expect(conservarLinea(null, 'servicios_ia')).toBe('servicios_ia')
    expect(conservarLinea('sin_clasificar', 'servicios_ia')).toBe('servicios_ia')
  })
  it('todo lo de IA es AiUDA, aunque mencione un hotel', () => {
    expect(clasificarLead({ servicio_detalle: 'un agente de IA para mi hotel' }).familia).toBe('servicios_ia')
    expect(clasificarLead({ servicio_detalle: 'Propuesta AiUDA AIU-2026-0127: sistemas con IA' }).familia).toBe('servicios_ia')
    expect(clasificarLead({ servicio_detalle: 'suite container para airbnb' }).familia).toBe('modular')
  })
  it('un lead de AiUDA queda fuera del seguimiento de 321', () => {
    expect(esClienteAiuda({ familia: 'servicios_ia', tags: [] })).toBe(true)
    expect(esClienteAiuda({ familia: 'modular', tags: [] })).toBe(false)
  })
})

describe('número por línea', () => {
  const antes = process.env.ACADEMY_WA_PHONE_ID
  afterEach(() => { process.env.ACADEMY_WA_PHONE_ID = antes })
  it('AiUDA sale por el número de AiUDA y nunca cae a la plantilla general de 321', () => {
    process.env.ACADEMY_WA_PHONE_ID = '1298129666728017'
    const o = opcionesDeLinea(aiuda, { plantillaPropia: { nombre: 'crm321_cita_recordatorio', params: [] } }, { nombre: 'aiuda_recordatorio_cita', params: ['Ana', 'hoy'] })
    expect(o).toMatchObject({ phoneId: '1298129666728017', plantilla: false, plantillaPropia: { nombre: 'aiuda_recordatorio_cita' } })
  })
  it('sin número de AiUDA configurado no sale por el de 321', () => {
    delete process.env.ACADEMY_WA_PHONE_ID
    expect(opcionesDeLinea(aiuda).phoneId).toBe('SIN_NUMERO_AIUDA')
  })
  it('321 sigue igual', () => {
    const o = { plantillaPropia: { nombre: 'crm321_cita_recordatorio', params: ['a'] } }
    expect(opcionesDeLinea(inmo, o)).toBe(o)
  })
})

describe('agente de AiUDA (reglas)', () => {
  it('firma como AiUDA, nunca como Academy ni 321', () => {
    const t = instruccionesAiuda('AiUDA', 'Byron Cujano')
    expect(t).toContain('asistente de WhatsApp de AiUDA')
    expect(t).not.toMatch(/321/)
  })
  it('detecta quien busca un curso', () => {
    expect(buscaCursos('Quiero hacer mi diagnóstico (ACA-taller-prompting)')).toBe(true)
    expect(buscaCursos('me interesa el taller de IA')).toBe(true)
    expect(buscaCursos('necesito un CRM con agente de WhatsApp para mi empresa')).toBe(false)
  })
  it('lee la salida del modelo sin inventar; un JSON roto pasa a una persona', () => {
    expect(leerSalidaAiuda('{"respuesta":"Hola","accion":"agendar","horario":"B","temperatura":"caliente","datos":{"presupuesto_usd":"$4.200"}}')).toMatchObject({ accion: 'agendar', horario: 'B', datos: { presupuesto_usd: 4200 } })
    expect(leerSalidaAiuda('no es json').accion).toBe('humano')
  })
  it('lee montos con miles y centavos', () => {
    expect(montosDe('$4.200 + $379,99/mes')).toEqual([4200, 379.99])
  })
})
