// Generador de piezas vectoriales (Marketing). Lo usa la pantalla de Marketing y cualquier módulo que tenga datos para una pieza (Academy).
//   GET  ?info=1                → formatos, plantillas, reglas de diseño y costo de una propuesta con IA
//   GET  ?curso=<id>            → datos de la pieza tomados de un curso de Academy (marca, precio vigente, fechas, cuenta regresiva)
//   POST {accion:'componer', plantilla, formato, marca, datos, png?}      → { svg, png_base64?, avisos }
//   POST {accion:'proponer', plantilla, curso_id? | contexto, idea? }     → { propuestas[3], costo_usd }  (IA solo redacta)
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { verifyAcademyAuth } from '@/lib/academy/auth'
import { baseAnuncio, FUENTES, listarFuentes } from '@/lib/marketing/base-anuncio'
import { aPng, componer, ESTILOS, FORMATOS, PLANTILLAS, type PedidoVectorial, type PlantillaId } from '@/lib/vectorial'
import { REGLAS_DISENO } from '@/lib/vectorial/conocimiento'
import { costoPropuesta, proponerTextos } from '@/lib/vectorial/ia'
import { getMarcaEmpresa, guardarMarcaEmpresa, guardarPiezas, listarPiezas } from '@/lib/marketing/piezas'

export const runtime = 'nodejs'
export const maxDuration = 60

async function quien(request: NextRequest) {
  const a = await verifyAuth(request)
  if (a) return { id: a.agent.id, crm: true, empresaId: a.agent.empresa_id as string | null }
  const u = await verifyAcademyAuth(request)
  return u ? { id: u.id, crm: false, empresaId: null as string | null } : null
}

export async function GET(request: NextRequest) {
  const u = await quien(request)
  if (!u) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const q = new URL(request.url).searchParams
  const fuente = q.get('fuente') || (q.get('curso') ? 'curso' : null), id = q.get('id') || q.get('curso')
  if (q.get('marca')) return NextResponse.json(await getMarcaEmpresa())
  if (q.get('piezas')) return NextResponse.json({ piezas: await listarPiezas() })
  if (q.get('fuentes')) return NextResponse.json({ grupos: FUENTES, fuentes: await listarFuentes() })
  if (fuente && id) {
    const base = await baseAnuncio(fuente, id)
    return base ? NextResponse.json(base) : NextResponse.json({ error: 'No se encontró lo que quieres anunciar' }, { status: 404 })
  }
  return NextResponse.json({ formatos: Object.values(FORMATOS), plantillas: Object.entries(PLANTILLAS).map(([id, p]) => ({ id, ...p })), reglas: REGLAS_DISENO, costo_propuesta_usd: costoPropuesta() })
}

const texto = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : undefined) || undefined

function pedidoDe(b: any): PedidoVectorial {
  const m = b.marca || {}, d = b.datos || {}
  const pedido: PedidoVectorial = {
    plantilla: b.plantilla, formato: b.formato,
    marca: { nombre: texto(m.nombre, 60) || 'Marca', fondo: m.fondo, texto: m.texto, acento: m.acento, tipografia: ['inter', 'fraunces', 'grotesk'].includes(m.tipografia) ? m.tipografia : 'inter', logo_url: texto(m.logo_url, 500), logo_oscuro_url: texto(m.logo_oscuro_url, 500) },
    estilo: typeof b.estilo === 'string' && b.estilo in ESTILOS ? b.estilo : undefined, acento_marca: !!b.acento_marca,
    datos: {
      titular: texto(d.titular, 120) || '', subtitulo: texto(d.subtitulo, 160), etiqueta: texto(d.etiqueta, 28), precio: texto(d.precio, 16), precio_antes: texto(d.precio_antes, 16),
      nota_precio: texto(d.nota_precio, 80), fecha: texto(d.fecha, 60), lugar: texto(d.lugar, 40), cta: texto(d.cta, 40), foto_url: texto(d.foto_url, 800), foco: d.foco === 'centro' ? 'centro' : 'arriba',
      cifra: texto(d.cifra, 14), cifra_texto: texto(d.cifra_texto, 170), fuente_dato: texto(d.fuente_dato, 140),
      puntos: Array.isArray(d.puntos) ? d.puntos.map((p: unknown) => texto(p, 90)).filter((p: string | undefined): p is string => !!p).slice(0, 4) : undefined,
    },
  }
  return pedido
}

