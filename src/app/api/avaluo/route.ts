// Avalúos 321: cálculo determinístico configurable + memoria técnica redactada por IA + verificación.
// El avalúo lo firma el técnico responsable (Byron o su perito): el sistema calcula y documenta, no opina solo.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { CONFIG_POR_DEFECTO, conciliar, metodoComparativo, metodoCosto, metodoRenta, metodoResidual, verificar, type Comparable, type Sujeto } from '@/lib/avaluo'

export const maxDuration = 120
const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  const s = getServiceClient()
  if (id) {
    const { data } = await s.from('avaluos').select('*, avaluo_comparables(*)').eq('id', id).single()
    return NextResponse.json({ avaluo: data })
  }
  const { data, error } = await s.from('avaluos').select('id,tipo,estado,metodos,valor_min,valor_sugerido,valor_max,confianza,datos,created_at,firmado_at').order('created_at', { ascending: false }).limit(60)
  if (error) return NextResponse.json({ avaluos: [], falta_sql: true })
  return NextResponse.json({ avaluos: data || [], config_por_defecto: CONFIG_POR_DEFECTO })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  const cfg = { ...CONFIG_POR_DEFECTO, ...(b.config || {}) }
  const sujeto: Sujeto = {
    metros_construccion: Number(b.sujeto?.metros_construccion) || 0,
    metros_terreno: Number(b.sujeto?.metros_terreno) || 0,
    edad: Number(b.sujeto?.edad) || 0,
    estado: (Number(b.sujeto?.estado) || 3) as Sujeto['estado'],
    tipologia: b.sujeto?.tipologia, sector: b.sujeto?.sector, direccion: b.sujeto?.direccion,
  }
  const comparables: Comparable[] = (b.comparables || []).map((c: any) => ({
    ...c, metros: Number(c.metros), precio: Number(c.precio), edad: c.edad === '' ? undefined : Number(c.edad),
    estado: c.estado ? Number(c.estado) : undefined, es_oferta: c.es_oferta !== false,
    factor_ubicacion: Number(c.factor_ubicacion) || 1, factor_otros: Number(c.factor_otros) || 1,
  }))

  // 1. Cálculo (solo se corren los métodos que el usuario activó con peso > 0).
  const resultados: Record<string, any> = {}
  if (cfg.comparativo.peso > 0) resultados.comparativo = metodoComparativo(sujeto, comparables, cfg.comparativo)
  if (cfg.costo.peso > 0) resultados.costo = metodoCosto(sujeto, b.costo || {}, cfg.costo)
  if (cfg.renta.peso > 0) resultados.renta = metodoRenta(b.renta || {}, cfg.renta)
  if (cfg.residual.peso > 0) resultados.residual = metodoResidual(b.residual || {}, cfg.residual)

  const pesos = { comparativo: cfg.comparativo.peso, costo: cfg.costo.peso, renta: cfg.renta.peso, residual: cfg.residual.peso }
  const total = conciliar(resultados, pesos)
  if (!total) {
    const motivos = Object.entries(resultados).filter(([, r]) => !r?.aplicable).map(([k, r]) => `${k}: ${r?.motivo}`)
    return NextResponse.json({ error: 'Ningún método pudo calcularse. ' + motivos.join(' · ') }, { status: 400 })
  }
  const control = verificar(resultados, total, sujeto)

  // 2. Memoria técnica (la IA redacta; los números ya están calculados y no los toca).
  let memoria = ''
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4.1', temperature: 0.2,
        messages: [
          { role: 'system', content: `Redactas la MEMORIA TÉCNICA de un avalúo inmobiliario en Quito, Ecuador, para 321 Soluciones Inmobiliarias.
Escribes como valuador profesional: preciso, sobrio, sin adjetivos de venta.
Usa EXCLUSIVAMENTE los datos y cifras que te paso. No inventes comparables, normas, coeficientes ni superficies. Si algo falta, indícalo como limitación.
Estructura markdown: ## 1. Objeto y alcance · ## 2. Descripción del inmueble · ## 3. Metodología aplicada (explica cada método usado y por qué) · ## 4. Análisis comparativo (interpreta la homologación y la dispersión) · ## 5. Enfoque de costo (depreciación aplicada y su fundamento) · ## 6. Conciliación de valores (por qué esos pesos) · ## 7. Conclusión (valor y rango) · ## 8. Limitaciones y supuestos.
Omite las secciones de métodos que no se aplicaron. Español de Ecuador.` },
          { role: 'user', content: JSON.stringify({ sujeto, config: cfg, resultados, total, control, fecha: new Date().toISOString().slice(0, 10) }).slice(0, 20000) },
        ],
      }),
    })
    const datos = await res.json()
    if (res.ok) {
      memoria = datos.choices[0].message.content
      await getServiceClient().from('ia_uso').insert({
        modulo: 'avaluo', modelo: 'gpt-4.1', tokens_entrada: datos.usage?.prompt_tokens || 0, tokens_salida: datos.usage?.completion_tokens || 0,
        costo_usd: ((datos.usage?.prompt_tokens || 0) * 2 + (datos.usage?.completion_tokens || 0) * 8) / 1e6, agent_id: auth.agent.id,
      })
    }
  } catch { /* si la IA falla, el avalúo igual se guarda con sus tablas */ }

  // 3. Segunda verificación: que la memoria no contradiga los números calculados.
  const cifras = [total.valor_sugerido, total.valor_min, total.valor_max].map((v) => Math.round(v))
  const coincide = cifras.some((v) => memoria.includes(v.toLocaleString('es-EC')) || memoria.includes(String(v)))
  const verificacion = { ...control, memoria_coincide: coincide, revisado_en: new Date().toISOString() }

  const informe = `# Avalúo · ${sujeto.direccion || sujeto.sector || 'Inmueble'}

**Valor de mercado: ${usd(total.valor_sugerido)}**  ·  Rango ${usd(total.valor_min)} – ${usd(total.valor_max)} (±${total.amplitud_pct} %)  ·  Confianza ${control.confianza}/100

${memoria}

${control.avisos.length ? `\n## Observaciones del control de calidad\n${control.avisos.map((a) => `- ${a}`).join('\n')}` : ''}

