// Landings de Academy listas para publicitar: el módulo de anuncios las toma de aquí (URL con UTM incluidas).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDeOServicio } from '@/lib/cliente-empresa'
import { verifyAcademyAuth } from '@/lib/academy/auth'
import { academyUrl } from '@/lib/empresa'

const BASE = academyUrl()

export async function GET(request: NextRequest) {
  // Lo puede pedir quien trabaja en Marketing de INMO o quien administra Academy.
  const auth = await verifyAuth(request)
  if (!auth && !(await verifyAcademyAuth(request))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  // Con sesión del CRM: solo los cursos de su empresa. Desde el panel de Academy (de 321): como siempre.
  const { data } = await (await clienteDeOServicio(auth)).from('academy_cursos').select('id,slug,titulo,anuncio,wa_mensaje,landing').eq('estado', 'publicado').order('publicado_at', { ascending: false })
  return NextResponse.json({
    landings: (data || []).map((c) => ({
      id: c.id, titulo: c.titulo, url: `${BASE}/${c.slug}`,
      url_anuncio: `${BASE}/${c.slug}?utm_source=facebook&utm_medium=paid&utm_campaign=${c.slug}`,
      textos: c.anuncio || {}, imagen: (c.landing as { imagen_portada?: string })?.imagen_portada || null,
    })),
  })
}
