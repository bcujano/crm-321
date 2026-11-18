import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { prepararParaFabrica } from '@/lib/marketing/fabrica'
import { registrarEventos } from '@/lib/marketing/eventos'

const CATEGORIAS = ['inmobiliario', 'cargotectura', 'marca_personal', 'referente']
const CUENTA_PROPIA = 'tresdosuno.inmo'

async function llamarMotor(ruta: string) {
  const url = process.env.POSTPRO_SERVICE_URL
  const secret = process.env.MOTOR_SECRET
  if (!url || !secret) throw new Error('Motor no configurado (POSTPRO_SERVICE_URL / MOTOR_SECRET)')
  const res = await fetch(`${url}/api/motor/${ruta}`, {
    method: 'POST', headers: { 'x-motor-secret': secret }, signal: AbortSignal.timeout(20000),
  })
  const datos = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(datos.detail || `Motor respondió ${res.status}`)
  return datos
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const mes = new URL(request.url).searchParams.get('mes')
  if (!mes) return NextResponse.json({ error: 'mes (YYYY-MM) es requerido' }, { status: 400 })

  const db = await clienteDe(auth)
  const [plan, planes, competidores, metricas] = await Promise.all([
    db.from('marketing_planes').select('*').eq('mes', `${mes}-01`).maybeSingle(),
    db.from('marketing_planes').select('id,mes,estado,creditos_estimados,aprobado_at').order('mes', { ascending: false }).limit(12),
    db.from('marketing_competidores').select('*').eq('activo', true).order('categoria'),
    db.from('marketing_metricas').select('*').order('fecha', { ascending: false }).limit(1000),
  ])
  const error = plan.error || planes.error || competidores.error || metricas.error
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  // Última y penúltima medición válidas de cada cuenta, para mostrar la variación.
  const porCuenta: Record<string, { actual?: any; anterior?: any }> = {}
  for (const m of metricas.data || []) {
    const c = (porCuenta[m.cuenta] ||= {})
    if (!c.actual) c.actual = m
    else if (!c.anterior && !m.error && m.fecha !== c.actual.fecha) c.anterior = m
  }
  const historialPropio = (metricas.data || [])
    .filter((m) => m.cuenta === CUENTA_PROPIA && !m.error)
    .map((m) => ({ fecha: m.fecha, seguidores: m.seguidores, engagement_promedio: m.engagement_promedio }))
    .reverse()

  return NextResponse.json({
    plan: plan.data, planes: planes.data, competidores: competidores.data,
    metricas: porCuenta, historial_propio: historialPropio, cuenta_propia: CUENTA_PROPIA,
  })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = await clienteDe(auth)
  const body = await request.json()
  const ahora = new Date().toISOString()
  // Aprobar o generar el plan del mes compromete créditos: solo administradores.
  if (['aprobar_plan', 'generar_plan'].includes(body.action) && !auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador puede hacer esto (gasta dinero o créditos)' }, { status: 403 })

  try {
    switch (body.action) {
      case 'agregar_competidor': {
        const instagram = String(body.instagram || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/.*$/, '').toLowerCase()
        if (!instagram || !body.nombre || !CATEGORIAS.includes(body.categoria)) {
          return NextResponse.json({ error: 'Nombre, usuario de Instagram y categoría son requeridos' }, { status: 400 })
        }
        const { data, error } = await db.from('marketing_competidores')
          .upsert({ nombre: body.nombre, instagram, categoria: body.categoria, sitio_web: body.sitio_web || null, notas: body.notas || null, activo: true }, { onConflict: 'instagram' })
          .select().single()
        if (error) throw error
        return NextResponse.json({ competidor: data })
      }

      case 'quitar_competidor': {
        const { error } = await db.from('marketing_competidores').update({ activo: false }).eq('id', body.id)
        if (error) throw error
        return NextResponse.json({ ok: true })
      }

      case 'actualizar_metricas':
        return NextResponse.json(await llamarMotor('director/metricas'))

      case 'generar_plan': {
        if (!/^\d{4}-\d{2}$/.test(body.mes || '')) return NextResponse.json({ error: 'mes inválido' }, { status: 400 })
        const qs = new URLSearchParams({ mes: body.mes, ...(body.comentarios ? { comentarios: body.comentarios } : {}) })
        return NextResponse.json(await llamarMotor(`director/plan?${qs}`))
      }

      case 'quitar_pieza_plan': {
        const { data: plan, error } = await db.from('marketing_planes').select('piezas,estado').eq('id', body.id).single()
        if (error) throw error
        if (plan.estado !== 'borrador') return NextResponse.json({ error: 'Solo se editan planes en borrador' }, { status: 409 })
        const piezas = (plan.piezas || []).filter((_: unknown, i: number) => i !== body.indice)
        const creditos = piezas.reduce((t: number, p: any) => t + (Number(p.creditos) || 0), 0)
        const r = await db.from('marketing_planes').update({ piezas, creditos_estimados: creditos, updated_at: ahora }).eq('id', body.id)
        if (r.error) throw r.error
        return NextResponse.json({ ok: true })
      }

      case 'aprobar_plan': {
        const { data: plan, error } = await db.from('marketing_planes').select('*').eq('id', body.id).single()
        if (error) throw error
        if (plan.estado !== 'borrador') return NextResponse.json({ error: 'El plan ya no está en borrador' }, { status: 409 })
        const requiereAprobacion = body.requiere_aprobacion_piezas !== false
        // Fábricas (Byron, 2026-10-30): los reels y carruseles de tema (marca personal o creativo) los hacen las fábricas con un estilo aprobado,
        // en rotación y empezando por Plantas (lo que mejor rinde). Los de una propiedad del CRM siguen con su motor (usan sus fotos reales),
        // y «Byron a cámara» sigue en Higgsfield. body.usar_fabricas = false vuelve al motor anterior.
        const usarFabricas = body.usar_fabricas !== false
        const { data: est } = usarFabricas ? await db.from('estudio_biblioteca').select('nombre,contenido').eq('tipo', 'estilo').eq('contenido->>estado', 'aprobado') : { data: [] }
        // Orden: el ranking de «Qué está funcionando» (Resultados, métricas reales); sin ranking, Plantas primero (lo que mejor rindió al medir)
        const { data: rk } = usarFabricas ? await db.from('estudio_estado').select('valor').eq('clave', 'ranking_estilos').maybeSingle() : { data: null }
        const ranking = (rk?.valor || {}) as { reel?: string[]; carrusel?: string[] }
        const puesto = (kit: string, id: string) => { const l = (kit === 'carrusel' ? ranking.carrusel : ranking.reel) || []; const i = l.indexOf(id); return i < 0 ? 99 : i }
        const estilosDe = (kit: string) => ((est || []) as { nombre: string; contenido: { id_estilo?: string; kit?: string } }[])
          .filter((e) => e.contenido.id_estilo && (e.contenido.kit === 'carrusel') === (kit === 'carrusel')).map((e) => e.contenido.id_estilo!)
          .sort((a, b) => puesto(kit, a) - puesto(kit, b) || Number(b.startsWith('plantas')) - Number(a.startsWith('plantas')) || a.localeCompare(b))
        const turno: Record<string, number> = { reel: 0, carrusel: 0 }
        const aFabrica = (p: any) => usarFabricas && ['reel', 'carrusel'].includes(p.tipo) && ['marca_personal', 'creativo_ia'].includes(p.origen) && estilosDe(p.tipo).length > 0
        // Las piezas con fecha ya pasada se descartan: publicarlas ahora saturaría la cuenta en un solo día.
        const filas = (plan.piezas || []).filter((p: any) =>
          new Date(`${p.fecha}T${p.hora || '19:00'}:00-05:00`).getTime() > Date.now()).map((p: any) => {
          const marca = p.origen === 'marca_personal'
          const conFuente = !marca && p.fuente_source && p.fuente_id
          return {
            origen: 'ia',
            estado: 'por_generar',
            plan_id: plan.id,
            linea: marca ? 'marca_personal' : p.linea,
            tipo: p.origen === 'ugc_ia' ? 'reel' : p.tipo,
            fecha_programada: new Date(`${p.fecha}T${p.hora || '19:00'}:00-05:00`).toISOString(),
            plataformas: ['instagram', 'facebook'],   // las historias también salen en la página de Facebook (lib/historia-facebook.ts, 2026-11-04)
            propiedad_source: marca ? 'marca_personal' : conFuente ? p.fuente_source : 'auto',
            propiedad_id: marca ? 'marca_personal' : conFuente ? String(p.fuente_id) : 'auto',
            propiedad_nombre: marca ? 'Marca personal' : conFuente ? p.fuente_nombre || 'Sin nombre'
              : p.origen === 'ugc_ia' ? 'UGC · Byron' : p.origen === 'creativo_ia' ? 'Creativo IA' : 'Elección automática',
            parametros: aFabrica(p) ? (() => {
              const lista = estilosDe(p.tipo), estilo = lista[turno[p.tipo]++ % lista.length]
              return { origen: 'tema', motor: 'estudio', tema: [p.tema, p.instrucciones].filter(Boolean).join('. ').slice(0, 4000), herramienta: 'plan',
                motor_imagen: p.tipo === 'carrusel' ? 'carrusel' : 'hyperframes', estilo, imagenes: 'codigo', duracion_s: 30, nivel: 'estandar',
                ...(p.tipo === 'carrusel' ? { solo_local: true, formato: '4:5', laminas: '5 a 8' } : {}), etiquetas: ['organico'],
                cuenta_ig: process.env.META_INSTAGRAM_USER_ID }   // el plan del mes es de la cuenta principal (321); las otras tienen su producción continua
            })() : {
              origen: p.origen, visual: 'auto', duracion: Number(p.duracion) || 5, herramienta: 'plan',
              instrucciones: [p.tema, p.instrucciones].filter(Boolean).join('. '),
            },
            requiere_aprobacion: requiereAprobacion,
            created_by: auth.agent.id,
          }
        })
        for (const f of filas) {   // lo que la fábrica necesita (entregables reales, palabras usadas, estilo aprobado), igual que un encargo directo
          if (f.parametros.motor_imagen) {
            const err = await prepararParaFabrica(db, f.parametros as Record<string, unknown>)
            if (err) return NextResponse.json({ error: `Pieza del ${f.fecha_programada.slice(0, 10)}: ${err}` }, { status: 400 })
          }
        }
        if (filas.length) {
          const ins = await db.from('publicaciones_programadas').insert(filas).select('id,tipo,parametros')
          if (ins.error) throw ins.error
          await registrarEventos(db, (ins.data || []).map((x: { id: string; tipo: string; parametros: { estilo?: string; motor_imagen?: string } }) => ({ pieza_id: x.id, tipo: 'creada' as const,
            actor_id: auth.agent.id, detalle: { herramienta: 'plan', plan_id: plan.id, tipo: x.tipo, motor: x.parametros?.motor_imagen || null, estilo: x.parametros?.estilo || null } })))
        }
        const r = await db.from('marketing_planes').update({
          estado: 'aprobado', aprobado_por: auth.agent.id, aprobado_at: ahora,
          requiere_aprobacion_piezas: requiereAprobacion, updated_at: ahora,
        }).eq('id', plan.id)
        if (r.error) throw r.error
        return NextResponse.json({ ok: true, piezas: filas.length, a_fabricas: filas.filter((f: { parametros: { motor_imagen?: string } }) => f.parametros.motor_imagen).length })
      }

      case 'descartar_plan': {
        const { error } = await db.from('marketing_planes').update({ estado: 'descartado', updated_at: ahora })
          .eq('id', body.id).in('estado', ['borrador', 'error'])
        if (error) throw error
        return NextResponse.json({ ok: true })
      }

      default:
        return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 })
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error' }, { status: 400 })
  }
}
