// Marca de Academy (nombre, WhatsApp, colores, logo, textos legales) y secuencias de seguimiento. Todo editable: datos, no código.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { getMarca } from '@/lib/academy/servidor'
import { payphoneConfigurado } from '@/lib/academy/payphone'
import { estadosEnMeta, getPlantillas, getTransferencia, plantillasActivas, textoParaMeta } from '@/lib/academy/plantillas'

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { data: secuencias } = await getServiceClient().from('academy_secuencias').select('*').order('desfase_minutos')
  return NextResponse.json({
    marca: await getMarca(), es_super: u.role === 'superadmin', secuencias: u.esAdmin ? secuencias : [],
    transferencia: u.esAdmin ? await getTransferencia() : null,
    info_publica: String((await getServiceClient().from('academy_config').select('valor').eq('clave', 'info_publica').maybeSingle()).data?.valor ?? ''),
    plantillas: (await getPlantillas()).map((p) => ({ ...p, texto_meta: textoParaMeta(p.texto) })),
    plantillas_meta: { activas: plantillasActivas(), estados: await estadosEnMeta() },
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
    // Los logos los asigna solo el superadmin: cualquier otro usuario conserva los que ya están guardados.
    if (u.role !== 'superadmin') { const actual = await getMarca(); limpio.logo_url = actual.logo_url || ''; limpio.logo_blanco_url = actual.logo_blanco_url || '' }
    if (!limpio.nombre || limpio.whatsapp.length < 9) return NextResponse.json({ error: 'Nombre y WhatsApp son obligatorios' }, { status: 400 })
    await db.from('academy_config').upsert({ clave: 'marca', valor: limpio, updated_at: new Date().toISOString() })
  }
  if (b.transferencia) {
    const x = b.transferencia as Record<string, string>
    const t = (v: unknown, n: number) => String(v || '').trim().slice(0, n)
    await db.from('academy_config').upsert({ clave: 'transferencia', valor: { banco: t(x.banco, 60), tipo_cuenta: t(x.tipo_cuenta, 30), numero: t(x.numero, 30).replace(/[^\d-]/g, ''), titular: t(x.titular, 120), identificacion: t(x.identificacion, 20).replace(/\D/g, '') }, updated_at: new Date().toISOString() })
  }
  if (typeof b.info_publica === 'string') {
    await db.from('academy_config').upsert({ clave: 'info_publica', valor: b.info_publica.slice(0, 4000), updated_at: new Date().toISOString() })
  }
  if (Array.isArray(b.plantillas)) {
    const lista = (b.plantillas as { nombre: string; titulo: string; texto: string }[])
      .map((p) => ({ nombre: String(p.nombre || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 60), titulo: String(p.titulo || '').slice(0, 80), texto: String(p.texto || '').slice(0, 900) }))
      .filter((p) => p.nombre && p.texto)
    await db.from('academy_config').upsert({ clave: 'plantillas', valor: lista, updated_at: new Date().toISOString() })
  }
  if (Array.isArray(b.secuencias)) {
    for (const s of b.secuencias as { tipo: string; mensaje: string; desfase_minutos: number; activa: boolean }[]) {
      await db.from('academy_secuencias').update({ mensaje: String(s.mensaje).slice(0, 1000), desfase_minutos: Number(s.desfase_minutos) || 0, activa: !!s.activa }).eq('tipo', s.tipo)
    }
  }
  return NextResponse.json({ ok: true })
}
