// Depuración PROFUNDA de fichas (Byron, 2026-10-22): deja cada ficha corta, clara y precisa, al nivel de la de Alejandro Villafuerte.
// Humano/Claude SÍ puede quitar lo innecesario; nada se pierde: el texto anterior se guarda completo como una actividad «Ficha anterior (respaldo)».
// El agente que llena la ficha después solo AGREGA (lib/notas-lead.ts): nunca reescribe ni borra.
// Base de cada ficha: las líneas de los datos que el lead ya tiene (determinista). La IA solo agrega, con lo escrito, estas líneas extra:
// Dinero · Plazo · Decisor · Acabado · Verificación · Contexto. Sin dato no hay línea (regla C). Toda cifra de la IA se comprueba contra el texto fuente.
//   npx tsx --env-file=.env.local scripts/depurar-fichas-pro.mts [--aplicar] [--solo=Nombre]
import { getServiceClient } from '../src/lib/supabase'
import { resumenLead } from '../src/lib/notas-lead'
const aplicar = process.argv.includes('--aplicar')
const solo = process.argv.find((a) => a.startsWith('--solo='))?.slice(7).toLowerCase()
const db = getServiceClient()
const { data: leads } = await db.from('leads').select('*').order('created_at', { ascending: false })
const candidatos = (leads || []).filter((l) => !(l.tags || []).some((t: string) => /^(creator|aiuda)$/i.test(t)) && !l.es_prueba && !/FICHA DEPURADA/.test(String(l.notas || '')) && (!solo || String(l.nombre).toLowerCase().includes(solo)))
console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'}: ${candidatos.length} fichas`)
const SISTEMA = `Preparas la ficha de un lead de una constructora e inmobiliaria de Quito. Con el TEXTO FUENTE (notas, historia, mensajes) devuelves SOLO JSON con estas claves de texto corto (máx. 90 caracteres cada una), y "" si el dato NO está escrito:
{"dinero":"SOLO si el texto dice cómo pagaría o de dónde sale el dinero (efectivo, crédito, mixto, venta de un bien); NO repitas el presupuesto","plazo":"cuándo quiere empezar","decisor":"quién decide","acabado":"nivel o detalles pedidos (medio, premium, equipamiento…)","verificacion":"qué documentos o pruebas ofreció o se le pidieron (escritura, clave catastral, certificado bancario…)","contexto":"SOLO un dato nuevo que no esté en las otras líneas (objeción, urgencia, cita acordada); si no hay, \"\""}
REGLAS: nunca escribas «no especificado», «no consta» ni frases de lo que falta: si no está, \"\"; no inventes nada; si no está escrito, ""; no repitas lo que ya dicen los DATOS (proyecto, ubicación, tamaño, presupuesto, terreno); no copies mensajes enteros; sin cifras que no estén en el texto.`
let hechos = 0, costo = 0
const digitos = (t: string) => (t.match(/\d[\d.,]*/g) || []).map((x) => x.replace(/[.,]/g, ''))
for (const l of candidatos) {
  const { data: acts } = await db.from('lead_activities').select('type,description,created_at').eq('lead_id', l.id).in('type', ['mensaje', 'nota', 'llamada_ia', 'cita']).order('created_at', { ascending: false }).limit(14)
  const fuente = `NOTAS: ${String(l.notas || '').slice(0, 1200)}\nHISTORIA: ${l.resumen_historia || ''}\nACTIVIDAD:\n${(acts || []).filter((a) => !/Supervisor|Calificación IA|Pipeline automático/.test(String(a.description))).map((a) => `- ${String(a.created_at).slice(0, 10)} ${String(a.description).slice(0, 240)}`).join('\n')}`
  const base = resumenLead(l)
  let extra = ''
  if (fuente.length > 120 && process.env.OPENAI_API_KEY) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4.1-mini', temperature: 0, max_tokens: 350, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: SISTEMA }, { role: 'user', content: fuente }] }) })
    const j: any = await r.json()
    if (r.ok) {
      costo += ((j.usage?.prompt_tokens || 0) * 0.4 + (j.usage?.completion_tokens || 0) * 1.6) / 1e6
      let o: Record<string, string> = {}; try { o = JSON.parse(j.choices[0].message.content) } catch { /* sin extras */ }
      const permitidos = new Set(digitos(fuente))
      const linea = (campo: string, v: unknown) => { const t = String(v || '').replace(/\s+/g, ' ').trim(); return t && !/no (especific|consta|se )|sin (detalle|actividad|dato)|desconoc|no hay/i.test(t) && digitos(t).every((d) => permitidos.has(d)) ? `${campo}: ${t.slice(0, 120)}` : '' }
      extra = [linea('Dinero', o.dinero), linea('Plazo', o.plazo), linea('Decisor', o.decisor), linea('Acabado', o.acabado), linea('Verificación', o.verificacion), linea('Contexto', o.contexto)].filter(Boolean).join('\n')
    }
  }
  const dia = new Date().toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', timeZone: 'America/Guayaquil' })
  const ficha = [`FICHA DEPURADA (${dia})`, base, extra].filter(Boolean).join('\n')
  if (hechos < 5 || solo) console.log(`--- ${l.nombre}\n${ficha}\n`)
  hechos++
  if (!aplicar) continue
  if (String(l.notas || '').trim()) await db.from('lead_activities').insert({ lead_id: l.id, type: 'nota', description: `Ficha anterior (respaldo, depurada el ${dia}):\n${String(l.notas).slice(0, 4000)}`, metadata: { origen: 'respaldo_ficha' } })
  await db.from('leads').update({ notas: ficha }).eq('id', l.id)
  await new Promise((r) => setTimeout(r, 400))
}
console.log(`listo: ${hechos} fichas · costo de IA ≈ $${costo.toFixed(3)}`)
