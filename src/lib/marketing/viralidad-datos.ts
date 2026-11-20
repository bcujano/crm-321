// Datos del análisis de viralidad (lib/marketing/viralidad.ts). Cada video por medir es un pedido en estudio_estado con clave «viral:<algo>»
// (sin tabla nueva y sin pisar la ficha de la referencia, que el estudio reescribe entera): el estudio lo baja, lo transcribe y mide los
// criterios (postpro-321 motor/viralidad.py) y deja el resultado en el mismo pedido. El CRM le suma la predicción del modelo al mostrarlo.
import { analizar, type Analisis, type MedicionVideo } from '@/lib/marketing/viralidad'
import { modeloGuardado, piezaModelo } from '@/lib/marketing/modelo-viral-datos'
import type { ModeloViral, PiezaModelo } from '@/lib/marketing/modelo-viral'

type Db = { from: (t: string) => any }

export type EntradaViral =
  | { tipo: 'referencia'; biblioteca_id: string; url?: string; enlace?: string; texto?: string | null; cuenta_autor?: string | null }
  | { tipo: 'enlace'; enlace: string }
  | { tipo: 'pieza'; pieza_id: string; url: string }
export interface PedidoViral {
  estado: 'por_analizar' | 'analizando' | 'listo' | 'error'
  entrada: EntradaViral; cuenta_ig: string; pedido_at: string; pedido_por: string
  resultado?: MedicionVideo; error?: string; hecho_at?: string
}

export const claveViral = (e: EntradaViral) => e.tipo === 'referencia' ? `viral:ref:${e.biblioteca_id}` : e.tipo === 'pieza' ? `viral:pieza:${e.pieza_id}` : `viral:url:${crypto.randomUUID()}`

/** Plataforma de un enlace: solo Instagram, TikTok y YouTube. */
export function plataformaDe(enlace: string): 'instagram' | 'tiktok' | 'youtube' | null {
  try {
    const h = new URL(enlace).hostname.replace(/^(www\.|m\.|vm\.|vt\.)/, '')
    return h === 'instagram.com' ? 'instagram' : h === 'tiktok.com' ? 'tiktok' : h === 'youtube.com' || h === 'youtu.be' ? 'youtube' : null
  } catch { return null }
}

export async function pedirAnalisis(db: Db, entrada: EntradaViral, cuenta_ig: string, quien: string): Promise<string> {
  const clave = claveViral(entrada)
  const valor: PedidoViral = { estado: 'por_analizar', entrada, cuenta_ig, pedido_at: new Date().toISOString(), pedido_por: quien }
  const { error } = await db.from('estudio_estado').upsert({ clave, valor, updated_at: new Date().toISOString() }, { onConflict: 'clave' })
  if (error) throw new Error(error.message)
  return clave
}

/** Lo que el modelo sabe de un video medido, con la cuenta donde se publicaría. */
export function piezaDeMedicion(med: MedicionVideo, cuenta_ig: string): PiezaModelo {
  return { cuenta: cuenta_ig, tipo: med.tipo || 'reel', fecha: new Date().toISOString(), segundos: med.duracion_s ?? null,
    texto: med.texto || med.primera_frase || null, criterios: med.criterios }
}

export async function leerPedido(db: Db, clave: string, modelo?: ModeloViral | null): Promise<{ clave: string; pedido: PedidoViral; analisis: Analisis | null; updated_at: string } | null> {
  const { data } = await db.from('estudio_estado').select('clave,valor,updated_at').eq('clave', clave).maybeSingle()
  if (!data) return null
  const p = data.valor as PedidoViral
  const m = modelo === undefined ? await modeloGuardado(db) : modelo
  const analisis = p.estado === 'listo' && p.resultado ? analizar(m, piezaDeMedicion(p.resultado, p.cuenta_ig), p.resultado) : null
  return { clave, pedido: p, analisis, updated_at: data.updated_at }
}

export async function listarPedidos(db: Db, limite = 30) {
  const { data } = await db.from('estudio_estado').select('clave,valor,updated_at').like('clave', 'viral:%').order('updated_at', { ascending: false }).limit(limite)
  return (data || []) as { clave: string; valor: PedidoViral; updated_at: string }[]
}

interface PiezaCRM { id: string; tipo: string; caption?: string | null; fecha_programada?: string | null; parametros?: Record<string, any> | null; generacion?: Record<string, any> | null }
/** El análisis de una pieza del CRM: sus datos (y, si se midió su video, sus criterios) con el modelo. Un solo camino para ficha y tarjeta. */
export async function analisisDePiezas(db: Db, piezas: PiezaCRM[]): Promise<Record<string, Analisis>> {
  const m = await modeloGuardado(db)
  const claves = piezas.map((p) => `viral:pieza:${p.id}`)
  const { data } = claves.length ? await db.from('estudio_estado').select('clave,valor').in('clave', claves) : { data: [] }
  const med = new Map(((data || []) as { clave: string; valor: PedidoViral }[]).filter((x) => x.valor.estado === 'listo').map((x) => [x.clave.slice(12), x.valor.resultado || {}]))
  return Object.fromEntries(piezas.map((p) => [p.id, analizar(m, piezaModelo(p), med.get(p.id) || (p.parametros?.clip ? { criterios: p.parametros.clip.criterios } : {}))]))
}
