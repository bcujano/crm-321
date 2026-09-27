// Lectura de Hoy: convierte los números del CRM en decisiones.
//
// Misma regla dura que `lib/index-lectura.ts`, que es el modelo que Byron aprobó:
// **cada lectura es una cuenta sobre datos que el sistema ya tiene, lleva su fuente y dice para
// quién sirve. Ninguna la escribe un modelo de lenguaje. Si falta el dato, la lectura no aparece.**
//
// Lo que se busca no es describir el número —eso ya lo hace la tarjeta— sino decir qué significa
// para la empresa y qué conviene hacer. Un número sin lectura no ayuda a decidir.

import type { Lead } from '@/types'

export type Lectura = {
  /** La conclusión, en una línea. No el número: lo que el número significa. */
  titulo: string
  /** Qué decisión sale de ahí. Escrito para el usuario, sin nombres de campos ni de tablas. */
  texto: string
  /** De dónde sale el dato. Va en el título emergente, para no llenar la tarjeta. */
  fuente: string
  tono: 'oportunidad' | 'alerta' | 'dato'
  /** A quién le sirve esta lectura para actuar hoy. */
  para: string
  /** Con qué otra herramienta del CRM se cruza esto para sacar más. */
  cruzar?: { texto: string; href?: string }
}

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const dias = (desde: string | null | undefined) =>
  desde ? Math.floor((Date.now() - new Date(desde).getTime()) / 86400000) : null

/** La mediana aguanta mejor un par de leads gigantes que el promedio. */
function mediana(xs: number[]) {
  if (!xs.length) return 0
  const o = [...xs].sort((a, b) => a - b)
  const m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}

