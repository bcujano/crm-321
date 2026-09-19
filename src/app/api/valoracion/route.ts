// Opinión de Valor Referencial (OVR). Cálculo determinístico + informe redactado por IA + segunda revisión.
// Nunca se llama "avalúo" y nunca sale sin el aviso legal (ver src/lib/valoracion.ts y docs/09).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { AVISO_LEGAL, MOTIVOS_PERITO, confianza, faltantesDe, metodoComparativo, metodoCosto, metodoRenta, ponderar, type Comparable } from '@/lib/valoracion'

export const maxDuration = 90
const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const id = new URL(request.url).searchParams.get('id')
  const s = getServiceClient()
  if (id) {
    const { data } = await s.from('avaluos').select('*, avaluo_comparables(*)').eq('id', id).single()
    return NextResponse.json({ ovr: data })
  }
  const { data, error } = await s.from('avaluos').select('id,tipo,estado,valor_min,valor_sugerido,valor_max,confianza,datos,created_at,firmado_at').order('created_at', { ascending: false }).limit(50)
  if (error) return NextResponse.json({ ovrs: [], falta_sql: true })
  return NextResponse.json({ ovrs: data || [], motivos_perito: MOTIVOS_PERITO })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  const d = b.datos || {}
  const comparables: Comparable[] = (b.comparables || []).map((c: any) => ({ ...c, metros: Number(c.metros), precio: Number(c.precio), antiguedad: c.antiguedad ? Number(c.antiguedad) : undefined }))

  // 1. Cortes legales: casos que exigen perito calificado.
  const motivos = (b.motivos_perito || []).filter((m: string) => MOTIVOS_PERITO.some((x) => x.clave === m))
  if (motivos.length) {
    return NextResponse.json({
      bloqueado: true, requiere_perito: motivos,
      mensaje: 'Este caso exige un avalúo de perito calificado vigente. El sistema no emite una opinión de valor para este uso; prepara el expediente y deriva al perito.',
    })
  }
  const faltantes = faltantesDe(d)
  if (faltantes.length) return NextResponse.json({ bloqueado: true, faltantes, mensaje: `Faltan datos obligatorios: ${faltantes.join(', ')}.` })

  // 2. Cálculos determinísticos.
  const metrosRef = Number(d.metros_construccion) > 0 ? Number(d.metros_construccion) : Number(d.metros_terreno)
  const resultados: Record<string, any> = {
    comparativo: metodoComparativo({ metros: metrosRef, antiguedad: Number(d.antiguedad), estado: d.estado_conservacion }, comparables),
    costo: d.costo_m2
      ? metodoCosto({ metros_construccion: Number(d.metros_construccion), costo_m2: Number(d.costo_m2), antiguedad: Number(d.antiguedad), estado: d.estado_conservacion, metros_terreno: Number(d.metros_terreno), precio_m2_terreno: Number(d.precio_m2_terreno) })
      : { aplicable: false, motivo: 'No se pidió el método de costo.' },
    renta: d.renta_mensual
      ? metodoRenta({ renta_mensual: Number(d.renta_mensual), gastos_mensuales: Number(d.gastos_mensuales || 0), vacancia_pct: Number(d.vacancia_pct || 8), tasa_capitalizacion_pct: Number(d.tasa_capitalizacion_pct || 7) })
      : { aplicable: false, motivo: 'No se pidió el método de renta.' },
  }
  const total = ponderar(resultados)
  if (!total) {
    return NextResponse.json({ bloqueado: true, mensaje: resultados.comparativo.motivo || 'No hay datos suficientes para ningún método. Se requiere perito calificado o más comparables.' })
  }
  const conf = confianza(resultados, faltantes)

  // 3. Informe redactado por IA (solo texto: los números ya están calculados y no los puede cambiar).
  let informe = ''
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4.1-mini', temperature: 0.2,
        messages: [
          { role: 'system', content: `Redactas la memoria de una OPINIÓN DE VALOR REFERENCIAL de 321 Soluciones Inmobiliarias (Quito, Ecuador).
REGLAS DURAS: nunca uses las palabras avalúo, tasación, valor oficial, certificado ni garantizado. Nunca des una cifra única: siempre el rango.
No inventes NINGÚN dato: usa solo los que te paso. No prometas venta, plazos ni plusvalía. Español de Ecuador, claro y corto.
Estructura en markdown: ## Resumen (2 frases con el rango) · ## Cómo se calculó (métodos usados y por qué) · ## Comparables (tabla: fuente, m2, precio, precio por m2 homologado) · ## Qué puede cambiar el resultado (datos faltantes o dispersión) · ## Recomendación comercial (precio de salida sugerido dentro del rango y por qué).` },
          { role: 'user', content: JSON.stringify({ inmueble: d, resultados, total, confianza: conf }).slice(0, 12000) },
        ],
      }),
    })
    const datos = await res.json()
    if (res.ok) {
      informe = datos.choices[0].message.content
      await getServiceClient().from('ia_uso').insert({
        modulo: 'valoracion', modelo: 'gpt-4.1-mini', tokens_entrada: datos.usage?.prompt_tokens || 0, tokens_salida: datos.usage?.completion_tokens || 0,
        costo_usd: ((datos.usage?.prompt_tokens || 0) * 0.4 + (datos.usage?.completion_tokens || 0) * 1.6) / 1e6, agent_id: auth.agent.id,
      })
    }
  } catch { /* si la IA falla, el informe sale con los números y el aviso legal */ }

  // 4. Segunda verificación: el texto no puede contradecir los cálculos ni usar palabras prohibidas.
  const verificacion = {
    sin_palabras_prohibidas: !/aval[uú]o|tasaci[oó]n|certificad|garantiz/i.test(informe),
    menciona_rango: informe.includes(String(Math.round(total.valor_min))) || informe.includes(usd(total.valor_min)),
    metodos: total.metodos_usados, comparables: comparables.length, revisado_en: new Date().toISOString(),
  }

  const cuerpo = `# Opinión de Valor Referencial de Mercado

**Rango de oferta sugerido: ${usd(total.valor_min)} – ${usd(total.valor_max)}** (referencia central ${usd(total.valor_sugerido)} · confianza ${conf}/100)

${informe}

---

${AVISO_LEGAL}`

  const s = getServiceClient()
  const { data: ovr, error } = await s.from('avaluos').insert({
    property_id: b.property_id || null, lead_id: b.lead_id || null, tipo: 'opinion_valor',
    metodos: total.metodos_usados, datos: d, resultados, valor_min: total.valor_min, valor_sugerido: total.valor_sugerido,
    valor_max: total.valor_max, confianza: conf, faltantes, verificacion, informe_md: cuerpo, estado: 'emitido',
  }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  if (resultados.comparativo.aplicable) {
    await s.from('avaluo_comparables').insert(resultados.comparativo.comparables.map((c: any) => ({
      avaluo_id: ovr.id, fuente: c.fuente, url: c.url || null, descripcion: c.descripcion || null, ubicacion: c.ubicacion || null,
      metros: c.metros, precio: c.precio, precio_m2: c.precio_m2, dormitorios: c.dormitorios || null, banos: c.banos || null,
      antiguedad: c.antiguedad || null, estado_conservacion: c.estado_conservacion || null,
      homologacion: c.factores, precio_m2_homologado: c.precio_m2_homologado,
    })))
  }
  return NextResponse.json({ ovr, resultados, total, confianza: conf, verificacion })
}

/** Firma de un clic (Byron) o anulación. */
export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  const cambios = b.anular
    ? { estado: 'anulado' }
    : { estado: 'firmado', firmado_por: auth.agent.id, firmado_at: new Date().toISOString() }
  const { data, error } = await getServiceClient().from('avaluos').update(cambios).eq('id', b.id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ ovr: data })
}
