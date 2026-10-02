// Marca de Academy (nombre, WhatsApp, colores, logo, textos legales) y secuencias de seguimiento. Todo editable: datos, no código.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { getMarca } from '@/lib/academy/servidor'
import { payphoneConfigurado } from '@/lib/academy/payphone'

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { data: secuencias } = await getServiceClient().from('academy_secuencias').select('*').order('desfase_minutos')
  return NextResponse.json({
    marca: await getMarca(), secuencias: u.esAdmin ? secuencias : [],
    estado: { payphone_auto: payphoneConfigurado(), payphone_secreto: !!process.env.PAYPHONE_NOTIF_SECRET, pixel: process.env.ACADEMY_PIXEL_ID || null, dominio: process.env.ACADEMY_URL || 'https://academy.321archlab.com' },
  })
}

export async function PUT(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  const db = getServiceClient()
  if (b.marca) {
    const m = b.marca as Record<string, string>
    const limpio = {
      nombre: String(m.nombre || '').slice(0, 80), whatsapp: String(m.whatsapp || '').replace(/\D/g, ''), color_primario: String(m.color_primario || ''), color_acento: String(m.color_acento || ''),
      logo_url: String(m.logo_url || ''), logo_blanco_url: String(m.logo_blanco_url || ''), correo: String(m.correo || ''), privacidad_url: String(m.privacidad_url || ''), terminos_url: String(m.terminos_url || ''),
    }
    if (!limpio.nombre || limpio.whatsapp.length < 9) return NextResponse.json({ error: 'Nombre y WhatsApp son obligatorios' }, { status: 400 })
    await db.from('academy_config').upsert({ clave: 'marca', valor: limpio, updated_at: new Date().toISOString() })
  }
  if (Array.isArray(b.secuencias)) {
    for (const s of b.secuencias as { tipo: string; mensaje: string; desfase_minutos: number; activa: boolean }[]) {
      await db.from('academy_secuencias').update({ mensaje: String(s.mensaje).slice(0, 1000), desfase_minutos: Number(s.desfase_minutos) || 0, activa: !!s.activa }).eq('tipo', s.tipo)
    }
  }
  return NextResponse.json({ ok: true })
}
