// Verificación pública de un certificado: confirma nombre, curso y fecha. No devuelve teléfono, correo ni nada más.
import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'

export async function GET(_: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params
  if (!/^ACA-[0-9A-F]{8}$/i.test(codigo)) return NextResponse.json({ valido: false })
  const { data } = await getServiceClient().from('academy_inscripciones').select('certificado_at, academy_leads(nombre), academy_cursos(titulo)').eq('certificado_codigo', codigo.toUpperCase()).maybeSingle()
  if (!data) return NextResponse.json({ valido: false })
  const d = data as unknown as { certificado_at: string; academy_leads: { nombre: string }; academy_cursos: { titulo: string } }
  return NextResponse.json({ valido: true, nombre: d.academy_leads.nombre, curso: d.academy_cursos.titulo, emitido: d.certificado_at })
}
