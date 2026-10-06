// Generador de piezas vectoriales (Marketing). Lo usa la pantalla de Marketing y cualquier módulo que tenga datos para una pieza (Academy).
//   GET  ?info=1                → formatos, plantillas, reglas de diseño y costo de una propuesta con IA
//   GET  ?curso=<id>            → datos de la pieza tomados de un curso de Academy (marca, precio vigente, fechas, cuenta regresiva)
//   POST {accion:'componer', plantilla, formato, marca, datos, png?}      → { svg, png_base64?, avisos }
//   POST {accion:'proponer', plantilla, curso_id? | contexto, idea? }     → { propuestas[3], costo_usd }  (IA solo redacta)
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { verifyAcademyAuth } from '@/lib/academy/auth'
import { baseAnuncioDeCurso } from '@/lib/academy/anuncio-vectorial'
import { aPng, componer, FORMATOS, PLANTILLAS, type PedidoVectorial, type PlantillaId } from '@/lib/vectorial'
import { REGLAS_DISENO } from '@/lib/vectorial/conocimiento'
import { costoPropuesta, proponerTextos } from '@/lib/vectorial/ia'

export const runtime = 'nodejs'
export const maxDuration = 60

async function quien(request: NextRequest) {
  const a = await verifyAuth(request)
  if (a) return { id: a.agent.id }
  const u = await verifyAcademyAuth(request)
  return u ? { id: u.id } : null
}

export async function GET(request: NextRequest) {
  const u = await quien(request)
  if (!u) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const q = new URL(request.url).searchParams
  const curso = q.get('curso')
  if (curso) {
    const base = await baseAnuncioDeCurso(curso)
    return base ? NextResponse.json(base) : NextResponse.json({ error: 'Curso no encontrado' }, { status: 404 })
  }
  return NextResponse.json({ formatos: Object.values(FORMATOS), plantillas: Object.entries(PLANTILLAS).map(([id, p]) => ({ id, ...p })), reglas: REGLAS_DISENO, costo_propuesta_usd: costoPropuesta() })
}

const texto = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : undefined) || undefined

export async function POST(request: NextRequest) {
  const u = await quien(request)
  if (!u) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  try {
    if (b.accion === 'proponer') {
      if (!(b.plantilla in PLANTILLAS)) return NextResponse.json({ error: 'Plantilla desconocida' }, { status: 400 })
      let contexto = texto(b.contexto, 1800) || '', marca = texto(b.marca_nombre, 80) || 'la empresa'
      if (b.curso_id) {
        const base = await baseAnuncioDeCurso(String(b.curso_id))
        if (!base) return NextResponse.json({ error: 'Curso no encontrado' }, { status: 404 })
        contexto = base.contexto; marca = base.marca.nombre
      }
      if (!contexto) return NextResponse.json({ error: 'Cuéntale a la IA de qué trata lo que quieres anunciar' }, { status: 400 })
      return NextResponse.json(await proponerTextos({ plantilla: b.plantilla as PlantillaId, idea: texto(b.idea, 300), contexto, marca, agentId: u.id }))
    }
    if (b.accion === 'componer') {
      const m = b.marca || {}, d = b.datos || {}
      const pedido: PedidoVectorial = {
        plantilla: b.plantilla, formato: b.formato,
        marca: { nombre: texto(m.nombre, 60) || 'Marca', fondo: m.fondo, texto: m.texto, acento: m.acento, tipografia: ['inter', 'fraunces', 'grotesk'].includes(m.tipografia) ? m.tipografia : 'inter', logo_url: texto(m.logo_url, 500) },
        datos: {
          titular: texto(d.titular, 120) || '', subtitulo: texto(d.subtitulo, 160), etiqueta: texto(d.etiqueta, 28), precio: texto(d.precio, 16), precio_antes: texto(d.precio_antes, 16),
          nota_precio: texto(d.nota_precio, 80), fecha: texto(d.fecha, 60), lugar: texto(d.lugar, 40), cta: texto(d.cta, 40), foto_url: texto(d.foto_url, 800),
          cifra: texto(d.cifra, 14), cifra_texto: texto(d.cifra_texto, 170), fuente_dato: texto(d.fuente_dato, 140),
          puntos: Array.isArray(d.puntos) ? d.puntos.map((p: unknown) => texto(p, 90)).filter((p: string | undefined): p is string => !!p).slice(0, 4) : undefined,
        },
      }
      const r = await componer(pedido)
      return NextResponse.json({ svg: r.svg, w: r.w, h: r.h, avisos: r.avisos, ...(b.png ? { png_base64: aPng(r.svg).toString('base64') } : {}) })
    }
    return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo generar la pieza' }, { status: 400 })
  }
}
