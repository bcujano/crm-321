// TikTok a través de Zernio (traído de montestechec, 2026-11; Byron eligió esta vía el 2026-11-24). Zernio tiene su app de TikTok
// aprobada (plan gratis: 2 cuentas): cada marca conecta su TikTok en zernio.com y el CRM publica con UNA llave (ZERNIO_API_KEY en
// Vercel). Qué TikTok usa cada marca: el usuario escrito en su ficha de marca (redes.tiktok). Una marca sin TikTok en su ficha no sale.
// API: https://docs.zernio.com (Authorization: Bearer sk_…; base https://zernio.com/api/v1).

const API = 'https://zernio.com/api/v1'
const cabeceras = (k: string) => ({ Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' })

type Cuenta = { _id: string; platform: string; username?: string; displayName?: string; name?: string; handle?: string }
export type CuentaTiktok = { id: string; usuario: string }

export const llaveZernio = () => (process.env.ZERNIO_API_KEY || '').trim()
/** «https://www.tiktok.com/@Usuario?…», «@Usuario» o «usuario» → «usuario» (para comparar). */
export function usuarioTiktok(t: string | null | undefined): string {
  const x = String(t || '').trim()
  const deEnlace = x.match(/tiktok\.com\/@([\w.]+)/i)
  return (deEnlace ? deEnlace[1] : /^https?:/i.test(x) ? '' : x.replace(/^@/, '')).toLowerCase()
}

/** Cuentas de TikTok conectadas en Zernio. */
export async function cuentasTiktok(k = llaveZernio()): Promise<CuentaTiktok[]> {
  if (!k) return []
  const r = await fetch(`${API}/accounts`, { headers: cabeceras(k), signal: AbortSignal.timeout(15_000) })
  if (r.status === 401 || r.status === 403) throw new Error('Zernio rechazó la llave (ZERNIO_API_KEY).')
  const j = (await r.json().catch(() => ({}))) as { accounts?: Cuenta[] }
  return (j.accounts || []).filter((a) => a.platform === 'tiktok')
    .map((a) => ({ id: a._id, usuario: usuarioTiktok(a.username || a.handle || a.displayName || a.name) }))
}

/** La cuenta de Zernio del TikTok de la marca, o null si no está conectada. Pura: se prueba sin red. */
export function elegirCuenta(cuentas: CuentaTiktok[], tiktokDeLaMarca: string | null | undefined): CuentaTiktok | null {
  const u = usuarioTiktok(tiktokDeLaMarca)
  return u ? cuentas.find((c) => c.usuario === u) || null : null
}

/** ¿El reel debe salir también en TikTok? Solo reels con video, con la llave cargada y con TikTok en la ficha de su marca. */
export function vaATiktok(p: { tipo?: string | null; plataformas?: string[] | null; parametros?: { sin_tiktok?: boolean } | null }, tiktokDeLaMarca?: string | null): boolean {
  return p.tipo === 'reel' && !p.parametros?.sin_tiktok && !!llaveZernio() && !!usuarioTiktok(tiktokDeLaMarca)
}

/** Publica un video en el TikTok de la marca, ahora. */
export async function publicarTiktokZernio(a: { url: string; texto: string; tiktok: string }): Promise<{ platform: 'tiktok'; via: 'zernio'; post_id: string | null }> {
  const k = llaveZernio()
  if (!k) throw new Error('Falta la llave de Zernio (ZERNIO_API_KEY).')
  if (!a.url || !/\.(mp4|mov|webm)(\?|$)/i.test(a.url)) throw new Error('TikTok solo acepta videos: esta pieza no tiene un video.')
  const c = elegirCuenta(await cuentasTiktok(k), a.tiktok)
  if (!c) throw new Error(`El TikTok @${usuarioTiktok(a.tiktok)} no está conectado en Zernio.`)
  const r = await fetch(`${API}/posts`, {
    method: 'POST', headers: cabeceras(k), signal: AbortSignal.timeout(55_000),
    body: JSON.stringify({
      content: a.texto.slice(0, 2200),
      mediaItems: [{ type: 'video', url: a.url }],
      platforms: [{ platform: 'tiktok', accountId: c.id }],
      // TikTok exige estas confirmaciones en cada publicación (las da dirección al aprobar la pieza en el CRM).
      tiktokSettings: { privacy_level: 'PUBLIC_TO_EVERYONE', allow_comment: true, allow_duet: true, allow_stitch: true, content_preview_confirmed: true, express_consent_given: true },
      publishNow: true,
    }),
  })
  const j = (await r.json().catch(() => ({}))) as { post?: { _id?: string }; _id?: string; error?: string; message?: string }
  if (!r.ok) throw new Error(`Zernio: ${j.error || j.message || r.status}`)
  return { platform: 'tiktok', via: 'zernio', post_id: j.post?._id || j._id || null }
}
