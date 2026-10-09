// Subida de logos y fotos de marca (logo de la academia, logo y autor de un ebook). SOLO el superadmin: los demás usuarios no pueden poner
// logos propios; el sistema usa el que el superadmin asigne. La subida es directa del navegador con una dirección firmada.
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'

const BUCKET = 'academy-medios'
const TIPOS = ['image/png', 'image/jpeg', 'image/webp']
const MAX = 5 * 1024 * 1024
const seguro = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(-60) || 'logo'

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (u.role !== 'superadmin') return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  if (!TIPOS.includes(String(b.mime))) return NextResponse.json({ error: 'Usa PNG, JPG o WEBP' }, { status: 400 })
  if (Number(b.bytes) > MAX) return NextResponse.json({ error: 'La imagen pesa más de 5 MB' }, { status: 413 })
  const path = `marca/${Date.now()}-${randomBytes(3).toString('hex')}-${seguro(String(b.nombre || 'logo'))}`
  const db = getServiceClient()
  const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path)
  if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo preparar la subida' }, { status: 500 })
  return NextResponse.json({ path, token: data.token, bucket: BUCKET, url_publica: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl })
}
