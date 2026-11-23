// Revisión del estudio local de reels: avisa a dirección si lleva 30 min sin señal y cuando vuelve (lib/agente/aviso-estudio.ts).
// Cron de Vercel cada hora de 7:00 a 21:00 de Ecuador. Con ?vista=1 solo dice qué haría, sin avisar.
import { NextRequest, NextResponse } from 'next/server'
import { autorizadoSistema } from '@/lib/auth-sistema'
import { activa } from '@/lib/automatizaciones'
import { revisarEstudio } from '@/lib/agente/aviso-estudio'

export async function GET(request: NextRequest) {
  if (!(await autorizadoSistema(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const vista = request.nextUrl.searchParams.get('vista') === '1'
  if (!vista && !(await activa('aviso_estudio', true))) return NextResponse.json({ ok: true, apagada: true })
  try {
    return NextResponse.json({ ok: true, ...(await revisarEstudio({ enviar: !vista })) })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
