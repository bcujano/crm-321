// LLAVES DE IA PROPIAS DE CADA EMPRESA (Byron, 2026-12-10: «todos los planes usan sus propias API; ninguno consume mis recursos»).
// Una empresa cliente conecta su llave de OpenAI, Anthropic, Google, ElevenLabs, Groq o xAI. Se guarda CIFRADA (AES-256-GCM con
// LLAVES_IA_SECRETO) y nunca se devuelve completa. Regla dura: una empresa cliente NUNCA usa las llaves de la plataforma; si no conectó
// ninguna, la IA le dice qué hacer. Solo 321 (la plataforma) y las instalaciones propias usan las variables de entorno del servidor.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto'
import { getServiceClient } from '@/lib/supabase'

export type ProveedorLlave = 'openai' | 'anthropic' | 'google' | 'elevenlabs' | 'groq' | 'xai'
export type Llaves = Partial<Record<ProveedorLlave, string>>
export const EMPRESA_PLATAFORMA_ID = '00000000-0000-0000-0000-000000000321'

export const PROVEEDORES: { id: ProveedorLlave; nombre: string; para: string; donde: string; prefijo?: string }[] = [
  { id: 'openai', nombre: 'OpenAI', para: 'Gerentes IA, calificación de leads y textos', donde: 'https://platform.openai.com/api-keys', prefijo: 'sk-' },
  { id: 'anthropic', nombre: 'Anthropic (Claude)', para: 'Gerentes IA y el Super Agente (recomendado)', donde: 'https://console.anthropic.com/settings/keys', prefijo: 'sk-ant-' },
  { id: 'google', nombre: 'Google (Gemini)', para: 'Lectura de fotos, voz e imágenes', donde: 'https://aistudio.google.com/apikey', prefijo: 'AIza' },
  { id: 'elevenlabs', nombre: 'ElevenLabs', para: 'Voces y audio', donde: 'https://elevenlabs.io/app/settings/api-keys' },
  { id: 'groq', nombre: 'Groq', para: 'Respuestas rápidas y económicas', donde: 'https://console.groq.com/keys', prefijo: 'gsk_' },
  { id: 'xai', nombre: 'xAI (Grok)', para: 'Respaldo de texto', donde: 'https://console.x.ai', prefijo: 'xai-' },
]

/** Llaves de la plataforma (solo para 321 e instalaciones propias). */
const delEntorno = (): Llaves => ({
  openai: process.env.OPENAI_API_KEY || undefined, anthropic: process.env.ANTHROPIC_API_KEY || undefined,
  google: process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY || undefined, elevenlabs: process.env.ELEVENLABS_API_KEY || undefined,
  groq: process.env.GROQ_API_KEY || undefined, xai: process.env.XAI_API_KEY || undefined,
})

export class SinLlaveIA extends Error {
  constructor(msg = 'Conecta tu llave de IA en Configuración → Mis llaves de IA para usar esta función.') { super(msg); this.name = 'SinLlaveIA' }
}

function clave(): Buffer {
  const s = process.env.LLAVES_IA_SECRETO
  if (!s || s.length < 24) throw new Error('Falta LLAVES_IA_SECRETO en el servidor (mínimo 24 caracteres): sin él no se pueden guardar llaves.')
  return createHash('sha256').update(s).digest()
}
export function cifrar(texto: string): string {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', clave(), iv)
  const enc = Buffer.concat([c.update(texto, 'utf8'), c.final()])
  return [iv, c.getAuthTag(), enc].map((b) => b.toString('base64')).join('.')
}
export function descifrar(valor: string): string {
  const [iv, tag, enc] = valor.split('.').map((x) => Buffer.from(x, 'base64'))
  const d = createDecipheriv('aes-256-gcm', clave(), iv)
  d.setAuthTag(tag)
  return Buffer.concat([d.update(enc), d.final()]).toString('utf8')
}

const cache = new Map<string, { llaves: Llaves; hasta: number }>()
export const olvidarLlaves = (empresaId: string) => cache.delete(empresaId)

/**
 * Llaves que puede usar esta empresa. 321 / sin empresa / instalación propia → las del servidor. Cualquier otra empresa → SOLO las suyas
 * (puede devolver un objeto vacío: entonces no hay IA hasta que conecte una).
 */
export async function llavesDe(empresaId: string | null | undefined): Promise<Llaves> {
  if (!empresaId || empresaId === EMPRESA_PLATAFORMA_ID) return delEntorno()
  const g = cache.get(empresaId)
  if (g && g.hasta > Date.now()) return g.llaves
  const llaves: Llaves = {}
  try {
    const { data } = await getServiceClient().from('empresa_llaves_ia').select('proveedor,llave_cifrada').eq('empresa_id', empresaId)
    for (const f of data || []) { try { llaves[f.proveedor as ProveedorLlave] = descifrar(f.llave_cifrada as string) } catch { /* llave ilegible: se ignora */ } }
  } catch { /* sin tabla o sin secreto: no hay llaves propias, y nunca se cae a las del servidor */ }
  cache.set(empresaId, { llaves, hasta: Date.now() + 60_000 })
  return llaves
}

export const esPlataforma = (empresaId: string | null | undefined) => !empresaId || empresaId === EMPRESA_PLATAFORMA_ID
export const hayAlguna = (l: Llaves) => Object.values(l).some(Boolean)

export async function listarLlaves(empresaId: string) {
  const { data } = await getServiceClient().from('empresa_llaves_ia').select('proveedor,ultimos4,updated_at').eq('empresa_id', empresaId)
  return (data || []).map((f) => ({ proveedor: f.proveedor as ProveedorLlave, ultimos4: f.ultimos4 as string, actualizada: f.updated_at as string }))
}

/** Revisa la forma de la llave (sin gastar nada) y la guarda cifrada. */
export async function guardarLlave(empresaId: string, proveedor: ProveedorLlave, llave: string) {
  const p = PROVEEDORES.find((x) => x.id === proveedor)
  const l = llave.trim()
  if (!p) throw new Error('Proveedor no válido.')
  if (l.length < 16 || /\s/.test(l)) throw new Error('Esa llave no parece válida. Cópiala completa, sin espacios.')
  if (p.prefijo && !l.startsWith(p.prefijo)) throw new Error(`La llave de ${p.nombre} empieza con «${p.prefijo}». Revisa que sea la correcta.`)
  const { error } = await getServiceClient().from('empresa_llaves_ia').upsert(
    { empresa_id: empresaId, proveedor, llave_cifrada: cifrar(l), ultimos4: l.slice(-4), updated_at: new Date().toISOString() }, { onConflict: 'empresa_id,proveedor' })
  if (error) throw new Error('No se pudo guardar la llave.')
  olvidarLlaves(empresaId)
}

export async function borrarLlave(empresaId: string, proveedor: ProveedorLlave) {
  await getServiceClient().from('empresa_llaves_ia').delete().eq('empresa_id', empresaId).eq('proveedor', proveedor)
  olvidarLlaves(empresaId)
}
