// Herramientas de IA dentro de cada obra: render, lectura de planos y facturas, precios de mercado,
// proyección de cierre y el Gerente de Obra IA. Todo queda registrado en la obra.
//
// Imagen y visión: Gemini (GOOGLE_AI_API_KEY). Texto y decisiones: OpenAI.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'

export const maxDuration = 300
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models'
const MODELO_IMAGEN = process.env.GEMINI_MODELO_IMAGEN || 'gemini-3.1-flash-image'
const MODELO_VISION = process.env.GEMINI_MODELO_VISION || 'gemini-3.1-flash-lite'
const num = (v: unknown) => Number(v || 0)

async function gemini(modelo: string, cuerpo: object) {
  const r = await fetch(`${GEMINI}/${modelo}:generateContent?key=${process.env.GOOGLE_AI_API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(180000),
  })
  const d = await r.json()
  if (!r.ok) throw new Error(d.error?.message || `Gemini ${r.status}`)
  return d
}
const textoDe = (d: any) => (d.candidates?.[0]?.content?.parts || []).map((p: any) => p.text).filter(Boolean).join('\n')
const imagenDe = (d: any) => (d.candidates?.[0]?.content?.parts || []).find((p: any) => p.inlineData)?.inlineData

async function registrarCosto(modulo: string, modelo: string, costo: number, agentId: string) {
  await getServiceClient().from('ia_uso').insert({ modulo, modelo, tokens_entrada: 0, tokens_salida: 0, costo_usd: costo, agent_id: agentId })
}

/** Contexto real de la obra para que la IA no invente. */
async function contexto(id: string) {
  const s = getServiceClient()
  const [obra, fases, tareas, registros, pagos, hitos, personal] = await Promise.all([
    s.from('obras').select('*').eq('id', id).single(),
    s.from('obra_fases').select('nombre,avance,fecha_inicio,fecha_fin_estimada,estado').eq('obra_id', id).order('orden'),
    s.from('obra_tareas').select('nombre,estado,avance,fecha_inicio,fecha_fin,responsable').eq('obra_id', id).limit(60),
    s.from('obra_registros').select('tipo,descripcion,monto,fecha').eq('obra_id', id).order('fecha', { ascending: false }).limit(40),
    s.from('obra_pagos').select('concepto,monto,fecha,estado').eq('obra_id', id).order('fecha', { ascending: false }).limit(40),
    s.from('obra_hitos_pago').select('nombre,monto,avance_requerido,estado,fecha_estimada').eq('obra_id', id),
    s.from('obra_personal').select('nombre,rol,costo_diario,estado').eq('obra_id', id),
  ])
  const gastado = (registros.data || []).reduce((t, r) => t + num(r.monto), 0) + (pagos.data || []).filter((p) => p.estado !== 'anulado').reduce((t, p) => t + num(p.monto), 0)
  return {
    obra: obra.data, fases: fases.data || [], tareas: tareas.data || [], bitacora: registros.data || [],
    pagos: pagos.data || [], hitos: hitos.data || [], personal: personal.data || [], gastado,
    presupuesto: num(obra.data?.presupuesto_definitivo) || num(obra.data?.presupuesto_preliminar),
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { id } = await params
  const b = await request.json()
  const s = getServiceClient()

  try {
    // ── Render: de foto o plano a imagen fotorrealista del resultado.
    if (b.accion === 'render') {
      const partes: any[] = [{
        text: `Eres un visualizador arquitectónico profesional de 321 Soluciones Inmobiliarias (Quito, Ecuador).
Genera un RENDER fotorrealista del proyecto a partir de la imagen entregada (foto de obra, boceto o plano).
Instrucciones del cliente: ${String(b.instrucciones || 'Render realista del resultado final, luz natural de día, materiales reales.').slice(0, 800)}
Reglas: respeta la geometría, las proporciones y la posición de puertas y ventanas de la imagen original. No inventes pisos, volúmenes ni entorno que contradiga la foto. Sin texto ni marcas de agua en la imagen.`,
      }]
      if (b.imagen_base64) partes.push({ inlineData: { mimeType: b.mime || 'image/jpeg', data: b.imagen_base64 } })
      // Primero el motor con Higgsfield (créditos del plan, costo $0). Si falla, Gemini como respaldo.
      let base64 = '', mime = 'image/png'
      const prompt = partes[0].text as string
      try {
        const r = await fetch(`${process.env.POSTPRO_SERVICE_URL || 'https://postpro.321archlab.com'}/api/motor/render`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-motor-secret': process.env.MOTOR_SECRET || '' },
          body: JSON.stringify({ prompt, imagen_base64: b.imagen_base64, aspecto: b.aspecto || '16:9' }),
          signal: AbortSignal.timeout(280000),
        })
        const d = await r.json()
        if (!r.ok) throw new Error(d.detail || `motor ${r.status}`)
        base64 = d.imagen_base64; mime = d.mime || 'image/png'
      } catch (e: any) {
        const d = await gemini(MODELO_IMAGEN, { contents: [{ role: 'user', parts: partes }] })
        const img = imagenDe(d)
        if (!img) return NextResponse.json({ error: `No se pudo generar el render. Motor: ${String(e.message).slice(0, 120)}` }, { status: 502 })
        base64 = img.data; mime = img.mimeType || 'image/png'
      }

      const img = { data: base64, mimeType: mime }
      const buffer = Buffer.from(img.data, 'base64')
      const archivo = `obras/${id}/render-${Date.now()}.png`
      const { error: errSubida } = await s.storage.from('ai-generated-ads').upload(archivo, buffer, { contentType: img.mimeType || 'image/png', upsert: true })
      if (errSubida) throw new Error(errSubida.message)
      const { data: url } = s.storage.from('ai-generated-ads').getPublicUrl(archivo)
      await s.from('obra_documentos').insert({
        obra_id: id, nombre: `Render IA · ${new Date().toLocaleDateString('es-EC')}`, tipo: 'render',
        url: url.publicUrl, notas: String(b.instrucciones || '').slice(0, 500), autor: auth.agent.nombre, version: 1,
      })
      await registrarCosto('obras_render', MODELO_IMAGEN, 0.04, auth.agent.id)
      return NextResponse.json({ url: url.publicUrl })
    }

    // ── Plano o foto → cantidades de obra y costo con la base CAMICON.
    if (b.accion === 'plano') {
      const { data: rubros } = await s.from('catalogo_rubros').select('codigo,descripcion,unidad,costo_directo').limit(700)
      const d = await gemini(MODELO_VISION, {
        contents: [{ role: 'user', parts: [
          { text: `Eres cuantificador de obra en Ecuador. Lee el plano o la foto y devuelve SOLO JSON:
{"lectura":"qué se ve (1-2 frases)","dimensiones":[{"elemento","largo_m","ancho_m","alto_m","area_m2"}],"partidas":[{"codigo","descripcion","unidad","cantidad","formula"}],"supuestos":["..."],"confianza":0-100}
- Si el plano trae acotaciones, úsalas; si no, estima con lo que se vea y dilo en "supuestos". NUNCA inventes medidas sin avisar.
- "codigo" debe existir en esta base de precios (código | descripción | unidad | costo):
${(rubros || []).slice(0, 500).map((r: any) => `${r.codigo} | ${r.descripcion} | ${r.unidad} | ${r.costo_directo}`).join('\n').slice(0, 26000)}
${b.instrucciones ? `\nPedido del usuario: ${String(b.instrucciones).slice(0, 400)}` : ''}` },
          { inlineData: { mimeType: b.mime || 'image/jpeg', data: b.imagen_base64 } },
        ] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      })
      const r = JSON.parse(textoDe(d) || '{}')
      const partidas = (r.partidas || []).map((it: any) => {
        const rubro = (rubros || []).find((x: any) => x.codigo === it.codigo)
        const cantidad = Number(it.cantidad) || 0
        return { ...it, encontrado: !!rubro, unidad: rubro?.unidad || it.unidad, costo_unitario: num(rubro?.costo_directo), costo: Number((cantidad * num(rubro?.costo_directo)).toFixed(2)) }
      })
      await registrarCosto('obras_plano', MODELO_VISION, 0.01, auth.agent.id)
      return NextResponse.json({ ...r, partidas, total: Number(partidas.reduce((t: number, p: any) => t + p.costo, 0).toFixed(2)) })
    }

    // ── Foto de avance → qué se ve, % sugerido, riesgos; se puede guardar en la bitácora.
    if (b.accion === 'avance') {
      const ctx = await contexto(id)
      const d = await gemini(MODELO_VISION, {
        contents: [{ role: 'user', parts: [
          { text: `Eres residente de obra en Ecuador. Analiza la foto de avance y devuelve SOLO JSON:
{"descripcion":"qué se observa","fase_probable":"","avance_sugerido_pct":0,"calidad":"buena|regular|mala","riesgos":["..."],"siguiente_paso":"","seguridad":["hallazgos de seguridad si los hay"]}
No inventes: si la foto no permite ver algo, dilo. Contexto de la obra: ${JSON.stringify({ nombre: ctx.obra?.nombre, fases: ctx.fases }).slice(0, 2000)}` },
          { inlineData: { mimeType: b.mime || 'image/jpeg', data: b.imagen_base64 } },
        ] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
      })
      const r = JSON.parse(textoDe(d) || '{}')
      if (b.guardar) {
        await s.from('obra_registros').insert({
          obra_id: id, tipo: 'avance', descripcion: `📷 ${r.descripcion}${r.riesgos?.length ? ` · Riesgos: ${r.riesgos.join('; ')}` : ''}`,
          foto_url: b.url || null, fecha: new Date().toISOString().slice(0, 10), autor: auth.agent.nombre,
        })
      }
      await registrarCosto('obras_avance', MODELO_VISION, 0.008, auth.agent.id)
      return NextResponse.json(r)
    }

    // ── Foto de factura → gasto listo para registrar (con doble verificación de montos).
    if (b.accion === 'factura') {
      const d = await gemini(MODELO_VISION, {
        contents: [{ role: 'user', parts: [
          { text: `Lee esta factura ecuatoriana y devuelve SOLO JSON:
{"proveedor":"","ruc":"","numero":"","fecha":"YYYY-MM-DD","subtotal":0,"iva":0,"total":0,"rubro":"materiales|mano_obra|equipo|transporte|servicios|otro","items":[{"descripcion","cantidad","precio_unitario","total"}],"confianza":0-100,"dudas":["campos que no se leen bien"]}
Si un número no se lee con claridad, ponlo en "dudas" y no lo inventes.` },
          { inlineData: { mimeType: b.mime || 'image/jpeg', data: b.imagen_base64 } },
        ] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      })
      const r = JSON.parse(textoDe(d) || '{}')
      // Verificación aritmética: subtotal + IVA debe dar el total.
      const suma = num(r.subtotal) + num(r.iva)
      const cuadra = Math.abs(suma - num(r.total)) <= Math.max(0.5, num(r.total) * 0.01)
      if (b.guardar && num(r.total) > 0) {
        await s.from('obra_registros').insert({
          obra_id: id, tipo: 'gasto', descripcion: `🧾 ${r.proveedor || 'Proveedor'} · factura ${r.numero || 's/n'} · ${r.rubro || 'otro'}`,
          monto: num(r.total), fecha: r.fecha || new Date().toISOString().slice(0, 10), foto_url: b.url || null, autor: auth.agent.nombre,
        })
      }
      await registrarCosto('obras_factura', MODELO_VISION, 0.008, auth.agent.id)
      return NextResponse.json({ ...r, cuadra_aritmetica: cuadra })
    }

    // ── Precios de mercado con búsqueda web (Gemini con Google Search).
    if (b.accion === 'precios') {
      const d = await gemini(MODELO_VISION, {
        contents: [{ role: 'user', parts: [{ text: `Busca en internet precios ACTUALES en Ecuador (preferiblemente Quito) de: ${String(b.consulta || '').slice(0, 300)}.
Devuelve una tabla markdown con: proveedor, producto, precio, unidad, fecha del dato y enlace. Incluye al menos 3 proveedores si existen.
Después escribe: "Precio de referencia:" con el rango y una recomendación de compra en 1 frase.
Si no encuentras precios confiables, dilo claramente. No inventes precios ni proveedores.` }] }],
        tools: [{ google_search: {} }],
      })
      const fuentes = (d.candidates?.[0]?.groundingMetadata?.groundingChunks || [])
        .map((c: any) => ({ titulo: c.web?.title, url: c.web?.uri })).filter((f: any) => f.url).slice(0, 8)
      await registrarCosto('obras_precios', MODELO_VISION, 0.02, auth.agent.id)
      return NextResponse.json({ respuesta: textoDe(d), fuentes })
    }

    // ── Proyección de cierre: fecha y costo estimados con el ritmo real.
    if (b.accion === 'proyeccion') {
      const ctx = await contexto(id)
      const inicio = ctx.obra?.fecha_inicio ? new Date(ctx.obra.fecha_inicio) : null
      const dias = inicio ? Math.max(1, Math.round((Date.now() - inicio.getTime()) / 86400e3)) : null
      const avance = ctx.fases.length ? ctx.fases.reduce((t: number, f: any) => t + num(f.avance), 0) / ctx.fases.length : num(ctx.obra?.avance_global)
      const ritmo = dias && avance > 0 ? avance / dias : null                       // % por día
      const diasRestantes = ritmo && avance < 100 ? Math.round((100 - avance) / ritmo) : null
      const fechaFin = diasRestantes ? new Date(Date.now() + diasRestantes * 86400e3).toISOString().slice(0, 10) : null
      const costoPorPunto = avance > 0 ? ctx.gastado / avance : null                 // $ por punto de avance
      const costoFinal = costoPorPunto ? Number((costoPorPunto * 100).toFixed(2)) : null
      const desvio = costoFinal && ctx.presupuesto ? Number((((costoFinal - ctx.presupuesto) / ctx.presupuesto) * 100).toFixed(1)) : null
      const proyeccion = {
        avance: Number(avance.toFixed(1)), dias_transcurridos: dias, ritmo_pct_dia: ritmo ? Number(ritmo.toFixed(3)) : null,
        dias_restantes: diasRestantes, fecha_fin_proyectada: fechaFin, fecha_fin_planificada: ctx.obra?.fecha_fin_estimada || null,
        gastado: Number(ctx.gastado.toFixed(2)), presupuesto: ctx.presupuesto, costo_final_proyectado: costoFinal, desvio_pct: desvio,
        atraso_dias: fechaFin && ctx.obra?.fecha_fin_estimada ? Math.round((new Date(fechaFin).getTime() - new Date(ctx.obra.fecha_fin_estimada).getTime()) / 86400e3) : null,
      }
      return NextResponse.json({ proyeccion })
    }

    // ── Gerente de Obra IA: responde con los datos reales de la obra.
    if (b.accion === 'consultar') {
      const ctx = await contexto(id)
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gpt-4.1', temperature: 0.2,
          messages: [
            { role: 'system', content: `Eres el Gerente de Obra IA de 321 Soluciones Inmobiliarias (Quito). Respondes con los datos reales de la obra que te paso.
Nunca inventes montos, fechas ni avances: si falta un dato, dilo y pide qué registrar. Español de Ecuador, respuesta corta: conclusión primero, después máximo 5 viñetas y un siguiente paso concreto.` },
            { role: 'user', content: `PREGUNTA: ${String(b.pregunta || '').slice(0, 1000)}\n\nDATOS DE LA OBRA:\n${JSON.stringify(ctx).slice(0, 18000)}` },
          ],
        }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error?.message || 'OpenAI')
      await s.from('ia_uso').insert({
        modulo: 'obras_gerente', modelo: 'gpt-4.1', tokens_entrada: d.usage?.prompt_tokens || 0, tokens_salida: d.usage?.completion_tokens || 0,
        costo_usd: ((d.usage?.prompt_tokens || 0) * 2 + (d.usage?.completion_tokens || 0) * 8) / 1e6, agent_id: auth.agent.id,
      })
      return NextResponse.json({ respuesta: d.choices[0].message.content })
    }

    return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 })
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message).slice(0, 300) }, { status: 500 })
  }
}
