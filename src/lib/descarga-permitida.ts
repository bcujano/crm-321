// ¿Es una dirección del almacenamiento de la empresa? Solo https y solo los servidores configurados (R2 público y Supabase).
export function direccionPermitida(url: string, env: Record<string, string | undefined>): boolean {
  let u: URL
  try { u = new URL(url) } catch { return false }
  if (u.protocol !== 'https:' || u.username || u.password) return false
  const hosts = [env.R2_PUBLIC_URL, env.NEXT_PUBLIC_R2_PUBLIC_URL, env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_URL]
    .map((x) => { try { return x ? new URL(x).hostname.toLowerCase() : '' } catch { return '' } }).filter(Boolean)
  return hosts.includes(u.hostname.toLowerCase())
}
