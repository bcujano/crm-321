// Lecturas del medidor de uso de Claude (regla B). Cada una es una cuenta sobre las corridas que anotó el motor (lib/medidor-claude.ts);
// ninguna la escribe un modelo. Anthropic no publica el tope exacto del plan: no se dice «vas al X %», se compara con la última pausa real.
import type { Lectura } from './hoy-lectura'
import { tokensCorto, type Corrida, type Medidor } from './medidor-claude'

const usd = (x: number) => `US$ ${x.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const NOMBRE_TIPO: Record<string, string> = {
  limite_5h: 'límite de 5 horas', limite_semanal: 'límite semanal', limite_plan: 'límite del plan', limite_minuto: 'límite por minuto',
  credito: 'crédito insuficiente', sesion_estudio: 'sesión de Claude Code vencida', llave: 'llave no válida', sobrecargado: 'Claude saturado',
  tiempo: 'tiempo agotado', politica: 'rechazo por reglas de contenido', sin_conexion: 'sin conexión',
}

export function lecturasMedidorClaude(m: Medidor, corridas7d: Corrida[]): Lectura[] {
  const c: Lectura[] = []
  if (m.pausa.en_pausa && m.pausa.hora) {
    c.push({ titulo: `El estudio está en pausa por el límite del plan hasta las ${m.pausa.hora}`,
      texto: 'Los reels y carruseles esperan en la cola y salen solos a esa hora. No hace falta volver a pedirlos ni tocar «Rehacer».',
      fuente: 'Aviso del estudio local cuando Claude Code respondió que se alcanzó el límite del plan.', tono: 'alerta', para: 'Marketing' })
  }
  if (m.cinco_horas.corridas > 0) {
    const ref = m.ultimo_limite && m.ultimo_limite.corridas_5h_antes > 0
      ? ` La última vez que el plan se detuvo llevabas ${m.ultimo_limite.corridas_5h_antes} corrida(s)${m.ultimo_limite.tokens_5h_antes ? ` y ${tokensCorto(m.ultimo_limite.tokens_5h_antes)} de tokens` : ''} en las 5 h previas: úsalo como referencia.`
      : ' Anthropic no publica el tope exacto: cuando el plan se detenga por primera vez, aquí verás con cuánto uso pasó.'
    c.push({ titulo: `Vas por ${m.cinco_horas.corridas} corrida(s) de Claude en las últimas 5 h`,
      texto: `${m.cinco_horas.con_tokens ? `Suman ${tokensCorto(m.cinco_horas.tokens)} de tokens procesados.` : `Suman ${m.cinco_horas.minutos} minutos de agente (los tokens todavía no se anotan).`}${ref}`,
      fuente: `Corridas de Claude Code registradas por el estudio desde hace 5 horas (${m.cinco_horas.ok} entregaron, ${m.cinco_horas.fallidas} fallaron).`, tono: 'dato', para: 'Marketing' })
  }
  if (m.ultimo_limite) {
    c.push({ titulo: `La última pausa por límite fue el ${m.ultimo_limite.fecha} a las ${m.ultimo_limite.hora}`,
      texto: m.ultimo_limite.corridas_5h_antes >= 2
        ? `Antes de esa pausa hubo ${m.ultimo_limite.corridas_5h_antes} corridas en 5 h. Si vas a encargar una tanda grande, repártela en el día para no volver a llegar al tope.`
        : 'Repartir las tandas grandes a lo largo del día ayuda a no llegar al tope del plan.',
      fuente: `${m.ultimo_limite.titulo}. Aviso guardado por el estudio local.`, tono: 'dato', para: 'Marketing',
      cruzar: { texto: 'Ver la producción continua (cuántas piezas se encargan por turno)', href: '/marketing/animaciones' } })
  }
  const fallidas = corridas7d.filter((x) => !x.ok)
  const porLimite = fallidas.filter((x) => /^limite_/.test(String(x.tipo_error || '')))
  if (porLimite.length >= 2) {
    const largas = porLimite.filter((x) => Number(x.minutos) >= 3)
    c.push({ titulo: `${porLimite.length} de las fallas fueron por el límite del plan, no por el reel`,
      texto: `Con el plan ya en su tope, Claude rechaza el pedido en menos de un segundo: eso casi no consume.${largas.length ? ` Lo que sí se perdió: ${largas.length} pieza(s) que se cortaron a mitad de trabajo (${Math.round(largas.reduce((s, x) => s + Number(x.minutos || 0), 0))} min).` : ''} No toques «Rehacer» mientras dure la pausa: la cola sigue sola cuando el plan se renueva.`,
      fuente: 'Fallas de los últimos 7 días cuyo motivo es el límite de 5 horas o del plan de Claude.', tono: 'dato', para: 'Marketing' })
  }
  if (fallidas.length) {
    const cuenta = new Map<string, number>()
    for (const f of fallidas) if (f.tipo_error) cuenta.set(f.tipo_error, (cuenta.get(f.tipo_error) || 0) + 1)
    const top = [...cuenta.entries()].sort((a, b) => b[1] - a[1])[0]
    c.push({ titulo: `${fallidas.length} de ${corridas7d.length} corridas fallaron en 7 días`,
      texto: top ? `La causa más repetida: ${NOMBRE_TIPO[top[0]] || top[0]} (${top[1]} vez/veces). Cada aviso de la pieza dice qué hacer.` : 'Abre la pieza con error: su aviso dice qué pasó y qué hacer.',
      fuente: 'Corridas de Claude Code registradas por el estudio en los últimos 7 días.', tono: fallidas.length * 3 >= corridas7d.length ? 'alerta' : 'dato', para: 'Marketing' })
  }
  const piezas = m.siete_dias.reels + m.siete_dias.carruseles
  if (piezas >= 2 && m.siete_dias.con_tokens > 0) {
    c.push({ titulo: `Cada pieza entregada usó en promedio ${tokensCorto(m.siete_dias.tokens / piezas)} de tokens`,
      texto: `Y unos ${Math.round(m.siete_dias.minutos / piezas)} minutos de agente. Las correcciones y los reintentos suben esta cuenta: pedir bien la primera vez rinde más el plan.`,
      fuente: `${piezas} piezas entregadas (${m.siete_dias.reels} reels, ${m.siete_dias.carruseles} carruseles) y ${m.siete_dias.corridas} corridas en 7 días.`, tono: 'dato', para: 'Marketing' })
  }
  if (m.api_mes.usd > 0) {
    c.push({ titulo: `Este mes van ${usd(m.api_mes.usd)} gastados en Claude con llave`,
      texto: 'Es lo que sí se cobra (textos, prompts y respaldos que usan la llave). El plan del estudio local no suma aquí.',
      fuente: `${m.api_mes.llamadas} pedidos a modelos de Claude registrados desde el 1 del mes.`, tono: 'dato', para: 'Dirección',
      cruzar: { texto: 'Revisar llaves y pagos', href: '/settings' } })
  }
  return c
}
