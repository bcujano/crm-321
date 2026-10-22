// Fotos del inmueble → prellenado de los métodos del avalúo.
// La visión observa y describe; NO pone precios. Los valores económicos siguen saliendo de la base
// CAMICON, de los comparables citados o de lo que escriba el técnico responsable.
//
// Visión: Gemini 3.1 Flash Lite (~$0,002 por lote de fotos). Respaldo: gpt-4.1-mini.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 300
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models'
const MODELO_VISION = process.env.GEMINI_MODELO_VISION || 'gemini-3.1-flash-lite'

const INSTRUCCION = `Eres el inspector técnico de un avalúo inmobiliario en Quito, Ecuador.
Observas las fotos del inmueble y llenas la ficha de inspección. NO tasas, NO pones precios, NO inventas superficies.

Devuelve SOLO JSON con esta forma:
{
  "estado_conservacion": 1|2|3|4|5,
  "estado_justificacion": "qué se ve en las fotos que sustenta ese estado",
  "edad_aparente_anios": number|null,
  "calidad_acabados": "lujo"|"alta"|"media"|"economica"|"precaria",
  "acabados": {"pisos":"","paredes":"","cubierta":"","carpinteria":"","banos":"","cocina":""},
  "estructura": "hormigon armado"|"metalica"|"mixta"|"madera"|"bloque portante"|"modular / contenedor habitable"|"no se distingue",
  "avance_obra_pct": number|null,
  "mantenimiento_pct": number|null,
  "patologias": ["humedad en...", "fisuras en..."],
  "instalaciones_especiales": ["piscina", "ascensor", "cisterna", "generador"],
  "obras_exteriores": ["cerramiento", "adoquinado", "jardinería"],
  "descripcion_tecnica": "párrafo sobrio de 4 a 6 líneas describiendo el inmueble tal como se ve",
  "no_visible": ["lo que no se puede evaluar con estas fotos"]
}

Escala de conservación (Ross-Heidecke): 1 nuevo o como nuevo · 2 muy bueno, sin reparaciones · 3 bueno, reparaciones simples ·
4 regular, reparaciones importantes · 5 malo, reparaciones muy importantes.
"avance_obra_pct" SOLO si es una construcción en proceso; si está terminada, null.
"mantenimiento_pct" es qué tan bien mantenido se ve (100 = impecable, 60 = descuidado); null si no se puede juzgar.
Si algo no se ve en las fotos, ponlo en "no_visible" y deja el campo en null. Español de Ecuador.`

type Foto = { base64: string; mime?: string }

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const b = await request.json()
  const fotos: Foto[] = (b.fotos || []).slice(0, 12)
  if (!fotos.length) return NextResponse.json({ error: 'Sube al menos una foto del inmueble.' }, { status: 400 })

  const contexto = [
    b.sujeto?.tipologia && `Tipología declarada: ${b.sujeto.tipologia}.`,
    b.sujeto?.sector && `Sector: ${b.sujeto.sector}.`,
    b.sujeto?.metros_construccion && `Área de construcción declarada: ${b.sujeto.metros_construccion} m².`,
    b.sujeto?.edad && `Edad declarada: ${b.sujeto.edad} años (verifica si las fotos la contradicen).`,
  ].filter(Boolean).join(' ')

  let ficha: Record<string, unknown> | null = null
  let modelo = MODELO_VISION

  try {
    const r = await fetch(`${GEMINI}/${MODELO_VISION}:generateContent?key=${process.env.GOOGLE_AI_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [
          { text: `${INSTRUCCION}\n\n${contexto}` },
          ...fotos.map((f) => ({ inlineData: { mimeType: f.mime || 'image/jpeg', data: f.base64 } })),
        ] }],
        generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(180000),
    })
    const d = await r.json()
    if (!r.ok) throw new Error(d.error?.message || `Gemini ${r.status}`)
    const texto = (d.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text).filter(Boolean).join('')
    ficha = JSON.parse(texto)
  } catch (e) {
    // Respaldo con OpenAI: la inspección no se cae porque Gemini quede sin cuota.
    try {
      modelo = 'gpt-4.1-mini'
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelo, temperature: 0.1, response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: [
            { type: 'text', text: `${INSTRUCCION}\n\n${contexto}` },
            ...fotos.map((f) => ({ type: 'image_url', image_url: { url: `data:${f.mime || 'image/jpeg'};base64,${f.base64}` } })),
          ] }],
        }),
        signal: AbortSignal.timeout(180000),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error?.message || `OpenAI ${r.status}`)
      ficha = JSON.parse(d.choices[0].message.content)
    } catch (e2) {
      return NextResponse.json({ error: `No se pudieron leer las fotos: ${(e as Error).message} · respaldo: ${(e2 as Error).message}` }, { status: 502 })
    }
  }

  const estado = [1, 2, 3, 4, 5].includes(Number(ficha?.estado_conservacion)) ? Number(ficha?.estado_conservacion) : 3
  const edad = Number.isFinite(Number(ficha?.edad_aparente_anios)) ? Number(ficha?.edad_aparente_anios) : null
  const avance = Number.isFinite(Number(ficha?.avance_obra_pct)) ? Math.min(100, Math.max(0, Number(ficha?.avance_obra_pct))) : null
  const mantenimiento = Number.isFinite(Number(ficha?.mantenimiento_pct)) ? Math.min(100, Math.max(0, Number(ficha?.mantenimiento_pct))) : null

  await (await clienteDe(auth)).from('ia_uso').insert({
    modulo: 'avaluo_fotos', modelo, tokens_entrada: 0, tokens_salida: 0,
    costo_usd: modelo.startsWith('gemini') ? 0.002 : 0.01, agent_id: auth.agent.id,
  }).then(() => {}, () => {})

  return NextResponse.json({
    ficha,
    // Lo que el formulario del avalúo puede rellenar solo. Byron lo revisa antes de calcular.
    prellenado: {
      sujeto: { estado, ...(edad !== null ? { edad } : {}) },
      costo: {
        avance_obra_pct: avance,
        mantenimiento_pct: mantenimiento,
        instalaciones_especiales: (ficha?.instalaciones_especiales as string[] | undefined || []).map((c) => ({ concepto: c, valor: 0 })),
        obras_exteriores: (ficha?.obras_exteriores as string[] | undefined || []).map((c) => ({ concepto: c, valor: 0 })),
      },
      descripcion_tecnica: String(ficha?.descripcion_tecnica || ''),
    },
    aviso: 'La visión describe lo que se ve; no pone precios. Revisa el estado y completa los valores de instalaciones y obras exteriores con tu base CAMICON.',
    modelo,
  })
}
