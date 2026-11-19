import { describe, expect, it } from 'vitest'
import { armarCierre, resumenCierre, type LeadCierre } from '@/lib/cierre'

const AHORA = Date.parse('2026-11-19T16:00:00Z')
const dias = (n: number) => new Date(AHORA - n * 864e5).toISOString()
const lead = (x: Partial<LeadCierre>): LeadCierre => ({ id: 'x', nombre: 'Ana Pérez', telefono: '593999000111', stage: 'calificado', temperature: 'tibio', familia: 'modular', servicio_detalle: 'casa en contenedor', service_type: 'cargotectura', cotizacion_monto: null, cotizacion_numero: null, presupuesto_estimado: null, proximo_seguimiento: null, ultimo_contacto: null, ultimo_inbound_at: dias(5), no_contactar: false, es_prueba: false, ...x })
const vacio = { cotizaciones: [], citas: [], pedidos: [], envios: [], whatsappBloqueado: false, ahora: AHORA }

describe('cierre del día', () => {
  it('quien pidió una persona va primero y con «llamar hoy»', () => {
    const f = armarCierre({ ...vacio, leads: [lead({ id: 'a' }), lead({ id: 'j', nombre: 'Jacobo', presupuesto_estimado: 15000 })], pedidos: [{ lead_id: 'j', at: dias(20) }] })
    expect(f[0].leadId).toBe('j')
    expect(f[0].paso).toMatch(/^Llamar hoy/)
    expect(f[0].valorOrigen).toBe('Presupuesto que dio el cliente')
  })
  it('cotización en borrador: enviarla, con su valor', () => {
    const f = armarCierre({ ...vacio, leads: [lead({ id: 'm', nombre: 'Mafer', proximo_seguimiento: dias(-1) })], cotizaciones: [{ lead_id: 'm', numero: 'COT-1', estado: 'borrador', total: 135314, created_at: dias(3), updated_at: dias(3) }] })
    expect(f[0].regla).toBe('enviar_cotizacion')
    expect(f[0].valor).toBe(135314)
  })
  it('videollamada pasada sin resultado y quien no se conectó', () => {
    const f = armarCierre({ ...vacio, leads: [lead({ id: 'c', stage: 'videollamada' }), lead({ id: 'n', stage: 'videollamada' })], citas: [{ lead_id: 'c', fecha_hora: dias(3), estado: 'confirmada' }, { lead_id: 'n', fecha_hora: dias(20), estado: 'no_asistio' }] })
    expect(f.find((x) => x.leadId === 'c')!.paso).toMatch(/^Anotar el resultado/)
    expect(f.find((x) => x.leadId === 'n')!.paso).toMatch(/^Reagendar/)
  })
  it('con siguiente paso cercano y contacto reciente no aparece; cerrados, bajas, pruebas y AiUDA nunca', () => {
    const f = armarCierre({ ...vacio, leads: [
      lead({ id: 'ok', proximo_seguimiento: dias(-2), ultimo_inbound_at: dias(1) }),
      lead({ id: 'g', stage: 'cerrado_ganado' }), lead({ id: 'b', no_contactar: true }), lead({ id: 'p', es_prueba: true }), lead({ id: 'ia', familia: 'servicios_ia' }),
    ] })
    expect(f).toHaveLength(0)
  })
  it('fuera de la ventana con WhatsApp bloqueado: llamar; dentro de la ventana se puede escribir', () => {
    const f = armarCierre({ ...vacio, whatsappBloqueado: true, leads: [lead({ id: 'fuera' }), lead({ id: 'dentro', ultimo_inbound_at: dias(0.5) })] })
    expect(f.find((x) => x.leadId === 'fuera')!.bloqueado).toBe(true)
    expect(f.find((x) => x.leadId === 'dentro')!.bloqueado).toBe(false)
  })
  it('un envío que falló deja la fila en «llamar» aunque WhatsApp ya no esté bloqueado', () => {
    const f = armarCierre({ ...vacio, leads: [lead({ id: 'a' })], envios: [{ lead_id: 'a', at: dias(1), estado: 'fallido', error: '131042' }] })
    expect(f[0].bloqueado).toBe(true)
  })
  it('el total solo suma valores conocidos', () => {
    const f = armarCierre({ ...vacio, leads: [lead({ id: 'a', presupuesto_estimado: 20000 }), lead({ id: 'b' })] })
    const r = resumenCierre(f)
    expect(r.total).toBe(20000)
    expect(r.conValor).toBe(1)
    expect(f.find((x) => x.leadId === 'b')!.valor).toBeNull()
  })
})
