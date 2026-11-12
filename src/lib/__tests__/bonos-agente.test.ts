import { describe, expect, it } from 'vitest'
import { bloqueBonos, bonosParaAgente, quitarBonosAjenos } from '@/lib/bonos-agente'
import { armarOferta, lineaReserva } from '@/lib/oferta-agente'

// Forma real de /api/publico/reserva → bonos (bf-web, 2026-11-11), recortada.
const LISTA = [
  { capa: 'permanente', etapa: 'reserva', texto: 'Te devolvemos el 100 % si desistes dentro de los 10 días', etiqueta: 'Garantizado', miedo: '¿Y si me arrepiento?' },
  { capa: 'permanente', etapa: 'reserva', texto: 'Videollamada de 20 minutos con el equipo de 321 para revisar tu proyecto', etiqueta: 'Gratis', miedo: 'Todavía tengo dudas' },
  { capa: 'permanente', etapa: 'firma', texto: 'Inspección técnica preentrega con informe firmado', precio: '$3 por m², mínimo $350 + IVA', codigo: 'INSPECCION_PREENTREGA', miedo: '¿Y si me entregan con fallas?' },
  { capa: 'permanente', etapa: 'firma', texto: 'Tu obra en vivo', etiqueta: 'Incluido', miedo: '¿Y si me dejan botado?', detalle: 'Un enlace con el avance y las fotos de tu obra.' },
  { capa: 'permanente', etapa: 'despues', texto: 'Te pagamos $500 por cada contrato firmado que nos traigas', etiqueta: '$500 por contrato', miedo: '¿Recomendar me deja algo?' },
  { capa: 'promocion', etapa: 'despues', texto: 'Los 3 primeros meses de administración de Airbnb sin comisión', precio: '30 % de los ingresos por reservas + IVA', condicion: 'si 321 administra tu proyecto', promo: 'Black Friday', termina: '2026-11-28T00:00:00-05:00', miedo: '¿Quién me lo administra?' },
  { capa: 'permanente', etapa: 'firma', texto: '' },
]

describe('bonos en dos capas para el agente', () => {
  const bonos = bonosParaAgente(LISTA)
  it('lee la lista de bf-web y descarta lo que no trae texto', () => {
    expect(bonos).toHaveLength(6)
    expect(bonos[2]).toMatchObject({ valor: '$3 por m², mínimo $350 + IVA', etapa: 'firma', capa: 'permanente' })
    expect(bonos[5]).toMatchObject({ capa: 'promocion', condicion: 'si 321 administra tu proyecto' })
  })
  it('bloque por etapa, con la duda que quita y la fecha de la promoción', () => {
    const b = bloqueBonos(bonos)
    expect(b).toContain('- Al reservar (Con tu reserva):')
    expect(b).toContain('Tu obra en vivo — Incluido · quita la duda «¿Y si me dejan botado?» · Un enlace con el avance y las fotos de tu obra.')
    expect(b).toContain('[solo Black Friday, hasta el viernes 27 de noviembre]')
    expect(b.indexOf('Al reservar')).toBeLessThan(b.indexOf('Al firmar'))
    expect(bloqueBonos([])).toBe('')
  })
  it('control: un bono de la lista pasa; uno inventado se quita; el que cita una pieza se cumple', () => {
    const textos = bonos.map((x) => x.texto)
    expect(quitarBonosAjenos('La inspección preentrega va sin costo. ¿Tienes terreno?', 'hola', textos).quitado).toBe(false)
    expect(quitarBonosAjenos('Te regalamos los muebles. ¿Tienes terreno?', 'hola', textos)).toEqual({ texto: '¿Tienes terreno?', quitado: true })
    expect(quitarBonosAjenos('Te incluimos la factibilidad sin costo. ¿Tienes terreno?', 'en el reel decía factibilidad gratis', textos).quitado).toBe(false)
    // Bono de nombre corto («Tu obra en vivo»): se reconoce por sus palabras y su detalle.
    const conDetalle = bonos.map((x) => [x.texto, x.detalle].filter(Boolean).join(' '))
    expect(quitarBonosAjenos('Tu obra en vivo va incluida sin costo, con fotos del avance. ¿Tienes terreno?', 'hola', conDetalle).quitado).toBe(false)
    expect(quitarBonosAjenos('Te damos la piscina gratis. ¿Tienes terreno?', 'hola', conDetalle).quitado).toBe(true)
  })
  it('la oferta acepta los bonos permanentes y saca de ahí los minutos de la videollamada', () => {
    const e = armarOferta({ monto: 600, dias: 10, reembolso: 'Te devolvemos el 100 %.', bonos: LISTA.filter((x) => x.capa === 'permanente'),
      promo: { nombre: 'Black Friday', termina: '2026-11-28T00:00:00-05:00', descuentos: [{ desde_m2: 60, pct: 10 }], dias_firma: 10, bonos: [] } }, 'https://crm.321archlab.com/cargotectura', new Date('2026-11-12T12:00:00-05:00'))
    if (e.estado !== 'vigente') throw new Error(e.estado)
    expect(e.oferta.permanentes.some((x) => x.startsWith('Tu obra en vivo'))).toBe(true)
    expect(lineaReserva(e.oferta)).toContain('videollamada gratis de 20 minutos con el equipo de 321')
  })
})
