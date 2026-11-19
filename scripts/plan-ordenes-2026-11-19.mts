// Órdenes del plan estratégico del 2026-11-19 (docs/handoff/marketing-estrategia-contenido.md): palabra clave fija por destino (orden 1),
// corte de los estilos por debajo de 0,5× (orden 2) y regla anti-repetición (orden 3), en la ficha de cada marca (contenido.produccion).
// Uso: npx tsx scripts/plan-ordenes-2026-11-19.mts [--aplicar]   (sin --aplicar solo muestra lo que cambiaría)
import fs from 'fs'
import type { PalabraDestino, TurnoProduccion } from '../src/lib/marketing/produccion-continua'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')

const REGLAS = [
  'Anti-repetición (YouTube y Meta quitan la monetización a la cuenta entera por contenido repetitivo o en masa):',
  '(a) La pieza tiene situación propia (quién, qué está en juego, qué sale mal) y final propio. Misma situación y mismo final con otras palabras es repetición.',
  '(b) Una situación no vuelve en esta cuenta en 30 días; un mismo final, máximo 2 veces por semana (mira los temas ya hechos).',
  '(c) Nada se sube igual en dos cuentas: si la idea ya salió en otra, cambia el gancho, la voz o la situación.',
].join('\n')

// GUIA (AiUDA) entra cuando la guía «Tu negocio con IA en 7 días» exista como entregable: antes no se promete.
const PALABRAS: Record<string, PalabraDestino[]> = {
  '@tresdosuno.inmo': [
    { palabra: 'CASA', destino: 'construir una casa con contenedores', entregable: 'el ebook «Construye tu casa con contenedores en Ecuador» por WhatsApp' },
    { palabra: 'SUITE', destino: 'suite, glamping o Airbnb de lujo en contenedor', entregable: 'conversación con un asesor por WhatsApp' },
    { palabra: 'TERRENO', destino: 'ya tiene terreno y quiere construir o invertir', entregable: 'conversación con un asesor por WhatsApp' },
  ],
  '@soybyroncujano': [
    { palabra: 'SISTEMA', destino: 'el Sistema de Gestión IA (lo que usa Byron en su empresa)', entregable: 'conversación con un asesor de AiUDA por WhatsApp' },
    { palabra: 'PROYECTO', destino: 'un proyecto inmobiliario con 321', entregable: 'conversación con un asesor por WhatsApp' },
  ],
  '@aiuda.ia': [
    { palabra: 'SISTEMA', destino: 'el Sistema de Gestión IA para su negocio', entregable: 'conversación con un asesor de AiUDA por WhatsApp' },
  ],
}

// Corte por cuenta (alcance ÷ mediana < 0,5× con 3+ piezas) y pruebas que no se repiten (< 0,5× con 1–2 piezas)
const QUITAR: Record<string, string[]> = {
  '@tresdosuno.inmo': ['infografia-papel', 'maqueta-en-corte', 'editorial-interfaces', 'editorial-con-interfaces', 'gemelo-digital'],
  '@aiuda.ia': ['presentador-maestro-jose', 'editorial-interfaces', 'editorial-con-interfaces', 'presentador-elenco-321'],
  '@soybyroncujano': ['editorial-interfaces', 'editorial-con-interfaces'],
}

const { data: marcas, error } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
if (error) throw error
for (const m of marcas || []) {
  const c = m.contenido as any, cuenta = c.cuenta as string
  if (!c.produccion || !PALABRAS[cuenta]) continue
  const quitar = new Set(QUITAR[cuenta] || [])
  const turnos = (c.produccion.turnos as TurnoProduccion[]).map((t) => t.tipo !== 'reel' ? t : {
    ...t, estilos: t.estilos.filter((e) => !quitar.has(e)), ...(t.prueba ? { prueba: t.prueba.filter((e) => !quitar.has(e)) } : {}) })
  for (const [a, b] of (c.produccion.turnos as TurnoProduccion[]).map((t, i) => [t, turnos[i]] as const)) {
    const fuera = [...a.estilos, ...(a.prueba || [])].filter((e) => ![...b.estilos, ...(b.prueba || [])].includes(e))
    console.log(m.nombre, a.hora, a.tipo, fuera.length ? `fuera: ${fuera.join(', ')}` : 'sin cambios', '→ quedan', b.estilos.join(', '), b.prueba?.length ? `| prueba: ${b.prueba.join(', ')}` : '')
  }
  if (turnos.some((t) => !t.estilos.length)) throw new Error(`${m.nombre}: un turno quedaría sin estilos`)
  console.log(m.nombre, 'palabras:', PALABRAS[cuenta].map((x) => x.palabra).join(', '))
  if (aplicar) {
    const { error: e } = await db.from('estudio_biblioteca').update({ contenido: { ...c, produccion: { ...c.produccion, turnos, palabras_clave: PALABRAS[cuenta], reglas_contenido: REGLAS } } }).eq('id', m.id)
    if (e) console.log('  error', e.message)
    await new Promise((r) => setTimeout(r, 800))
  }
}
if (!aplicar) console.log('Simulacro: no se escribió nada (usa --aplicar).')
