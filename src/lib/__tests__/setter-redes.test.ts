import { describe, expect, it } from 'vitest'
import { horariosCandidatos, leerSalida, soloEnlaces } from '@/lib/setter-redes'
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
