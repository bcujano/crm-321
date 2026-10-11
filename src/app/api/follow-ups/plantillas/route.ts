// Plantillas de WhatsApp de ventas (321 INMO): estado en Meta, dónde se usa cada una y alta/baja desde el CRM. La lectura no cuesta nada.
// Crear una plantilla la envía a revisión de Meta (responde en minutos u horas). Todas llevan el prefijo crm321_ para distinguirlas de las demás de la cuenta.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { plantillasInmo, usoDePlantillas } from '@/lib/inmo-whatsapp'
import { PIE_PLANTILLAS, PLANTILLAS_INMO } from '@/lib/inmo-plantillas-copy'
import { traza } from '@/lib/trazabilidad'

const credenciales = () => ({ waba: process.env.INMO_WA_WABA_ID, token: process.env.INMO_WA_TOKEN || process.env.META_PAGE_ACCESS_TOKEN })
const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const [r, uso] = await Promise.all([plantillasInmo(), usoDePlantillas()])
  const copy = Object.fromEntries(PLANTILLAS_INMO.map((p) => [p.nombre, { principio: p.principio, objetivo: p.objetivo, etapa: p.etapa, dia: p.dia }]))
  return NextResponse.json({ ...r, uso, copy, editable: auth.isAdmin })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const { waba, token } = credenciales()
  if (!waba || !token) return NextResponse.json({ error: 'Falta conectar la cuenta de WhatsApp de ventas.' }, { status: 400 })
  const b = await request.json().catch(() => ({}))
  let nombre = t(b.nombre, 80).toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '')
  if (!nombre.startsWith('crm321_')) nombre = `crm321_${nombre}`
  const categoria = b.categoria === 'UTILITY' ? 'UTILITY' : 'MARKETING'
  const encabezado = t(b.encabezado, 60), cuerpo = t(b.cuerpo, 1024)
  const botones = (Array.isArray(b.botones) ? b.botones : []).map((x: unknown) => t(x, 25)).filter(Boolean).slice(0, 3)
  const vars = [...new Set([...cuerpo.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1])))].sort((a, c) => a - c)
  const ejemplo = (Array.isArray(b.ejemplo) ? b.ejemplo : []).map((x: unknown) => t(x, 60))
  // Reglas de Meta, comprobadas antes de enviar (si no, Meta rechaza y no explica bien por qué)
  const errores: string[] = []
  if (nombre.length < 12) errores.push('Ponle un nombre más descriptivo.')
  if (cuerpo.length < 20) errores.push('El mensaje es muy corto.')
  if (/^\{\{|\}\}\s*$/.test(cuerpo)) errores.push('El mensaje no puede empezar ni terminar con una variable ({{1}}).')
  if (vars.some((v, i) => v !== i + 1)) errores.push('Las variables deben ser {{1}}, {{2}}… en orden y sin saltos.')
  if (vars.length && ejemplo.filter(Boolean).length < vars.length) errores.push(`Falta un ejemplo para cada variable (${vars.length}): Meta lo exige para aprobar.`)
  if (errores.length) return NextResponse.json({ error: errores.join(' ') }, { status: 400 })
  const components: unknown[] = []
  if (encabezado) components.push({ type: 'HEADER', format: 'TEXT', text: encabezado })
  components.push({ type: 'BODY', text: cuerpo, ...(vars.length ? { example: { body_text: [ejemplo.slice(0, vars.length)] } } : {}) })
  components.push({ type: 'FOOTER', text: t(b.pie, 60) || PIE_PLANTILLAS })
  if (botones.length) components.push({ type: 'BUTTONS', buttons: botones.map((text: string) => ({ type: 'QUICK_REPLY', text })) })
  const r = await fetch(`https://graph.facebook.com/v22.0/${waba}/message_templates?access_token=${token}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nombre, language: 'es', category: categoria, allow_category_change: true, components }), signal: AbortSignal.timeout(20000) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) return NextResponse.json({ error: j.error?.error_user_msg || j.error?.message || `Meta respondió ${r.status}` }, { status: 400 })
  await traza('plantilla', nombre, 'plantilla_enviada_a_meta', { categoria, estado: j.status, id: j.id }, auth.agent.nombre)
  return NextResponse.json({ ok: true, nombre, estado: j.status || 'PENDING', categoria: j.category || categoria })
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const { waba, token } = credenciales()
  if (!waba || !token) return NextResponse.json({ error: 'Falta conectar la cuenta de WhatsApp de ventas.' }, { status: 400 })
  const nombre = new URL(request.url).searchParams.get('nombre') || ''
  if (!nombre.startsWith('crm321_')) return NextResponse.json({ error: 'Solo se pueden borrar desde aquí las plantillas crm321_.' }, { status: 400 })
  const uso = await usoDePlantillas()
  if ((uso[nombre] || []).length) return NextResponse.json({ error: `Está en uso en: ${uso[nombre].join(', ')}. Quítala de esos pasos primero.` }, { status: 400 })
  const r = await fetch(`https://graph.facebook.com/v22.0/${waba}/message_templates?name=${encodeURIComponent(nombre)}&access_token=${token}`, { method: 'DELETE', signal: AbortSignal.timeout(20000) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) return NextResponse.json({ error: j.error?.error_user_msg || j.error?.message || `Meta respondió ${r.status}` }, { status: 400 })
  await traza('plantilla', nombre, 'plantilla_borrada', {}, auth.agent.nombre)
  return NextResponse.json({ ok: true })
}
