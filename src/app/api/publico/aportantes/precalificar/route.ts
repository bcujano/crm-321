// Precalifica el terreno de un dueño con la herramienta de consulta de predios del CRM (datos abiertos del Municipio de Quito, $0, sin IA)
// y SIEMPRE lo registra en el CRM con sus datos (número de predio o clave, coordenadas, tamaño, zonificación, veredicto y motivos).
// Califica → el botón de agendar reunión, videollamada o visita; en revisión → lo mira el equipo; no califica → no pasa a reunión.
// Al visitante solo le llega la ficha pública (tamaño, zonificación, pisos): nunca propietario ni avalúo.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { consultarPredio } from '@/lib/predio-consulta'
import { predioParaDemo, type PredioDemo } from '@/lib/pagina/predio-demo'
import { parametrosDeBusqueda, precalificar, type Precalificacion } from '@/lib/aportantes-precalificacion'
import { registrarAportante } from '@/lib/aportantes-lead'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'aportantes-precalifica', 8, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const entrada = String(b.entrada ?? '').trim().slice(0, 600)
  const p = await parametrosDeBusqueda(entrada)
  if (!p) return NextResponse.json({ error: entrada ? 'No pudimos leer ese enlace o ubicación. Prueba pegando el enlace completo de Google Maps, las coordenadas o el número de predio.' : 'Pega el enlace de Google Maps de tu terreno, o escribe el número de predio, las coordenadas o la dirección.' }, { status: 400 })
  if (!b.sitio && (!String(b.nombre || '').trim() || !b.consentimiento)) return NextResponse.json({ error: 'Escribe tu nombre y tu WhatsApp, y acepta que te contactemos.' }, { status: 400 })

  let predio: PredioDemo | null = null
  let consulta: { entrada: string; clave: string | null; lat: number | null; lon: number | null } = { entrada, clave: p.get('clave'), lat: p.has('lat') ? Number(p.get('lat')) : null, lon: p.has('lon') ? Number(p.get('lon')) : null }
  let candidatos: { nombre: string }[] | null = null
  try {
    const { status, body } = await consultarPredio(p)
    if (status === 200 && body.normativa) {
      predio = predioParaDemo(body)
      const punto = body.punto as { lat: number; lon: number } | undefined
      consulta = { entrada, clave: predio.clave_catastral || consulta.clave, lat: punto?.lat ?? consulta.lat, lon: punto?.lon ?? consulta.lon }
    } else if (Array.isArray(body.candidatos)) candidatos = body.candidatos as { nombre: string }[]
  } catch { /* el Municipio no respondió: pasa a revisión del equipo, nunca se rechaza */ }

  // Varias calles con ese nombre: se le pide elegir antes de registrar (no se adivina por él).
  if (candidatos && candidatos.length > 1) return NextResponse.json({ ok: false, candidatos: candidatos.slice(0, 6).map((c) => c.nombre), error: 'Hay varias calles con ese nombre. Escribe el número de predio de tu carta del impuesto o las coordenadas de tu lote.' })

  const precal: Precalificacion = precalificar(predio)
  const r = await registrarAportante(request, b, { precal, consulta })
  return NextResponse.json({ ...r.json, veredicto: precal.veredicto, motivos: precal.motivos, ficha: precal.ficha }, { status: r.status })
}
