// Certificado del Registro de la Propiedad (o de la Superintendencia de Compañías) de un predio marcado: se guarda el PDF y la IA LEE el documento para sacar
// dueño inscrito, gravámenes y fecha. Regla C: solo lo que está escrito en el documento; lo que no aparece queda vacío. El resultado va como nota del predio,
// rotulado «leído del documento por IA», con el enlace al PDF para verificarlo.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 90
const MAX = 8 * 1024 * 1024
const TIPOS = ['Registro de la Propiedad · gravámenes', 'Registro de la Propiedad · bienes raíces', 'Registro de la Propiedad · historial de dominio', 'Superintendencia de Compañías']

const PROMPT = `Lees un certificado oficial ecuatoriano (Registro de la Propiedad o Superintendencia de Compañías). Devuelve SOLO un JSON con estas claves, copiando únicamente lo que está escrito en el documento; si algo no aparece, usa null o []. No inventes ni supongas nada.
{"tipo_documento": string|null, "fecha_certificado": string|null, "propietarios": [string], "predio_o_inmueble": string|null, "gravamenes": [{"tipo": string, "detalle": string, "a_favor_de": string|null, "fecha": string|null}], "prohibiciones_o_embargos": [string], "resumen": string}
"resumen": dos frases en español sencillo con lo más importante (¿hay gravámenes?, ¿quién figura como dueño?).`

export async function POST(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'Falta la clave de IA en el servidor.' }, { status: 500 })
  const fd = await request.formData().catch(() => null)
  const id = String(fd?.get('id') || ''), tipo = String(fd?.get('tipo') || ''), file = fd?.get('archivo')
  if (!fd || !id || !TIPOS.includes(tipo) || !(file instanceof File) || !file.size) return NextResponse.json({ error: 'Falta el predio, el tipo o el PDF.' }, { status: 400 })
  if (file.size > MAX) return NextResponse.json({ error: 'El PDF pasa de 8 MB.' }, { status: 400 })
  if (!/pdf/i.test(file.type) && !/\.pdf$/i.test(file.name)) return NextResponse.json({ error: 'Sube el certificado en PDF.' }, { status: 400 })
  const db = await clienteDe(a)
  const { data: p } = await db.from('predios_marcados').select('id,clave_catastral,notas').eq('id', id).maybeSingle()
  if (!p) return NextResponse.json({ error: 'Predio no encontrado.' }, { status: 404 })

  const buf = Buffer.from(await file.arrayBuffer())
  const ruta = `predios/${p.clave_catastral}/${Date.now()}.pdf`
  const { error: eSub } = await db.storage.from('academy-medios').upload(ruta, buf, { contentType: 'application/pdf', upsert: true })
  if (eSub) return NextResponse.json({ error: eSub.message }, { status: 400 })
  const url = db.storage.from('academy-medios').getPublicUrl(ruta).data.publicUrl

  let datos: Record<string, any> | null = null, costo = 0
  try {
    const r = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-4.1-mini', input: [{ role: 'user', content: [{ type: 'input_file', filename: 'certificado.pdf', file_data: `data:application/pdf;base64,${buf.toString('base64')}` }, { type: 'input_text', text: PROMPT }] }], text: { format: { type: 'json_object' } }, max_output_tokens: 1500, temperature: 0 }),
      signal: AbortSignal.timeout(80000),
    })
    const j = await r.json()
    if (!r.ok) throw new Error(j.error?.message || `OpenAI respondió ${r.status}`)
    const texto = (j.output || []).flatMap((o: any) => o.content || []).map((c: any) => c.text || '').join('')
    datos = JSON.parse(texto)
    costo = ((j.usage?.input_tokens || 0) * 0.4 + (j.usage?.output_tokens || 0) * 1.6) / 1e6
    const fila = { modulo: 'municipio_certificado', modelo: 'gpt-4.1-mini', tokens_entrada: j.usage?.input_tokens || 0, tokens_salida: j.usage?.output_tokens || 0, costo_usd: Number(costo.toFixed(5)), agent_id: a.agent.id }
    const ins = await db.from('ia_uso').insert({ ...fila, accion: 'certificado' }); if (ins.error) await db.from('ia_uso').insert(fila)
  } catch (e) { datos = null; console.error('[certificado] lectura', e) }

  const lineas = datos ? [
    datos.resumen,
    datos.propietarios?.length ? `Dueño(s) que figuran: ${datos.propietarios.join('; ')}` : null,
    datos.gravamenes?.length ? `Gravámenes: ${datos.gravamenes.map((g: any) => `${g.tipo}${g.a_favor_de ? ` a favor de ${g.a_favor_de}` : ''}${g.fecha ? ` (${g.fecha})` : ''}`).join('; ')}` : 'Gravámenes: ninguno que conste en el documento',
    datos.prohibiciones_o_embargos?.length ? `Prohibiciones o embargos: ${datos.prohibiciones_o_embargos.join('; ')}` : null,
    datos.fecha_certificado ? `Fecha del certificado: ${datos.fecha_certificado}` : null,
  ].filter(Boolean).join('\n') : 'No se pudo leer el PDF automáticamente; ábrelo para revisarlo.'
  const texto = `[${tipo}] ${lineas}\n(Leído del documento por IA, verifícalo · PDF: ${url})`.slice(0, 1500)
  const notas = [{ fecha: new Date().toISOString(), autor: a.agent.nombre, texto }, ...((p.notas as unknown[]) || [])].slice(0, 100)
  await db.from('predios_marcados').update({ notas, updated_at: new Date().toISOString() }).eq('id', id)
  return NextResponse.json({ ok: true, leido: !!datos, notas, url, costo_usd: Number(costo.toFixed(4)) })
}
