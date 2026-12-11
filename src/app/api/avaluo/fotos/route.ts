// Fotos del inmueble → prellenado de los métodos del avalúo.
// La visión observa y describe; NO pone precios. Los valores económicos siguen saliendo de la base
// CAMICON, de los comparables citados o de lo que escriba el técnico responsable.
//
// Visión: Gemini 3.1 Flash Lite (~$0,002 por lote de fotos). Respaldo: gpt-4.1-mini.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { esPlataforma, llavesDe } from '@/lib/ia-llaves'
import { clienteDe } from '@/lib/cliente-empresa'
import { chatIA } from '@/lib/ia-chat'

export const maxDuration = 300
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models'
const MODELO_VISION = process.env.GEMINI_MODELO_VISION || 'gemini-3.1-flash-lite'

const INSTRUCCION = `Eres el inspector técnico de un avalúo inmobiliario en Quito, Ecuador.
Observas las fotos del inmueble y llenas la ficha de inspección. NO tasas, NO pones precios, NO inventas superficies.

Devuelve SOLO JSON con esta forma:
{
  "estado_conservacion": 1|1.5|2|2.5|3|3.5|4|4.5|5,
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

Escala de conservación (Heidecke, 9 estados; usa solo estos valores): 1 nuevo o como nuevo · 1.5 muy bueno · 2 bueno · 2.5 intermedio ·
3 regular, requiere reparaciones simples · 3.5 deficiente · 4 malo, requiere reparaciones importantes · 4.5 muy malo · 5 sin valor, para demolición.
Si las fotos no alcanzan para juzgar el estado, pon null (no lo supongas).
"avance_obra_pct" SOLO si es una construcción en proceso; si está terminada, null.
"mantenimiento_pct" es qué tan bien mantenido se ve (100 = impecable, 60 = descuidado); null si no se puede juzgar.
Si algo no se ve en las fotos, ponlo en "no_visible" y deja el campo en null. Español de Ecuador.`

type Foto = { base64: string; mime?: string }

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  // Una empresa cliente lee las fotos con SU llave de Google; la de la plataforma es solo de 321.
  const llaveGoogle = (await llavesDe(auth.agent.empresa_id)).google
  if (!llaveGoogle && !esPlataforma(auth.agent.empresa_id)) return NextResponse.json({ error: 'Conecta tu llave de Google en Configuración → Mis llaves de IA para leer fotos.' }, { status: 400 })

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
    const r = await fetch(`${GEMINI}/${MODELO_VISION}:generateContent?key=${llaveGoogle}`, {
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
    // Respaldo con la puerta única (Claude y, si falla, OpenAI): la inspección no se cae porque Gemini quede sin cuota.
    try {
      const r = await chatIA({ empresaId: auth.agent.empresa_id,
        modulo: 'avaluo_fotos', nivel: 'rapido', json: true, temperature: 0.1, openaiModelo: 'gpt-4.1-mini', timeoutMs: 110000, maxTokens: 2000,
        mensajes: [{ role: 'user', content: `${INSTRUCCION}\n\n${contexto}` }],
        imagenes: fotos.map((f) => `data:${f.mime || 'image/jpeg'};base64,${f.base64}`),
        extra: { agent_id: auth.agent.id },
      })
      modelo = r.modelo
      ficha = JSON.parse(r.texto)
    } catch (e2) {
      console.error('[avaluo/fotos] visión falló:', (e as Error).message, '· respaldo:', (e2 as Error).message)
      return NextResponse.json({ error: 'No se pudieron leer las fotos. Intenta de nuevo en unos minutos.' }, { status: 502 })
    }
  }

  // Un valor que la IA no dio o dio mal es «sin sugerencia» (null), nunca un valor por defecto: antes un estado ilegible se convertía en «bueno».
  const estado = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].includes(Number(ficha?.estado_conservacion)) ? Number(ficha?.estado_conservacion) : null
  // Number(null) es 0: un «no sé» de la IA no puede volverse «0 años» ni «0 % de mantenimiento».
  const numONull = (v: unknown) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v))
  const edad = numONull(ficha?.edad_aparente_anios) !== null && Number(ficha?.edad_aparente_anios) >= 0 ? Number(ficha?.edad_aparente_anios) : null
  const avanceCrudo = numONull(ficha?.avance_obra_pct), mantCrudo = numONull(ficha?.mantenimiento_pct)
  const avance = avanceCrudo === null ? null : Math.min(100, Math.max(0, avanceCrudo))
  const mantenimiento = mantCrudo === null ? null : Math.min(100, Math.max(0, mantCrudo))

  // Gemini se anota aquí; el respaldo ya lo anotó chatIA.
  if (modelo.startsWith('gemini')) await (await clienteDe(auth)).from('ia_uso').insert({
    modulo: 'avaluo_fotos', modelo, tokens_entrada: 0, tokens_salida: 0,
    costo_usd: 0.002, agent_id: auth.agent.id,
  }).then(() => {}, () => {})

  return NextResponse.json({
    ficha,
    // SUGERENCIAS de la IA: no entran solas al cálculo. La persona las revisa y las aplica una por una (regla C: ningún número lo decide un modelo).
    sugerencias: {
      sujeto: { estado, edad },
      costo: {
        avance_obra_pct: avance,
        mantenimiento_pct: mantenimiento,
        instalaciones_especiales: (ficha?.instalaciones_especiales as string[] | undefined || []).map((c) => ({ concepto: c, valor: 0 })),
        obras_exteriores: (ficha?.obras_exteriores as string[] | undefined || []).map((c) => ({ concepto: c, valor: 0 })),
      },
      descripcion_tecnica: String(ficha?.descripcion_tecnica || ''),
    },
    aviso: 'La visión describe lo que se ve y sugiere el estado, la edad aparente y el mantenimiento: son sugerencias, no datos. Aplícalas solo si las confirmas con tu inspección. No pone precios: completa instalaciones y obras exteriores con tu base CAMICON.',
    modelo,
  })
}
