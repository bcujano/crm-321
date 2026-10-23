// Laboratorio de motores de imagen: el mismo encargo a varios proveedores, lado a lado, con tiempo y costo estimado, para quedarse con los mejores.
// Solo administradores (gasta dinero real en las claves de pago). Las claves viven en Vercel; aquí nunca se devuelven.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'

export const maxDuration = 120

type Prov = { id: string; nombre: string; gratis: string; claves: string[]; costo: string; como: string }
const PROVEEDORES: Prov[] = [
  { id: 'openai', nombre: 'OpenAI · gpt-image-1', gratis: 'De pago', claves: ['OPENAI_API_KEY'], costo: '≈ US$ 0,01–0,17 por imagen según calidad', como: 'platform.openai.com/api-keys' },
  { id: 'nano_banana', nombre: 'Google · Nano Banana (gemini-2.5-flash-image)', gratis: 'Cupo gratis en AI Studio (varía)', claves: ['GOOGLE_AI_API_KEY'], costo: '≈ US$ 0,04 por imagen si pasas del cupo gratis', como: 'aistudio.google.com/apikey' },
  { id: 'nano_banana_pro', nombre: 'Google · Nano Banana Pro (gemini-3-pro-image-preview)', gratis: 'De pago', claves: ['GOOGLE_AI_API_KEY'], costo: '≈ US$ 0,13 por imagen 2K', como: 'aistudio.google.com/apikey' },
  { id: 'imagen4', nombre: 'Google · Imagen 4', gratis: 'De pago', claves: ['GOOGLE_AI_API_KEY'], costo: '≈ US$ 0,04 por imagen', como: 'aistudio.google.com/apikey' },
  { id: 'cloudflare', nombre: 'Cloudflare Workers AI · FLUX.1 schnell', gratis: 'Cupo diario gratis', claves: ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'], costo: 'Gratis dentro del cupo diario', como: 'dash.cloudflare.com → Workers AI' },
  { id: 'huggingface', nombre: 'Hugging Face · FLUX.1 schnell', gratis: 'Cupo gratis mensual', claves: ['HF_TOKEN'], costo: 'Gratis dentro del cupo', como: 'huggingface.co/settings/tokens' },
  { id: 'pollinations', nombre: 'Pollinations (sin clave o con clave)', gratis: 'Gratis con límites', claves: [], costo: 'Gratis; la calidad y el cupo cambian', como: 'pollinations.ai' },
]

const configurada = (p: Prov) => p.claves.every((k) => !!process.env[k]) || (p.id === 'nano_banana' || p.id === 'nano_banana_pro' || p.id === 'imagen4' ? !!process.env.GEMINI_API_KEY : false)
const claveGoogle = () => process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY || ''
const dataUrl = (b64: string, mime = 'image/png') => `data:${mime};base64,${b64}`

async function gemini(modelo: string, prompt: string) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
    method: 'POST', headers: { 'x-goog-api-key': claveGoogle(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['IMAGE'] } }), signal: AbortSignal.timeout(100000),
  })
  const j = await r.json()
  if (!r.ok) throw new Error(j.error?.message || `Google ${r.status}`)
  const parte = (j.candidates?.[0]?.content?.parts || []).find((p: { inlineData?: unknown }) => p.inlineData) as { inlineData: { data: string; mimeType: string } } | undefined
  if (!parte) throw new Error('Google no devolvió imagen (¿el pedido fue rechazado por seguridad?)')
  return dataUrl(parte.inlineData.data, parte.inlineData.mimeType)
}

async function ejecutar(id: string, prompt: string): Promise<string> {
  if (id === 'openai') {
    const r = await fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-image-1', prompt, size: '1024x1536', quality: 'medium' }), signal: AbortSignal.timeout(110000) })
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || `OpenAI ${r.status}`)
    return dataUrl(j.data[0].b64_json)
  }
  if (id === 'nano_banana') return gemini('gemini-2.5-flash-image', prompt)
  if (id === 'nano_banana_pro') return gemini('gemini-3-pro-image-preview', prompt)
  if (id === 'imagen4') {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict', { method: 'POST', headers: { 'x-goog-api-key': claveGoogle(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ instances: [{ prompt }], parameters: { sampleCount: 1, aspectRatio: '9:16' } }), signal: AbortSignal.timeout(100000) })
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || `Google ${r.status}`)
    const b64 = j.predictions?.[0]?.bytesBase64Encoded; if (!b64) throw new Error('Imagen 4 no devolvió imagen')
    return dataUrl(b64)
  }
  if (id === 'cloudflare') {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`, { method: 'POST',
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, steps: 6 }), signal: AbortSignal.timeout(100000) })
    const j = await r.json(); if (!r.ok || !j.result?.image) throw new Error(j.errors?.[0]?.message || `Cloudflare ${r.status}`)
    return dataUrl(j.result.image, 'image/jpeg')
  }
  if (id === 'huggingface') {
    const r = await fetch('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell', { method: 'POST', headers: { Authorization: `Bearer ${process.env.HF_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputs: prompt }), signal: AbortSignal.timeout(100000) })
    if (!r.ok) throw new Error((await r.text()).slice(0, 200) || `Hugging Face ${r.status}`)
    return dataUrl(Buffer.from(await r.arrayBuffer()).toString('base64'), r.headers.get('content-type') || 'image/jpeg')
  }
  if (id === 'pollinations') {
    const r = await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=1024&nologo=true`, { headers: process.env.POLLINATIONS_API_KEY ? { Authorization: `Bearer ${process.env.POLLINATIONS_API_KEY}` } : {}, signal: AbortSignal.timeout(100000) })
    if (!r.ok) throw new Error(`Pollinations ${r.status}: ${(await r.text()).slice(0, 120)}`)
    return dataUrl(Buffer.from(await r.arrayBuffer()).toString('base64'), r.headers.get('content-type') || 'image/jpeg')
  }
  throw new Error('Proveedor desconocido')
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  return NextResponse.json({ proveedores: PROVEEDORES.map((p) => ({ id: p.id, nombre: p.nombre, gratis: p.gratis, costo: p.costo, como: p.como, claves: p.claves, configurada: configurada(p) || p.id === 'pollinations' })) })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const { proveedor, prompt } = await request.json().catch(() => ({}))
  const p = PROVEEDORES.find((x) => x.id === proveedor)
  if (!p || typeof prompt !== 'string' || prompt.trim().length < 4) return NextResponse.json({ error: 'Falta el proveedor o el pedido' }, { status: 400 })
  if (!configurada(p) && p.id !== 'pollinations') return NextResponse.json({ ok: false, error: `Falta configurar ${p.claves.join(' y ')} en Vercel` })
  const t = Date.now()
  try {
    const imagen = await ejecutar(p.id, prompt.trim().slice(0, 1500))
    return NextResponse.json({ ok: true, imagen, ms: Date.now() - t, costo: p.costo })
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e instanceof Error ? e.message : String(e)).slice(0, 300), ms: Date.now() - t })
  }
}
