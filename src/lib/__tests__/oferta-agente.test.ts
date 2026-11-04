import { describe, expect, it } from 'vitest'
import { armarOferta, bloqueOferta, controlarOferta, esCaliente, resumenOferta, type EstadoOferta } from '@/lib/oferta-agente'

const ENLACE = 'https://crm.321archlab.com/cargotectura'
const reserva = (promo: Record<string, unknown> | null) => ({ monto: 600, dias: 10, reembolso: null, promo })
// La forma real de bf-web (lib/oferta-reserva.ts → leerReserva().promo).
const PROMO = { id: 'black-friday-2026', nombre: 'Black Friday de cargotectura', empieza: '2026-11-03T00:00:00-05:00', termina: '2026-11-28T00:00:00-05:00', monto_reserva: 600, valor_reserva: 1200, dias_firma: 10,
  cupos: 8, cupos_unidad: 'contenedor', cupos_quedan: 8, cupos_llenos: false, cupos_mes: 'diciembre', agotado: 'Cupos agotados', plazos: 'Fabricado en diciembre, rentando antes de Carnaval, si tu terreno está listo.',
  bonos: [{ codigo: 'INFORME_PREDIO', texto: 'Informe del predio', precio: '$250' }, { codigo: null, texto: '3 meses de administración de Airbnb sin comisión', precio: null }, { codigo: 'CREDITO', texto: 'Acompañamiento de crédito', precio: 'desde $300', condicion: 'si lo necesitas' }],
  precio_siguiente: 'En el primer trimestre de 2027 entran los precios nuevos; reservando ahora aseguras el precio 2026.' }
const hoy = new Date('2026-11-03T15:00:00Z')
const vigente = (extra: Record<string, unknown> = {}) => armarOferta(reserva({ ...PROMO, ...extra }), ENLACE, hoy) as EstadoOferta
const ctl = (texto: string, mensajeCliente: string, estado: EstadoOferta, lead: Record<string, unknown> | null = null, yaMencionada = false) =>
  controlarOferta({ texto, mensajeCliente, estado, lead, yaMencionada })

describe('lectura de la oferta', () => {
  it('sin promo en la reserva no hay oferta', () => {
    expect(armarOferta(reserva(null), ENLACE, hoy).estado).toBe('sin_dato')
    expect(armarOferta(null, ENLACE, hoy).estado).toBe('sin_dato')
  })
  it('acepta también los nombres propuestos antes (hasta, valor)', () => {
    expect(armarOferta(reserva({ hasta: '2026-11-27', valor: 1200 }), ENLACE, hoy).estado).toBe('vigente')
  })
  it('cerrada antes de tiempo: no hay oferta ni «terminó el 27»', () => {
    expect(armarOferta(reserva({ ...PROMO, cerrada: true }), ENLACE, hoy).estado).toBe('sin_dato')
    expect(armarOferta(reserva({ ...PROMO, cerrada: true }), ENLACE, new Date('2026-12-01T12:00:00Z')).estado).toBe('sin_dato')
  })
  it('antes de empezar no hay oferta', () => {
    expect(armarOferta(reserva(PROMO), ENLACE, new Date('2026-11-02T12:00:00Z')).estado).toBe('sin_dato')
  })
  it('sin valor o sin fecha no se inventa nada', () => {
    const e = armarOferta(reserva({ termina: '2026-11-28T00:00:00-05:00' }), ENLACE, hoy)
    expect(e).toMatchObject({ estado: 'sin_dato', falta: ['valor de la reserva en la oferta'] })
  })
  it('vence el 28 de noviembre a las 00:00 de Ecuador', () => {
    expect(armarOferta(reserva(PROMO), ENLACE, new Date('2026-11-28T04:59:00Z')).estado).toBe('vigente')
    expect(armarOferta(reserva(PROMO), ENLACE, new Date('2026-11-28T05:00:00Z')).estado).toBe('vencida')
  })
})

