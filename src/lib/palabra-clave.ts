// Palabra clave de un reel (Byron, 2026-10-26: «no quiero cambiar palabras clave: cualquier palabra que use el reel, el agente debe
// responderla»). La palabra es METADATO del reel: la escribe el agente que lo hizo (salida/cta.json → parametros.palabra_clave) y, si falta,
// se lee del propio texto del reel («Comenta CASA…», «Escribe CASA…»). Nunca se edita a mano: tiene que ser la misma que dicen el video y el audio.

const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()

/** Saca la palabra clave del texto del reel (caption o guion): «COMENTA CASA», «Escribe «CASA» por WhatsApp», «comenta la palabra TOOLS». */
export function palabraDelTexto(texto: string | null | undefined): string | null {
  if (!texto) return null
  // entre el verbo y la palabra puede haber espacios, comillas, flechas o emojis («Comenta ➡️ CLAUDE», «COMENTA “FOLDER”»)
  const m = normal(texto).match(/(?:COMENTA|COMENTAME|ESCRIBE|ESCRIBEME|ESCRIBENOS|ENVIA|ENVIANOS|MANDA|MANDANOS|RESPONDE)(?:\s+LA\s+PALABRA)?[^A-Z0-9Ñ]{1,12}([A-Z0-9Ñ]{2,20})/u)
  if (!m) return null
  const p = m[1]
  return ['POR', 'AL', 'EN', 'UN', 'UNA', 'TU', 'TUS', 'LA', 'EL', 'AQUI', 'ABAJO'].includes(p) ? null : p
}

/** ¿El comentario trae la palabra? (sin importar mayúsculas, tildes ni signos) */
export function trae(comentario: string, palabra: string): boolean {
  const p = normal(palabra).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^A-Z0-9Ñ])${p}([^A-Z0-9Ñ]|$)`).test(normal(comentario)) || malEscrita(comentario, palabra)
}

/** La palabra escrita como suena (2026-10-30: «Siwet» en un reel que pedía SUITE). Solo si el comentario es UNA palabra que empieza
 *  igual, mide casi lo mismo y tiene al menos el 80 % de las letras de la clave: «Súper» o «Hermoso» no cuentan. */
function malEscrita(comentario: string, palabra: string): boolean {
  const c = normal(comentario).replace(/[^A-Z0-9Ñ ]/g, '').trim(), p = normal(palabra)
  if (!c || c.includes(' ') || p.length < 4 || c[0] !== p[0] || Math.abs(c.length - p.length) > 2) return false
  const letras = [...new Set(p)]
  return letras.filter((l) => c.includes(l)).length / letras.length >= 0.8
}

/** Textos por defecto si el reel no trae los suyos. Byron, 2026-11-11: el privado ya no manda a WhatsApp («ahí se pierde el lead»): el
 *  agente de redes lo atiende en el privado. El mensaje no anuncia que atiende («te atiendo por aquí», Byron 2026-11-19: «solo debe atender y
 *  ya»): abre la conversación con una pregunta y el agente sigue calificando. */
// El «tema» de una pieza es el encargo interno al generador («Recrea la referencia: … Gancho: ¿Qu…»): nunca va al cliente. Caso real
// 2026-11-19, EDIFICIO: el privado salió con «Sobre «Recrea la referencia: Un terreno te puede hacer dueño de un edificio Gancho: ¿Qu»».
export function textosPorDefecto(palabra: string, _tema?: string | null) {
  return {
    respuesta: '¡Listo! Te escribí por mensaje directo 📩',
    dm: `¡Hola! Gracias por comentar ${palabra}. ¿Cómo te llamas y qué proyecto tienes en mente?`,
  }
}

/** Texto de trabajo que no puede llegar al cliente (encargo, gancho, referencia, instrucciones): control fijo antes de enviar. */
export const textoInterno = (t: string | null | undefined) =>
  /(recrea la referencia|\bgancho\s*:|\bencargo\s*:|\btema\s*:|\bprompt\b|\bguion\s*:|\bcta\s*:|\{\{|\}\})/i.test(String(t || ''))

/** Privado que manda a WhatsApp o anuncia que atiende («te atiendo por aquí»). En 321 el agente de redes atiende al lead en el mismo
 *  privado (Byron, 2026-11-11: «solo manda a que me escriban por WhatsApp y ahí se pierde el lead»; 2026-11-19: «solo debe atender y ya»):
 *  ese texto no sale, va el de por defecto. Caso real 2026-11-19: 47 piezas con «escríbenos aquí wa.me/…» en su privado. */
export const mandaAWhatsapp = (t: string | null | undefined) =>
  /(wa\.me|api\.whatsapp|whats\s?app|te atiend\w* por aqu[ií]|por aqu[ií] mismo)/i.test(String(t || ''))
