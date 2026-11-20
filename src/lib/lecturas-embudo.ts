// Lecturas del embudo diario de conversaciones (regla B). Cada una es una cuenta sobre el embudo (lib/marketing/embudo-diario.ts); ninguna la escribe un modelo.
import type { Lectura } from './hoy-lectura'
import { CAIDA_ALERTA, MIN_BASE, type EmbudoDiario } from './marketing/embudo-diario'

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
const pct = (x: number) => Math.round(x * 100) + ' %'

export function lecturasEmbudo(e: EmbudoDiario, antes?: EmbudoDiario | null): Lectura[] {
  const c: Lectura[] = []
  const s = e.semana
  // 1. Dónde se corta la cadena esta semana (el primer paso que se queda en cero)
  if (s.piezas > 0) {
    const corte = s.comentarios === 0 ? 'ningún comentario con palabra clave' : s.conversaciones === 0 ? 'ninguna conversación de WhatsApp que traiga el código de la pieza' : s.leads === 0 ? 'ningún lead con su pieza guardada' : null
    c.push({
      titulo: corte ? `En 7 días: ${plural(s.piezas, 'pieza publicada', 'piezas publicadas')} y ${corte}` : `En 7 días: ${s.piezas} piezas → ${s.comentarios} comentarios → ${s.conversaciones} conversaciones → ${s.leads} leads con pieza`,
      texto: corte ? 'Ahí se corta la cadena. Antes de producir más, revisa ese paso: que cada pieza pida una palabra, que su enlace lleve el código y que el mensaje de WhatsApp llegue con el «(Ref: …)» completo.' : 'Compara cada paso con el anterior: el que pierde más gente es el que hay que arreglar primero.',
      fuente: `Piezas publicadas, comentarios con palabra, conversaciones con (Ref: …) y leads con pieza, del ${e.dia} y los 6 días anteriores (hora de Quito)`,
      tono: corte ? 'alerta' : 'dato', para: 'Marketing',
    })
  }
  // 2. Alertas de caída
  for (const a of e.alertas) c.push({
    titulo: `${a.tipo === 'alcance' ? 'El alcance' : 'Las conversaciones'} de ${a.cuenta} cayó ${pct(a.caida)} frente a la semana anterior`,
    texto: a.tipo === 'alcance' ? 'Revisa qué cambió en lo publicado: horario, estilo o formato. Si bajó la cantidad de piezas es esperable; si no, el contenido llegó a menos gente.' : 'Menos gente está escribiendo. Mira en el embudo qué paso se quedó corto (comentarios, WhatsApp con código o leads con pieza) antes de culpar al contenido.',
    fuente: `${a.actual.toLocaleString('es-EC')} esta semana contra ${a.previo.toLocaleString('es-EC')} la anterior. La alerta salta desde ${pct(CAIDA_ALERTA)} de caída con una base de al menos ${a.tipo === 'alcance' ? MIN_BASE.alcance.toLocaleString('es-EC') + ' de alcance' : MIN_BASE.conversaciones + ' conversaciones'}`,
    tono: 'alerta', para: 'Marketing y dirección',
  })
  if (!e.alertas.length && !e.comparacion.alcance && e.comparacion.conversaciones.previo < MIN_BASE.conversaciones) c.push({
    titulo: 'Aún no hay base para avisar de una caída',
    texto: `La alerta se activa cuando la semana anterior tuvo al menos ${MIN_BASE.conversaciones} conversaciones o ${MIN_BASE.alcance.toLocaleString('es-EC')} de alcance. Con menos, una caída del ${pct(CAIDA_ALERTA)} sería azar.`,
    fuente: `Conversaciones de la semana anterior: ${e.comparacion.conversaciones.previo}; alcance medido: ${e.comparacion.alcance ? 'sí' : 'sin piezas de más de 48 h medidas'}`, tono: 'dato', para: 'Marketing',
  })
  // 3. Contra la foto de hace 7 días
  if (antes?.semana) {
    const d = s.conversaciones - antes.semana.conversaciones
    c.push({
      titulo: d === 0 ? 'Las conversaciones están igual que en la foto de hace 7 días' : `Las conversaciones de la semana ${d > 0 ? 'subieron' : 'bajaron'} ${Math.abs(d)} frente a la foto de hace 7 días`,
      texto: 'La foto de las 18:00 de hace una semana es la referencia: lo que cambió desde entonces es lo que hiciste, o dejaste de hacer, en esos días.',
      fuente: `Esta semana ${s.conversaciones}; la foto de hace 7 días decía ${antes.semana.conversaciones}`, tono: 'dato', para: 'Marketing',
    })
  }
  return c
}
