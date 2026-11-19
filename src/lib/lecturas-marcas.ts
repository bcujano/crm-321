// Lecturas de «Marcas y cuentas» (Marketing → Biblioteca → Marca), regla B. Cuentas sobre las fichas de marca; ninguna la escribe un modelo.
import type { Lectura } from './hoy-lectura'

export interface MarcaLeida { nombre: string; publica: boolean; ig: boolean; whatsapp: boolean; produccion: boolean; turnos: number; no_nombra: number; tiktok: boolean; youtube: boolean }

export function lecturasMarcas(ms: MarcaLeida[]): Lectura[] {
  const c: Lectura[] = []
  const pub = ms.filter((m) => m.publica)
  const sinIg = pub.filter((m) => !m.ig)
  if (sinIg.length) c.push({
    titulo: `${sinIg.map((m) => m.nombre).join(', ')} todavía no puede publicar`,
    texto: 'Sin su cuenta de Instagram conectada, la fábrica no le hace piezas ni la producción continua le llena la agenda. Conéctala en su ficha.',
    fuente: 'Fichas de marca sin cuenta de Instagram.', tono: 'alerta', para: 'Marketing',
  })
  const sinWa = pub.filter((m) => !m.whatsapp)
  if (sinWa.length) c.push({
    titulo: `${sinWa.map((m) => m.nombre).join(', ')} no tiene WhatsApp`,
    texto: 'Sus piezas no pueden mandar la conversación a ningún número: pon el WhatsApp donde esa marca cierra la venta.',
    fuente: 'Fichas de marca sin WhatsApp.', tono: 'alerta', para: 'Marketing', cruzar: { texto: 'Respuestas en redes', href: '/marketing/respuestas' },
  })
  const paradas = pub.filter((m) => m.ig && !m.produccion)
  if (paradas.length) c.push({
    titulo: `${paradas.map((m) => m.nombre).join(', ')} con la producción continua apagada`,
    texto: 'Tienen cuenta pero nadie les llena la semana: dale turnos con estilos y enciéndela, o encarga piezas a mano en la Fábrica.',
    fuente: 'Fichas con Instagram y sin producción continua encendida.', tono: 'oportunidad', para: 'Marketing', cruzar: { texto: 'Producción continua', href: '/marketing-ia' },
  })
  const abiertas = pub.filter((m) => !m.no_nombra)
  if (pub.length > 1 && abiertas.length) c.push({
    titulo: `${abiertas.map((m) => m.nombre).join(', ')} puede nombrar a las otras marcas`,
    texto: 'Sin la lista «no puede nombrar», la revisión no frena una pieza que mezcle marcas. Agrega los nombres de las otras marcas y lo que no vende.',
    fuente: 'Fichas sin palabras prohibidas.', tono: 'alerta', para: 'Marketing',
  })
  const soloRespuestas = ms.filter((m) => !m.publica)
  if (soloRespuestas.length) c.push({
    titulo: `${soloRespuestas.map((m) => m.nombre).join(', ')}: solo respuestas en redes`,
    texto: 'No publica contenido desde la fábrica (no tiene líneas de negocio). Si quieres que publique, edítala y ponle su línea.',
    fuente: 'Fichas de marca sin líneas de negocio.', tono: 'dato', para: 'Marketing',
  })
  return c
}
