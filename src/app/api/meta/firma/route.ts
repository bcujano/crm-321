// Valida la firma `X-Hub-Signature-256` de un webhook de Meta.
//
// Por qué vive en el CRM y no en n8n: en este n8n los nodos Code no pueden usar `crypto`
// (el módulo está bloqueado y no hay `crypto` global) ni leer variables de entorno
// (`$env` devuelve 0 claves). La única forma de no dejar el App Secret escrito en el
// workflow —que es justo el problema que se está corrigiendo— es guardarlo en Vercel y
// que n8n pregunte aquí. Comprobado el 2026-09-27 con un workflow de sondeo.
//
// Uso desde n8n: el nodo webhook se configura con «Raw Body», un nodo Code manda el
// cuerpo crudo en base64 y esta ruta responde si la firma cuadra. Nunca devuelve la firma
// esperada: solo sí o no, para no convertir el endpoint en un oráculo.
import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'

// Cada app de Meta tiene su propio App Secret. Hoy hay dos webhooks:
//   social → /webhook/meta-social  (app «321 inmo bot redes sociales», página + Instagram)
//   waba   → /webhook/meta-referral (cuenta de WhatsApp Business; su app aún no está identificada)
const SECRETOS: Record<string, string | undefined> = {
  social: process.env.META_APP_SECRET,
  waba: process.env.META_APP_SECRET_WABA,
}

function autorizado(request: NextRequest) {
  const cabecera = request.headers.get('x-webhook-secret')
  return !!cabecera && [process.env.N8N_WEBHOOK_SECRET, process.env.N8N_WEBHOOK_SECRET_NUEVO].includes(cabecera)
}

function firmaCuadra(cuerpo: Buffer, firma: string, secreto: string) {
  const esperada = 'sha256=' + createHmac('sha256', secreto).update(cuerpo).digest('hex')
  const a = Buffer.from(firma)
  const b = Buffer.from(esperada)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export async function POST(request: NextRequest) {
  if (!autorizado(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  let cuerpo: { firma?: string; cuerpo_b64?: string; origen?: string }
  try {
    cuerpo = await request.json()
  } catch {
    return NextResponse.json({ valido: false, motivo: 'cuerpo ilegible' }, { status: 400 })
  }

  const firma = (cuerpo.firma || '').trim()
  if (!firma.startsWith('sha256=')) {
    return NextResponse.json({ valido: false, motivo: 'sin cabecera X-Hub-Signature-256' })
  }
  if (!cuerpo.cuerpo_b64) {
    return NextResponse.json({ valido: false, motivo: 'falta el cuerpo crudo' })
  }

  const crudo = Buffer.from(cuerpo.cuerpo_b64, 'base64')
  if (crudo.length === 0) {
    return NextResponse.json({ valido: false, motivo: 'cuerpo crudo vacío' })
  }

  // Si el llamante dice de qué webhook viene, solo se prueba ese secreto; si no, se prueban todos.
  const candidatos = cuerpo.origen && SECRETOS[cuerpo.origen] !== undefined
    ? [[cuerpo.origen, SECRETOS[cuerpo.origen]] as const]
    : (Object.entries(SECRETOS) as [string, string | undefined][])

  const configurados = candidatos.filter(([, s]) => !!s) as [string, string][]
  if (configurados.length === 0) {
    // Sin secreto no se puede validar. Se dice en la respuesta en vez de aprobar por defecto.
    return NextResponse.json({ valido: false, motivo: 'no hay App Secret configurado en el CRM' })
  }

  for (const [app, secreto] of configurados) {
    if (firmaCuadra(crudo, firma, secreto)) {
      return NextResponse.json({ valido: true, app })
    }
  }

  return NextResponse.json({ valido: false, motivo: 'la firma no corresponde al App Secret' })
}
