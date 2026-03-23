import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { verifyAuth } from '@/lib/auth-helpers'

interface ParsedEvent {
  dtstart: string
  dtend: string
  summary: string
  description: string
}

/**
 * Parse an iCal (.ics) text string and extract VEVENT blocks.
 * Handles Airbnb iCal format with VCALENDAR/VEVENT structure.
 */
function parseIcal(icsText: string): ParsedEvent[] {
  const events: ParsedEvent[] = []

  // Unfold long lines per iCal spec (lines starting with space/tab are continuations)
  const unfolded = icsText.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '')

  // Split into VEVENT blocks
  const eventBlocks = unfolded.split('BEGIN:VEVENT')
  // Skip the first element (before the first VEVENT)
  for (let i = 1; i < eventBlocks.length; i++) {
    const block = eventBlocks[i].split('END:VEVENT')[0]
    if (!block) continue

    const lines = block.split(/\r?\n/)

    let dtstart = ''
    let dtend = ''
    let summary = ''
    let description = ''

    for (const line of lines) {
      const trimmed = line.trim()

      // DTSTART - may have VALUE=DATE: prefix or just DTSTART:
      if (trimmed.startsWith('DTSTART')) {
        const match = trimmed.match(/DTSTART[^:]*:(.+)/)
        if (match) {
          dtstart = parseIcalDate(match[1].trim())
        }
      }

      // DTEND
      if (trimmed.startsWith('DTEND')) {
        const match = trimmed.match(/DTEND[^:]*:(.+)/)
        if (match) {
          dtend = parseIcalDate(match[1].trim())
        }
      }

      // SUMMARY
      if (trimmed.startsWith('SUMMARY')) {
        const match = trimmed.match(/SUMMARY[^:]*:(.+)/)
        if (match) {
          summary = match[1].trim()
        }
      }

      // DESCRIPTION
      if (trimmed.startsWith('DESCRIPTION')) {
        const match = trimmed.match(/DESCRIPTION[^:]*:(.+)/)
        if (match) {
          description = match[1].trim()
        }
      }
    }

    if (dtstart && dtend) {
      events.push({
        dtstart,
        dtend,
        summary: summary || 'Huesped Airbnb',
        description: description || '',
      })
    }
  }

  return events
}

/**
 * Parse an iCal date value to YYYY-MM-DD format.
 * Handles formats: 20260315 (DATE) or 20260315T120000Z (DATETIME)
 */
function parseIcalDate(value: string): string {
  // Remove any trailing whitespace
  const clean = value.replace(/\s/g, '')

  // Format: YYYYMMDD or YYYYMMDDTHHMMSSZ
  const dateMatch = clean.match(/^(\d{4})(\d{2})(\d{2})/)
  if (dateMatch) {
    return `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`
  }

  // If already in YYYY-MM-DD format, return as-is
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    return clean.substring(0, 10)
  }

  return clean
}

/**
 * Calculate nights between two date strings (YYYY-MM-DD).
 */
function calcNoches(checkIn: string, checkOut: string): number {
  const d1 = new Date(checkIn + 'T00:00:00Z')
  const d2 = new Date(checkOut + 'T00:00:00Z')
  const diff = d2.getTime() - d1.getTime()
  return Math.max(Math.round(diff / (1000 * 60 * 60 * 24)), 0)
}

/**
 * Determine guest name from iCal event.
 * Airbnb uses "Reserved" or "Airbnb (Not available)" for blocked dates.
 */
function resolveGuestName(summary: string): string {
  const lower = summary.toLowerCase()
  if (
    lower === 'reserved' ||
    lower === 'not available' ||
    lower.includes('not available') ||
    lower.includes('airbnb') && lower.includes('not available') ||
    lower === 'blocked' ||
    lower === ''
  ) {
    return 'Huesped Airbnb'
  }
  return summary
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const body = await request.json()
    const { propiedad_id, ical_url } = body

    if (!propiedad_id || !ical_url) {
      return NextResponse.json(
        { error: 'propiedad_id e ical_url son requeridos' },
        { status: 400 }
      )
    }

    // Validate URL format
    let url: URL
    try {
      url = new URL(ical_url)
    } catch {
      return NextResponse.json(
        { error: 'URL iCal no valida' },
        { status: 400 }
      )
    }

    // Fetch the .ics file
    let icsText: string
    try {
      const icsResponse = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'CRM-321/1.0 iCal Sync',
        },
      })
      if (!icsResponse.ok) {
        return NextResponse.json(
          { error: `Error al descargar iCal: HTTP ${icsResponse.status}` },
          { status: 400 }
        )
      }
      icsText = await icsResponse.text()
    } catch (fetchError) {
      console.error('Error fetching iCal URL:', fetchError)
      return NextResponse.json(
        { error: 'No se pudo descargar el archivo iCal. Verifica la URL.' },
        { status: 400 }
      )
    }

    // Validate it looks like an iCal file
    if (!icsText.includes('BEGIN:VCALENDAR')) {
      return NextResponse.json(
        { error: 'El archivo descargado no es un calendario iCal valido' },
        { status: 400 }
      )
    }

    // Parse events
    const events = parseIcal(icsText)
    if (events.length === 0) {
      return NextResponse.json({
        success: true,
        imported: 0,
        skipped: 0,
        total: 0,
        message: 'No se encontraron eventos en el calendario',
      })
    }

    const db = getServiceClient()

    // Fetch existing reservations for this property to check for duplicates
    const { data: existingReservas, error: fetchErr } = await db
      .from('reservas')
      .select('check_in, check_out')
      .eq('propiedad_id', propiedad_id)

    if (fetchErr) {
      console.error('Error fetching existing reservas:', fetchErr)
      throw fetchErr
    }

    const existingSet = new Set(
      (existingReservas || []).map(
        (r: any) => `${r.check_in}|${r.check_out}`
      )
    )

    let imported = 0
    let skipped = 0

    for (const event of events) {
      const checkIn = event.dtstart
      const checkOut = event.dtend
      const key = `${checkIn}|${checkOut}`

      // Skip if reservation already exists for same dates
      if (existingSet.has(key)) {
        skipped++
        continue
      }

      const guestName = resolveGuestName(event.summary)

      const { error: insertErr } = await db.from('reservas').insert({
        propiedad_id,
        huesped_nombre: guestName,
        plataforma: 'airbnb',
        check_in: checkIn,
        check_out: checkOut,
        monto_total: 0,
        estado: 'confirmada',
        notas: 'Importado via iCal sync',
      })

      if (insertErr) {
        console.error('Error inserting reserva:', insertErr)
        // Continue with other events even if one fails
        continue
      }

      imported++
      // Add to set to prevent duplicates within same sync batch
      existingSet.add(key)
    }

    return NextResponse.json({
      success: true,
      imported,
      skipped,
      total: events.length,
    })
  } catch (error) {
    console.error('Error in iCal sync:', error)
    return NextResponse.json(
      { error: 'Error al sincronizar iCal' },
      { status: 500 }
    )
  }
}
