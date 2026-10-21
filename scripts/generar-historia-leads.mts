// Lee la historia real de cada lead (campos, notas y conversación registrada) y deja dos cosas: la frase natural de su proyecto y un resumen de su historia.
// Regla C: solo lo que está escrito; si no hay dato, queda vacío (la plantilla usa «tu proyecto»). Costo: centavos en total. Requiere el SQL 058.
//   npx tsx --env-file=.env.local scripts/generar-historia-leads.mts [--aplicar] [--todos]
import { getServiceClient } from '../src/lib/supabase'
const aplicar = process.argv.includes('--aplicar'), todos = process.argv.includes('--todos')
const db = getServiceClient()
const { error: e0 } = await db.from('leads').select('frase_proyecto').limit(1)
if (e0) { console.log('Falta pegar sql/058_historia_leads.sql en Supabase:', e0.message); process.exit(1) }
const { data: leads } = await db.from('leads').select('*').order('created_at', { ascending: false })
const candidatos = (leads || []).filter((l) => !(l.tags || []).some((t: string) => /^(creator|aiuda)$/i.test(t)) && !l.es_prueba && (todos || !l.historia_at))
console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'}: ${candidatos.length} leads`)
let costo = 0, hechos = 0
const SISTEMA = `Preparas la ficha de un lead de una constructora e inmobiliaria de Quito (321). Con lo que está ESCRITO (campos, notas y mensajes) devuelves SOLO JSON:
{"frase_proyecto": "...", "resumen": "..."}
- frase_proyecto: cómo se nombra SU proyecto dentro de la frase «Hace un tiempo hablamos de ___», en español natural y corto (máx. 55 caracteres), empezando por «tu», «el» o «la» (ej.: «tu cabaña con contenedores», «tu casa en Cumbayá», «tu terreno de 2.000 m²»). Si no hay base clara, devuelve "tu proyecto".
- resumen: 2 a 4 frases en español, en tercera persona, con lo que pidió, dónde, tamaño, presupuesto, si tiene terreno, objeciones o dudas dichas y cómo quedó la última conversación. NO inventes nada: si un dato no está, no lo menciones. Sin cifras que no estén escritas.`
for (const l of candidatos) {
  const { data: msgs } = await db.from('lead_activities').select('type,description,created_at').eq('lead_id', l.id).in('type', ['mensaje', 'nota', 'llamada_ia', 'cita']).order('created_at', { ascending: false }).limit(10)
  const ficha = `CAMPOS: servicio=${l.servicio_detalle || '—'}; tipo=${l.service_type || '—'}; familia=${l.familia || '—'}; ubicación=${l.ubicacion_proyecto || '—'}; metros=${l.metros_cuadrados || '—'}; presupuesto=${l.presupuesto_estimado || '—'}; terreno=${l.tiene_terreno ? 'sí' : 'no consta'}; origen=${l.source}; creado=${String(l.created_at).slice(0, 10)}\nNOTAS: ${String(l.notas || '').slice(0, 900)}\nCONVERSACIÓN (más reciente primero):\n${(msgs || []).map((m) => `- ${String(m.created_at).slice(0, 10)} ${m.type}: ${String(m.description || '').slice(0, 260)}`).join('\n')}`
  if (!aplicar) { hechos++; continue }
  const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4.1-mini', temperature: 0, max_tokens: 300, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: SISTEMA }, { role: 'user', content: ficha }] }) })
  const j: any = await r.json(); if (!r.ok) { console.log('error', l.nombre, j.error?.message); continue }
  let o: any = {}; try { o = JSON.parse(j.choices[0].message.content) } catch { continue }
  costo += ((j.usage?.prompt_tokens || 0) * 0.4 + (j.usage?.completion_tokens || 0) * 1.6) / 1e6
  const frase = String(o.frase_proyecto || '').trim().slice(0, 60), resumen = String(o.resumen || '').trim().slice(0, 700)
  const valida = /^(tu|el|la|un|una)\s/i.test(frase) && frase.length >= 6 && !/[{}\[\]<>]/.test(frase)
  await db.from('leads').update({ frase_proyecto: valida ? frase : null, resumen_historia: resumen || null, historia_at: new Date().toISOString() }).eq('id', l.id)
  hechos++; if (hechos % 25 === 0) console.log(hechos, '…')
  await new Promise((x) => setTimeout(x, 250))
}
if (aplicar) await db.from('ia_uso').insert({ modulo: 'seguimiento_historia', modelo: 'gpt-4.1-mini', tokens_entrada: 0, tokens_salida: 0, costo_usd: Number(costo.toFixed(5)), accion: 'historia_leads' }).then(() => undefined, () => undefined)
console.log(`listo: ${hechos} leads · costo de IA ≈ $${costo.toFixed(3)}`)
