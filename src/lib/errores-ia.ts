// Avisos de error con su tipo (traído de montestechec, 2026-11; allá lo pidió Byron el 2026-11-16: «los avisos de error deben decir qué error: crédito de Claude insuficiente,
// límite de 5 horas alcanzado, etc.»). Recibe el texto crudo que devolvió el servicio (o la consola del estudio) y dice, para la persona,
// qué pasó, con qué servicio y qué hacer. Aquí SÍ se nombra al proveedor (Claude, OpenAI, Google, Meta): lo pidió el dueño para saber
// dónde recargar o renovar. El mismo clasificador vive en Python para el motor (motor/motor/errores.py): si cambias uno, cambia el otro.

export type Proveedor = 'claude' | 'openai' | 'google' | 'meta' | 'ia'

export type TipoError =
  | 'credito' | 'limite_5h' | 'limite_semanal' | 'limite_plan' | 'limite_minuto' | 'sobrecargado' | 'llave' | 'sesion_estudio'
  | 'modelo' | 'tiempo' | 'politica' | 'meta_token' | 'meta_permisos' | 'meta_limite' | 'sin_conexion' | 'respuesta_incompleta' | 'desconocido'

export interface ErrorClasificado {
  tipo: TipoError
  /** Qué pasó, en una línea: «Crédito de Claude insuficiente». */
  titulo: string
  /** La acción concreta para la persona. */
  que_hacer: string
  proveedor: Proveedor
  /** Hora local (HH:MM) en que se renueva el límite, si el servicio la dijo. */
  renueva?: string
}

const NOMBRE: Record<Proveedor, string> = { claude: 'Claude', openai: 'OpenAI', google: 'Google (Gemini)', meta: 'Meta', ia: 'el servicio de IA' }
const ZONA = 'America/Guayaquil'

/** Quién respondió, si el texto lo deja ver. */
export function proveedorDe(texto: string): Proveedor {
  const t = texto.toLowerCase()
  if (/oauthexception|graph\.facebook|facebook|instagram|fbtrace_id|\bmeta\b/.test(t)) return 'meta'
  if (/claude|anthropic|x-api-key|credit balance|overloaded_error|five_hour|seven_day/.test(t)) return 'claude'
  if (/openai|insufficient_quota|gpt-|codex|invalid_api_key/.test(t)) return 'openai'
  if (/gemini|google|generativelanguage|resource_exhausted/.test(t)) return 'google'
  return 'ia'
}

const dosDigitos = (n: number) => String(n).padStart(2, '0')

/** «resets 3pm», «resets 3:30 pm (America/Guayaquil)», «resets at 15:00» o la marca de tiempo «limit reached|1763323200» → «15:00». */
export function horaDeRenovacion(texto: string): string | undefined {
  const epoch = texto.match(/limit reached\|(\d{10})/i)
  if (epoch) {
    return new Date(Number(epoch[1]) * 1000).toLocaleTimeString('es-EC', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false })
  }
  const m = texto.match(/resets?\s+(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i)
  if (!m) return undefined
  let h = Number(m[1])
  const ap = (m[3] || '').toLowerCase()
  if (ap === 'pm' && h < 12) h += 12
  if (ap === 'am' && h === 12) h = 0
  if (h > 23) return undefined
  return `${dosDigitos(h)}:${m[2] || '00'}`
}

