import type { NextRequest } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { appUrl } from '@/lib/empresa'

// Firma de Twilio (X-Twilio-Signature): HMAC-SHA1 de la URL + parámetros POST ordenados, con el auth token.
// Se aceptan los dominios del CRM porque la firma depende de la URL exacta configurada en Twilio.
export function firmaTwilioValida(request: NextRequest, params: URLSearchParams): boolean {
  const token = process.env.TWILIO_AUTH_TOKEN
  const firma = request.headers.get('x-twilio-signature') || ''
  if (!token || !firma) return false
  const datos = [...params.keys()].sort().map((k) => k + params.get(k)).join('')
  const ruta = new URL(request.url).pathname + new URL(request.url).search
  const urls = new Set([request.url, `${appUrl()}${ruta}`, `https://crm-321.vercel.app${ruta}`])
  return [...urls].some((u) => {
    const esperada = createHmac('sha1', token).update(u + datos).digest('base64')
    return esperada.length === firma.length && timingSafeEqual(Buffer.from(esperada), Buffer.from(firma))
  })
}
