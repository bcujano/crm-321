// Subida de la imagen o el video de un paso de seguimiento (solo administradores). Subida directa del navegador con dirección firmada.
// Límites de WhatsApp: imagen JPG/PNG hasta 5 MB y video MP4 hasta 16 MB.
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

const BUCKET = 'academy-medios'
const LIMITE: Record<string, number> = { 'image/jpeg': 5, 'image/png': 5, 'video/mp4': 16 }
const seguro = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(-60) || 'archivo'

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  const mime = String(b.mime)
  if (!LIMITE[mime]) return NextResponse.json({ error: 'WhatsApp acepta imágenes JPG o PNG y videos MP4' }, { status: 400 })
  if (Number(b.bytes) > LIMITE[mime] * 1024 * 1024) return NextResponse.json({ error: `Pesa más de ${LIMITE[mime]} MB, el máximo de WhatsApp para ${mime.startsWith('video') ? 'videos' : 'imágenes'}` }, { status: 413 })
  const path = `seguimientos/${Date.now()}-${randomBytes(3).toString('hex')}-${seguro(String(b.nombre || 'archivo'))}`
  const db = await clienteDe(auth)
  const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path)
  if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo preparar la subida' }, { status: 500 })
  return NextResponse.json({ path, token: data.token, bucket: BUCKET, url_publica: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, tipo: mime.startsWith('video') ? 'video' : 'imagen' })
}
