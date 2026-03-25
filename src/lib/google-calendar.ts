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

export async function createCalendarEvent(params: {
  summary: string
  description: string
  startTime: string // ISO datetime
  durationMinutes: number
  type: 'presencial' | 'videollamada' | 'telefono'
  location?: string
  attendeeEmail?: string
}): Promise<{ eventId: string; htmlLink: string }> {
  const auth = getAuth()
  const calendar = google.calendar({ version: 'v3', auth })

  const start = new Date(params.startTime)
  const end = new Date(start.getTime() + params.durationMinutes * 60000)

  const event: Record<string, unknown> = {
    summary: params.summary,
    description: params.description,
    start: {
      dateTime: start.toISOString(),
      timeZone: 'America/Guayaquil',
    },
    end: {
      dateTime: end.toISOString(),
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

  // Location for in-person meetings
  if (params.type === 'presencial' && params.location) {
    event.location = params.location
  }

  // Auto-create Google Meet for video calls
  if (params.type === 'videollamada') {
    event.conferenceData = {
      createRequest: {
        requestId: `crm-${Date.now()}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    }
  }

  // Add attendee if email provided
  if (params.attendeeEmail) {
    event.attendees = [{ email: params.attendeeEmail }]
  }

  const res = await calendar.events.insert({
    calendarId: getCalendarId(),
    requestBody: event as any,
    conferenceDataVersion: params.type === 'videollamada' ? 1 : 0,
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
