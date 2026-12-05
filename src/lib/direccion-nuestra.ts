// Sin librerías de servidor: lo usan lib/marketing/clipping.ts (que también carga el navegador) y las rutas.
/** ¿Esta dirección es de nuestro almacenamiento (R2 propio o Storage de Supabase)? Solo de ahí baja el estudio un video subido. */
export function esDireccionNuestra(u: string): boolean {
  let url: URL
  try { url = new URL(u) } catch { return false }
  if (url.protocol !== 'https:') return false
  const base = [process.env.R2_PUBLIC_URL, process.env.NEXT_PUBLIC_SUPABASE_URL].filter(Boolean).map((b) => { try { return new URL(String(b)) } catch { return null } })
  return base.some((b) => b && b.host === url.host && url.pathname.startsWith(b.pathname.replace(/\/$/, '') + '/'))
}
