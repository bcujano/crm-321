import { describe, expect, it } from 'vitest'
import { etapaPorSeñales, HORAS_EN_NUEVO } from '@/lib/pipeline'

const ahora = Date.parse('2026-11-10T12:00:00Z')
const hace = (h: number) => new Date(ahora - h * 3600e3).toISOString()
const base = { mensajes: 0, llamadaExitosa: false, cita: false }

describe('«nuevo» dura como máximo un día', () => {
  it('recién llegado y ya respondido por el agente: sigue en nuevo', () => {
    expect(etapaPorSeñales({ created_at: hace(2) }, { ...base, mensajes: 1 }, ahora).etapa).toBe('nuevo')
  })
  it('más de un día y ya le escribimos: pasa a contactado', () => {
    expect(etapaPorSeñales({ created_at: hace(HORAS_EN_NUEVO + 1) }, { ...base, mensajes: 1 }, ahora).etapa).toBe('contactado')
  })
  it('le llegó un seguimiento o el privado de Instagram: contactado', () => {
    expect(etapaPorSeñales({ created_at: hace(200) }, { ...base, alcanzado: true }, ahora).etapa).toBe('contactado')
  })
  it('nunca le llegó nada nuestro: sigue en nuevo aunque sea viejo', () => {
    expect(etapaPorSeñales({ created_at: hace(5000) }, base, ahora).etapa).toBe('nuevo')
  })
  it('las reglas de antes no cambian: conversó con datos completos = calificado', () => {
    const lead = { created_at: hace(1), service_type: 'cargotectura', presupuesto_estimado: 20000, metros_cuadrados: 30 }
    expect(etapaPorSeñales(lead, { ...base, mensajes: 3 }, ahora).etapa).toBe('calificado')
  })
})
