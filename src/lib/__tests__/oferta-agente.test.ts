import { describe, expect, it } from 'vitest'
import { armarOferta, bloqueOferta, controlarOferta, esCaliente, resumenOferta, type EstadoOferta } from '@/lib/oferta-agente'

const ENLACE = 'https://crm.321archlab.com/cargotectura'
const reserva = (promo: Record<string, unknown> | null) => ({ monto: 600, dias: 10, reembolso: null, promo })
// La forma real de bf-web (lib/oferta-reserva.ts → leerReserva().promo).
const PROMO = { id: 'black-friday-2026', nombre: 'Black Friday de cargotectura', empieza: '2026-11-03T00:00:00-05:00', termina: '2026-11-28T00:00:00-05:00', monto_reserva: 600, valor_reserva: 600, descuento_pct: 10, descuentos: [{ desde_m2: 60, porcentaje: 10 }, { desde_m2: 30, porcentaje: 5 }], dias_firma: 10,
  cupos: 8, cupos_unidad: 'contenedor', cupos_quedan: 8, cupos_llenos: false, cupos_mes: 'diciembre', agotado: 'Cupos agotados', plazos: 'Fabricado en diciembre, rentando antes de Carnaval, si tu terreno está listo.',
  bonos: [{ codigo: 'INFORME_PREDIO', texto: 'Informe del predio', precio: '$250' }, { codigo: null, texto: '3 meses de administración de Airbnb sin comisión', precio: null }, { codigo: 'CREDITO', texto: 'Acompañamiento de crédito', precio: 'desde $300', condicion: 'si lo necesitas' }],
  precio_siguiente: 'En el primer trimestre de 2027 entran los precios nuevos; reservando ahora aseguras el precio 2026.' }
const hoy = new Date('2026-11-03T15:00:00Z')
// Precios reales del catálogo el 2026-11-03 (módulos de lujo de 30 y 60 m²).
const MODULOS = [{ nombre: 'Cargotectura de lujo · Módulo 30 · 1 suite', metros_cuadrados: 30, precio_desde: 22450.84, precio_hasta: 24960.66 },
  { nombre: 'Cargotectura de lujo · Módulo 60 · 2 suites de 30', metros_cuadrados: 60, precio_desde: 41940, precio_hasta: 43702.77 }]
const vigente = (extra: Record<string, unknown> = {}) => armarOferta(reserva({ ...PROMO, ...extra }), ENLACE, hoy, MODULOS) as EstadoOferta
const ctl = (texto: string, mensajeCliente: string, estado: EstadoOferta, lead: Record<string, unknown> | null = null, yaMencionada = false) =>
  controlarOferta({ texto, mensajeCliente, estado, lead, yaMencionada })

describe('lectura de la oferta', () => {
  it('sin promo en la reserva no hay oferta', () => {
    expect(armarOferta(reserva(null), ENLACE, hoy).estado).toBe('sin_dato')
    expect(armarOferta(null, ENLACE, hoy).estado).toBe('sin_dato')
  })
  it('acepta también los nombres propuestos antes (hasta) y un solo descuento_pct', () => {
    expect(armarOferta(reserva({ hasta: '2026-11-27', descuento_pct: 10 }), ENLACE, hoy).estado).toBe('vigente')
  })
  it('descuento por tamaño: 10 % en 60 m², 5 % en 30 m², ahorro en dólares con el precio del catálogo', () => {
    const e = vigente(); if (e.estado !== 'vigente') throw new Error()
    expect(e.oferta.hastaPct).toBe(10)
    expect(e.oferta.ahorros).toEqual([
      expect.objectContaining({ m2: 30, pct: 5, desde: 1123, hasta: 1248 }),
      expect.objectContaining({ m2: 60, pct: 10, desde: 4194, hasta: 4370 }),
    ])
  })
  it('cerrada antes de tiempo: no hay oferta ni «terminó el 27»', () => {
    expect(armarOferta(reserva({ ...PROMO, cerrada: true }), ENLACE, hoy).estado).toBe('sin_dato')
    expect(armarOferta(reserva({ ...PROMO, cerrada: true }), ENLACE, new Date('2026-12-01T12:00:00Z')).estado).toBe('sin_dato')
  })
  it('antes de empezar no hay oferta', () => {
    expect(armarOferta(reserva(PROMO), ENLACE, new Date('2026-11-02T12:00:00Z')).estado).toBe('sin_dato')
  })
  it('sin descuento o sin fecha no se inventa nada', () => {
    const e = armarOferta(reserva({ termina: '2026-11-28T00:00:00-05:00', valor_reserva: 1200 }), ENLACE, hoy)
    expect(e).toMatchObject({ estado: 'sin_dato', falta: ['porcentaje de descuento'] })
  })
  it('vence el 28 de noviembre a las 00:00 de Ecuador', () => {
    expect(armarOferta(reserva(PROMO), ENLACE, new Date('2026-11-28T04:59:00Z')).estado).toBe('vigente')
    expect(armarOferta(reserva(PROMO), ENLACE, new Date('2026-11-28T05:00:00Z')).estado).toBe('vencida')
  })
})

