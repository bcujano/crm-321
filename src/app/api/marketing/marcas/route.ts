// Marcas y cuentas (Marketing → Biblioteca → Marca): crear una marca nueva o editar la ficha de una existente sin pedírselo a Claude
// (Byron, 2026-11-19). La ficha es lo único que leen los controles de marca (lib/marketing/marcas.ts, motor/marcas.py). Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { fichaDesdeForm, limpiarFormMarca } from '@/lib/marketing/alta-marca'
import { cuentasInstagram } from '@/lib/marketing/cuentas-instagram'

export const maxDuration = 30

interface FilaMarca { id: string; nombre: string; tags: string[] | null; contenido: Record<string, any> }   // eslint-disable-line @typescript-eslint/no-explicit-any -- ficha libre

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const [{ data: marcas }, { data: est }] = await Promise.all([
    db.from('estudio_biblioteca').select('id,nombre,tags,contenido').eq('tipo', 'marca').order('nombre'),
    db.from('estudio_biblioteca').select('nombre,contenido').eq('tipo', 'estilo').eq('contenido->>estado', 'aprobado'),
  ])
  const filas = (marcas || []) as FilaMarca[]
  return NextResponse.json({
    marcas: filas.map((m) => {
      const c = m.contenido || {}, r = c.redes || {}, i = c.identidad || {}, p = c.produccion || {}
      return { id: m.id, nombre: m.nombre, publica: !!i.lineas?.length, cuenta: c.cuenta || '', logo_url: c.logo_url || '',
        identidad: { rol: i.rol || '', corto: i.corto || '', lineas: i.lineas || [], lineas_desc: i.lineas_desc || {}, whatsapp: i.whatsapp || '', nombra: i.nombra || [], no_nombra: i.no_nombra || [], no_ofrece: i.no_ofrece || [] },
        redes: { ig_id: r.ig_id || '', ig_usuario: r.ig_usuario || '', pagina_id: r.pagina_id || '', pagina_nombre: r.pagina_nombre || '', que_hace: r.que_hace || '', quien_habla: r.quien_habla || '', tono: r.tono || '', cierre: r.cierre || '',
          tiktok: r.tiktok || (r.enlaces || []).find((e: string) => /tiktok\.com/i.test(e)) || '', youtube: r.youtube || (r.enlaces || []).find((e: string) => /youtube\.com|youtu\.be/i.test(e)) || '',
          facebook: r.facebook || '', respuestas: !!r.activo },
        produccion: { activa: !!p.activa, pilares: typeof p.pilares === 'string' ? p.pilares : '', publico: p.publico || '', turnos: (p.turnos || []).map((t: { hora: string; tipo: string; estilos: string[]; lineas?: string[] }) => ({ hora: t.hora, tipo: t.tipo, estilos: t.estilos, lineas: t.lineas })) } }
    }),
    // Las líneas que ya existen en alguna ficha (para elegir) y los estilos aprobados (para los turnos)
    lineas: [...new Set(filas.flatMap((m) => (m.contenido?.identidad?.lineas || []) as string[]))].sort(),
    estilos: ((est || []) as { nombre: string; contenido: { id_estilo?: string; kit?: string; cuentas?: string[] } }[]).filter((e) => e.contenido.id_estilo)
      .map((e) => ({ id: e.contenido.id_estilo!, nombre: e.nombre, kit: e.contenido.kit === 'carrusel' ? 'carrusel' : 'reel', cuentas: e.contenido.cuentas || [] })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const b = await request.json().catch(() => ({}))
  if (b.accion === 'firmar_logo') {
    // Subida directa del logo (imagen chica) al almacenamiento, sin pasar por el estudio local.
    const ext = ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg' } as Record<string, string>)[String(b.mime || '')]
    if (!ext) return NextResponse.json({ error: 'El logo debe ser PNG, JPG, WEBP o SVG.' }, { status: 400 })
    if (Number(b.bytes) > 3_000_000) return NextResponse.json({ error: 'El logo pesa más de 3 MB. Usa uno más liviano.' }, { status: 413 })
    const path = `marcas/${auth.agent.empresa_id || 'plataforma'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const { data, error } = await db.storage.from('ai-generated-ads').createSignedUploadUrl(path)
    if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo preparar la subida' }, { status: 500 })
    return NextResponse.json({ path, token: data.token, bucket: 'ai-generated-ads', url_publica: db.storage.from('ai-generated-ads').getPublicUrl(path).data.publicUrl })
  }
  if (b.accion !== 'guardar') return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  const { data: est } = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'estilo').eq('contenido->>estado', 'aprobado')
  const estilosKit = new Map(((est || []) as { contenido: { id_estilo?: string; kit?: string } }[]).filter((e) => e.contenido.id_estilo).map((e) => [e.contenido.id_estilo!, (e.contenido.kit === 'carrusel' ? 'carrusel' : 'reel') as 'reel' | 'carrusel']))
  const r = limpiarFormMarca(b.ficha || {}, { estilosKit })
  if ('error' in r) return NextResponse.json({ error: r.error }, { status: 400 })
  const f = r.form
  const { data: todas } = await db.from('estudio_biblioteca').select('id,nombre,tags,contenido').eq('tipo', 'marca')
  const fichas = (todas || []) as FilaMarca[]
  const previa = b.id ? fichas.find((m) => m.id === b.id) : undefined
  if (b.id && !previa) return NextResponse.json({ error: 'No encontré esa marca' }, { status: 404 })
  if (fichas.some((m) => m.id !== b.id && m.nombre.trim().toLowerCase() === f.nombre.toLowerCase())) return NextResponse.json({ error: `Ya hay una marca que se llama «${f.nombre}»` }, { status: 400 })
  // Instagram: solo una cuenta que Meta muestra vinculada al CRM, y una cuenta = una marca
  let ig: { ig_id: string; usuario: string; pagina_id: string; pagina_nombre: string } | null = null
  if (f.ig_id) {
    const otra = fichas.find((m) => m.id !== b.id && m.contenido?.redes?.ig_id === f.ig_id)
    if (otra) return NextResponse.json({ error: `Esa cuenta de Instagram ya es de ${otra.nombre}: una cuenta sale por una sola marca` }, { status: 400 })
    if (previa?.contenido?.redes?.ig_id !== f.ig_id) {
      let lista
      try { lista = await cuentasInstagram() } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 502 }) }
      const c = lista.find((x) => x.ig_id === f.ig_id)
      if (!c) return NextResponse.json({ error: 'Meta no muestra esa cuenta de Instagram vinculada al CRM. Sigue los pasos de «Conectar Instagram y Facebook» y vuelve a intentar.' }, { status: 400 })
      ig = { ig_id: c.ig_id, usuario: c.usuario, pagina_id: c.pagina_id, pagina_nombre: c.pagina_nombre }
    } else ig = { ig_id: f.ig_id, usuario: previa.contenido.redes.ig_usuario || '', pagina_id: previa.contenido.redes.pagina_id || '', pagina_nombre: previa.contenido.redes.pagina_nombre || '' }
  }
  const contenido = fichaDesdeForm(f, previa?.contenido || {}, ig)
  const ahora = new Date().toISOString()
  // El nombre anterior queda en la ficha: las piezas ya hechas con él siguen siendo de esta marca (puedeSalirPor)
  if (previa && previa.nombre !== f.nombre) contenido.nombres_anteriores = [...new Set([...((previa.contenido?.nombres_anteriores || []) as string[]), previa.nombre])]
  const tags = [...new Set([...(previa?.tags || []), 'marca-agua'])]
  const q = previa
    ? db.from('estudio_biblioteca').update({ nombre: f.nombre, contenido, tags, updated_at: ahora }).eq('id', previa.id).select('id').single()
    : db.from('estudio_biblioteca').insert({ tipo: 'marca', motor: 'ambos', nombre: f.nombre, contenido, tags, created_by: auth.agent.id, updated_at: ahora }).select('id').single()
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ok: true, id: data.id })
}