---
*Avalúo elaborado por 321 Soluciones Inmobiliarias. Fecha: ${new Date().toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil' })}. Responsable técnico: ${auth.agent.nombre}.*`

  const s = getServiceClient()
  const { data: avaluo, error } = await s.from('avaluos').insert({
    property_id: b.property_id || null, lead_id: b.lead_id || null, tipo: b.tipo || 'avaluo_comercial',
    metodos: Object.keys(resultados).filter((k) => resultados[k]?.aplicable),
    datos: { sujeto, config: cfg, entradas: { costo: b.costo, renta: b.renta, residual: b.residual } },
    resultados: { ...resultados, conciliacion: total },
    valor_min: total.valor_min, valor_sugerido: total.valor_sugerido, valor_max: total.valor_max,
    confianza: control.confianza, faltantes: control.avisos, verificacion, informe_md: informe, estado: 'emitido',
  }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  if (resultados.comparativo?.aplicable) {
    await s.from('avaluo_comparables').insert(resultados.comparativo.comparables.map((c: any) => ({
      avaluo_id: avaluo.id, fuente: c.fuente || null, url: c.url || null, descripcion: c.descripcion || null, ubicacion: c.ubicacion || null,
      metros: c.metros, precio: c.precio, precio_m2: c.precio_m2, antiguedad: c.edad ?? null,
      estado_conservacion: c.estado ? String(c.estado) : null, homologacion: c.factores, precio_m2_homologado: c.precio_m2_homologado,
    })))
  }
  return NextResponse.json({ avaluo, resultados, total, control })
}

/** Firma del responsable técnico o anulación. */
export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  const cambios = b.anular
    ? { estado: 'anulado' }
    : { estado: 'firmado', firmado_por: auth.agent.id, firmado_at: new Date().toISOString() }
  const { data, error } = await getServiceClient().from('avaluos').update(cambios).eq('id', b.id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ avaluo: data })
}
