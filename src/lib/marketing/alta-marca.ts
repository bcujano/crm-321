// Alta y edición de marcas sin código (Byron, 2026-11-19: «vamos a vincular mi marca de trading, y se vienen más. Preparémonos para ir
// agregando cuentas fácilmente sin necesitar pedírtelo por aquí»). La ficha (estudio_biblioteca, tipo «marca») es lo único que hay que llenar:
// los controles de marca (lib/marketing/marcas.ts y motor/marcas.py) leen de ella. Ver docs/43-marcas.md.
// Aquí solo se limpia lo que llega del formulario y se mezcla con la ficha existente sin perder lo que el formulario no toca (radar,
// plan, personajes, respuestas en redes…).

export interface TurnoAlta { hora: string; tipo: 'reel' | 'carrusel'; estilos: string[]; lineas?: string[] }
export interface FormMarca {
  nombre: string; corto?: string; rol?: string; que_hace?: string; quien_habla?: string; tono?: string; cierre?: string
  lineas: string[]; lineas_desc?: Record<string, string>; whatsapp?: string
  nombra?: string[]; no_nombra?: string[]; no_ofrece?: string[]
  marca_agua?: string; logo_url?: string
  ig_id?: string; tiktok?: string; youtube?: string; facebook?: string
  pilares?: string; publico?: string; turnos?: TurnoAlta[]; activa?: boolean
}

