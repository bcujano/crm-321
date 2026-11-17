// Freno de bots (Byron, 2026-11-04: «si alguien que escribe también tiene agente, no debe pasar esto»). La noche del 3-nov el agente de 321
// y el de la cuenta personal de Byron se respondieron 19 veces en dos minutos. Ningún agente nuestro conversa con otro agente: cuando el
// que escribe es un bot (nuestro o ajeno), se deja de responder a esa persona 12 horas y se avisa a una persona. Parte pura (sin base de
// datos): la usan /api/meta/responder (privados de Instagram y Facebook) y el supervisor de WhatsApp. Las señales, sin IA:
//   · eco: el mensaje repite (o empieza como) una respuesta que una cuenta nuestra envió hace poco → dos agentes nuestros;
//   · rapidez: un texto largo que llega a los pocos segundos de nuestra respuesta (nadie lee y escribe 25 letras en 8 s). Una vez puede
//     ser alguien que ya venía escribiendo; dos veces en 10 minutos es un bot;
//   · ráfaga: 10 respuestas nuestras o más a la misma persona en 15 minutos (una persona muy activa llega a 6).

export type Respuesta = { at: number; reply_id: string | null; texto?: string | null; respuesta?: string | null }
export type Marca = { at: number; reply_id: string | null }

export const PAUSA_BOT_MS = 12 * 3600e3
const ECO_MS = 2 * 3600e3
const RAPIDO_MS = 8e3
const LARGO = 25
const SOSPECHAS_MS = 10 * 60e3
const RAFAGA = { n: 10, ms: 15 * 60e3 }

export const normal = (t: unknown) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** ¿Se frena el mensaje? `frenar`: el motivo (y si es la primera vez, para avisar una sola vez); `sospecha`: anotar esta señal. */
export function evaluarFreno(a: { replyId: string; texto: string; ahora: number; respuestas: Respuesta[]; frenos: Marca[]; sospechas: Marca[] }):
  { frenar: string | null; nuevo: boolean; sospecha: boolean } {
  const mias = a.respuestas.filter((r) => r.reply_id === a.replyId)
  if (a.frenos.some((f) => f.reply_id === a.replyId && a.ahora - f.at < PAUSA_BOT_MS))
    return { frenar: 'Ya se detectó un bot con esta persona: pausa de 12 horas', nuevo: false, sospecha: false }
  const t = normal(a.texto)
  if (t.length >= LARGO) {
    const eco = a.respuestas.some((r) => {
      const x = normal(r.respuesta)
      return a.ahora - r.at < ECO_MS && !!x && (x === t || x.startsWith(t.slice(0, 80)) || t.startsWith(x.slice(0, 80)))
    })
    if (eco) return { frenar: 'El mensaje repite una respuesta que una cuenta nuestra acaba de enviar (dos agentes hablando entre sí)', nuevo: true, sospecha: false }
  }
  if (mias.filter((r) => a.ahora - r.at < RAFAGA.ms).length >= RAFAGA.n)
    return { frenar: `Ya se le respondieron ${RAFAGA.n} mensajes en 15 minutos (parece un bot)`, nuevo: true, sospecha: false }
  const ultima = Math.max(0, ...mias.map((r) => r.at))
  const rapido = ultima > 0 && a.ahora - ultima < RAPIDO_MS && t.length >= LARGO
  if (rapido && a.sospechas.some((s) => s.reply_id === a.replyId && a.ahora - s.at < SOSPECHAS_MS))
    return { frenar: 'Responde textos largos en segundos, dos veces seguidas: es un bot, no una persona', nuevo: true, sospecha: true }
  return { frenar: null, nuevo: false, sospecha: rapido }
}

/** WhatsApp: el mismo freno, leído del historial de la conversación (Chatwoot), para el último mensaje del cliente. Las sospechas salen
 *  del mismo historial (mensajes del cliente que llegaron largos a los pocos segundos de uno nuestro). */
export function evaluarHistorial(msgs: { at: number; entrante: boolean; texto: string }[]) {
  const orden = [...msgs].sort((a, b) => a.at - b.at)
  const ultimo = [...orden].reverse().find((m) => m.entrante)
  if (!ultimo) return { frenar: null, nuevo: false, sospecha: false }
  const respuestas: Respuesta[] = [], sospechas: Marca[] = []
  for (const m of orden) {
    if (m === ultimo) break
    if (!m.entrante) { respuestas.push({ at: m.at, reply_id: 'wa', respuesta: m.texto }); continue }
    if (evaluarFreno({ replyId: 'wa', texto: m.texto, ahora: m.at, respuestas, frenos: [], sospechas: [] }).sospecha) sospechas.push({ at: m.at, reply_id: 'wa' })
  }
  return evaluarFreno({ replyId: 'wa', texto: ultimo.texto, ahora: ultimo.at, respuestas, frenos: [], sospechas })
}
