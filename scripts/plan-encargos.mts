// Carga en la ficha de cada marca los encargos del plan estratégico (docs/handoff/plan-estrategico.md, Orden 1 del 2026-11-16).
// Reemplaza solo los encargos con el mismo `orden`; el resto de la ficha no se toca. Uso: npx tsx scripts/plan-encargos.mts [--aplicar]
import fs from 'fs'
import type { EncargoPlan } from '../src/lib/marketing/produccion-continua'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')

const ENCARGOS: Record<string, EncargoPlan[]> = {
  '@tresdosuno.inmo': [
    { orden: 'plan-2026-11-16/1.1', desde: '2026-11-16', hasta: '2026-11-27', hora: '20:00', tipo: 'reel', fechas: ['2026-11-19', '2026-11-21', '2026-11-24'],
      texto: 'Cargotectura de lujo: la distribución de una casa o una suite hecha con contenedores habitables, un glamping o un Airbnb en contenedor, contada con una situación cotidiana con algo en juego (como «Suite principal»). Sin precios ni ofertas en el video y nada de Black Friday en la pieza: la oferta va aparte, en el texto y en historias.' },
    { orden: 'plan-2026-11-16/1.3', desde: '2026-11-16', hasta: '2026-12-13', hora: '08:00', tipo: 'carrusel', cada: 2, estilo: 'plantas-animadas-carrusel' },
  ],
  '@aiuda.ia': [
    { orden: 'plan-2026-11-16/1.4', desde: '2026-11-16', hasta: '2026-12-13', hora: '18:00', tipo: 'reel', cada: 2, estilo: 'interfaz-nocturna',
      texto: 'Demostración con cifra medida real: «le pedí a la IA tal cosa: tardó tanto y salió esto». Haz la demostración de verdad y muéstrala en pantalla; la cifra sale de lo que mediste en esta pieza. Si no hay una cifra medida, no pongas ninguna.' },
  ],
  '@soybyroncujano': [
    { orden: 'plan-2026-11-16/1.5', desde: '2026-11-16', hasta: '2026-12-13', hora: '19:00', tipo: 'reel', cada: 1,
      texto: 'Una pregunta de negocio que se hace un desarrollador inmobiliario o un dueño de empresa, o una advertencia de dinero, en primera persona y con lo que Byron ya hizo de verdad (solo hechos de «QUÉ HACE LA MARCA»). Si la pieza es de la línea IA: un sistema real que construyó y lo que resolvió.' },
  ],
}

const { data: marcas, error } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
if (error) throw error
for (const m of marcas || []) {
  const c = m.contenido as any, nuevos = ENCARGOS[c.cuenta]
  if (!nuevos || !c.produccion) continue
  const ordenes = new Set(nuevos.map((e) => e.orden))
  const plan = [...(c.produccion.plan || []).filter((e: EncargoPlan) => !ordenes.has(e.orden)), ...nuevos]
  console.log(m.nombre, '→', plan.length, 'encargos:', plan.map((e: EncargoPlan) => `${e.orden} ${e.hora} ${e.tipo}${e.estilo ? ' ' + e.estilo : ''}`).join(' · '))
  if (aplicar) {
    const { error: e } = await db.from('estudio_biblioteca').update({ contenido: { ...c, produccion: { ...c.produccion, plan } } }).eq('id', m.id)
    if (e) console.log('  error', e.message)
    await new Promise((r) => setTimeout(r, 800))
  }
}
if (!aplicar) console.log('Simulacro: no se escribió nada (usa --aplicar).')
