// Certificado de asistencia en PDF, con el logo de quien dicta y de los auspiciantes. Solo para quien asistió.
// El código de verificación se guarda en la inscripción: GET /api/academy/verificar/<código> lo confirma.
import { NextRequest, NextResponse } from 'next/server'
import { jsPDF } from 'jspdf'
import { randomBytes } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { cursosVisibles, sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { fechaLarga, getMarca } from '@/lib/academy/servidor'
import type { Curso, Fecha } from '@/lib/academy/tipos'

async function imagen(url: string | undefined, origen: string): Promise<{ data: string; fmt: 'PNG' | 'JPEG' } | null> {
  if (!url) return null
  try {
    const r = await fetch(/^https?:/.test(url) ? url : origen + url, { signal: AbortSignal.timeout(8000) })
    if (!r.ok) return null
    const tipo = r.headers.get('content-type') || ''
    if (!/png|jpe?g/.test(tipo)) return null // jsPDF no dibuja SVG: se omite el logo en vez de romper el certificado
    return { data: `data:${tipo};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`, fmt: /png/.test(tipo) ? 'PNG' : 'JPEG' }
  } catch { return null }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { id } = await params
  const db = getServiceClient()
  const { data: insc } = await db.from('academy_inscripciones').select('*, academy_leads(nombre)').eq('id', id).single()
  if (!insc) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  const visibles = await cursosVisibles(u)
  if (visibles !== 'todos' && !visibles.includes(insc.curso_id)) return sinAcceso(403)
  if (insc.estado !== 'asistio') return NextResponse.json({ error: 'El certificado es solo para quien asistió.' }, { status: 409 })

  let codigo = insc.certificado_codigo as string | null
  if (!codigo) {
    codigo = 'ACA-' + randomBytes(4).toString('hex').toUpperCase()
    await db.from('academy_inscripciones').update({ certificado_codigo: codigo, certificado_at: new Date().toISOString() }).eq('id', id)
  }
  const { data: curso } = await db.from('academy_cursos').select('*').eq('id', insc.curso_id).single()
  const { data: fechas } = await db.from('academy_fechas').select('*').eq('curso_id', insc.curso_id).order('inicio')
  const c = curso as Curso, marca = await getMarca()
  const origen = new URL(request.url).origin
  const f = ((fechas || []) as Fecha[]).find((x) => new Date(x.inicio) <= new Date()) || (fechas || [])[0]
  const nombre = (insc as { academy_leads: { nombre: string } }).academy_leads.nombre

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const W = 297, H = 210
  doc.setFillColor(15, 23, 42); doc.rect(0, 0, W, 14, 'F'); doc.rect(0, H - 14, W, 14, 'F')
  doc.setDrawColor(99, 102, 241); doc.setLineWidth(0.8); doc.rect(12, 20, W - 24, H - 40)

  const logo = await imagen(marca.logo_url, origen)
  if (logo) doc.addImage(logo.data, logo.fmt, W / 2 - 18, 26, 36, 18, undefined, 'FAST')
  doc.setTextColor(15, 23, 42)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(30); doc.text('CERTIFICADO DE ASISTENCIA', W / 2, 62, { align: 'center' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(13); doc.text('Se certifica que', W / 2, 78, { align: 'center' })
  doc.setFont('helvetica', 'bold'); doc.setFontSize(28); doc.text(nombre, W / 2, 94, { align: 'center' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(13)
  doc.text('asistió y participó en el curso', W / 2, 107, { align: 'center' })
  doc.setFont('helvetica', 'bold'); doc.setFontSize(20)
  doc.text(doc.splitTextToSize(c.titulo, 220), W / 2, 120, { align: 'center' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(12)
  const detalle = [c.duracion_horas ? `${c.duracion_horas} horas` : '', f ? fechaLarga(f.inicio) : '', c.lugar || ''].filter(Boolean).join('  ·  ')
  doc.text(detalle, W / 2, 136, { align: 'center' })
  doc.setFontSize(11); doc.text(`Dictado por ${c.dicta_nombre || marca.nombre}`, W / 2, 146, { align: 'center' })

  // Quien dicta y auspiciantes, en una franja de logos
  // Quien dicta (si es un aliado con logo) va primero, luego los auspiciantes.
  let marcas = (c.auspiciantes || []).slice(0, 5)
  if (c.organizacion_id) {
    const { data: org } = await db.from('academy_organizaciones').select('nombre,logo_url,es_propia').eq('id', c.organizacion_id).maybeSingle()
    if (org?.logo_url && !org.es_propia && !marcas.some((m) => m.logo_url === org.logo_url)) marcas = [{ nombre: org.nombre, logo_url: org.logo_url }, ...marcas].slice(0, 5)
  }
  const imgs = await Promise.all(marcas.map((a) => imagen(a.logo_url, origen)))
  const lleno = imgs.filter(Boolean) as { data: string; fmt: 'PNG' | 'JPEG' }[]
  if (lleno.length) {
    doc.setFontSize(8); doc.setTextColor(100); doc.text('Con el auspicio de', W / 2, 158, { align: 'center' })
    const ancho = 30, sep = 8, total = lleno.length * ancho + (lleno.length - 1) * sep
    lleno.forEach((im, i) => doc.addImage(im.data, im.fmt, (W - total) / 2 + i * (ancho + sep), 161, ancho, 14, undefined, 'FAST'))
  }
  doc.setTextColor(255); doc.setFontSize(9)
  doc.text(`Código de verificación: ${codigo}  ·  ${origen.replace(/^https?:\/\//, '')}/verificar/${codigo}`, W / 2, H - 6, { align: 'center' })

  return new NextResponse(Buffer.from(doc.output('arraybuffer')), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="certificado-${codigo}.pdf"` },
  })
}