describe('resumen', () => {
  it('lleva valor, cupos, cierre, precio 2027 y enlace', () => {
    const e = vigente(); if (e.estado !== 'vigente') throw new Error()
    const r = resumenOferta(e.oferta)
    expect(r).toContain('tu reserva de $600 vale $1.200')
    expect(r).toContain('Los cupos son limitados.')
    expect(r).not.toMatch(/de 8|diciembre/)
    expect(r).toContain('viernes 27 de noviembre a las 23:59')
    expect(r).toContain('precio 2026')
    expect(r).toContain(ENLACE)
  })
  it('sin terreno no lleva fecha de fabricación', () => {
    const e = vigente(); if (e.estado !== 'vigente') throw new Error()
    expect(resumenOferta(e.oferta, { sinTerreno: true })).not.toMatch(/diciembre/)
  })
  it('con los cupos llenos la oferta queda agotada', () => {
    expect(vigente({ cupos_quedan: 0, cupos_llenos: true }).estado).toBe('agotada')
  })
  it('nunca un número de cupos ni tandas', () => {
    const e = vigente({ cupos_quedan: null }); if (e.estado !== 'vigente') throw new Error()
    expect(resumenOferta(e.oferta)).not.toMatch(/\d+ cupos|tanda/)
  })
})

describe('control fijo', () => {
  it('apagado no toca nada', () => {
    expect(ctl('Usamos IA y hay turnos.', 'BLACK', { estado: 'apagada' }).texto).toBe('Usamos IA y hay turnos.')
  })
  it('BLACK sin resumen: se agrega resumen y enlace al inicio', () => {
    const r = ctl('¡Hola! ¿Qué proyecto tienes en mente?', 'BLACK', vigente())
    expect(r.texto.startsWith('Black Friday de cargotectura')).toBe(true)
    expect(r.texto).toContain(ENLACE)
    expect(r.texto).toContain('¿Qué proyecto tienes en mente?')
    expect(r.mencionada).toBe(true)
  })
  it('BLACK con resumen y sin enlace: se agrega el enlace', () => {
    const r = ctl('Tu reserva de $600 vale $1.200 al firmar. ¿En qué ciudad sería?', 'black friday?', vigente())
    expect(r.texto).toContain(ENLACE)
    expect(r.texto.match(/vale/g)?.length).toBe(1)
  })
  it('BLACK con resumen corto: se completa el precio 2027 antes de la pregunta', () => {
    const r = ctl(`Tu reserva de $600 vale $1.200. Cierra el viernes 27 de noviembre. Reserva aquí: ${ENLACE} ¿Tienes terreno?`, 'BLACK', vigente())
    expect(r.texto).toMatch(/2027[\s\S]*¿Tienes terreno\?$/)
  })
  it('BLACK: la versión corta del precio 2026 se cambia por el texto del precio 2027, sin repetir', () => {
    const r = ctl(`Tu reserva de $600 vale $1.200. Reserva hasta el 27 de noviembre y aseguras el precio 2026. ¿Tienes terreno?`, 'BLACK', vigente())
    expect(r.texto.match(/precio 2026/g)?.length).toBe(1)
    expect(r.texto).toContain('2027')
  })
  it('lead de cargotectura sin mención: una línea antes de la pregunta', () => {
    const r = ctl('La suite de 30 m² está desde $20.628. ¿Quieres ver fotos?', 'cuánto cuesta', vigente(), { cargotectura: true })
    expect(r.texto).toMatch(/^La suite[\s\S]*Por cierto: hasta el viernes 27 de noviembre[\s\S]*¿Quieres ver fotos\?$/)
    expect(r.mencionada).toBe(true)
    expect(ctl('¿Quieres ver fotos?', 'hola', vigente(), { cargotectura: false }).texto).toBe('¿Quieres ver fotos?')
  })
  it('BLACK sin valor: el resumen va primero y no se repite lo del agente', () => {
    const r = ctl('Como aún no tienes terreno, la fecha de fabricación se define luego. Reservando aseguras el precio 2026. ¿En qué zona buscas?', 'black friday', vigente(), { tiene_terreno: false })
    expect(r.texto.match(/precio 2026/g)?.length).toBe(1)
    expect(r.texto).toMatch(/¿En qué zona buscas\?$/)
  })
  it('IA y turnos se corrigen', () => {
    const r = ctl('Lo calcula nuestra IA y separamos tu turno.', 'hola', vigente())
    expect(r.texto).toBe('Lo calcula nuestro sistema propio y separamos tu cupo.')
  })
  it('cupos inventados se corrigen al número real', () => {
    expect(ctl('Solo quedan 2 cupos para diciembre.', 'hola', vigente()).texto).toBe('Solo hay cupos limitados.')
    expect(ctl('Quedan 8 de 8 cupos de fabricación en diciembre (cada contenedor es un cupo). ¿Tienes terreno?', 'hola', vigente()).texto).toBe('Hay cupos limitados. ¿Tienes terreno?')
    expect(ctl('Quedan 8 cupos en esta tanda. ¿Tienes terreno?', 'hola', vigente()).texto).toBe('Hay cupos limitados. ¿Tienes terreno?')
    expect(ctl('Los cupos son limitados. ¿Tienes terreno?', 'hola', vigente()).motivos).toEqual([])
  })
  it('no se anuncian tandas futuras', () => {
    expect(ctl('Si se llenan, habrá una nueva tanda en enero. ¿Tienes terreno?', 'hola', vigente(), null, true).texto).toBe('¿Tienes terreno?')
  })
  it('Byron nunca solo «constructor desde 2015»', () => {
    const r = ctl('Hablas con Byron, constructor desde 2015. ¿Te agendo?', 'hola', vigente(), null, true)
    expect(r.texto).toBe('Hablas con CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias. ¿Te agendo?')
    expect(ctl('Te atiende Byron Cujano en persona. ¿Te agendo?', 'hola', vigente(), null, true).texto).toBe('Te atiende CBR. Byron Cujano en persona. ¿Te agendo?')
  })
  it('vencida: se quita la mención', () => {
    const vencida = armarOferta(reserva(PROMO), ENLACE, new Date('2026-11-29T00:00:00Z'))
    const r = ctl('Por Black Friday tu reserva vale $1.200. ¿En qué zona sería?', 'hola', vencida)
    expect(r.texto).toBe('¿En qué zona sería?')
  })
  it('terminada: a quien escribe BLACK se le dice que terminó, sin otra promo ni segunda tanda', () => {
    const terminada = armarOferta(reserva(PROMO), ENLACE, new Date('2026-11-28T05:00:00Z'))
    const r = ctl('Puedes reservar en la segunda tanda con precio especial. ¿Qué proyecto tienes en mente?', 'BLACK', terminada)
    expect(r.texto).toBe('La promoción Black Friday terminó el viernes 27 de noviembre. ¿Qué proyecto tienes en mente?')
    expect(ctl('Usamos IA. ¿En qué zona?', 'hola', terminada).texto).toBe('Usamos IA. ¿En qué zona?') // fuera de la oferta, todo normal
  })
  it('la reserva ya no trae la promo: BLACK → ya no está vigente', () => {
    const r = ctl('¿Qué proyecto tienes en mente?', 'black friday', armarOferta(reserva(null), ENLACE, hoy))
    expect(r.texto).toBe('Esa promoción ya no está vigente. ¿Qué proyecto tienes en mente?')
  })
  it('un minuto antes del cierre sigue vigente', () => {
    const r = ctl('¿Qué proyecto tienes en mente?', 'BLACK', armarOferta(reserva(PROMO), ENLACE, new Date('2026-11-28T04:59:00Z')))
    expect(r.texto).toContain('vale $1.200')
  })
  it('ya mencionada y no preguntó: no se repite', () => {
    const r = ctl('Recuerda que por Black Friday tu reserva vale $1.200. ¿Tienes terreno?', 'quiero una suite', vigente(), null, true)
    expect(r.texto).toBe('¿Tienes terreno?')
  })
  it('sin terreno: se quita la fecha prometida', () => {
    const r = ctl('Te lo entregamos en diciembre. ¿Cuánto piensas invertir?', 'quiero una casa', vigente(), { tiene_terreno: false })
    expect(r.texto).toBe('¿Cuánto piensas invertir?')
  })
  it('agotada: BLACK → se agotó, sin segunda tanda ni otra promo', () => {
    const r = ctl('Puedes reservar en la segunda tanda. ¿Qué proyecto tienes?', 'BLACK', vigente({ cupos_quedan: 0, cupos_llenos: true }))
    expect(r.texto).toBe('Black Friday se agotó: ya se tomaron todos los cupos. ¿Qué proyecto tienes?')
  })
  it('bonos: solo los de la oferta', () => {
    const r = ctl('Te incluimos el informe del predio sin costo. También te regalamos los muebles. ¿Tienes terreno?', 'hola', vigente(), null, true)
    expect(r.texto).toBe('Te incluimos el informe del predio sin costo. ¿Tienes terreno?')
  })
  it('fechas: con terreno solo las de la oferta', () => {
    const lead = { tiene_terreno: true }
    expect(ctl('Lo fabricamos en diciembre. ¿Te llamo?', 'hola', vigente(), lead, true).texto).toBe('Lo fabricamos en diciembre. ¿Te llamo?')
    expect(ctl('Te lo entregamos en 6 semanas. ¿Te llamo?', 'hola', vigente(), lead, true).texto).toBe('¿Te llamo?')
  })
  it('el bloque lista los bonos con su precio y su condición', () => {
    const b = bloqueOferta(vigente(), { tiene_terreno: true }, false)
    expect(b).toContain('Informe del predio (valor $250)')
    expect(b).toContain('Acompañamiento de crédito (valor desde $300) — solo si lo necesitas')
    expect(b).toContain('rentando antes de Carnaval')
    expect(bloqueOferta(vigente(), { tiene_terreno: false }, false)).not.toContain('Carnaval')
  })
})

