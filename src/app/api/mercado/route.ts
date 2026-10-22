// Inteligencia de mercado: Estudio de mercado por zona o segmento e Index 321 (precio por m² por sector).
// Los números salen de datos reales (fichas del CRM y comparables cargados); la IA solo interpreta.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { mediana } from '@/lib/avaluo'
import { buscarWeb } from '@/lib/busqueda-web'
import { perfilDemanda, ticketDe } from '@/lib/demanda'
import { COLUMNAS_DEMANDA, contextoDemanda } from '@/lib/demanda-contexto'
import type { Lead } from '@/types'
import { EMPRESA } from '@/lib/empresa'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 120
const r2 = (n: number) => Number(Number(n || 0).toFixed(2))

/** Index 321: precio por m² por sector, con la mediana de fichas del CRM y comparables de avalúos. */
async function calcularIndex(guardar: boolean) {
  const s = getServiceClient()
  const [{ data: props }, { data: comps }] = await Promise.all([
    s.from('properties').select('ubicacion,tipo,precio_venta,metros_construidos,estado').not('precio_venta', 'is', null).limit(1000),
    s.from('avaluo_comparables').select('ubicacion,precio_m2,metros,precio,created_at').limit(1000),
  ])
  const porSector: Record<string, { tipo: string; valores: number[]; fuentes: Set<string> }> = {}
  const anota = (sector: string, tipo: string, valor: number, fuente: string) => {
    const clave = `${(sector || 'Sin sector').trim().toLowerCase()}|${tipo}`
    porSector[clave] = porSector[clave] || { tipo, valores: [], fuentes: new Set() }
    porSector[clave].valores.push(valor)
    porSector[clave].fuentes.add(fuente)
  }
  for (const p of props || []) {
    const m = Number(p.metros_construidos), v = Number(p.precio_venta)
    if (m > 10 && v > 1000) anota(p.ubicacion, p.tipo || 'inmueble', v / m, 'CRM')
  }
  for (const c of comps || []) {
    const pm2 = Number(c.precio_m2) || (Number(c.precio) / Math.max(1, Number(c.metros)))
    if (pm2 > 50) anota(c.ubicacion || '', 'comparable', pm2, 'comparables')
  }
  const periodo = new Date().toISOString().slice(0, 8) + '01'
  const filas = Object.entries(porSector)
    .filter(([, v]) => v.valores.length >= 3)
    .map(([clave, v]) => ({
      periodo, sector: clave.split('|')[0], tipo: v.tipo, precio_m2: r2(mediana(v.valores)),
      muestras: v.valores.length, fuente: [...v.fuentes].join(' + '),
    }))
  if (guardar && filas.length) {
    // Variación contra el período anterior guardado.
    const { data: previos } = await s.from('index_321').select('sector,tipo,precio_m2').lt('periodo', periodo).order('periodo', { ascending: false }).limit(500)
    const conVariacion = filas.map((f) => {
      const ant = (previos || []).find((p: any) => p.sector === f.sector && p.tipo === f.tipo)
      return { ...f, variacion_pct: ant ? r2(((f.precio_m2 - Number(ant.precio_m2)) / Number(ant.precio_m2)) * 100) : null }
    })
    await s.from('index_321').upsert(conVariacion, { onConflict: 'periodo,sector,tipo' })
    return conVariacion
  }
  return filas
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const s = await clienteDe(auth)
  const { data: index, error } = await s.from('index_321').select('*').order('periodo', { ascending: false }).order('precio_m2', { ascending: false }).limit(200)
  if (error) return NextResponse.json({ index: [], estudios: [], falta_sql: true })
  const { data: estudios } = await s.from('avaluos').select('id,datos,informe_md,created_at').eq('tipo', 'estudio_mercado').order('created_at', { ascending: false }).limit(20)
  return NextResponse.json({ index: index || [], estudios: estudios || [] })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  const s = await clienteDe(auth)

  if (b.accion === 'index') {
    const filas = await calcularIndex(true)
    return NextResponse.json({ index: filas, sectores: filas.length })
  }

  if (b.accion === 'estudio') {
    const zona = String(b.zona || '').trim()
    const segmento = String(b.segmento || '').trim()
    const operacion = ['venta', 'renta', 'renta_corta', 'desarrollo', 'todas'].includes(b.operacion) ? b.operacion : 'venta'
    const producto = String(b.producto || '').trim()
    if (!zona) return NextResponse.json({ error: 'Indica la zona o el sector' }, { status: 400 })

    // Datos reales para el análisis.
    const [{ data: props }, { data: comps }, { data: idx }, { data: noticias }, { data: leads }] = await Promise.all([
      s.from('properties').select('tipo,ubicacion,precio_venta,precio_alquiler,metros_construidos,metros_terreno,dormitorios,estado').ilike('ubicacion', `%${zona}%`).limit(120),
      s.from('avaluo_comparables').select('ubicacion,metros,precio,precio_m2,fuente,created_at').ilike('ubicacion', `%${zona}%`).limit(120),
      s.from('index_321').select('sector,tipo,precio_m2,muestras,variacion_pct,periodo').ilike('sector', `%${zona}%`).order('periodo', { ascending: false }).limit(20),
      s.from('noticias').select('titulo,resumen,categoria,fecha').order('fecha', { ascending: false }).limit(12),
      s.from('leads').select(COLUMNAS_DEMANDA).ilike('ubicacion_proyecto', `%${zona}%`).limit(80),
    ])

    const precios = (props || []).map((p: any) => (Number(p.precio_venta) && Number(p.metros_construidos) > 10 ? Number(p.precio_venta) / Number(p.metros_construidos) : 0)).filter(Boolean)
    const preciosComp = (comps || []).map((c: any) => Number(c.precio_m2) || 0).filter(Boolean)
    // El presupuesto de los leads se depura por producto (lib/demanda.ts): la cartera viene de una
    // campaña de suites container de $23.000 y la mediana cruda mide el precio de ese anuncio, no lo que
    // la gente de esta zona puede pagar. Se usa el ticket de VIVIENDA, que es lo que se compara contra
    // el m² de la zona; si no alcanza el dato, queda en null y la pantalla lo dice.
    const perfilZona = perfilDemanda((leads || []) as unknown as Lead[], await contextoDemanda())
    const vivienda = ticketDe(perfilZona, 'vivienda')
    const estadistica = {
      fichas_crm: (props || []).length, comparables: (comps || []).length,
      precio_m2_mediano_crm: precios.length ? r2(mediana(precios)) : null,
      precio_m2_mediano_comparables: preciosComp.length ? r2(mediana(preciosComp)) : null,
      rango_m2: precios.concat(preciosComp).length ? [r2(Math.min(...precios.concat(preciosComp))), r2(Math.max(...precios.concat(preciosComp)))] : null,
      demanda_leads: (leads || []).length,
      presupuesto_mediano_leads: vivienda?.ticket ?? null,
      presupuesto_calidad: vivienda?.calidad ?? 'insuficiente',
      presupuesto_explicacion: vivienda?.explicacion ?? 'No hay leads de vivienda en esta zona.',
      presupuesto_fuente: vivienda?.fuente ?? null,
      campana: perfilZona.campana,
      leads_calientes: (leads || []).filter((l: any) => l.temperature === 'caliente').length,
    }

    // Investigación en internet (fuentes citadas): oferta publicada, proyectos nuevos y contexto de la zona.
    let investigacion = { texto: '', fuentes: [] as any[] }
    try {
      investigacion = await buscarWeb(
        `Investiga el mercado inmobiliario de ${zona} (Quito, Ecuador). Operación: ${operacion}. ${producto ? `Producto: ${producto}.` : ''}${segmento ? ` Perfil de cliente: ${segmento}.` : ''}
Necesito: 1) rango de precios por m² de venta y de arriendo publicados hoy, con ejemplos y enlace;
2) proyectos nuevos o en construcción en la zona; 3) qué tipo de producto se está vendiendo (m², dormitorios, precio);
4) obras públicas, vías, comercios o servicios que cambien la plusvalía; 5) riesgos de la zona.
Cita cada dato con su enlace y su fecha.`,
        { modulo: 'estudio_mercado_web', agentId: auth.agent.id },
      )
    } catch { /* si la búsqueda falla, el estudio sigue con los datos internos */ }

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4.1', temperature: 0.3,
        messages: [
          { role: 'system', content: `Eres el analista de mercado inmobiliario de ${EMPRESA.nombre} (Quito, Ecuador). Escribes un ESTUDIO DE MERCADO de una zona o segmento.
Usa solo los datos que te paso (fichas del CRM, comparables, Index 321, demanda de leads y noticias). No inventes cifras, proyectos ni fuentes; si un dato falta, dilo y explica qué haría falta levantar.
Estructura markdown: ## Resumen ejecutivo (5 viñetas) · ## Oferta (qué hay y a qué precio por m², con los datos de internet y del CRM) · ## Demanda (qué buscan y con qué presupuesto, según los leads) · ## Precios y tendencia (Index, variación y lo publicado hoy) · ## Coyuntura (noticias, obra pública y servicios que cambian la plusvalía) · ## Oportunidades para 321 (3 concretas, con tipo de producto y rango de precio) · ## Riesgos · ## Fuentes (lista de enlaces usados) · ## Qué falta levantar.
Cuando uses un dato de la investigación de internet, menciona la fuente entre paréntesis.
El presupuesto de los leads ya viene depurado en estadistica.presupuesto_mediano_leads (ticket de vivienda, sin el precio repetido de una campaña). No calcules otro promedio con la muestra de leads: si ese valor es null, di que no hay presupuestos suficientes. Si estadistica.campana existe, avisa que muchos leads traen el precio exacto de un anuncio.
Español de Ecuador, directo y accionable. La cargotectura de 321 usa contenedores HABITABLES (no contenedores de carga usados).` },
          { role: 'user', content: `OPERACIÓN: ${operacion}${producto ? ` · PRODUCTO: ${producto}` : ''}\n\nINVESTIGACIÓN EN INTERNET (con fuentes):\n${investigacion.texto.slice(0, 9000)}\n\nFUENTES: ${JSON.stringify(investigacion.fuentes)}\n\nDATOS INTERNOS DEL CRM:\n${JSON.stringify({ zona, segmento, estadistica, muestra_fichas: (props || []).slice(0, 30), muestra_comparables: (comps || []).slice(0, 30), index: idx, noticias, demanda: (leads || []).slice(0, 30) }).slice(0, 14000)}` },
        ],
      }),
    })
    const datos = await res.json()
    if (!res.ok) return NextResponse.json({ error: datos.error?.message || 'OpenAI' }, { status: 500 })
    const informe = `# Estudio de mercado · ${zona}${producto ? ` · ${producto}` : ''}${operacion !== 'todas' ? ` · ${operacion}` : ''}\n\n${datos.choices[0].message.content}`
    await s.from('ia_uso').insert({
      modulo: 'estudio_mercado', modelo: 'gpt-4.1', tokens_entrada: datos.usage?.prompt_tokens || 0, tokens_salida: datos.usage?.completion_tokens || 0,
      costo_usd: ((datos.usage?.prompt_tokens || 0) * 2 + (datos.usage?.completion_tokens || 0) * 8) / 1e6, agent_id: auth.agent.id,
    })
    const { data: guardado } = await s.from('avaluos').insert({
      tipo: 'estudio_mercado', metodos: ['estudio'], datos: { zona, segmento, operacion, producto, estadistica, fuentes: investigacion.fuentes }, resultados: {},
      informe_md: informe, estado: 'emitido', confianza: estadistica.fichas_crm + estadistica.comparables >= 10 ? 75 : 45,
    }).select().single()
    return NextResponse.json({ estudio: guardado, informe, estadistica, fuentes: investigacion.fuentes })
  }

  return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 })
}
