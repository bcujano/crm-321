// Certificado del Registro de la Propiedad (o de la Superintendencia de Compañías) de un predio marcado: se guarda el PDF y la IA LEE el documento para sacar
// dueño inscrito, gravámenes y fecha. Regla C: solo lo que está escrito en el documento; lo que no aparece queda vacío. El resultado va como nota del predio,
// rotulado «leído del documento por IA», con el enlace al PDF para verificarlo.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { chatIA } from '@/lib/ia-chat'
import { hayAlguna, llavesDe } from '@/lib/ia-llaves'

export const maxDuration = 90
const MAX = 8 * 1024 * 1024
const TIPOS = ['Registro de la Propiedad · gravámenes', 'Registro de la Propiedad · bienes raíces', 'Registro de la Propiedad · historial de dominio', 'Superintendencia de Compañías']

const PROMPT = `Lees un certificado oficial ecuatoriano (Registro de la Propiedad o Superintendencia de Compañías). Devuelve SOLO un JSON con estas claves, copiando únicamente lo que está escrito en el documento; si algo no aparece, usa null o []. No inventes ni supongas nada.
{"tipo_documento": string|null, "fecha_certificado": string|null, "propietarios": [string], "predio_o_inmueble": string|null, "gravamenes": [{"tipo": string, "detalle": string, "a_favor_de": string|null, "fecha": string|null}], "prohibiciones_o_embargos": [string], "resumen": string}
"resumen": dos frases en español sencillo con lo más importante (¿hay gravámenes?, ¿quién figura como dueño?).`

export async function POST(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!hayAlguna(await llavesDe(a.agent.empresa_id))) return NextResponse.json({ error: 'Conecta tu API de IA en Configuración → Mis APIs de IA.' }, { status: 400 })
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
    // Claude lee el PDF (OpenAI de respaldo); el costo queda en ia_uso desde chatIA.
    const r = await chatIA({
      empresaId: a.agent.empresa_id,
      modulo: 'municipio_certificado', nivel: 'rapido', json: true, temperature: 0, maxTokens: 1500, timeoutMs: 80000, openaiModelo: 'gpt-4.1-mini',
      mensajes: [{ role: 'user', content: PROMPT }], pdfs: [buf.toString('base64')], extra: { accion: 'certificado', agent_id: a.agent.id },
    })
    datos = JSON.parse(r.texto)
    costo = r.costo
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
