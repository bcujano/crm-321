import { google } from 'googleapis'

const SCOPES = ['https://www.googleapis.com/auth/calendar.events']

function getAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  let key = process.env.GOOGLE_PRIVATE_KEY || ''

  if (!email || !key) {
    throw new Error('Google Calendar no configurado. Faltan GOOGLE_SERVICE_ACCOUNT_EMAIL o GOOGLE_PRIVATE_KEY.')
  }

  // Strip surrounding quotes (Vercel sometimes includes them)
  key = key.trim()
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1)
  }

  // Handle various formats of private key from env vars
  // Vercel may store with literal \n or with actual newlines or base64
  key = key.replace(/\\n/g, '\n')
  if (!key.includes('-----BEGIN')) {
    // Try base64 decode
    try {
      const decoded = Buffer.from(key, 'base64').toString('utf-8')
      if (decoded.includes('-----BEGIN')) {
        key = decoded
      }
    } catch {
      // keep as-is
    }
  }

  // Final validation
  if (!key.includes('-----BEGIN PRIVATE KEY-----')) {
    console.error('[Google Calendar] WARNING: Private key does not contain expected header. Key starts with:', key.substring(0, 40))
  }

  console.log('[Google Calendar] Auth email:', email)
  console.log('[Google Calendar] Key format valid:', key.includes('-----BEGIN PRIVATE KEY-----'))

  return new google.auth.JWT({
    email,
    key,
    scopes: SCOPES,
  })
}

function getCalendarId() {
  return process.env.GOOGLE_CALENDAR_ID || 'primary'
}

// Convierte "YYYY-MM-DDTHH:MM:SS" (hora local Ecuador, sin TZ) y le suma minutos,
// manteniendo el formato sin TZ para que Google Calendar use el timeZone field.
function addMinutesLocal(localDateTime: string, minutes: number): string {
  // Normalizar: si viene con Z o offset, quitarlo
  const clean = localDateTime.replace(/(Z|[+-]\d{2}:?\d{2})$/, '')
  // Parsear tratando como UTC (pseudo) solo para hacer math de minutos
  const pseudoUtc = new Date(clean + 'Z')
  const result = new Date(pseudoUtc.getTime() + minutes * 60000)
  // Devolver en formato "YYYY-MM-DDTHH:MM:SS" sin TZ
  return result.toISOString().replace(/\.\d{3}Z$/, '')
}

function normalizeLocal(dt: string): string {
  // Devuelve siempre la hora LOCAL de Ecuador sin TZ ("YYYY-MM-DDTHH:MM:SS").
  // Si trae zona (Z o ±HH:MM) se CONVIERTE a Ecuador; antes solo se borraba y los eventos en UTC quedaban 5 h corridos.
  if (/(Z|[+-]\d{2}:?\d{2})$/.test(dt)) {
    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(dt))
    const v = (t: string) => partes.find((p) => p.type === t)?.value
    return `${v('year')}-${v('month')}-${v('day')}T${v('hour')}:${v('minute')}:${v('second')}`
  }
  return dt.length === 16 ? `${dt}:00` : dt // "YYYY-MM-DDTHH:MM" → agregar segundos
}

export async function createCalendarEvent(params: {
  summary: string
  description: string
  startTime: string // hora local Ecuador, formato "YYYY-MM-DDTHH:MM:SS" (sin TZ)
  durationMinutes: number
  type: 'presencial' | 'videollamada' | 'telefono'
  location?: string
  attendeeEmail?: string
}): Promise<{ eventId: string; htmlLink: string }> {
  const auth = getAuth()
  const calendar = google.calendar({ version: 'v3', auth })

  // Mantener los datetimes SIN Z; dejar que Google los interprete con timeZone
  const startLocal = normalizeLocal(params.startTime)
  const endLocal = addMinutesLocal(startLocal, params.durationMinutes)

  const baseEvent: Record<string, unknown> = {
    summary: params.summary,
    description: params.description,
    start: {
      dateTime: startLocal,
      timeZone: 'America/Guayaquil',
    },
    end: {
      dateTime: endLocal,
      timeZone: 'America/Guayaquil',
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 30 },
        { method: 'email', minutes: 60 },
      ],
    },
  }

  // Location para reuniones presenciales
  if (params.type === 'presencial' && params.location) {
    baseEvent.location = params.location
  }

  // Attendees si hay email
  if (params.attendeeEmail) {
    baseEvent.attendees = [{ email: params.attendeeEmail }]
  }

  // Todos los tipos (presencial, videollamada, teléfono) se crean como eventos simples
  // sin Google Meet automático. El link de videollamada se gestiona manualmente.
  const res = await calendar.events.insert({
    calendarId: getCalendarId(),
    requestBody: baseEvent as any,
    conferenceDataVersion: 0,
    sendUpdates: params.attendeeEmail ? 'all' : 'none',
  })

  return {
    eventId: res.data.id || '',
    htmlLink: res.data.htmlLink || '',
  }
}