export async function POST(request: NextRequest) {
  const u = await quien(request)
  if (!u) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  try {
    if (b.accion === 'proponer') {
      if (!(b.plantilla in PLANTILLAS)) return NextResponse.json({ error: 'Plantilla desconocida' }, { status: 400 })
      let contexto = texto(b.contexto, 1800) || '', marca = texto(b.marca_nombre, 80) || 'la empresa'
      const origen = b.fuente && b.fuente_id ? { f: String(b.fuente), id: String(b.fuente_id) } : b.curso_id ? { f: 'curso', id: String(b.curso_id) } : null
      if (origen) {
        const base = await baseAnuncio(origen.f, origen.id)
        if (!base) return NextResponse.json({ error: 'No se encontró lo que quieres anunciar' }, { status: 404 })
        contexto = base.contexto; marca = base.marca.nombre
      }
      if (!contexto) return NextResponse.json({ error: 'Cuéntale a la IA de qué trata lo que quieres anunciar' }, { status: 400 })
      return NextResponse.json(await proponerTextos({ plantilla: b.plantilla as PlantillaId, idea: texto(b.idea, 300), contexto, marca, agentId: u.id, empresaId: u.empresaId }))
    }
    if (b.accion === 'marca') {
      if (!u.crm) return NextResponse.json({ error: 'Solo quien administra el CRM cambia la marca de la empresa' }, { status: 403 })
      return NextResponse.json(await guardarMarcaEmpresa(b.marca || {}))
    }
    if (b.accion === 'guardar') {
      const nombre = texto(b.nombre, 80) || texto(b.datos?.titular, 80) || 'Pieza'
      return NextResponse.json({ piezas: await guardarPiezas([pedidoDe(b)], nombre) })
    }
    if (b.accion === 'carrusel') {
      // Láminas del carrusel: la misma marca y estilo en cada una, numeradas «1/N», con el botón solo en la última.
      const laminas = (Array.isArray(b.laminas) ? b.laminas : []).slice(0, 10).map((l: any) => ({ titular: texto(l?.titular, 120) || '', subtitulo: texto(l?.subtitulo, 160) })).filter((l: { titular: string }) => l.titular)
      if (laminas.length < 2) return NextResponse.json({ error: 'Un carrusel necesita al menos 2 láminas con titular' }, { status: 400 })
      if (!['cuadrado', 'vertical'].includes(b.formato)) return NextResponse.json({ error: 'El carrusel se hace en formato cuadrado o vertical' }, { status: 400 })
      const pedidos = laminas.map((l: { titular: string; subtitulo?: string }, i: number) => pedidoDe({ ...b, plantilla: 'titular', datos: { ...(b.datos || {}), titular: l.titular, subtitulo: l.subtitulo, etiqueta: `${i + 1}/${laminas.length}`, cta: i === laminas.length - 1 ? texto(b.cta, 40) || b.datos?.cta : undefined, precio: undefined, precio_antes: undefined, nota_precio: undefined, fecha: undefined, lugar: undefined, foto_url: undefined } }))
      if (b.guardar) return NextResponse.json({ piezas: await guardarPiezas(pedidos, texto(b.nombre, 80) || laminas[0].titular, `c${Date.now().toString(36)}`) })
      const out = []
      for (const p of pedidos) { const r = await componer(p); out.push({ svg: r.svg, png_base64: aPng(r.svg).toString('base64'), avisos: r.avisos }) }
      return NextResponse.json({ laminas: out })
    }
    if (b.accion === 'componer') {
      const pedido = pedidoDe(b)
      const r = await componer(pedido)
      return NextResponse.json({ svg: r.svg, w: r.w, h: r.h, avisos: r.avisos, ...(b.png ? { png_base64: aPng(r.svg).toString('base64') } : {}) })
    }
    return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo generar la pieza' }, { status: 400 })
  }
}
