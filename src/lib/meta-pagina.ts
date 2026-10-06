// Token de la PÁGINA de Facebook. `META_PAGE_ACCESS_TOKEN` en realidad es un token de USUARIO (Byron Cujano) con permisos de la página:
// sirve para Instagram, pero para publicar en la página Facebook exige el token de la página («(#200) publish_actions… deprecated» y
// «(#100) No permission to publish the video» eran ese problema, verificado el 2026-10-05). El token de página se pide a Meta con el de usuario,
// no vence mientras el de usuario siga válido, y se guarda en memoria unos minutos.
let guardado: { token: string; hasta: number } | null = null

export async function tokenDePagina(pageId: string | undefined, tokenUsuario: string): Promise<string> {
  if (!pageId) return tokenUsuario
  if (guardado && guardado.hasta > Date.now()) return guardado.token
  try {
    const r = await fetch(`https://graph.facebook.com/v22.0/${pageId}?fields=access_token&access_token=${tokenUsuario}`, { signal: AbortSignal.timeout(10000) })
    const j = await r.json()
    if (typeof j.access_token === 'string' && j.access_token) {
      guardado = { token: j.access_token, hasta: Date.now() + 10 * 60 * 1000 }
      return j.access_token
    }
  } catch { /* se usa el token recibido */ }
  return tokenUsuario
}
