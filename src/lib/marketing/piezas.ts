// Marca de la empresa editable y piezas guardadas del generador vectorial (producto replicable: nada de esto vive escrito en el código).
// Sin tablas nuevas: la marca va en `academy_config` (clave `marca_empresa`) y las piezas en el almacenamiento público, con un índice en JSON.
import { getServiceClient } from '@/lib/supabase'
import { aPng, componer, type PedidoVectorial } from '@/lib/vectorial'
import type { MarcaVec } from '@/lib/vectorial/tipos'

const HEX = /^#[0-9a-f]{6}$/i
const BUCKET = 'academy-medios'
const INDICE = 'marketing/piezas/indice.json'

/** Marca por defecto cuando la empresa todavía no guardó la suya (el nombre puede venir de una variable de entorno). */
export const marcaPorDefecto = (): MarcaVec => ({ nombre: process.env.MARCA_NOMBRE || 'Mi empresa', fondo: '#1a1a2e', texto: '#ffffff', acento: '#e94560', tipografia: 'inter' })

export async function getMarcaEmpresa(): Promise<MarcaVec> {
  try {
    const { data } = await getServiceClient().from('academy_config').select('valor').eq('clave', 'marca_empresa').maybeSingle()
    const v = (data?.valor || {}) as Partial<MarcaVec>
    const base = marcaPorDefecto()
    return {
      nombre: typeof v.nombre === 'string' && v.nombre.trim() ? v.nombre.trim().slice(0, 60) : base.nombre,
      fondo: HEX.test(v.fondo || '') ? v.fondo! : base.fondo, texto: HEX.test(v.texto || '') ? v.texto! : base.texto, acento: HEX.test(v.acento || '') ? v.acento! : base.acento,
      tipografia: v.tipografia && ['inter', 'fraunces', 'grotesk'].includes(v.tipografia) ? v.tipografia : base.tipografia,
      logo_url: typeof v.logo_url === 'string' && /^https:\/\//.test(v.logo_url) ? v.logo_url : undefined,
      logo_oscuro_url: typeof v.logo_oscuro_url === 'string' && /^https:\/\//.test(v.logo_oscuro_url) ? v.logo_oscuro_url : undefined,
    }
  } catch { return marcaPorDefecto() }
}

export async function guardarMarcaEmpresa(m: Partial<MarcaVec>): Promise<MarcaVec> {
  for (const c of ['fondo', 'texto', 'acento'] as const) if (!HEX.test(m[c] || '')) throw new Error(`El color «${c}» debe ser #rrggbb`)
  if (!m.nombre?.trim()) throw new Error('Falta el nombre de la empresa')
  const limpia: MarcaVec = {
    nombre: m.nombre.trim().slice(0, 60), fondo: m.fondo!, texto: m.texto!, acento: m.acento!,
    tipografia: m.tipografia && ['inter', 'fraunces', 'grotesk'].includes(m.tipografia) ? m.tipografia : 'inter',
    logo_url: m.logo_url && /^https:\/\//.test(m.logo_url) ? m.logo_url.slice(0, 500) : undefined,
    logo_oscuro_url: m.logo_oscuro_url && /^https:\/\//.test(m.logo_oscuro_url) ? m.logo_oscuro_url.slice(0, 500) : undefined,
  }
  const { error } = await getServiceClient().from('academy_config').upsert({ clave: 'marca_empresa', valor: limpia, updated_at: new Date().toISOString() }, { onConflict: 'clave' })
  if (error) throw new Error(error.message)
  return limpia
}

export interface PiezaGuardada { id: string; nombre: string; plantilla: string; formato: string; estilo: string; png: string; svg: string; creada: string; grupo?: string; orden?: number }

async function leerIndice(): Promise<PiezaGuardada[]> {
  const { data } = await getServiceClient().storage.from(BUCKET).download(INDICE)
  if (!data) return []
  try { const j = JSON.parse(await data.text()); return Array.isArray(j) ? j : [] } catch { return [] }
}
export const listarPiezas = async () => (await leerIndice()).slice(0, 60)

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'pieza'

/** Dibuja la pieza (o las láminas de un carrusel), guarda PNG + SVG y las anota en el índice (las 200 más recientes). */
export async function guardarPiezas(pedidos: PedidoVectorial[], nombre: string, grupo?: string): Promise<PiezaGuardada[]> {
  const db = getServiceClient()
  const sello = Date.now().toString(36)
  const nuevas: PiezaGuardada[] = []
  for (const [i, p] of pedidos.entries()) {
    const r = await componer(p)
    const base = `marketing/piezas/${sello}-${slug(nombre)}-${p.plantilla}-${p.formato}${pedidos.length > 1 ? `-${i + 1}` : ''}`
    const png = await db.storage.from(BUCKET).upload(`${base}.png`, aPng(r.svg), { contentType: 'image/png', upsert: true })
    const svg = await db.storage.from(BUCKET).upload(`${base}.svg`, Buffer.from(r.svg, 'utf8'), { contentType: 'image/svg+xml', upsert: true })
    if (png.error || svg.error) throw new Error(`No se pudo guardar la pieza: ${(png.error || svg.error)!.message}`)
    nuevas.push({
      id: `${sello}-${i + 1}`, nombre: nombre.slice(0, 80), plantilla: p.plantilla, formato: p.formato, estilo: p.estilo || 'marca', creada: new Date().toISOString(),
      png: db.storage.from(BUCKET).getPublicUrl(`${base}.png`).data.publicUrl, svg: db.storage.from(BUCKET).getPublicUrl(`${base}.svg`).data.publicUrl,
      ...(grupo ? { grupo, orden: i + 1 } : {}),
    })
  }
  const indice = [...nuevas, ...(await leerIndice())].slice(0, 200)
  const up = await db.storage.from(BUCKET).upload(INDICE, Buffer.from(JSON.stringify(indice), 'utf8'), { contentType: 'application/json', upsert: true })
  if (up.error) throw new Error(`Las piezas se guardaron, pero no el índice: ${up.error.message}`)
  return nuevas
}
