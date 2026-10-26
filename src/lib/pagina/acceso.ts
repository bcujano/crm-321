// Pase del visitante de la página personal: después de registrarse recibe un pase firmado (sin sesión ni contraseña)
// que abre las herramientas de prueba y sus compras. Firma HMAC con un secreto del servidor; vence a los 30 días.
import { createHash, createHmac, timingSafeEqual } from 'crypto'
import { getServiceClient } from '@/lib/supabase'

const DIAS = 30
const secreto = () => {
  const s = process.env.PAGINA_SECRETO || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  // Se deriva para no usar la llave de servicio tal cual como clave de firma.
  return createHash('sha256').update(`pagina-personal:${s}`).digest()
}
const firma = (texto: string) => createHmac('sha256', secreto()).update(texto).digest('base64url')

export function crearPase(visitanteId: string, ahora = Date.now()): string {
  const cuerpo = `${visitanteId}.${Math.floor(ahora / 1000) + DIAS * 86400}`
  return `${cuerpo}.${firma(cuerpo)}`
}

/** Devuelve el id del visitante si el pase es válido y no venció; si no, null. */
export function leerPase(pase: unknown, ahora = Date.now()): string | null {
  const p = String(pase || '')
  const partes = p.split('.')
  if (partes.length !== 3) return null
  const [id, vence, f] = partes
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d+$/.test(vence)) return null
  const esperada = Buffer.from(firma(`${id}.${vence}`))
  const dada = Buffer.from(f)
  if (esperada.length !== dada.length || !timingSafeEqual(esperada, dada)) return null
  if (Number(vence) * 1000 < ahora) return null
  return id
}

export interface VisitantePase { id: string; nombre: string; telefono: string; email: string | null; califica: boolean; pagina_slug: string; lead_id: string | null; whatsapp_verificado_at: string | null }

/** El visitante del pase, leído de la base (así un registro borrado deja de tener acceso). */
export async function visitanteDelPase(pase: unknown): Promise<VisitantePase | null> {
  const id = leerPase(pase)
  if (!id) return null
  const { data } = await getServiceClient().from('pagina_visitantes').select('id,nombre,telefono,email,califica,pagina_slug,lead_id,whatsapp_verificado_at').eq('id', id).maybeSingle()
  return (data as VisitantePase) || null
}
