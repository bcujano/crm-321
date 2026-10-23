// Muestra de una voz de Google (Gemini TTS) para elegirla en el panel de reels. Cuesta fracciones de centavo por muestra; solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'

export const maxDuration = 60
const VOCES = ['Kore', 'Leda', 'Aoede', 'Zephyr', 'Sulafat', 'Achernar', 'Callirrhoe', 'Vindemiatrix', 'Puck', 'Charon', 'Fenrir', 'Orus', 'Gacrux', 'Algenib', 'Umbriel', 'Enceladus']

function wav(pcm: Buffer, rate = 24000) {
  const h = Buffer.alloc(44)
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22)
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([h, pcm])
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const { voz } = await request.json().catch(() => ({}))
  if (!VOCES.includes(voz)) return NextResponse.json({ error: 'Voz desconocida' }, { status: 400 })
  const clave = process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY
  if (!clave) return NextResponse.json({ error: 'Falta GOOGLE_AI_API_KEY en el servidor' }, { status: 500 })
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent', {
    method: 'POST', headers: { 'x-goog-api-key': clave, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(50000),
    body: JSON.stringify({ contents: [{ parts: [{ text: `Dilo en español latinoamericano natural, con ritmo ágil de reel: Hola, así suena mi voz en tus reels. ¿Te gusta cómo cuento una historia?` }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voz } } } } }),
  })
  const j = await r.json()
  if (!r.ok) return NextResponse.json({ error: j.error?.message || `Google ${r.status}` }, { status: 502 })
  const b64 = j.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data
  if (!b64) return NextResponse.json({ error: 'Google no devolvió audio' }, { status: 502 })
  return NextResponse.json({ audio: `data:audio/wav;base64,${wav(Buffer.from(b64, 'base64')).toString('base64')}` })
}
