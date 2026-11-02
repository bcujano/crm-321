// Radar: descubrir cuentas nuevas por marca (Byron, 2026-11-02: «que me dé los resultados que necesito, no siempre el mismo resultado…
// virales comprobados, no golpes de suerte»). Con la API oficial de Meta no hay «cuentas similares» ni autor en los hashtags (y oEmbed dejó
// de dar el autor en 2025): las cuentas nuevas salen de las @menciones que hacen los referentes de cada marca y de las propuestas (búsqueda
// en la web, anunciantes, a mano). Cada candidata se valida con Business Discovery y se puntúa con cuentas sobre lo que da Meta; lo
// descartado no vuelve a salir, así cada día salen cuentas distintas. Ningún número lo escribe un modelo.
import { FUERTE_MIN, leerCuenta, MULTIPLO_PEGA } from '@/lib/radar'

type Db = { from: (t: string) => any }   // cliente de Supabase (con sesión o de servicio)

export { FUERTE_MIN }
/** Una cuenta con virales «comprobados»: al menos estas piezas fuertes entre sus últimas 25 (lo repite, no fue suerte). */
export const COMPROBADA_MIN = 2
/** Cuántas cuentas se validan por corrida: Meta deja ~200 consultas por hora a toda la app (error #4 al pasarse). */
export const VALIDAR_POR_CORRIDA = 40

export interface Pilar { id: string; nombre: string; palabras: string[]; cruza?: string[] }
export interface Candidato { id: string; usuario: string; marca: string; pilar: string | null; origen: string; veces_visto: number; estado: string; motivo: string | null
  seguidores: number | null; virales: number | null; virales_fuertes: number | null; mejor_interacciones: number | null; mediana: number | null; relevancia: number | null
  puntaje: number | null; ultima_publicacion: string | null; biografia: string | null; validada_at: string | null; created_at: string }

const sinTildes = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const mediana = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const USUARIO = /(?:^|[^\w.@])@([a-z0-9._]{3,30})(?![a-z0-9_])/gi

/** Los pilares de cada marca viven en su ficha (estudio_biblioteca, tipo marca: contenido.radar.pilares). */
export async function pilaresPorMarca(db: Db): Promise<Record<string, Pilar[]>> {
  const { data } = await db.from('estudio_biblioteca').select('nombre,contenido').eq('tipo', 'marca')
  const r: Record<string, Pilar[]> = {}
  for (const m of (data || []) as { nombre: string; contenido?: { radar?: { pilares?: Pilar[] } } }[]) r[m.nombre] = m.contenido?.radar?.pilares || []
  return r
}

/** El pilar que más aparece en un texto (biografía + publicaciones) y cuántas palabras suyas aparecen. */
export function pilarDe(texto: string, pilares: Pilar[]): { pilar: string | null; relevancia: number } {
  const t = ` ${sinTildes(texto)} `
  let mejor: { pilar: string | null; relevancia: number } = { pilar: null, relevancia: 0 }
  for (const p of pilares) {
    const n = p.palabras.reduce((a, w) => a + (t.split(sinTildes(w)).length - 1), 0)
    if (n > mejor.relevancia) mejor = { pilar: p.id, relevancia: n }
  }
  return mejor
}

/** Las @menciones que hacen los referentes de cada marca y que todavía no están en el radar ni entre los candidatos → candidatos nuevos. */
export async function cosecharMenciones(db: Db): Promise<number> {
  const { data: cuentas } = await db.from('radar_cuentas').select('id,usuario,marca,pilar,empresa_id').neq('tipo', 'tema')
  const lista = (cuentas || []) as { id: string; usuario: string; marca: string | null; pilar: string | null; empresa_id?: string }[]
  if (!lista.length) return 0
  const { data: pubs } = await db.from('radar_publicaciones').select('cuenta_id,texto').in('cuenta_id', lista.map((c) => c.id)).not('texto', 'is', null).limit(5000)
  const conocidas = new Set(lista.map((c) => c.usuario))
  const { data: ya } = await db.from('radar_candidatos').select('usuario,marca')
  const vistos = new Set(((ya || []) as { usuario: string; marca: string }[]).map((c) => `${c.marca}|${c.usuario}`))
  const nuevos = new Map<string, { usuario: string; marca: string; pilar: string | null; origen: string; veces_visto: number; empresa_id?: string }>()
  for (const p of (pubs || []) as { cuenta_id: string; texto: string }[]) {
    const c = lista.find((x) => x.id === p.cuenta_id)
    if (!c?.marca) continue
    for (const m of p.texto.matchAll(USUARIO)) {
      const u = m[1].toLowerCase().replace(/\.+$/, '')
      if (u.length < 3 || conocidas.has(u) || vistos.has(`${c.marca}|${u}`)) continue
      const k = `${c.marca}|${u}`, prev = nuevos.get(k)
      if (prev) prev.veces_visto++
      else nuevos.set(k, { usuario: u, marca: c.marca, pilar: c.pilar, origen: `mención de @${c.usuario}`, veces_visto: 1, ...(c.empresa_id ? { empresa_id: c.empresa_id } : {}) })
    }
  }
  if (!nuevos.size) return 0
  const { error } = await db.from('radar_candidatos').upsert([...nuevos.values()], { onConflict: 'usuario,marca', ignoreDuplicates: true })   // una sola escritura (regla H)
  if (error) throw new Error(error.message)
  return nuevos.size
}