export function lecturaDeHoy(leads: Lead[], panel?: any): Lectura[] {
  const c: Lectura[] = []
  if (!leads.length) return c

  const activos = leads.filter((l) => !String(l.stage).startsWith('cerrado'))
  const ganados = leads.filter((l) => l.stage === 'cerrado_ganado')
  const perdidos = leads.filter((l) => l.stage === 'cerrado_perdido')
  const cerrados = ganados.length + perdidos.length

  // 1. Conversión sobre lo que YA se cerró, no sobre la base entera.
  // Dividir los ganados para todos los leads mezcla lo cerrado con lo que sigue abierto y da una
  // conversión artificialmente baja: con 200 leads abiertos, 10 ganados parecen un 5 % cuando en
  // realidad de cada 10 conversaciones terminadas se ganaron 10.
  if (cerrados >= 5) {
    const tasa = (ganados.length / cerrados) * 100
    c.push({
      titulo: 'Cuántos cierras de los que decides',
      texto: `De ${cerrados} leads que ya terminaron, ganaste ${ganados.length} (${tasa.toFixed(1)} %). ` +
        `La conversión que sale en la tarjeta de arriba se calcula sobre los ${leads.length} leads, incluidos los ${activos.length} que siguen abiertos, ` +
        `así que siempre se ve más baja. Esta es la que mide tu cierre de verdad.`,
      fuente: 'CRM 321 · leads en etapa cerrado_ganado y cerrado_perdido',
      tono: tasa >= 30 ? 'oportunidad' : 'dato',
      para: 'Dirección, para saber si el problema es captar o cerrar',
    })
  }

  // 2. Dinero dormido: lo que está abierto y sin mover.
  const estancados = activos.filter((l) => (dias(l.updated_at) ?? 0) > 21)
  if (estancados.length) {
    const plata = estancados.reduce((s, l) => s + (Number(l.presupuesto_estimado) || 0), 0)
    c.push({
      titulo: 'Plata parada en el pipeline',
      texto: `${estancados.length} lead(s) llevan más de 21 días sin una sola actividad y suman ${usd(plata)}. ` +
        `Un lead sin tocar tres semanas casi nunca revive solo: o se reactiva esta semana con una razón concreta, o se marca perdido para que el pipeline diga la verdad.`,
      fuente: 'CRM 321 · fecha de última actualización de cada lead',
      tono: 'alerta',
      para: 'El agente dueño de cada lead',
    })
  }

  // 3. Lo caliente sin contacto es lo más caro que hay.
  const calientesQuietos = activos.filter((l) => l.temperature === 'caliente' && (dias(l.updated_at) ?? 0) > 2)
  if (calientesQuietos.length) {
    c.push({
      titulo: 'Leads calientes enfriándose',
      texto: `${calientesQuietos.length} lead(s) calificados como calientes llevan más de 48 h sin movimiento. ` +
        `Es el grupo con más probabilidad de cerrar y el que más rápido se pierde: si no contestas tú, contesta otro.`,
      fuente: 'CRM 321 · temperatura calculada y última actividad',
      tono: 'alerta',
      para: 'Quien esté libre ahora mismo',
    })
  }

  // 4. Qué tamaño de negocio es el tuyo de verdad.
  const presupuestos = activos.map((l) => Number(l.presupuesto_estimado) || 0).filter((x) => x > 0)
  if (presupuestos.length >= 5) {
    const med = mediana(presupuestos)
    const prom = presupuestos.reduce((a, b) => a + b, 0) / presupuestos.length
    c.push({
      titulo: 'El ticket real de tu cartera',
      texto: `El presupuesto mediano de tus leads abiertos es ${usd(med)} y el promedio, ${usd(prom)}. ` +
        (prom > med * 1.6
          ? `El promedio va muy por encima de la mediana: unos pocos leads grandes están inflando el pipeline. Planificar con el promedio te hace prometer ingresos que no existen.`
          : `Los dos números se parecen, así que la cartera es pareja y el pipeline es una previsión creíble.`),
      fuente: 'CRM 321 · presupuesto estimado de los leads abiertos',
      tono: 'dato',
      para: 'Dirección, para dimensionar la oferta y el plan del mes',
    })
  }

  // 5. De dónde vienen los que se ganan, no los que entran.
  if (ganados.length >= 3) {
    const porFuente: Record<string, number> = {}
    for (const g of ganados) {
      const f = String(g.source || 'sin origen')
      porFuente[f] = (porFuente[f] || 0) + 1
    }
    const orden = Object.entries(porFuente).sort((a, b) => b[1] - a[1])
    const [mejor, n] = orden[0]
    c.push({
      titulo: 'Qué canal te trae los que sí cierran',
      texto: `De los ${ganados.length} leads ganados, ${n} vinieron de «${mejor}». ` +
        `Es distinto del canal que más leads trae: aquí importa cuál termina en venta, que es donde conviene poner el presupuesto de publicidad.`,
      fuente: 'CRM 321 · origen de los leads en cerrado_ganado',
      tono: 'oportunidad',
      para: 'Marketing, al repartir el presupuesto del mes',
    })
  }

  // 6. Salud del sistema: solo si el panel la trajo (es del superadmin).
  const caidos = (panel?.salud || []).filter((x: any) => !x.ok)
  if (caidos.length) {
    c.push({
      titulo: 'Hay servicios caídos ahora mismo',
      texto: `${caidos.map((x: any) => x.nombre).join(', ')}. Mientras estén abajo, el trabajo automático de esa parte no ocurre y nadie te va a avisar por otro lado.`,
      fuente: 'CRM 321 · chequeo en vivo de cada servicio',
      tono: 'alerta',
      para: 'Dirección, antes de asumir que todo corrió',
    })
  }

  // 7. El gasto de IA, que es el costo variable que puede cortar el servicio.
  const costo = panel?.costos
  if (costo?.tope && costo.porcentaje >= 60) {
    c.push({
      titulo: 'El gasto de IA va camino al tope',
      texto: `Llevas ${usd(costo.gasto_mes)} de ${usd(costo.tope)} este mes (${costo.porcentaje} %). ` +
        `Al llegar al tope los agentes dejan de responder, así que conviene decidir ahora si se sube el tope o se apaga lo que menos usas.`,
      fuente: 'CRM 321 · tabla ia_uso, gasto acumulado del mes',
      tono: 'alerta',
      para: 'Dirección',
    })
  }

  return c
}
