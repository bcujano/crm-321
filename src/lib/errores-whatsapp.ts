// Qué significa cada error de entrega de WhatsApp (Meta) y qué conviene hacer, escrito para quien atiende, no para el desarrollador.
export interface ErrorWa { codigo: string; que: string; hacer: string; reintentar: boolean }

const TABLA: Record<string, Omit<ErrorWa, 'codigo'>> = {
  '131049': { que: 'WhatsApp decidió no entregar este mensaje de marketing para cuidar la experiencia de esa persona (suele pasar con quien lleva meses sin responder o recibió varios mensajes de empresas).', hacer: 'Reintentar casi nunca funciona. Déjalo descansar 30 días o espera a que escriba él; si es un lead valioso, llámalo.', reintentar: false },
  '131026': { que: 'El mensaje no se pudo entregar: el número no tiene WhatsApp, está desactualizado o la persona no puede recibirlo.', hacer: 'Revisa el teléfono del lead; si es correcto, intenta otro canal (llamada o correo).', reintentar: false },
  '130472': { que: 'Ese número está en un experimento de Meta y no recibe mensajes de marketing por ahora.', hacer: 'Espera unos días o contáctalo por otro canal.', reintentar: true },
  '131047': { que: 'Pasaron más de 24 horas desde que la persona escribió y no se usó una plantilla.', hacer: 'Se reintenta con una plantilla aprobada.', reintentar: true },
  '131048': { que: 'WhatsApp limitó los envíos de este número por spam o calidad.', hacer: 'Frena las oleadas hasta que baje el aviso de calidad en Meta.', reintentar: false },
  '131056': { que: 'Demasiados mensajes seguidos al mismo número.', hacer: 'Espera unos minutos antes de reintentar.', reintentar: true },
}
export function errorWa(detalle: string | null | undefined): ErrorWa {
  const codigo = String(detalle || '').match(/\b(1[0-9]{5})\b/)?.[1] || ''
  const t = TABLA[codigo]
  return t ? { codigo, ...t } : { codigo, que: detalle ? `WhatsApp no lo entregó: ${String(detalle).slice(0, 140)}` : 'WhatsApp no entregó el mensaje (sin motivo registrado).', hacer: 'Revisa la conversación en Chatwoot.', reintentar: true }
}