export async function checkAvailability(startTime: string, durationMinutes: number): Promise<{ available: boolean; conflicts: string[] }> {
  const auth = getAuth()
  const calendar = google.calendar({ version: 'v3', auth })

  const start = new Date(startTime)
  const end = new Date(start.getTime() + durationMinutes * 60000)

  const res = await calendar.events.list({
    calendarId: getCalendarId(),
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: true,
    orderBy: 'startTime',
  })

  const events = res.data.items || []
  const conflicts = events.map((e) => e.summary || 'Evento sin título')

  return {
    available: events.length === 0,
    conflicts,
  }
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  const auth = getAuth()
  const calendar = google.calendar({ version: 'v3', auth })

  await calendar.events.delete({
    calendarId: getCalendarId(),
    eventId,
  })
}

export interface EventoCalendario { id: string; resumen: string; descripcion: string; inicio: string; fin: string; creado: string; actualizado: string; enlace: string; reunion: string }

/** Eventos del calendario entre dos fechas (ordenados por inicio). Sirve para detectar citas repetidas de un mismo lead. */
export async function listarEventos(desde: Date, hasta: Date): Promise<EventoCalendario[]> {
  const calendar = google.calendar({ version: 'v3', auth: getAuth() })
  const res = await calendar.events.list({ calendarId: getCalendarId(), timeMin: desde.toISOString(), timeMax: hasta.toISOString(), singleEvents: true, orderBy: 'startTime', maxResults: 500 })
  return (res.data.items || []).filter((e) => e.status !== 'cancelled').map((e) => ({
    id: String(e.id), resumen: e.summary || '', descripcion: e.description || '',
    inicio: e.start?.dateTime || e.start?.date || '', fin: e.end?.dateTime || e.end?.date || '',
    creado: e.created || '', actualizado: e.updated || '', enlace: e.htmlLink || '',
    reunion: e.hangoutLink || e.conferenceData?.entryPoints?.find((x) => x.entryPointType === 'video')?.uri || (/^https?:\/\//.test(e.location || '') ? String(e.location) : ''),
  }))
}

/** Cambia la fecha/hora de un evento existente (hora local de Ecuador). */
export async function moverEvento(eventId: string, inicioLocal: string, duracionMin: number): Promise<void> {
  const calendar = google.calendar({ version: 'v3', auth: getAuth() })
  const ini = normalizeLocal(inicioLocal)
  await calendar.events.patch({ calendarId: getCalendarId(), eventId, requestBody: { start: { dateTime: ini, timeZone: 'America/Guayaquil' }, end: { dateTime: addMinutesLocal(ini, duracionMin), timeZone: 'America/Guayaquil' } } })
}

/** Recupera un evento borrado (Google lo guarda como «cancelado» un tiempo): lo vuelve a confirmar. */
export async function restaurarEvento(eventId: string): Promise<boolean> {
  const calendar = google.calendar({ version: 'v3', auth: getAuth() })
  const r = await calendar.events.patch({ calendarId: getCalendarId(), eventId, requestBody: { status: 'confirmed' } })
  return r.data.status === 'confirmed'
}

const PREFIJOS = /^(⚠️ POR CONFIRMAR · |✅ CONFIRMADA · )/

/** La agenda de Byron muestra el estado de la cita: «⚠️ POR CONFIRMAR» (amarillo) hasta que el lead confirma, luego «✅ CONFIRMADA» (verde). */
export async function marcarEstadoEvento(eventId: string, estado: 'por_confirmar' | 'confirmada'): Promise<void> {
  const calendar = google.calendar({ version: 'v3', auth: getAuth() })
  const { data } = await calendar.events.get({ calendarId: getCalendarId(), eventId })
  const base = String(data.summary || '').replace(PREFIJOS, '')
  const summary = (estado === 'confirmada' ? '✅ CONFIRMADA · ' : '⚠️ POR CONFIRMAR · ') + base
  if (summary === data.summary) return
  await calendar.events.patch({ calendarId: getCalendarId(), eventId, requestBody: { summary, colorId: estado === 'confirmada' ? '10' : '5' } })
}
