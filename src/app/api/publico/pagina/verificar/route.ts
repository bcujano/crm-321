// Verifica el código de WhatsApp de quien se registró en la página personal. Máximo 5 intentos y 10 minutos de vigencia.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { hashCodigo, MAX_INTENTOS } from '@/lib/pagina/codigo'
import { createActivity } from '@/lib/leads-service'

const ID = /^[0-9a-f-]{36}$/i

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-verificar', 15, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const id = String(b.visitante || ''), codigo = String(b.codigo || '').replace(/\D/g, '')
  if (!ID.test(id) || codigo.length !== 6) return NextResponse.json({ error: 'Código no válido.' }, { status: 400 })
  const db = getServiceClient()
  const { data: v } = await db.from('pagina_visitantes').select('id,codigo_hash,codigo_expira,codigo_intentos,whatsapp_verificado_at,lead_id').eq('id', id).maybeSingle()
  if (!v || !v.codigo_hash) return NextResponse.json({ error: 'Código no válido.' }, { status: 400 })
  if (v.whatsapp_verificado_at) return NextResponse.json({ ok: true })
  if (v.codigo_intentos >= MAX_INTENTOS) return NextResponse.json({ error: 'Demasiados intentos. Escríbenos por WhatsApp.' }, { status: 429 })
  if (!v.codigo_expira || new Date(v.codigo_expira).getTime() < Date.now()) return NextResponse.json({ error: 'El código venció. Regístrate de nuevo.' }, { status: 400 })
  if (hashCodigo(codigo, v.id) !== v.codigo_hash) {
    await db.from('pagina_visitantes').update({ codigo_intentos: v.codigo_intentos + 1, updated_at: new Date().toISOString() }).eq('id', v.id)
    return NextResponse.json({ error: 'El código no coincide.' }, { status: 400 })
  }
  await db.from('pagina_visitantes').update({ whatsapp_verificado_at: new Date().toISOString(), codigo_hash: null, updated_at: new Date().toISOString() }).eq('id', v.id)
  if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: 'Verificó su WhatsApp con el código de la página personal.' }).catch(() => undefined)
  return NextResponse.json({ ok: true })
}