const texto = (x: unknown, max: number) => String(x ?? '').trim().replace(/\s+\n/g, '\n').slice(0, max)
const lista = (x: unknown, max = 40) => [...new Set((Array.isArray(x) ? x : String(x ?? '').split(/[,\n]/)).map((v) => String(v).trim()).filter(Boolean))].slice(0, max).map((v) => v.slice(0, 80))
/** Una línea de negocio: minúsculas, sin tildes ni espacios («Trading» → «trading», «Bienes raíces» → «bienes-raices»). */
export const claveLinea = (l: string) => l.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30)
const enlace = (x: unknown, hosts: RegExp) => { const u = texto(x, 300); if (!u) return ''; const v = /^https?:\/\//.test(u) ? u : `https://${u}`; return hosts.test(v) ? v : '!' }

/** Limpia y valida el formulario. Devuelve el error para mostrar o la ficha limpia. */
export function limpiarFormMarca(b: Record<string, unknown>, op: { estilosKit: Map<string, 'reel' | 'carrusel'> }): { error: string } | { form: FormMarca } {
  const nombre = texto(b.nombre, 80)
  if (nombre.length < 2) return { error: 'Ponle nombre a la marca' }
  const lineas = [...new Set(lista(b.lineas, 6).map(claveLinea).filter(Boolean))]
  if (!lineas.length) return { error: 'Elige o escribe al menos una línea de negocio (por ejemplo: trading)' }
  const descCrudo = (b.lineas_desc && typeof b.lineas_desc === 'object' ? b.lineas_desc : {}) as Record<string, unknown>
  const lineas_desc: Record<string, string> = {}
  for (const l of lineas) { const d = texto(descCrudo[l], 300); if (d) lineas_desc[l] = d }
  const whatsapp = String(b.whatsapp ?? '').replace(/\D/g, '')
  if (whatsapp && (whatsapp.length < 9 || whatsapp.length > 15)) return { error: 'El WhatsApp va con código de país y sin espacios, por ejemplo 593985663057' }
  const tiktok = enlace(b.tiktok, /^https:\/\/(www\.)?tiktok\.com\//i), youtube = enlace(b.youtube, /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i), facebook = enlace(b.facebook, /^https:\/\/(www\.|m\.)?facebook\.com\//i)
  if (tiktok === '!') return { error: 'El enlace de TikTok debe ser de tiktok.com (por ejemplo https://www.tiktok.com/@tucuenta)' }
  if (youtube === '!') return { error: 'El enlace de YouTube debe ser de youtube.com (por ejemplo https://www.youtube.com/@tucanal)' }
  if (facebook === '!') return { error: 'El enlace de Facebook debe ser de facebook.com' }
  let marca_agua = texto(b.marca_agua, 40)
  if (marca_agua && !marca_agua.startsWith('@') && /^[a-z0-9._]+$/i.test(marca_agua)) marca_agua = `@${marca_agua}`
  const logo_url = texto(b.logo_url, 600)
  if (logo_url && !/^https:\/\//.test(logo_url)) return { error: 'El logo debe ser una dirección https' }
  // Turnos: hora válida, tipo y estilos del mismo tipo (igual que «Producción continua»)
  const turnos: TurnoAlta[] = []
  for (const t of (Array.isArray(b.turnos) ? b.turnos : []).slice(0, 8) as Record<string, unknown>[]) {
    const hora = String(t.hora || ''), tipo = t.tipo === 'carrusel' ? 'carrusel' : 'reel'
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) return { error: `Hora no válida: «${hora}» (usa 24 horas, por ejemplo 18:00)` }
    const estilos = (Array.isArray(t.estilos) ? t.estilos : []).map(String).filter((e) => op.estilosKit.get(e) === tipo)
    if (!estilos.length) return { error: `El turno de las ${hora} necesita al menos un estilo de ${tipo} aprobado` }
    const ls = (Array.isArray(t.lineas) ? t.lineas : []).map(String).filter((l) => lineas.includes(l))
    turnos.push({ hora, tipo, estilos, ...(ls.length ? { lineas: ls } : {}) })
  }
  if (new Set(turnos.map((t) => t.hora + t.tipo)).size !== turnos.length) return { error: 'Hay dos turnos iguales (misma hora y tipo)' }
  return { form: {
    nombre, corto: texto(b.corto, 20) || undefined, rol: texto(b.rol, 600) || undefined, que_hace: texto(b.que_hace, 2000) || undefined,
    quien_habla: texto(b.quien_habla, 600) || undefined, tono: texto(b.tono, 400) || undefined, cierre: texto(b.cierre, 400) || undefined,
    lineas, lineas_desc, whatsapp: whatsapp || undefined,
    nombra: lista(b.nombra), no_nombra: lista(b.no_nombra), no_ofrece: lista(b.no_ofrece, 12).map((x) => x.toLowerCase()),
    marca_agua: marca_agua || undefined, logo_url: logo_url || undefined,
    ig_id: /^\d{5,30}$/.test(String(b.ig_id || '')) ? String(b.ig_id) : undefined,
    tiktok: tiktok || undefined, youtube: youtube || undefined, facebook: facebook || undefined,
    pilares: texto(b.pilares, 2000) || undefined, publico: texto(b.publico, 400) || undefined, turnos, activa: !!b.activa,
  } }
}

/** Mezcla el formulario con la ficha que ya existe. `ig` es la cuenta de Instagram elegida (comprobada en Meta). */
export function fichaDesdeForm(f: FormMarca, previo: Record<string, any>, ig: { ig_id: string; usuario: string; pagina_id: string; pagina_nombre: string } | null): Record<string, unknown> {   // eslint-disable-line @typescript-eslint/no-explicit-any -- la ficha guarda muchas partes que este formulario no toca
  const redesPrev = (previo.redes || {}) as Record<string, any>   // eslint-disable-line @typescript-eslint/no-explicit-any
  const wa = f.whatsapp ? `wa.me/${f.whatsapp}` : ''
  const otrosEnlaces = ((redesPrev.enlaces || []) as string[]).filter((e) => !/wa\.me\/|tiktok\.com|youtube\.com|youtu\.be|facebook\.com/i.test(e))
  const enlaces = [...new Set([wa, ...otrosEnlaces, f.tiktok, f.youtube, f.facebook].filter(Boolean) as string[])]
  const usuario = ig?.usuario || redesPrev.ig_usuario || ''
  const redes: Record<string, any> = {   // eslint-disable-line @typescript-eslint/no-explicit-any -- ficha libre
    ...redesPrev,
    activo: redesPrev.activo ?? false,   // las respuestas automáticas se encienden aparte (Marketing → Respuestas), después de probar la voz
    que_hace: f.que_hace ?? redesPrev.que_hace ?? '',
    quien_habla: f.quien_habla || redesPrev.quien_habla || `Eres del equipo de ${f.nombre}${usuario ? ` respondiendo en Instagram @${usuario}` : ''}.`,
    ...(f.tono ? { tono: f.tono } : {}), ...(f.cierre ? { cierre: f.cierre } : {}),
    enlaces,
    ...(f.tiktok ? { tiktok: f.tiktok } : { tiktok: undefined }), ...(f.youtube ? { youtube: f.youtube } : { youtube: undefined }), ...(f.facebook ? { facebook: f.facebook } : { facebook: undefined }),
    ...(ig ? { ig_id: ig.ig_id, ig_usuario: ig.usuario, pagina_id: ig.pagina_id, pagina_nombre: ig.pagina_nombre } : f.ig_id ? {} : { ig_id: undefined, ig_usuario: undefined, pagina_id: undefined, pagina_nombre: undefined }),
  }
  const identidad = { ...(previo.identidad || {}), rol: f.rol, corto: f.corto, lineas: f.lineas, lineas_desc: Object.keys(f.lineas_desc || {}).length ? f.lineas_desc : undefined,
    whatsapp: f.whatsapp, nombra: f.nombra, no_nombra: f.no_nombra, no_ofrece: f.no_ofrece }
  const prodPrev = (previo.produccion || {}) as Record<string, unknown>
  // Los estilos en prueba de cada turno (los pone «Producción continua») se conservan
  const prevTurnos = (Array.isArray(prodPrev.turnos) ? prodPrev.turnos : []) as (TurnoAlta & { prueba?: string[] })[]
  const turnos = (f.turnos || []).map((t) => { const p = prevTurnos.find((x) => x.hora === t.hora && x.tipo === t.tipo)?.prueba; return p?.length ? { ...t, prueba: p } : t })
  const produccion = { dias: 7, aprobacion: 'manual', ...prodPrev, activa: !!f.activa && turnos.length > 0 && !!redes.ig_id, turnos,
    ...(f.pilares ? { pilares: f.pilares } : {}), ...(f.publico ? { publico: f.publico } : {}) }
  return { ...previo, cuenta: f.marca_agua || (usuario ? `@${usuario}` : previo.cuenta), ...(f.logo_url ? { logo_url: f.logo_url } : {}), identidad, redes, produccion }
}