/** Código de error de Meta (Graph API): «"code":190», «(#10)», «code 613». */
function codigoMeta(texto: string): number | null {
  const m = texto.match(/"code"\s*:\s*(\d+)/) || texto.match(/\(#(\d+)\)/) || texto.match(/\bc[oó]digo\s+(\d+)/i) || texto.match(/\bcode\s+(\d+)/i)
  return m ? Number(m[1]) : null
}

/** Clasifica un error crudo. Nunca lanza: si no lo reconoce, devuelve «desconocido» con el proveedor que se ve. */
export function tipoDeError(mensajeCrudo: string, proveedor?: Proveedor): ErrorClasificado {
  const texto = String(mensajeCrudo || '')
  const t = texto.toLowerCase()
  const pv: Proveedor = proveedor || proveedorDe(texto)
  const n = NOMBRE[pv]
  const de = pv === 'ia' ? 'del servicio de IA' : `de ${n}`
  const a = pv === 'ia' ? 'al servicio de IA' : `a ${n}`
  const N = pv === 'ia' ? 'El servicio de IA' : n
  const r = (tipo: TipoError, titulo: string, que_hacer: string, extra: Partial<ErrorClasificado> = {}): ErrorClasificado => ({ tipo, titulo, que_hacer, proveedor: pv, ...extra })

  // Meta primero: su «OAuthException» no es la sesión del estudio.
  if (pv === 'meta') {
    const c = codigoMeta(texto)
    if (c === 190 || /access token|session has expired|token.*(expired|venci)/.test(t))
      return r('meta_token', 'El permiso de Meta venció (token vencido)', 'Vuelve a conectar la cuenta de Facebook e Instagram en Configuración → Conexiones y repite la acción.')
    if (c === 10 || c === 200 || (c !== null && c >= 200 && c <= 299) || /permission|permiso/.test(t))
      return r('meta_permisos', 'Meta no dio permiso para esta acción', 'Revisa que la cuenta conectada sea administradora de la página y de la cuenta de Instagram, y que tenga los permisos aprobados; luego vuelve a conectarla.')
    if (c === 4 || c === 17 || c === 32 || c === 613 || /rate limit|too many calls|request limit/.test(t))
      return r('meta_limite', 'Límite de llamadas de Meta alcanzado', 'Espera unos 30 a 60 minutos: Meta libera el cupo solo. Lo programado sigue en la cola.')
  }

  // Plan de suscripción de Claude (estudio local con Claude Code): 5 horas, semanal o sin decir cuál.
  const renueva = horaDeRenovacion(texto)
  const sufijo = renueva ? ` (se renueva a las ${renueva})` : ''
  const esperar = renueva ? `Espera a las ${renueva}: la cola sigue sola, no hace falta volver a pedirlo.` : 'Espera a que se renueve el plan: la cola sigue sola, no hace falta volver a pedirlo.'
  if (/weekly|7-day|seven_day|semanal/.test(t) && /limit|límite/.test(t))
    return r('limite_semanal', `Límite semanal de ${pv === 'ia' ? 'Claude' : n} alcanzado${sufijo}`, esperar, { proveedor: pv === 'ia' ? 'claude' : pv, renueva })
  if (/5-hour|5 hour|five_hour|five-hour|5 horas/.test(t))
    return r('limite_5h', `Límite de 5 horas del plan de Claude alcanzado${sufijo}`, esperar, { proveedor: 'claude', renueva })
  if (/hit your (?:\S+ )?limit|usage limit|limit reached|límite del plan/.test(t) || (renueva && /limit|límite/.test(t)))
    return r('limite_plan', `Límite de uso del plan de ${pv === 'ia' ? 'Claude' : n} alcanzado${sufijo}`, esperar, { proveedor: pv === 'ia' ? 'claude' : pv, renueva })

  if (/credit balance|insufficient_quota|billing|saldo|credit|crédito|quota exceeded|exceeded your current quota/.test(t))
    return r('credito', `Crédito ${de} insuficiente`, pv === 'claude' ? 'Recarga saldo en la consola de Anthropic (Plans & Billing) o cambia a otro modelo.'
      : pv === 'openai' ? 'Recarga saldo en la cuenta de OpenAI (Billing) o cambia a otro modelo.'
      : pv === 'google' ? 'Activa o recarga la facturación del proyecto en Google AI Studio, o espera a que se renueve el cupo gratis de mañana.'
      : 'Recarga el saldo del servicio o cambia a otro modelo.')

  // Sesión de Claude Code en la PC del estudio (antes que «llave»: también trae 401).
  if (/oauth|\/login|please run .?login|not logged in|session.*expired|sesión de claude code/.test(t))
    return r('sesion_estudio', 'La sesión de Claude Code en la PC del estudio venció', 'En la PC del estudio abre una terminal, ejecuta «claude» y luego «/login». Después toca «Rehacer».', { proveedor: 'claude' })

  if (/\b(401|403)\b|invalid x-api-key|invalid_api_key|incorrect api key|authentication|unauthorized|permission_error|api key not valid|falta [a-z_]*api_key|llave de .* no válida/.test(t))
    return r('llave', `Llave ${de} no válida o sin permiso`, 'Revisa la llave en Configuración → Conexiones y pagos (que esté completa y activa) y vuelve a intentar.')

  if (/\b429\b|rate_limit|rate limit|too many requests|resource_exhausted|límite por minuto/.test(t))
    return r('limite_minuto', `Demasiados pedidos seguidos ${a} (límite por minuto)`, 'Espera uno o dos minutos y vuelve a intentar. Si pasa seguido, pide menos piezas a la vez.')

  if (/\b(502|503|529)\b|^5\d\d\b|\b(claude|gemini|openai) 5\d\d\b|overloaded|service unavailable|bad gateway|internal server error|saturado o caído/.test(t))
    return r('sobrecargado', `${N} está saturado o caído en este momento`, 'Vuelve a intentar en unos minutos; no es un problema de tu cuenta.')

  if (/\b404\b.*model|model.*(not found|not_found|does not exist|no existe)|model_not_found|not_found_error/.test(t))
    return r('modelo', `El modelo ${de} configurado no está disponible`, 'Elige otro modelo en la pantalla (o en Configuración) y vuelve a intentar.')

  if (/content.?policy|content_filter|safety|refusal|moderation|blocked by|harm_category|reglas de contenido/.test(t))
    return r('politica', `${N} rechazó el pedido por sus reglas de contenido`, 'Reformula el tema sin palabras sensibles (violencia, salud, menores, marcas ajenas) y vuelve a pedirlo.')

  if (/timeout|timed out|aborted|abort|tardó demasiado|etimedout|deadline/.test(t))
    return r('tiempo', `${N} tardó demasiado en responder`, 'Vuelve a intentar; si se repite, pide una pieza más corta o más simple.')

  if (/fetch failed|econnrefused|enotfound|econnreset|getaddrinfo|network|connecterror|sin conexión|failed to fetch/.test(t))
    return r('sin_conexion', `Sin conexión con ${pv === 'ia' ? 'el servicio de IA' : n}`, 'Revisa el internet (o que la PC del estudio esté conectada) y vuelve a intentar.')

  if (/json|unexpected token|unexpected end|max_tokens|cortó la respuesta/.test(t))
    return r('respuesta_incompleta', `La respuesta ${de} llegó incompleta`, 'Vuelve a intentar; suele salir bien al segundo intento.')

  return r('desconocido', pv === 'ia' ? 'Error inesperado' : `Falla ${de}`, 'Vuelve a intentar. Si se repite, avisa a soporte con el detalle de abajo.')
}

/** Una línea para mostrar o guardar: «Crédito de Claude insuficiente. Recarga saldo…». */
export function avisoDeError(mensajeCrudo: string, proveedor?: Proveedor): string {
  const e = tipoDeError(mensajeCrudo, proveedor)
  return `${e.titulo}. ${e.que_hacer}`
}

const SOLO_CON_PROVEEDOR: TipoError[] = ['sobrecargado', 'modelo', 'credito', 'politica', 'tiempo', 'sin_conexion', 'respuesta_incompleta', 'desconocido']

/** Para los avisos de toda la app: si el error es de un servicio (IA o Meta), lo explica con su tipo y qué hacer, y deja el detalle crudo
 *  al final; si no lo es (un error propio del sistema, ya escrito para la persona), lo devuelve tal cual. */
export function explicarError(mensajeCrudo: string, proveedor?: Proveedor): string {
  const crudo = String(mensajeCrudo || '').trim()
  if (!crudo) return 'Error inesperado. Vuelve a intentar.'
  const e = tipoDeError(crudo, proveedor)
  if (e.proveedor === 'ia' && SOLO_CON_PROVEEDOR.includes(e.tipo)) return crudo
  if (e.tipo === 'desconocido' || crudo.includes(e.titulo)) return crudo
  return `${e.titulo}. ${e.que_hacer} (Detalle: ${crudo.slice(0, 160)})`
}

/** Los fallos de una cadena de servicios («anthropic: …», «openai: …») como títulos cortos: «Crédito de Claude insuficiente · OpenAI tardó…». */
export function motivos(errores: string[]): string {
  const pv = (x: string): Proveedor | undefined => (/^(anthropic|claude)\b/i.test(x) ? 'claude' : /^openai\b/i.test(x) ? 'openai' : /^(google|gemini)\b/i.test(x) ? 'google' : undefined)
  return [...new Set(errores.map((x) => tipoDeError(x.replace(/^\w+:\s*/, ''), pv(x)).titulo))].join(' · ')
}
