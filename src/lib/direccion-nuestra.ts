// Sin librerías de servidor: lo usan lib/marketing/clipping.ts (que también carga el navegador) y las rutas.
const host = (b?: string) => {
  const v = String(b || '').replace(/[^\x21-\x7E]/g, '').replace(/^["']+|["']+$/g, '')
  try { return v ? new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`).host : '' } catch { return '' }
}

/** Los dominios de NUESTRO almacenamiento: el público de R2, el del S3 de R2 y el Storage de Supabase (más los de R2 gratuitos *.r2.dev). */
export function hostsNuestros(): string[] {
  return [host(process.env.R2_PUBLIC_URL), host(process.env.R2_ENDPOINT), host(process.env.NEXT_PUBLIC_SUPABASE_URL)].filter(Boolean)
}

/** ¿Esta dirección es de nuestro almacenamiento? Solo de ahí baja el estudio un video subido (nunca de una dirección cualquiera). */
export function esDireccionNuestra(u: string): boolean {
  let url: URL
  try { url = new URL(u) } catch { return false }
  if (url.protocol !== 'https:') return false
  return hostsNuestros().includes(url.host) || /\.r2\.dev$/i.test(url.hostname) || /\.r2\.cloudflarestorage\.com$/i.test(url.hostname)
}
