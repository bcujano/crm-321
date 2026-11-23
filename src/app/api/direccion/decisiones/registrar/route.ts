// Ruta interna: cualquier sesión, rutina o workflow registra aquí su «Para dirección» (regla 12 de CLAUDE.md), además de en su HANDOFF.
// Autoriza con x-webhook-secret (llave de n8n) o con «Authorization: Bearer <llave de servicio de Supabase>», como las demás rutas internas.
// Cuerpo: una decisión { titulo, contexto?, urgencia: hoy|decidir|sin_apuro, recomendacion?, sesion?, handoff?, detalle?, numero? } o { decisiones: [...] }.
// Con «numero» reemplaza esa decisión (sin perder la respuesta de Byron); sin número toma el siguiente libre y no duplica un título pendiente.
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { verifyWebhookSecret } from '@/lib/webhook-secreto'
import { registrarDecision } from '@/lib/direccion/decisiones'

function igual(a: string, b: string | undefined) { if (!b) return false; try { return timingSafeEqual(Buffer.from(a), Buffer.from(b)) } catch { return false } }
function autorizado(request: NextRequest) {
  if (verifyWebhookSecret(request.headers.get('x-webhook-secret')) === 'n8n') return true
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || ''
  return !!bearer && (igual(bearer, process.env.SUPABASE_SERVICE_ROLE_KEY) || igual(bearer, process.env.CRON_SECRET))
}

export async function POST(request: NextRequest) {
  if (!autorizado(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => null) as Record<string, unknown> | null
  if (!b) return NextResponse.json({ error: 'Cuerpo JSON inválido' }, { status: 400 })
  const lista = (Array.isArray(b.decisiones) ? b.decisiones : [b]).slice(0, 40) as Record<string, unknown>[]
  const db = getServiceClient()
  const resultados = []
  for (const d of lista) resultados.push(await registrarDecision(db, d))   // de a una: el número sale de la lista anterior
  const errores = resultados.filter((r) => 'error' in r)
  return NextResponse.json({ resultados }, { status: errores.length === resultados.length ? 400 : 200 })
}
