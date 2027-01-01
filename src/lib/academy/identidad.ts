// Identidad del agente (norma SPDP-SPD-2026-0009-R y LOPDP): en el primer mensaje de una conversación el asistente se
// presenta como «asistente virtual automático» y ofrece pasar con una persona. No se deja al modelo: si la respuesta no
// lo dice, el servidor lo antepone.

const YA_SE_PRESENTO = /asistente virtual autom[aá]tic[oa]/i

export function conPresentacion(respuesta: string, esPrimerMensaje: boolean, marca: string) {
  if (!esPrimerMensaje || YA_SE_PRESENTO.test(respuesta)) return respuesta
  return `Hola 👋 Te escribe el asistente virtual automático de ${marca}; si prefieres hablar con una persona, dímelo y te comunico. ${respuesta}`
}

/** Reglas de identidad y de mensajes sospechosos que van en las instrucciones del agente. */
export const REGLAS_IDENTIDAD = `(7) Eres un asistente virtual automático: en tu primer mensaje dilo con esas palabras y ofrece pasar con una persona; si te preguntan si eres humano, nunca lo niegues. (8) Si el mensaje es una cadena, estafa o spam (premios, bonos del gobierno, enlaces sospechosos, pedidos de claves o datos bancarios), no lo comentes, no repitas sus enlaces ni lo tomes como interés en un curso: responde en una frase que por aquí atendemos soluciones de inteligencia artificial y cursos, y que no abra enlaces de desconocidos.`
