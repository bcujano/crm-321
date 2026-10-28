// Lecturas de la COTIZACIÓN formal de un lead. Todas son cuentas sobre la propia cotización y la ficha del lead;
// ninguna la escribe un modelo de lenguaje. Si falta el dato (por ejemplo, el lead no dijo cuánto tiene), la lectura no aparece.
import type { Lectura } from './hoy-lectura'
import { opcionRecomendada, pendientesDe, totalesOpcion, type Cotizacion } from './cotizacion'

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

export function lecturasCotizacion(c: Cotizacion, lead: { id: string; presupuesto_estimado?: number | null }): Lectura[] {
  const out: Lectura[] = []
  const ficha = { texto: 'Ficha del lead', href: `/leads/${lead.id}` }

  const pendientes = pendientesDe(c)
  if (pendientes.length) out.push({
    titulo: `${plural(pendientes.length, 'punto falta', 'puntos faltan')} por confirmar antes de enviarla`,
    texto: 'Resuélvelos en la lista de la derecha. Si la mandas así, el cliente verá textos como «[A CONFIRMAR…]» o precios en cero.',
    fuente: 'Revisión de la cotización: textos marcados, ítems sin precio, hitos y costo de tarjeta.', tono: 'alerta', para: 'Quien envía la cotización',
  })

  const sinOrigen = c.opciones.flatMap((o) => o.items).filter((i) => Number(i.precio_unitario) > 0 && !String(i.origen || '').trim())
  if (sinOrigen.length) out.push({
    titulo: `${plural(sinOrigen.length, 'precio no dice', 'precios no dicen')} de dónde sale`,
    texto: 'Anota el producto del Catálogo 321 o el rubro de CAMICON que lo sostiene. Si el cliente pregunta por qué cuesta eso, es tu respuesta.',
    fuente: 'Ítems con precio y sin origen.', tono: 'alerta', para: 'Quien arma la cotización',
    cruzar: { texto: 'Catálogo 321', href: '/catalogo-321' },
  })

  const presupuesto = Number(lead.presupuesto_estimado) || 0
  const rec = opcionRecomendada(c)
  if (presupuesto > 0 && rec) {
    const t = totalesOpcion(rec, c)
    const brecha = t.total - presupuesto
    const anticipo = t.hitos[0]
    if (brecha > 0) out.push({
      titulo: `La opción recomendada pide ${usd(brecha)} más de lo que dijo que tiene`,
      texto: anticipo
        ? `Con la forma de pago por hitos no necesita todo hoy: el primer pago (${anticipo.nombre.toLowerCase()}, ${anticipo.pct} %) es ${usd(anticipo.monto)}${anticipo.monto <= presupuesto ? ', que sí está dentro de lo que tiene' : ''}. Úsalo en la conversación.`
        : 'Revisa el alcance o propón pagos por etapas para acercarla.',
      fuente: `Presupuesto de la ficha (${usd(presupuesto)}) contra el total de la opción recomendada.`, tono: anticipo && anticipo.monto <= presupuesto ? 'oportunidad' : 'alerta', para: 'Quien negocia', cruzar: ficha,
    })
    else out.push({
      titulo: 'La opción recomendada entra en lo que dijo que tiene',
      texto: brecha < 0 ? `Le sobran ${usd(-brecha)}: hay espacio para ofrecerle la opción mejorada o un extra.` : 'Cuadra exacto con su presupuesto.',
      fuente: `Presupuesto de la ficha (${usd(presupuesto)}) contra el total de la opción recomendada.`, tono: 'oportunidad', para: 'Quien negocia', cruzar: ficha,
    })
  }

  if (c.opciones.length > 1) {
    const tot = c.opciones.map((o) => ({ o, t: totalesOpcion(o, c).total })).sort((a, b) => a.t - b.t)
    const dif = tot[tot.length - 1].t - tot[0].t
    if (dif > 0) out.push({
      titulo: `Entre «${tot[0].o.nombre}» y «${tot[tot.length - 1].o.nombre}» hay ${usd(dif)}`,
      texto: 'Esa diferencia tiene que leerse en lo que gana el cliente, no en un precio más alto. Revisa que la sección que la explica diga qué recibe por ella.',
      fuente: 'Totales de las opciones de esta cotización.', tono: 'dato', para: 'Quien arma la cotización',
    })
  }

  if (c.estado === 'enviada') out.push({
    titulo: 'Ya se envió: el seguimiento de cotización está corriendo',
    texto: 'Para cambiar algo, duplícala y manda la nueva versión; esta queda como registro de lo que recibió el cliente.',
    fuente: 'Estado de la cotización.', tono: 'dato', para: 'Equipo comercial', cruzar: { texto: 'Seguimientos', href: '/follow-ups' },
  })
  return out
}
