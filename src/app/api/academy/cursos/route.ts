import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { cursosVisibles, sinAcceso, sinEconomia, verifyAcademyAuth } from '@/lib/academy/auth'
import { slugUnico } from '@/lib/academy/servidor'

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const db = getServiceClient()
  const visibles = await cursosVisibles(u)
  let q = db.from('academy_cursos').select('*').order('created_at', { ascending: false })
  if (visibles !== 'todos') q = q.in('id', visibles.length ? visibles : ['00000000-0000-0000-0000-000000000000'])
  const { data: cursos, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const ids = (cursos || []).map((c) => c.id)
  const [{ data: insc }, { data: fechas }, { data: precios }] = await Promise.all([
    db.from('academy_inscripciones').select('curso_id,estado,forma_pago').in('curso_id', ids),
    db.from('academy_fechas').select('curso_id,inicio').in('curso_id', ids).order('inicio'),
    db.from('academy_precios').select('curso_id,nombre,precio,desde,hasta,orden,activo,cupo_etapa,id').in('curso_id', ids).order('orden'),
  ])
  const filas = (cursos || []).map((c) => {
    const mias = (insc || []).filter((i) => i.curso_id === c.id)
    const prox = (fechas || []).find((f) => f.curso_id === c.id && new Date(f.inicio) >= new Date())
    return {
      ...sinEconomia(c, u),
      // El token de vista previa solo lo ve quien administra.
      token_vista_previa: u.esAdmin ? c.token_vista_previa : undefined,
      inscritos: mias.length, pagados: mias.filter((i) => ['pagada', 'asistio'].includes(i.estado) && i.forma_pago !== 'gratis').length, gratis: mias.filter((i) => ['pagada', 'asistio'].includes(i.estado) && i.forma_pago === 'gratis').length,
      lista_espera: mias.filter((i) => i.estado === 'lista_espera').length,
      proxima_fecha: prox?.inicio || null,
      precios: (precios || []).filter((p) => p.curso_id === c.id),
    }
  })
  return NextResponse.json({ cursos: filas })
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  const titulo = String(b.titulo || '').trim().slice(0, 140)
  if (!titulo) return NextResponse.json({ error: 'Falta el título del curso' }, { status: 400 })
  const { data, error } = await getServiceClient().from('academy_cursos').insert({
    slug: await slugUnico(String(b.slug || titulo)), titulo, tema: String(b.tema || titulo).slice(0, 200),
    duracion_horas: Number(b.duracion_horas) || null, sesiones: Number(b.sesiones) || null,
    modalidad: b.modalidad || 'presencial', lugar: b.lugar || null, cupo: Number(b.cupo) || null,
    nivel: b.nivel || null, perfil_asistente: b.perfil_asistente || null, objetivo: b.objetivo || null,
    dicta_marca: ['aiuda', '321', 'otro'].includes(b.dicta_marca) ? b.dicta_marca : 'aiuda', dicta_nombre: b.dicta_nombre || null,
    estilo: b.estilo || 'tecnologico', created_by: u.id,
  }).select('*').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ curso: data })
}
