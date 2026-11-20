// Fábrica de historias (Byron, 2026-11-20: «sí tenemos fábrica de historias, revisa y ponla en el sistema»). Plan estratégico 2026-11-20 (tarde):
// 1 historia al día en Byron y en AiUDA desde el 22-nov, con KIT. La Fábrica de carruseles la dibuja en 9:16 (una lámina, «Responde KIT»).
// A) Turno «historia» 11:30 con los estilos de carrusel de la cuenta. B) Encargo del kit para ese turno (aprobación manual, como el resto del kit).
// C) Llena la agenda.
// Uso: npx tsx scripts/plan-historias-2026-11-20.mts [--aplicar]
import fs from 'fs'
import type { EncargoPlan, TurnoProduccion } from '../src/lib/marketing/produccion-continua'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { rellenarAgenda } = await import('../src/lib/marketing/produccion-continua')
const aplicar = process.argv.includes('--aplicar')

const HORA = '11:30', DESDE = '2026-11-22', ORDEN = 'plan-2026-11-19/kit'
const HISTORIA = '\nESTA PIEZA ES UNA HISTORIA (9:16, una sola lámina, se ve unos segundos): una idea que engancha, un cuadro real de un reel hecho con el kit (adjuntos) y la llamada «Responde KIT» en grande. Nada de «desliza».'

const { data: marcas, error } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
if (error) throw error
for (const m of marcas || []) {
  const c = m.contenido as any
  if (!['@aiuda.ia', '@soybyroncujano'].includes(c.cuenta) || !c.produccion) continue
  const pr = { ...c.produccion }
  const turnos = pr.turnos as TurnoProduccion[]
  const car = turnos.find((t) => t.tipo === 'carrusel')
  if (!car) { console.log(m.nombre, ': sin turno de carrusel (no hay estilos para la historia)'); continue }
  if (!turnos.some((t) => t.tipo === 'historia')) turnos.push({ hora: HORA, tipo: 'historia', estilos: car.estilos, ...(car.lineas ? { lineas: car.lineas } : {}) })
  pr.turnos = turnos.sort((a, b) => a.hora.localeCompare(b.hora))
  const plan = (pr.plan || []) as EncargoPlan[]
  const kitC = plan.find((e) => e.orden === ORDEN && e.tipo === 'carrusel')
  if (kitC && !plan.some((e) => e.orden === ORDEN && e.tipo === 'historia'))
    plan.unshift({ ...kitC, tipo: 'historia', hora: HORA, desde: DESDE, texto: `${kitC.texto}${HISTORIA}` })
  pr.plan = plan
  console.log(m.nombre, '→', pr.turnos.map((t: TurnoProduccion) => `${t.hora} ${t.tipo}`).join(' · '), '| encargo kit historia:', pr.plan.some((e: EncargoPlan) => e.tipo === 'historia'))
  if (aplicar) { const { error: e } = await db.from('estudio_biblioteca').update({ contenido: { ...c, produccion: pr } }).eq('id', m.id); if (e) console.log('  error', e.message); await new Promise((r) => setTimeout(r, 800)) }
}
const r = await rellenarAgenda(db, { simular: !aplicar })
console.log('Agenda: piezas nuevas', r.creadas.length, r.creadas.filter((x) => x.tipo === 'story').map((x) => `${x.marca} ${x.fecha.slice(0, 16)} ${x.estilo}`), '| omitidos:', r.omitidos.join(' | '))
if (!aplicar) console.log('Simulacro: no se escribió nada (usa --aplicar).')
