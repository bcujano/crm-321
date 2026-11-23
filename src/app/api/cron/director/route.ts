// Director de marketing automático (lunes 8:00 de Ecuador, vercel.json): mide la semana de cada marca, aplica lo que su regla permite y le
// manda a dirección el resumen por WhatsApp. Lógica en src/lib/marketing/director.ts; bitácora en director_informes (SQL 109).
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDeOServicio } from '@/lib/cliente-empresa'
import { correrDirector, resumenWhatsApp } from '@/lib/marketing/director'
import { enviarWhatsApp } from '@/lib/notificar'

export const maxDuration = 300

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  const ok = esCron(bearer) || (await verifyAuth(request))?.agent.role === 'superadmin'
  if (!ok) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  // Sin sesión de empresa: recorre las fichas de las marcas con el cliente de servicio a propósito (igual que la producción continua)
  const db = await clienteDeOServicio(null)
  try {
    const informes = await correrDirector(db)
    if (informes.length && request.nextUrl.searchParams.get('avisar') !== '0') {
      const r = await enviarWhatsApp(process.env.DIRECCION_TELEFONO || '+593963987124', resumenWhatsApp(informes)).catch((e) => ({ ok: false, error: String(e) }))
      if (r.ok) await db.from('director_informes').update({ enviado_at: new Date().toISOString() }).in('marca_id', informes.map((i) => i.marca_id)).eq('semana', informes[0].semana)
    }
    return NextResponse.json({ ok: true, marcas: informes.map((i) => ({ marca: i.marca, decisiones: i.decisiones.length })) })
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 })
  }
}
