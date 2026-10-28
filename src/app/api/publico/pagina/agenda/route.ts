// Agenda automática de la página personal (doc 35 §19). Requiere el pase del registro.
// huecos → horarios libres para una compra · reservar → crea evento, cita y confirmación · gratis → si está en $0, la sesión sin pago.
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { huecosDe, pedirGratis, reservar } from '@/lib/pagina/agenda-servidor'

export const maxDuration = 120 // la mentoría crea sus 6 sesiones de una vez

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-agenda', 30, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const v = await visitanteDelPase(b.pase)
  if (!v) return NextResponse.json({ error: 'Regístrate para agendar.', registro: true }, { status: 401 })
  const t = (x: unknown, n: number) => String(x ?? '').trim().slice(0, n)
  try {
    if (b.accion === 'gratis') return NextResponse.json({ compra: await pedirGratis(v, t(b.codigo, 40).toUpperCase()) })
    if (b.accion === 'huecos') return NextResponse.json(await huecosDe(v, t(b.compra, 36)))
    if (b.accion === 'reservar') {
      const inicio = t(b.inicio, 19)
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00$/.test(inicio)) return NextResponse.json({ error: 'Elige un horario.' }, { status: 400 })
      return NextResponse.json(await reservar(v, t(b.compra, 36), inicio, t(b.direccion, 200)))
    }
    return NextResponse.json({ error: 'Acción no válida.' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo agendar.' }, { status: 400 })
  }
}
