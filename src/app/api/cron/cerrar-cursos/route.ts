// Cierra los cursos publicados que ya pasaron su última fecha y tienen encendido «Cierre por fecha». Una vez al día (vercel.json).
// No toca cursos sin fechas, ni los que no lo encendieron, ni inscripciones o pagos: solo el estado del curso (la landing muestra «cerrado»).
// Con ?vista=1 solo dice cuáles cerraría. Se apaga en Automatizaciones con «cierre_cursos».
import { NextRequest, NextResponse } from 'next/server'
import { autorizadoSistema } from '@/lib/auth-sistema'
import { activa } from '@/lib/automatizaciones'
import { getServiceClient } from '@/lib/supabase'
import { debeCerrarse } from '@/lib/academy/cierre'
import { notificar } from '@/lib/notificar'

export async function GET(request: NextRequest) {
  if (!(await autorizadoSistema(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const vista = request.nextUrl.searchParams.get('vista') === '1'
  if (!vista && !(await activa('cierre_cursos', true))) return NextResponse.json({ ok: true, apagada: true })
  const db = getServiceClient()
  const { data: cursos, error } = await db.from('academy_cursos').select('id,titulo,slug,estado,contenido').eq('estado', 'publicado')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const candidatos = (cursos || []).filter((c) => (c.contenido as { cierre_por_fecha?: unknown } | null)?.cierre_por_fecha === true)
  if (!candidatos.length) return NextResponse.json({ ok: true, cerrados: [] })
  const { data: fechas } = await db.from('academy_fechas').select('curso_id,inicio,fin').in('curso_id', candidatos.map((c) => c.id))
  const cerrar = candidatos.filter((c) => debeCerrarse(c, (fechas || []).filter((f) => f.curso_id === c.id)))
  if (!vista) {
    for (const c of cerrar) {
      const { error: e } = await db.from('academy_cursos').update({ estado: 'cerrado' }).eq('id', c.id).eq('estado', 'publicado')
      if (e) continue
      await notificar({ nivel: 'info', departamento: 'general', titulo: `Curso cerrado por fecha: ${c.titulo}`, detalle: 'Ya pasó su última fecha y tenía encendido el cierre automático. Para volver a abrirlo, carga una fecha nueva y publícalo otra vez.', enlace: `/academy/cursos/${c.id}`, clave: `cierre-${c.id}` }).catch(() => {})
    }
  }
  return NextResponse.json({ ok: true, vista, cerrados: cerrar.map((c) => c.slug) })
}