describe('caliente y bloque', () => {
  it('caliente = terreno + $20.000 + pronto', () => {
    expect(esCaliente({ tiene_terreno: true, presupuesto_estimado: 25000, temperature: 'caliente' })).toBe(true)
    expect(esCaliente({ tiene_terreno: true, presupuesto_estimado: 15000, temperature: 'caliente' })).toBe(false)
    expect(esCaliente({ tiene_terreno: null, presupuesto_estimado: 50000, temperature: 'caliente' })).toBe(false)
  })
  it('el bloque: vigente con la oferta, terminada solo el aviso, apagada o sin datos nada', () => {
    expect(bloqueOferta({ estado: 'apagada' }, null, false)).toBe('')
    expect(bloqueOferta(armarOferta(reserva(null), ENLACE, hoy), null, false)).toBe('')
    expect(bloqueOferta(vigente(), null, false)).toContain('OFERTA VIGENTE')
    const fin = bloqueOferta(armarOferta(reserva(PROMO), ENLACE, new Date('2026-11-28T05:00:00Z')), null, false)
    expect(fin).toContain('PROMOCIÓN TERMINADA')
    expect(fin).not.toMatch(/\$1\.200|cargotectura/)
  })
})

describe('reglas de voz y plazos (fuera de la oferta también)', () => {
  it('Byron siempre con su título', async () => {
    const { reglasDeVoz } = await import('@/lib/oferta-agente')
    expect(reglasDeVoz('Habla con Byron, nuestro CEO, gratis.').texto).toBe('Habla con CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias, gratis.')
    expect(reglasDeVoz('Quedan 3 cupos en esta tanda.').texto).toBe('Hay cupos limitados.')
    expect(reglasDeVoz('Es directamente con Byron, CEO de 321. ¿Cuál prefieres?').texto).toBe('Es directamente con CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias. ¿Cuál prefieres?')
  })
  it('sin terreno no hay plazos inventados', async () => {
    const { quitarFechasPrometidas } = await import('@/lib/oferta-agente')
    expect(quitarFechasPrometidas('Normalmente toma entre 90 y 120 días. ¿Para cuándo lo quieres?', [], true).texto).toBe('¿Para cuándo lo quieres?')
    expect(quitarFechasPrometidas('Fabricado en diciembre si tu terreno está listo. ¿Te llamo?', ['diciembre'], false).quitado).toBe(false)
  })
})
