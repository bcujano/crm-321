// Carga en la ficha de cada marca los encargos del plan estratégico (docs/handoff/plan-estrategico.md, Orden 1 del 2026-11-16).
// Reemplaza solo los encargos con el mismo `orden`; el resto de la ficha no se toca. Uso: npx tsx scripts/plan-encargos.mts [--aplicar]
import fs from 'fs'
import type { EncargoPlan } from '../src/lib/marketing/produccion-continua'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')

// Orden 5 del 2026-11-19: «Mi constructora funciona con este sistema» (palabra SISTEMA), 2 por semana en Byron y 1 en AiUDA. Cifras contadas
// en el CRM el 2026-11-19 (20-oct → 19-nov); valen hasta el 2026-12-03 y luego se vuelven a contar (regla C: ningún número inventado).
const CIFRAS_CRM = 'CIFRAS REALES DEL CRM (contadas el 19-nov-2026, últimos 30 días; usa SOLO estas y di su origen en pantalla, «fuente: el CRM de 321»): ' +
  '48 personas nuevas registradas (sin pruebas; tabla de leads) · 2.928 movimientos registrados en sus fichas (mensajes, notas, cambios) · ' +
  '16 citas agendadas (7 confirmadas, 1 completada, 2 no asistieron, 6 canceladas) · 375 publicaciones salidas en redes (171 reels, 92 carruseles, ' +
  '49 historias, 63 posts). No hay medida del tiempo de respuesta: no lo menciones.'
const SISTEMA = (quien: string) => `«Mi constructora funciona con este sistema»: ${quien} enseña el CRM con el que trabaja 321 por dentro (la ficha de una persona, ` +
  'la agenda, la fábrica de contenido) recreado en pantalla con los datos de abajo, y qué le cambió en el día. Una sola cifra por pieza es mejor que todas. ' +
  `Sin nombres ni datos de personas, sin casos de clientes. Cierra pidiendo la palabra SISTEMA. ${CIFRAS_CRM}`
const ENCARGOS: Record<string, EncargoPlan[]> = {
  '@tresdosuno.inmo': [
    { orden: 'plan-2026-11-16/1.1', desde: '2026-11-16', hasta: '2026-11-27', hora: '20:00', tipo: 'reel', fechas: ['2026-11-19', '2026-11-21', '2026-11-24'],
      texto: 'Cargotectura de lujo: la distribución de una casa o una suite hecha con contenedores habitables, un glamping o un Airbnb en contenedor, contada con una situación cotidiana con algo en juego (como «Suite principal»). Sin precios ni ofertas en el video y nada de Black Friday en la pieza: la oferta va aparte, en el texto y en historias.' },
    { orden: 'plan-2026-11-16/1.3', desde: '2026-11-16', hasta: '2026-12-13', hora: '08:00', tipo: 'carrusel', cada: 2, estilo: 'plantas-animadas-carrusel' },
  ],
  '@aiuda.ia': [
    { orden: 'plan-2026-11-19/5', desde: '2026-11-19', hasta: '2026-12-03', hora: '18:00', tipo: 'reel', fechas: ['2026-11-26', '2026-12-03'], texto: SISTEMA('AiUDA') },
    { orden: 'plan-2026-11-16/1.4', desde: '2026-11-16', hasta: '2026-12-13', hora: '18:00', tipo: 'reel', cada: 2, estilo: 'interfaz-nocturna',
      texto: 'Demostración con cifra medida real: «le pedí a la IA tal cosa: tardó tanto y salió esto». Haz la demostración de verdad y muéstrala en pantalla; la cifra sale de lo que mediste en esta pieza. Si no hay una cifra medida, no pongas ninguna.' },
  ],
  '@soybyroncujano': [
    { orden: 'plan-2026-11-19/5', desde: '2026-11-19', hasta: '2026-12-03', hora: '19:00', tipo: 'reel', fechas: ['2026-11-25', '2026-11-28', '2026-12-02'], texto: SISTEMA('Byron, en primera persona,') },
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
  // El primero que coincide manda (encargoDelPlan): los del archivo van primero, en su orden
  const plan = [...nuevos, ...(c.produccion.plan || []).filter((e: EncargoPlan) => !ordenes.has(e.orden))]
  console.log(m.nombre, '→', plan.length, 'encargos:', plan.map((e: EncargoPlan) => `${e.orden} ${e.hora} ${e.tipo}${e.estilo ? ' ' + e.estilo : ''}`).join(' · '))
  if (aplicar) {
    const { error: e } = await db.from('estudio_biblioteca').update({ contenido: { ...c, produccion: { ...c.produccion, plan } } }).eq('id', m.id)
    if (e) console.log('  error', e.message)
    await new Promise((r) => setTimeout(r, 800))
  }
}
if (!aplicar) console.log('Simulacro: no se escribió nada (usa --aplicar).')
