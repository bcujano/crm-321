// Cuentas de Instagram a las que el CRM puede publicar: las vinculadas a las páginas de Facebook a las que llega el token de Meta del CRM.
// Se piden a Meta en vivo (no se guardan): si vinculas o desvinculas una cuenta en Meta, cambia sola. Un solo lugar: la lista de la pantalla
// y el control al guardar una ficha de marca (Marketing → Biblioteca → Marca).
export interface CuentaInstagram { ig_id: string; usuario: string; nombre: string; seguidores: number | null; foto: string | null; pagina_id: string; pagina_nombre: string; es_la_de_siempre: boolean }

export async function cuentasInstagram(): Promise<CuentaInstagram[]> {
  const token = process.env.META_PAGE_ACCESS_TOKEN
  if (!token) throw new Error('Falta el token de Meta en el servidor (META_PAGE_ACCESS_TOKEN)')
  const r = await fetch(`https://graph.facebook.com/v22.0/me/accounts?fields=name,id,instagram_business_account{id,username,name,followers_count,profile_picture_url}&limit=50&access_token=${token}`, { signal: AbortSignal.timeout(20000) })
  const j = await r.json()
  if (j.error) throw new Error(`Meta: ${j.error.message}`)
  type Pagina = { id: string; name: string; instagram_business_account?: { id: string; username?: string; name?: string; followers_count?: number; profile_picture_url?: string } }
  return ((j.data || []) as Pagina[]).filter((p) => p.instagram_business_account).map((p) => ({
    ig_id: p.instagram_business_account!.id, usuario: p.instagram_business_account!.username || '', nombre: p.instagram_business_account!.name || p.name,
    seguidores: p.instagram_business_account!.followers_count ?? null, foto: p.instagram_business_account!.profile_picture_url || null,
    pagina_id: p.id, pagina_nombre: p.name, es_la_de_siempre: p.instagram_business_account!.id === process.env.META_INSTAGRAM_USER_ID,
  })).sort((a, b) => (b.seguidores || 0) - (a.seguidores || 0))
}
