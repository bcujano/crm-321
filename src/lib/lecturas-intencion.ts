// Lecturas de «Resultados por intención» (regla B). Cuentas sobre lib/marketing/por-intencion.ts; ninguna la escribe un modelo.
import type { Lectura } from './hoy-lectura'
import { MIN_PIEZAS_MEDIANA, NOMBRE_INTENCION, type FilaIntencion } from './marketing/por-intencion'

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
const num = (n: number) => n.toLocaleString('es-EC', { maximumFractionDigits: 1 })

export function lecturasIntencion(filas: FilaIntencion[], sinIntencion: number): Lectura[] {
  const c: Lectura[] = []
  if (!filas.length) return c
  const piezas = filas.reduce((s, f) => s + f.actual.piezas + f.anterior.piezas, 0)
  if (sinIntencion > 0) c.push({
    titulo: `${plural(sinIntencion, 'pieza de las últimas 2 semanas no trae', 'piezas de las últimas 2 semanas no traen')} su intención`,
    texto: 'Sin intención no hay con qué medirla: cada pieza se mide con la métrica de lo que quería lograr. Mientras no la traigan, quedan en «Sin intención» y no entran en ninguna comparación.',
    fuente: `${sinIntencion} de ${piezas} piezas publicadas en los últimos 14 días, sin intención en su ficha`, tono: sinIntencion === piezas ? 'alerta' : 'dato', para: 'Marketing',
  })
  // Grupos cuya mediana cayó o subió frente a la semana anterior, solo con muestra en las dos semanas
  const comparables = filas.filter((f) => f.intencion !== 'sin_intencion' && f.actual.mediana != null && f.anterior.mediana != null && f.anterior.mediana > 0)
  for (const f of comparables) {
    const cambio = (f.actual.mediana! - f.anterior.mediana!) / f.anterior.mediana!
    if (Math.abs(cambio) < 0.2) continue
    c.push({
      titulo: `${NOMBRE_INTENCION[f.intencion]} en ${f.cuenta}: la mediana ${cambio > 0 ? 'subió' : 'bajó'} ${Math.round(Math.abs(cambio) * 100)} % frente a la semana anterior`,
      texto: cambio > 0 ? 'Lo que hiciste esta semana en este cierre funcionó mejor: repítelo con otro tema antes de cambiarlo.' : 'Si queda bajo la mediana dos semanas seguidas, cambia el cierre o la intención de esa cuenta; con una sola semana, vigílalo.',
      fuente: `Mediana por 1.000 de alcance: ${num(f.actual.mediana!)} esta semana (${f.actual.medidas} piezas medidas) contra ${num(f.anterior.mediana!)} la anterior (${f.anterior.medidas})`,
      tono: cambio > 0 ? 'oportunidad' : 'alerta', para: 'Marketing',
    })
  }
  if (!comparables.length) c.push({
    titulo: 'Aún no hay base para comparar una semana con otra',
    texto: `Cada cuenta e intención necesita ${MIN_PIEZAS_MEDIANA} o más piezas medidas (con 48 h y alcance suficiente) en cada semana para sacar mediana. Con menos, un número sería azar y no se muestra como resultado.`,
    fuente: `Grupos con mediana esta semana: ${filas.filter((f) => f.actual.mediana != null).length}; la semana anterior: ${filas.filter((f) => f.anterior.mediana != null).length}`, tono: 'dato', para: 'Marketing',
  })
  const captar = filas.filter((f) => f.intencion === 'captar')
  const dms = captar.reduce((s, f) => s + f.actual.dms, 0), leads = captar.reduce((s, f) => s + f.actual.leads, 0)
  if (captar.length && captar.reduce((s, f) => s + f.actual.comentariosConPalabra, 0) > 0 && leads === 0) c.push({
    titulo: 'Las piezas de Captar traen comentarios con palabra pero ningún lead con su pieza',
    texto: 'La cadena se corta después del comentario: revisa que el mensaje privado se envíe y que el enlace de WhatsApp lleve el código de la pieza.',
    fuente: `Captar esta semana: ${captar.reduce((s, f) => s + f.actual.comentariosConPalabra, 0)} comentarios con palabra, ${dms} mensajes privados enviados, ${leads} leads con pieza`, tono: 'alerta', para: 'Marketing',
    cruzar: { texto: 'Ver el embudo de conversaciones', href: '/panel' },
  })
  return c
}
