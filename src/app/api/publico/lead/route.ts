import { NextRequest, NextResponse } from 'next/server'
import { createActivity, createCita, upsertLeadByPhone, updateCita } from '@/lib/leads-service'
import { createCalendarEvent } from '@/lib/google-calendar'
import { getServiceClient } from '@/lib/supabase'
import { avisarError, resumirError } from '@/lib/errores'
import { empresaDeSolicitud } from '@/lib/empresa-solicitud'

// Captura pública de leads (calculadora ROI). Reemplaza el uso del secreto del webhook desde el navegador:
// solo acepta campos de una lista blanca, fuerza el origen y limita la frecuencia por IP.
const VENTANA_MS = 10 * 60 * 1000
const MAX_POR_VENTANA = 5
const intentos = new Map<string, number[]>()

const texto = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)

async function agentePorDefecto(): Promise<string | null> {
  const { data } = await getServiceClient().from('agents').select('id')
    .eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)
  return data?.[0]?.id ?? null
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'desconocida'
  const ahora = Date.now()
  const recientes = (intentos.get(ip) || []).filter((t) => ahora - t < VENTANA_MS)
  if (recientes.length >= MAX_POR_VENTANA) return NextResponse.json({ error: 'Demasiadas solicitudes' }, { status: 429 })
  intentos.set(ip, [...recientes, ahora])

  const empresaId = await empresaDeSolicitud(request)
  if (!empresaId) return NextResponse.json({ error: 'Clave de empresa inválida' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  if (b.sitio) return NextResponse.json({ ok: true }) // trampa para bots (campo oculto)
  const nombre = texto(b.nombre, 120)
  const telefono = texto(b.telefono, 20).replace(/[^\d+]/g, '')
  if (!nombre || telefono.replace(/\D/g, '').length < 7) {
    return NextResponse.json({ error: 'Nombre y teléfono válidos son obligatorios' }, { status: 400 })
  }
  const videollamada = b.tipo === 'videollamada'
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || '') ? b.fecha : null
  const hora = /^\d{2}:\d{2}$/.test(b.hora || '') ? b.hora : '10:00'

  try {
    const { lead } = await upsertLeadByPhone({
      nombre, telefono, email: texto(b.email, 120) || null,
      empresa_id: empresaId,
      source: 'sitio_web', service_type: 'cargotectura',
      servicio_detalle: texto(b.servicio_detalle, 200) || 'Inversión Container Airbnb',
      presupuesto_estimado: Number(b.presupuesto_estimado) || null,
      // Es la inversión que la persona simuló, no lo que dijo que tiene: la demanda lo descarta.
      presupuesto_origen: Number(b.presupuesto_estimado) ? 'simulador' : null,
      notas: `[Calculadora ROI] ${texto(b.notas, 800)}`,
      stage: videollamada ? 'contactado' : 'nuevo',
      temperature: videollamada ? 'caliente' : 'tibio',
      agent_id: (await agentePorDefecto()) ?? undefined,
    })

    if (videollamada && fecha) {
      // Antes la calculadora llamaba a /api/citas (requiere sesión) y la cita nunca se creaba aunque mostrara éxito.
      const cita = await createCita({
        lead_id: lead.id, agent_id: lead.agent_id ?? undefined, fecha_hora: `${fecha}T${hora}:00-05:00`,
        duracion_minutos: 30, tipo: 'videollamada', estado: 'programada',
        notas: `[Calculadora ROI] ${texto(b.notas, 800)}`, ubicacion: 'Google Meet / Zoom',
      })
      try {
        const cal = await createCalendarEvent({
          summary: `321 INMO - ${nombre} - Videollamada (Calculadora ROI)`,
          description: `Lead: ${nombre}\nTeléfono: ${telefono}\n${texto(b.notas, 800)}\n\nCreado desde la Calculadora ROI`,
          startTime: `${fecha}T${hora}:00`, durationMinutes: 30, type: 'videollamada',
        })
        await updateCita(cita.id, { google_event_id: cal.eventId, google_calendar_link: cal.htmlLink })
      } catch (e) { console.error('Google Calendar (no bloquea):', e) }
      await createActivity({ lead_id: lead.id, type: 'cita', description: `Videollamada agendada desde la Calculadora ROI: ${fecha} ${hora}` })
    }
    // Queda registrado el cálculo con el que este lead llegó. Byron lo pidió para saber qué está
    // buscando la gente: qué unidad, en qué zona y con cuánta plata. Sin tabla nueva: va en
    // `avaluos` con tipo 'simulacion_roi', igual que los estudios de mercado.
    // Si falla, NO se rompe la captura del lead: el lead vale mucho más que su registro.
    if (b.simulacion && typeof b.simulacion === 'object') {
      await getServiceClient().from('avaluos').insert({
        tipo: 'simulacion_roi', lead_id: lead.id, estado: 'emitido', metodos: ['simulacion'],
        datos: { ...b.simulacion.entradas, origen: 'calculadora pública' },
        resultados: b.simulacion.resultados || {},
        valor_sugerido: Number(b.simulacion.entradas?.inversion_total) || Number(b.presupuesto_estimado) || 0,
      }).then(undefined, (err) => console.error('Registro de simulación (no bloquea):', err))
    }
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('Lead público:', e)
    await avisarError(resumirError(e, '/api/publico/lead', 'POST'))
    return NextResponse.json({ error: 'No se pudo registrar' }, { status: 500 })
  }
}
