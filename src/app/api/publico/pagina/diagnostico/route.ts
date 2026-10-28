// Diagnóstico gratis con IA (doc 35 §21). Requiere el pase del registro.
// iniciar → abre (o retoma) el formulario en CREATOR · ver → el diagnóstico listo con su siguiente paso (sesión o paquete).
import { NextRequest, NextResponse } from 'next/server'
import { limitar } from '@/lib/limite-peticiones'
import { visitanteDelPase } from '@/lib/pagina/acceso'
import { iniciarDiagnostico, siguientePaso } from '@/lib/pagina/diagnostico-servidor'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-diagnostico', 20, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const v = await visitanteDelPase(b.pase)
  if (!v) return NextResponse.json({ error: 'Regístrate para tu diagnóstico.', registro: true }, { status: 401 })
  try {
    if (b.accion === 'iniciar') return NextResponse.json(await iniciarDiagnostico(v, b.idioma === 'en' ? 'en' : 'es'))
    if (b.accion === 'ver') return NextResponse.json(await siguientePaso(v))
    return NextResponse.json({ error: 'Acción no válida.' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo abrir tu diagnóstico.' }, { status: 400 })
  }
}