/** Propuestas de afuera (búsqueda en la web, anunciantes, a mano): entran a la cola sin repetir lo ya visto. */
export async function proponer(db: Db, filas: { usuario: string; marca: string; pilar?: string | null; origen: string }[], empresa_id?: string): Promise<number> {
  const limpias = filas.map((f) => ({ usuario: f.usuario.trim().replace(/^@/, '').toLowerCase(), marca: f.marca, pilar: f.pilar || null, origen: f.origen.slice(0, 200), ...(empresa_id ? { empresa_id } : {}) }))
    .filter((f) => /^[a-z0-9._]{2,30}$/.test(f.usuario) && f.marca)
  if (!limpias.length) return 0
  const { data: cuentas } = await db.from('radar_cuentas').select('usuario')
  const enRadar = new Set(((cuentas || []) as { usuario: string }[]).map((c) => c.usuario))
  const nuevas = limpias.filter((f) => !enRadar.has(f.usuario))
  if (!nuevas.length) return 0
  const { error } = await db.from('radar_candidatos').upsert(nuevas, { onConflict: 'usuario,marca', ignoreDuplicates: true })
  if (error) throw new Error(error.message)
  return nuevas.length
}

/** Valida con Meta las candidatas en cola (las más mencionadas primero) y les pone puntaje. Se detiene si Meta limita las consultas. */
export async function validarCandidatos(db: Db, max = VALIDAR_POR_CORRIDA): Promise<{ validadas: number; sugeridas: number; limitado: boolean }> {
  const pilares = await pilaresPorMarca(db)
  const { data } = await db.from('radar_candidatos').select('id,usuario,marca,pilar').eq('estado', 'por_validar').order('veces_visto', { ascending: false }).order('created_at').limit(max)
  let validadas = 0, sugeridas = 0, limitado = false
  for (const c of (data || []) as { id: string; usuario: string; marca: string; pilar: string | null }[]) {
    const ahora = new Date().toISOString()
    let cambio: Record<string, unknown>
    try {
      const d = await leerCuenta(c.usuario)
      const inter = d.media.map((m) => (m.likes ?? 0) + (m.comentarios ?? 0))
      const normal = mediana(inter)
      const virales = inter.filter((x) => normal > 0 && x >= MULTIPLO_PEGA * normal).length
      const fuertes = inter.filter((x) => normal > 0 && x >= MULTIPLO_PEGA * normal && x >= FUERTE_MIN).length
      const mejor = Math.max(0, ...inter)
      const ultima = d.media.map((m) => m.fecha).filter(Boolean).sort().pop() || null
      const { pilar, relevancia } = pilarDe(`${d.bio || ''} ${d.media.map((m) => m.texto || '').join(' ')}`, pilares[c.marca] || [])
      const activa = !!ultima && Date.now() - new Date(ultima).getTime() < 60 * 86400e3
      // Puntaje: virales comprobados pesan más que todo; luego cuánto pega lo mejor (en escala de 10) y qué tanto habla de la marca
      const puntaje = fuertes * 10 + virales * 2 + Math.log10(mejor + 1) * 3 + Math.min(relevancia, 15)
      const motivo = !relevancia ? 'No habla de los temas de la marca (ninguna palabra de sus pilares en su biografía ni en sus textos).'
        : !activa ? 'No publica hace más de 60 días.'
        : fuertes < 1 ? `Sin virales comprobados: ${virales} de ${inter.length} pasan ${MULTIPLO_PEGA}× lo normal, ninguno con ${FUERTE_MIN.toLocaleString('es-EC')} interacciones o más.`
        : `${fuertes} virales comprobados de ${inter.length}: más de ${MULTIPLO_PEGA}× lo normal de su cuenta y ${FUERTE_MIN.toLocaleString('es-EC')} interacciones o más${fuertes >= COMPROBADA_MIN ? ' (lo repite, no es suerte)' : ''}.`
      const sirve = relevancia > 0 && activa && fuertes >= 1
      if (sirve) sugeridas++
      cambio = { estado: sirve ? 'sugerida' : 'no_sirve', motivo, seguidores: d.seguidores, virales, virales_fuertes: fuertes, mejor_interacciones: mejor, mediana: Math.round(normal),
        relevancia, puntaje: Math.round(puntaje * 10) / 10, ultima_publicacion: ultima, biografia: (d.bio || '').slice(0, 400) || null, pilar: pilar || c.pilar, validada_at: ahora }
    } catch (e) {
      const m = (e as Error).message
      if (/limit|#4|613/i.test(m)) { limitado = true; break }
      cambio = { estado: 'no_legible', motivo: m.slice(0, 200), validada_at: ahora }
    }
    await db.from('radar_candidatos').update(cambio).eq('id', c.id)
    validadas++
  }
  return { validadas, sugeridas, limitado }
}

/** Anuncio «ganador»: sigue activo tras muchos días (quien paga no mantiene lo que no vende) o su anunciante tiene varias versiones activas. */
export function nivelAnuncio(a: { inicio: string | null; activo: boolean | null }, variantes: number): { nivel: 'ganador' | 'prometedor' | 'nuevo'; dias: number | null } {
  const dias = a.inicio ? Math.floor((Date.now() - new Date(a.inicio).getTime()) / 86400e3) : null
  if (a.activo && ((dias ?? 0) >= 30 || variantes >= 5)) return { nivel: 'ganador', dias }
  if (a.activo && ((dias ?? 0) >= 14 || variantes >= 3)) return { nivel: 'prometedor', dias }
  return { nivel: 'nuevo', dias }
}
