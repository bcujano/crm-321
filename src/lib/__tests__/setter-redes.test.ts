import { describe, expect, it } from 'vitest'
import { INSTRUCCIONES, horariosCandidatos, leerSalida, normalizarTelefono, seccionAgente, soloEnlaces } from '@/lib/setter-redes'
import { calcularEmbudoPalabras } from '@/lib/marketing/embudo-palabras'

describe('setter de redes', () => {
  it('horarios: desde mañana, sin domingos, 10:00 y 16:00 de Quito', () => {
    const h = horariosCandidatos(new Date('2026-11-07T20:00:00Z')) // sábado 7, 15:00 en Quito
    expect(h[0].local).toBe('2026-11-09T10:00:00') // el domingo 8 se salta
    expect(h[0].texto).toBe('lunes 9 de noviembre a las 10:00')
    expect(h[1].local).toBe('2026-11-09T16:00:00')
  })
  it('lee el JSON del modelo y no inventa si viene roto', () => {
    const s = leerSalida('{"respuesta":"Hola","accion":"agendar","horario":"B","temperatura":"caliente","datos":{"tiene_terreno":"sí","presupuesto_usd":"$35.000"}}')
    expect(s).toMatchObject({ accion: 'agendar', horario: 'B', temperatura: 'caliente', datos: { tiene_terreno: true, presupuesto_usd: 35000 } })
    expect(leerSalida('no es json')).toMatchObject({ respuesta: '', accion: 'seguir', horario: null })
  })
  it('solo deja los enlaces permitidos', () => {
    const t = soloEnlaces('Mira https://otra.com/x y arma aquí https://crm.321archlab.com/cargotectura?utm_content=C-YHJZ.IG-7KQ2MX', ['https://crm.321archlab.com/cargotectura?utm_content=C-YHJZ.IG-7KQ2MX'])
    expect(t).toBe('Mira y arma aquí https://crm.321archlab.com/cargotectura?utm_content=C-YHJZ.IG-7KQ2MX')
  })
})

describe('embudo de palabras clave', () => {
  it('cuenta personas, teléfono, videollamada y reservas pagadas por palabra y por pieza', () => {
    const e = calcularEmbudoPalabras(
      [{ lead_id: 'a', palabra: 'CEO', pieza: 'C-YHJZ' }, { lead_id: 'a', palabra: 'CEO', pieza: 'C-YHJZ' }, { lead_id: 'b', palabra: 'CEO', pieza: 'R-4F7K' }, { lead_id: 'c', palabra: 'AIRBNB', pieza: 'C-YHJZ' }, { lead_id: 'x', palabra: 'CEO', pieza: null }],
      [{ id: 'a', telefono: '593990000001', stage: 'videollamada', monto_cerrado: null }, { id: 'b', telefono: null, stage: 'nuevo', monto_cerrado: null }, { id: 'c', telefono: '593990000003', stage: 'cerrado_ganado', monto_cerrado: 30000 }],
      [{ lead_id: 'a', monto: 600 }, { lead_id: 'c', monto: 600 }],
    )
    const ceo = e.porPalabra.find((f) => f.palabra === 'CEO')!
    expect(ceo).toMatchObject({ comentarios: 3, personas: 2, conTelefono: 1, videollamada: 1, reservas: 1, dolaresReserva: 600 }) // «x» es de prueba: no cuenta
    expect(e).toMatchObject({ personas: 3, reservas: 2, dolaresReserva: 1200 })
    expect(e.porPieza.map((f) => f.clave)).toContain('C-YHJZ · AIRBNB')
  })
})

describe('setter de redes: atención completa (Byron, 2026-11-11)', () => {
  it('lee el WhatsApp que dio y lo deja en el formato del CRM', () => {
    expect(normalizarTelefono('0991234567')).toBe('593991234567')
    expect(normalizarTelefono('099 123 4567')).toBe('593991234567')
    expect(normalizarTelefono('+593 99 123 4567')).toBe('593991234567')
    expect(normalizarTelefono('+1 (305) 555-1234')).toBe('13055551234')
    expect(normalizarTelefono('12345')).toBeNull()
    expect(normalizarTelefono('59312')).toBeNull()
    expect(normalizarTelefono(null)).toBeNull()
  })
  it('usa los requisitos de filtro del agente de WhatsApp, de su único lugar', () => {
    expect(seccionAgente(4)).toMatch(/^4\. FILTRAR Y CALIFICAR/)
    expect(seccionAgente(4)).toContain('TERRENO PROPIO CON PAPELES')
    expect(seccionAgente(2)).toMatch(/^2\. QUÉ HACE 321/)
    expect(INSTRUCCIONES).toContain('TERRENO PROPIO CON PAPELES')
    expect(INSTRUCCIONES).toContain('NÚMERO DE WHATSAPP')
    expect(INSTRUCCIONES).not.toContain('5. AGENDAR (en este orden')
  })
  it('lee teléfono, servicio, siguiente paso y aviso', () => {
    const s = leerSalida('{"respuesta":"x","accion":"seguir","next_action":"cerrar_descartado","escalar":true,"datos":{"telefono":"0987654321","servicio":"Cargotectura","inicio":"en 2 meses"}}')
    expect(leerSalida('{"datos":{"tiene_terreno":"Sí, con escrituras"}}').datos.tiene_terreno).toBe(true)
    expect(s).toMatchObject({ siguiente: 'cerrar_descartado', escalar: true, datos: { telefono: '593987654321', servicio: 'cargotectura', inicio: 'en 2 meses' } })
    expect(leerSalida('{"respuesta":"x","datos":{"servicio":"cargotectura|construccion"}}').datos.servicio).toBeNull()
  })
})
