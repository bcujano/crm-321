// Comentario con palabra clave → lead, sin perder a la persona (Byron, 2026-11-03: «Comenta X para obtener Y»; cada comentario termina con
// mensaje privado enviado y lead creado o actualizado con su origen). Parte pura: el enlace personal y los textos. La parte con base de
// datos está en lib/redes-lead-servidor.ts; la llama /api/meta/palabra-clave (y /api/webhook para unir el teléfono).
//
// Cómo no se pierde: el WhatsApp del mensaje privado lleva, además del código de la pieza, un código personal de la persona
// («(Ref: C-YHJZ · IG-7KQ2MX)»). Cuando escribe por WhatsApp con ese texto, su lead de Instagram o Facebook recibe el teléfono y sigue
// siendo el mismo lead (con su pieza y su palabra), en vez de nacer uno nuevo.

const ALFABETO = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'   // sin 0/O/1/I/L, igual que los códigos de pieza
export type Red = 'instagram' | 'facebook'
const PREFIJO: Record<Red, string> = { instagram: 'IG', facebook: 'FB' }

export function refPersonal(red: Red, azar: () => number = Math.random): string {
  let s = ''
  for (let k = 0; k < 6; k++) s += ALFABETO[Math.floor(azar() * ALFABETO.length)]
  return `${PREFIJO[red]}-${s}`
}

/** El código personal dentro de un mensaje de WhatsApp («… (Ref: C-YHJZ · IG-7KQ2MX)»). */
export function extraerRefPersonal(texto: unknown): string | null {
  const m = /(?<![A-Z0-9-])((?:IG|FB)-[2-9A-HJKMNP-Z]{6})(?![A-Z0-9-])/i.exec(String(texto ?? ''))
  return m ? m[1].toUpperCase() : null
}

/** Cada enlace de WhatsApp del mensaje queda con su texto y UN solo «(Ref: pieza · persona)» (Byron, 2026-11-03). Reemplaza el arreglo
 *  anterior, que pegaba un segundo «?text=» detrás de un enlace que ya traía texto («…(Ref: C-YHJZ)?text=BLACK»). */
export function whatsappConCodigos(texto: string, codigoPieza: string | null | undefined, ref: string): string {
  const pieza = codigoPieza && /^[RCQ]-[2-9A-HJKMNP-Z]{4}$/.test(codigoPieza) ? codigoPieza : null
  return texto.replace(/(?:https?:\/\/|(?<![\w./]))(?:wa\.me|api\.whatsapp\.com)\/[^\s>"']*/gi, (todo) => {
    const sobra = (todo.match(/\)/g) || []).length > (todo.match(/\(/g) || []).length && todo.endsWith(')')
    const url = sobra ? todo.slice(0, -1) : todo
    try {
      // Un enlace mal armado con dos «?text=»: vale el último texto que escribió quien hizo la pieza.
      const u = new URL((/^https?:\/\//i.test(url) ? url : `https://${url}`).replace(/…$/, ''))
      const textos = url.split(/[?&]text=/).slice(1).map((t) => { try { return decodeURIComponent(t.split('&')[0]) } catch { return t } })
      const base = (textos.length > 1 ? textos[textos.length - 1] : u.searchParams.get('text') || '').replace(/\s*\(Ref: [^)]*\)\s*$/, '').trim() || 'Hola, vi su publicación y quiero información'
      u.search = `?text=${encodeURIComponent(`${base} (Ref: ${[pieza, ref].filter(Boolean).join(' · ')})`)}`
      return u.toString() + (sobra ? ')' : '')
    } catch { return todo }
  })
}

/** Nombre del lead mientras no se sepa el real: el usuario de Instagram (@usuario) o el nombre de Facebook. */
export const nombreDeRed = (red: Red, usuario: string) => {
  const u = usuario.trim()
  return !u ? `Contacto de ${red === 'instagram' ? 'Instagram' : 'Facebook'}` : red === 'instagram' && !u.startsWith('@') ? `@${u}` : u
}

/** Etiquetas que identifican a la persona en su red (para no crear dos leads si comenta dos veces). */
export const etiquetaPersona = (red: Red, id: string | null, usuario: string) => (id ? `${PREFIJO[red].toLowerCase()}:${id}` : usuario ? `${PREFIJO[red].toLowerCase()}:@${usuario.replace(/^@/, '')}` : null)

/** Enlace a la calculadora con la pieza y la persona en `utm_content` («C-YHJZ.IG-7KQ2MX»): si arma su proyecto o reserva desde ahí,
 *  la página manda ese texto y el CRM une ese contacto con su lead de redes (ver unirTelefonoDeRedes). */
export function calculadoraConCodigos(url: string, red: Red, codigoPieza: string | null | undefined, ref: string): string {
  try {
    const u = new URL(url)
    u.searchParams.set('utm_source', red); u.searchParams.set('utm_medium', 'organico')
    u.searchParams.set('utm_content', [codigoPieza, ref].filter(Boolean).join('.'))
    return u.toString()
  } catch { return url }
}

/** Primer privado: lo prometido y, si todavía no usó la calculadora, la invitación a armar su proyecto ahí, antes del WhatsApp. */
export function conCalculadora(dm: string, calculadora: string): string {
  if (dm.includes(calculadora.split('?')[0].replace(/^https?:\/\//, ''))) return dm
  // Quien escribe la pieza decide dónde va: «{calculadora}» en su texto. Si no lo puso, va al final.
  if (dm.includes('{calculadora}')) return dm.split('{calculadora}').join(calculadora)
  return `${dm.trimEnd()}\n\n👉 Arma tu proyecto y mira tu precio aquí: ${calculadora}`
}