describe('resumen', () => {
  it('lleva descuento, reserva, cupos, cierre, precio 2027 y enlace', () => {
    const e = vigente(); if (e.estado !== 'vigente') throw new Error()
    const r = resumenOferta(e.oferta)
    expect(r).toContain('hasta 10 % de descuento en cargotectura (10 % en los módulos de 60 m² o más y 5 % en los de 30 m², sobre el precio del catálogo)')
    expect(r).toContain('Reservas con $600, que se descuentan completos del total, y tienes 10 días para firmar.')
    expect(r).not.toMatch(/vale/)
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
    expect(r.texto.startsWith('Black Friday: hasta 10 % de descuento')).toBe(true)
    expect(r.texto).toContain(ENLACE)
    expect(r.texto).toContain('¿Qué proyecto tienes en mente?')
    expect(r.mencionada).toBe(true)
  })
  it('BLACK con resumen y sin enlace: se agrega el enlace', () => {
    const r = ctl('Por Black Friday tienes hasta 10 % de descuento. ¿En qué ciudad sería?', 'black friday?', vigente())
    expect(r.texto).toContain(ENLACE)
    expect(r.texto).toContain('Reservas con $600, que se descuentan completos del total')
    expect(r.texto.match(/hasta 10 %/g)?.length).toBe(1)
  })
  it('BLACK con resumen corto: se completa el precio 2027 antes de la pregunta', () => {
    const r = ctl(`Tienes hasta 10 % de descuento y reservas con $600. Cierra el viernes 27 de noviembre. Reserva aquí: ${ENLACE} ¿Tienes terreno?`, 'BLACK', vigente())
    expect(r.texto).toMatch(/2027[\s\S]*¿Tienes terreno\?$/)
  })
  it('BLACK: la versión corta del precio 2026 se cambia por el texto del precio 2027, sin repetir', () => {
    const r = ctl(`Tienes hasta 10 % de descuento y reservas con $600. Reserva hasta el 27 de noviembre y aseguras el precio 2026. ¿Tienes terreno?`, 'BLACK', vigente())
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
    expect(r.texto).toContain('hasta 10 % de descuento')
  })
  it('la oferta anterior («vale $1.200») no sale nunca', () => {
    const r = ctl('Por Black Friday tu reserva de $600 vale $1.200. ¿Tienes terreno?', 'quiero una suite', vigente(), { cargotectura: true })
    expect(r.texto).not.toMatch(/vale|1\.200/)
    expect(r.texto).toContain('hasta 10 % de descuento')
  })
  it('ahorro en dólares: el del módulo y la suma de varios se quedan; uno inventado se quita', () => {
    const bien = ctl('Con el módulo de 60 m² ahorras desde $4.194. ¿Tienes terreno?', 'quiero un módulo de 60', vigente(), null, true)
    expect(bien.texto).toContain('$4.194')
    const dos = ctl('Con dos módulos de 60 m² ahorras desde $8.388. ¿Tienes terreno?', 'quiero dos de 60', vigente(), null, true)
    expect(dos.texto).toContain('$8.388')
    const precio = ctl('El módulo de 60 m² cuesta $41.940; con el 10 % ahorras $4.194 y queda en $37.746. ¿Tienes terreno?', 'quiero un módulo de 60', vigente(), null, true)
    expect(precio.texto).toContain('$37.746')
    const mal = ctl('Con el módulo de 60 m² ahorras $5.000. ¿Tienes terreno?', 'quiero un módulo de 60', vigente(), null, true)
    expect(mal.texto).not.toContain('$5.000')
    expect(mal.motivos.join(' ')).toMatch(/Ahorro en dólares/)
  })
  it('ya conoce la oferta y pregunta cuánto ahorra: se queda el ahorro, sin repetir el resumen, con el enlace', () => {
    const r = ctl('Con el Black Friday, en el módulo de 60 m² ahorras de $4.194 a $4.370 según la zona. ¿Dónde está tu terreno?', '¿Cuánto me ahorro con el Black Friday?', vigente(), null, true)
    expect(r.texto).toContain('ahorras de $4.194 a $4.370')
    expect(r.texto).not.toContain('Reservas con $600')
    expect(r.texto).toMatch(new RegExp(`${ENLACE}[\\s\\S]*¿Dónde está tu terreno\\?$`))
  })
  it('precio por zona con flete, igual que los privados de bf-redes ($36.728 · ahorras $4.081 en Quito; $39.906 · $4.434 en la Costa)', () => {
    const m = { nombre: 'Cargotectura de lujo · Casa 60 · 2 dormitorios', metros_cuadrados: 60, precio_desde: 40809.13,
      especificaciones: { precios_region: { sierra: 40809.13, costa: 41940, oriente: 43068.7 }, contenedores: 2, flete_contenedor: 1200 } }
    const e = armarOferta(reserva(PROMO), ENLACE, hoy, [m]); if (e.estado !== 'vigente') throw new Error()
    expect(e.oferta.ahorros[0].zonas.filter((z) => z.zona === 'sierra' || z.zona === 'costa')).toEqual([
      expect.objectContaining({ zona: 'sierra', precio: 40809, ahorro: 4081, final: 36728 }),
      expect.objectContaining({ zona: 'costa', precio: 44340, ahorro: 4434, final: 39906 }),
    ])
    const r = ctl('En la Costa queda en $39.906 y ahorras $4.434. ¿Tienes terreno?', '¿cuánto en la costa?', e, null, true)
    expect(r.texto).toContain('$39.906')
    expect(bloqueOferta(e, null, true)).toContain('Costa $39.906 (antes $44.340, ahorras $4.434)')
  })
  it('«Byron Cujano, CEO de 321» se nombra completo', () => {
    expect(ctl('Tienes 20 minutos gratis con Byron Cujano, CEO de 321, para revisar tu terreno.', 'hola', vigente(), null, true).texto)
      .toContain('20 minutos gratis con CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias, para revisar')
  })
  it('los precios son + IVA: nunca «incluye IVA»', () => {
    expect(ctl('El precio incluye IVA y aplica para Quito. ¿Te sirve?', 'hola', vigente(), null, true).texto).toBe('El precio es + IVA y aplica para Quito. ¿Te sirve?')
  })
  it('ya conoce la oferta y pide reservar: enlace y aviso, sin repetir el resumen', () => {
    const r = ctl('Te paso el enlace para reservar. Le aviso a Byron ahora mismo.', '¿Y cómo hago para reservar?', vigente(), null, true)
    expect(r.texto).not.toContain('Reservas con $600')
    expect(r.texto).toContain(ENLACE)
  })
  it('«Byron (CEO)» se nombra completo', () => {
    expect(ctl('Incluye videollamada con Byron (CEO). ¿Te sirve?', 'hola', vigente(), null, true).texto).toContain('CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias')
  })
  it('el bloque lleva el gancho, los escalones y el ahorro por módulo', () => {
    const b = bloqueOferta(vigente(), { cargotectura: true, tiene_terreno: true }, false)
    expect(b).toContain('«Hasta 10 % de descuento en Black Friday»')
    expect(b).toContain('Cargotectura de lujo · Módulo 60 · 2 suites de 30 (60 m², 10 %): ahorras de $4.194 a $4.370')
    expect(b).toContain('Cargotectura de lujo · Módulo 30 · 1 suite (30 m², 5 %): ahorras de $1.123 a $1.248')
    expect(b).toContain('Reserva: $600, se descuenta completa del total; después tiene 10 días para firmar')
    expect(b).not.toMatch(/1\.200/)
  })
  it('ya mencionada y no preguntó: no se repite', () => {
    const r = ctl('Recuerda que por Black Friday tienes hasta 10 % de descuento. ¿Tienes terreno?', 'quiero una suite', vigente(), null, true)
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
  it('bono retirado (factibilidad): no se ofrece, pero se cumple a quien lo pide citando una pieza publicada', () => {
    const t = 'Te incluimos la factibilidad sin costo. ¿Tienes terreno?'
    expect(ctl(t, 'hola', vigente(), null, true).texto).toBe('¿Tienes terreno?')
    expect(ctl(t, 'En el reel decía que la factibilidad venía gratis', vigente(), null, true).texto).toBe(t)
    expect(ctl('Te incluimos la factibilidad sin costo. También te regalamos los muebles. ¿Tienes terreno?', 'vi en el post la factibilidad gratis', vigente(), null, true).texto)
      .toBe('Te incluimos la factibilidad sin costo. ¿Tienes terreno?')
  })
  it('fechas: con terreno solo las de la oferta', () => {
    const lead = { tiene_terreno: true }
    expect(ctl('Lo fabricamos en diciembre. ¿Te llamo?', 'hola', vigente(), lead, true).texto).toBe('Lo fabricamos en diciembre. ¿Te llamo?')
    expect(ctl('Te lo entregamos en 6 semanas. ¿Te llamo?', 'hola', vigente(), lead, true).texto).toBe('¿Te llamo?')
  })
  it('el bloque remite a la lista única de bonos (no los repite) y dice los plazos con su condición', () => {
    const b = bloqueOferta(vigente(), { tiene_terreno: true }, false)
    expect(b).toContain('- Bonos: los de BONOS DE CARGOTECTURA')
    expect(b).not.toContain('Informe del predio')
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
    // La presentación del asistente como IA (Política de Uso) no se toca; «IA» al hablar de cómo trabaja 321 sí se cambia.
    expect(reglasDeVoz('Hola, soy el asistente de IA de 321 y te ayudo con tu proyecto.').texto).toBe('Hola, soy el asistente de IA de 321 y te ayudo con tu proyecto.')
    expect(reglasDeVoz('Te escribe el asistente con inteligencia artificial de 321.').texto).toBe('Te escribe el asistente con inteligencia artificial de 321.')
    expect(reglasDeVoz('Soy una IA.').texto).toBe('Soy una IA.')
    expect(reglasDeVoz('¡Hola! Soy el asistente IA de 321, cuéntame qué buscas.').texto).toBe('¡Hola! Soy el asistente IA de 321, cuéntame qué buscas.')
    expect(reglasDeVoz('— Asistente con inteligencia artificial de 321 Soluciones Inmobiliarias').texto).toBe('— Asistente con inteligencia artificial de 321 Soluciones Inmobiliarias')
    expect(reglasDeVoz('Diseñamos tu casa con IA y planos en 48 horas.').texto).toBe('Diseñamos tu casa con sistema propio y planos en 48 horas.')
    expect(reglasDeVoz('Soy el asistente de IA de 321. Usamos una inteligencia artificial para cotizar.').texto).toBe('Soy el asistente de IA de 321. Usamos nuestro sistema propio para cotizar.')
    expect(reglasDeVoz('Es directamente con Byron, CEO de 321. ¿Cuál prefieres?').texto).toBe('Es directamente con CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias. ¿Cuál prefieres?')
  })
  it('sin terreno no hay plazos inventados', async () => {
    const { quitarFechasPrometidas } = await import('@/lib/oferta-agente')
    expect(quitarFechasPrometidas('Normalmente toma entre 90 y 120 días. ¿Para cuándo lo quieres?', [], true).texto).toBe('¿Para cuándo lo quieres?')
    expect(quitarFechasPrometidas('Fabricado en diciembre si tu terreno está listo. ¿Te llamo?', ['diciembre'], false).quitado).toBe(false)
  })
})

describe('oferta de bf-web (eb862cd)', () => {
  it('lee `descuentos` con `pct`, de menor a mayor, sin valor_reserva ni descuento_pct', () => {
    const promo = { termina: '2026-11-28T00:00:00-05:00', monto_reserva: 600, dias_firma: 10, descuentos: [{ desde_m2: 30, pct: 5 }, { desde_m2: 60, pct: 10 }] }
    const m = { nombre: 'Cargotectura de lujo · Módulo 60 · 4 suites de 15', metros_cuadrados: 60, precio_desde: 47279.46,
      especificaciones: { precios_region: { sierra: 47861.6, costa: 47279.46, oriente: 51032.19 }, contenedores: 2, flete_contenedor: 1200 } }
    const e = armarOferta({ monto: 600, promo }, ENLACE, hoy, [m]); if (e.estado !== 'vigente') throw new Error(e.estado)
    expect(e.oferta.hastaPct).toBe(10)
    // Montañita (Costa): $49.679 + IVA → ahorras $4.968. COMERCIAL (2026-11-03): el ahorro va siempre sin IVA; $5.713 (con IVA) no sale.
    expect(e.oferta.ahorros[0].zonas.find((z) => z.zona === 'costa')).toMatchObject({ precio: 49679, ahorro: 4968 })
    expect(ctl('En Montañita ahorras $5.713. ¿Te sirve?', 'hola', e, null, true).texto).not.toContain('$5.713')
    expect(ctl('En Montañita ahorras $4.968. ¿Te sirve?', 'hola', e, null, true).texto).toContain('$4.968')
  })
})

describe('reserva al calificado (COMERCIAL, 2026-11-10)', () => {
  const nov10 = new Date('2026-11-10T15:00:00Z')
  it('lee el plazo de inicio de lo que escribió el cliente', async () => {
    const { mesesHastaInicio } = await import('@/lib/oferta-agente')
    expect(mesesHastaInicio(['Quiero empezar en enero'], nov10)).toBe(2)
    expect(mesesHastaInicio(['para marzo más o menos'], nov10)).toBe(4)
    expect(mesesHastaInicio(['en 2 meses'], nov10)).toBe(2)
    expect(mesesHastaInicio(['en seis meses'], nov10)).toBe(6)
    expect(mesesHastaInicio(['lo antes posible'], nov10)).toBe(0)
    expect(mesesHastaInicio(['el próximo año'], nov10)).toBe(12)
    expect(mesesHastaInicio(['ya tengo terreno en Tumbaco'], nov10)).toBeNull()
    // Vale lo más nuevo que lo diga
    expect(mesesHastaInicio(['Mejor en diciembre', 'Pensaba en marzo'], nov10)).toBe(1)
  })
  it('calificado = terreno + presupuesto + menos de 3 meses', async () => {
    const { calificadoReserva } = await import('@/lib/oferta-agente')
    expect(calificadoReserva({ tiene_terreno: true, presupuesto_estimado: 35000 }, 2)).toBe(true)
    expect(calificadoReserva({ tiene_terreno: true, presupuesto_estimado: 35000 }, 3)).toBe(false)
    expect(calificadoReserva({ tiene_terreno: false, presupuesto_estimado: 35000 }, 1)).toBe(false)
    expect(calificadoReserva({ tiene_terreno: true, presupuesto_estimado: null }, 1)).toBe(false)
    expect(calificadoReserva({ tiene_terreno: true, presupuesto_estimado: 35000 }, null)).toBe(false)
  })
  it('reserva sin asustar: dos opciones, devolución, fecha y enlace antes de la pregunta, una vez (Byron, 2026-11-11)', async () => {
    const { agregarReserva } = await import('@/lib/oferta-agente')
    const e = armarOferta(reserva({ ...PROMO, dias_firma: 10,
      texto_reserva: 'Tu reserva de $600 te guarda el cupo y congela el precio. Tienes 10 días para firmar. Si en ese tiempo decides no seguir, te devolvemos el 100 %. Si el plazo vence sin firma, el cupo pasa a otra persona.',
      bonos: [{ texto: 'Videollamada de 20 minutos con el equipo de 321', codigo: null }] }), ENLACE, hoy)
    if (e.estado !== 'vigente') throw new Error()
    expect(e.oferta.enlaceReserva).toBe(`${ENLACE}/black-friday`)
    const r = agregarReserva('Perfecto, con terreno en Puembo avanzamos. ¿Quién decide contigo?', e.oferta)
    expect(r.texto).toBe(`Perfecto, con terreno en Puembo avanzamos. Si ya te sientes listo, puedes reservar con $600: guardan tu cupo y el precio de Black Friday, y se descuentan completos del total. Tienes 10 días para decidir con calma y, si dentro de ese plazo desistes, te devolvemos el 100 %. Puedes reservar hasta el viernes 27 de noviembre a las 23:59 aquí: ${ENLACE}/black-friday\n\nY si todavía no estás seguro, no pasa nada: hacemos una videollamada gratis de 20 minutos con el equipo de 321 para ver tu proyecto, tus dudas y los números antes de decidir.\n\n¿Quién decide contigo?`)
    expect(r.texto).not.toMatch(/otra persona|compensaci/)   // lo que pasa si vence sin firmar: solo si pregunta
    expect(agregarReserva(r.texto, e.oferta).agregada).toBe(false)
    const b = bloqueOferta(e, { cargotectura: true, tiene_terreno: true }, false)
    expect(b).toContain('como una de dos opciones y nunca como única salida')
    expect(b).toContain('primero ofrécele la videollamada gratis de 20 minutos')
  })
})
