import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

interface ParsedEvent {
  uid: string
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
    let uid = ''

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

      if (trimmed.startsWith('UID')) {
        const match = trimmed.match(/UID[^:]*:(.+)/)
        if (match) uid = match[1].trim()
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
        uid: uid || `${dtstart}|${dtend}`,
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
 * Reserva o bloqueo. Airbnb exporta «Reserved» para las reservas y «Airbnb (Not available)» o
 * «Blocked» para las fechas que el anfitrión cerró. Hasta el 2026-09-27 todo entraba como reserva
 * confirmada y LP 103 salía con 200 % de ocupación. Lo que no se reconoce entra como bloqueo: es
 * preferible no contar una noche a contar una reserva que no existe.
 */
function tipoEvento(summary: string): 'reserva' | 'bloqueo' {
  const s = summary.trim().toLowerCase()
  if (/not available|blocked|bloquead|no disponible/.test(s)) return 'bloqueo'
  if (/^reserved$|reservad|reservation|huesped|guest/.test(s)) return 'reserva'
  return 'bloqueo'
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

    const db = await clienteDe(auth)

    // El calendario manda. Se sincroniza por el identificador de cada evento (UID):
    //   · evento nuevo → se crea, como reserva o como bloqueo;
    //   · evento que ya existe → se actualizan sus fechas y su tipo si cambiaron;
    //   · evento futuro que ya no está en el calendario → se marca «cancelada» (no se borra).
    // Así, cuando se mueve o se quita un bloqueo en Airbnb, el CRM no acumula el viejo encima del nuevo.
    const { data: existentes, error: fetchErr } = await db
      .from('reservas')
      .select('id, check_in, check_out, ical_uid, tipo, estado, notas')
      .eq('propiedad_id', propiedad_id)
    if (fetchErr) throw fetchErr

    const hoy = new Date().toISOString().slice(0, 10)
    const importadas = (existentes || []).filter((r: any) => r.ical_uid || r.notas === 'Importado via iCal sync')
    const porUid = new Map(importadas.filter((r: any) => r.ical_uid).map((r: any) => [r.ical_uid, r]))
    // Filas importadas antes de guardar el UID: se reconocen por sus fechas.
    const porFechas = new Map(importadas.filter((r: any) => !r.ical_uid).map((r: any) => [`${r.check_in}|${r.check_out}`, r]))
    const vistos = new Set<string>()

    let imported = 0, updated = 0, skipped = 0, cancelled = 0
    for (const ev of events) {
      const tipo = tipoEvento(ev.summary)
      const previa: any = porUid.get(ev.uid) || porFechas.get(`${ev.dtstart}|${ev.dtend}`)
      if (previa) {
        vistos.add(previa.id)
        const cambios: Record<string, unknown> = {}
        if (previa.check_in !== ev.dtstart) cambios.check_in = ev.dtstart
        if (previa.check_out !== ev.dtend) cambios.check_out = ev.dtend
        if (previa.tipo !== tipo) cambios.tipo = tipo
        if (!previa.ical_uid) cambios.ical_uid = ev.uid
        if (previa.estado === 'cancelada') cambios.estado = 'confirmada'
        if (Object.keys(cambios).length) {
          await db.from('reservas').update(cambios).eq('id', previa.id)
          updated++
        } else skipped++
        continue
      }
      const { error: insertErr } = await db.from('reservas').insert({
        propiedad_id,
        huesped_nombre: tipo === 'bloqueo' ? 'Bloqueo de calendario' : 'Huésped Airbnb',
        plataforma: 'airbnb',
        check_in: ev.dtstart,
        check_out: ev.dtend,
        monto_total: 0,
        estado: 'confirmada',
        tipo,
        ical_uid: ev.uid,
        notas: 'Importado via iCal sync',
      })
      if (insertErr) { console.error('Error inserting reserva:', insertErr); continue }
      imported++
    }

    // Lo que ya no está en el calendario y todavía no pasó, se cancela. Lo pasado se deja como historia.
    for (const r of importadas as any[]) {
      if (vistos.has(r.id) || r.estado === 'cancelada' || r.check_out < hoy) continue
      await db.from('reservas').update({ estado: 'cancelada' }).eq('id', r.id)
      cancelled++
    }

    return NextResponse.json({
      success: true,
      imported,
      updated,
      skipped,
      cancelled,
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
