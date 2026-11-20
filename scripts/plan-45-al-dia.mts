// Plan estratégico 2026-11-19 (noche, 2): 45 al día (Byron: «Sí, 45 y luego 55»). Deja en la ficha de cada marca los turnos de reel y de
// carrusel del reparto (las noticias de 321 cuentan dentro: 2 reels y 2 carruseles). Los turnos que ya existen se quedan con su hora, sus
// estilos y sus pruebas (los encargos del plan dependen de la hora); los nuevos usan los estilos aprobados que Byron asignó a la cuenta
// (núcleo y prueba en la ficha de uso del estilo, sin los cortados). Un estilo no sale dos veces el mismo día en una cuenta (rellenarAgenda).
// Uso: npx tsx scripts/plan-45-al-dia.mts [--aplicar]   (sin --aplicar solo muestra; con --simular además corre rellenarAgenda en simulación)
import fs from 'fs'
import type { TurnoProduccion } from '../src/lib/marketing/produccion-continua'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')

const R321 = ['planta-con-personitas', 'duo-de-pizarra', 'por-dentro-en-3d', 'plantas-animadas', 'presentador-maestro-jose', 'cartoon-en-penumbra', 'noche-en-palitos', 'diorama-nocturno', 'titular-de-noticiero']
const C321 = ['plantas-animadas-carrusel', 'maqueta-en-corte-carrusel', 'ficha-tecnica-oscura', 'por-dentro-3d-carrusel', 'diorama-nocturno-carrusel', 'presentador-elenco-321-carrusel']
const RAI = ['interfaz-nocturna', 'por-dentro-en-3d', 'duo-de-pizarra', 'cronica-vectorial-nocturna', 'pov-cuarto-calido']
const CAI = ['editorial-con-interfaces-carrusel', 'ilustracion-plana-chips-de-neon-carrusel', 'interfaz-nocturna-con-cursor-carrusel', 'por-dentro-3d-carrusel', 'infografia-de-papel-carrusel']
const RBY = ['gemelo-digital', 'por-dentro-en-3d', 'cronica-vectorial-nocturna', 'interfaz-nocturna', 'diorama-nocturno']
const CBY = ['editorial-con-interfaces-carrusel', 'interfaz-nocturna-con-cursor-carrusel', 'ficha-tecnica-oscura', 'por-dentro-3d-carrusel']
// La marca con dos líneas: cada turno nuevo con la rotación corrida, para que un mismo día mezcle inmobiliaria e IA
const L = [['inmobiliaria', 'ia', 'inmobiliaria'], ['ia', 'inmobiliaria', 'inmobiliaria'], ['inmobiliaria', 'inmobiliaria', 'ia']] as TurnoProduccion['lineas'][]

const NUEVOS: Record<string, TurnoProduccion[]> = {
  // 321: 9 reels (7 de turno + 2 de noticias a las 14:30 y 17:30) y 6 carruseles (4 + 2 de noticias a las 11:00 y 15:30)
  '@tresdosuno.inmo': [
    ...['07:00', '09:30', '16:00', '19:00', '22:30'].map((hora) => ({ hora, tipo: 'reel' as const, estilos: R321 })),
    ...['10:00', '18:00', '21:00'].map((hora) => ({ hora, tipo: 'carrusel' as const, estilos: C321 })),
  ],
  // AiUDA: 6 reels y 4 carruseles (sus noticias están apagadas)
  '@aiuda.ia': [
    ...['07:30', '10:30', '13:00', '15:30', '21:00'].map((hora) => ({ hora, tipo: 'reel' as const, estilos: RAI })),
    ...['12:00', '17:00', '20:00'].map((hora) => ({ hora, tipo: 'carrusel' as const, estilos: CAI })),
  ],
  // Byron: 5 reels y 3 carruseles
  '@soybyroncujano': [
    ...['07:00', '10:00', '13:30', '16:30'].map((hora, i) => ({ hora, tipo: 'reel' as const, estilos: RBY, lineas: L[i % 3] })),
    ...['12:30', '18:00'].map((hora, i) => ({ hora, tipo: 'carrusel' as const, estilos: CBY, lineas: L[(i + 1) % 3] })),
  ],
}

const { data: marcas, error } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
if (error) throw error
for (const m of marcas || []) {
  const c = m.contenido as any, nuevos = NUEVOS[c.cuenta]
  if (!nuevos || !c.produccion) continue
  const viejos = (c.produccion.turnos as TurnoProduccion[]).filter((t) => !nuevos.some((n) => n.hora === t.hora && n.tipo === t.tipo))
  const turnos = [...viejos, ...nuevos].sort((a, b) => a.hora.localeCompare(b.hora))
  const n = (tp: string) => turnos.filter((t) => t.tipo === tp).length
  console.log(m.nombre, `→ ${n('reel')} reels y ${n('carrusel')} carruseles de turno:`, turnos.map((t) => `${t.hora} ${t.tipo}`).join(' · '))
  if (aplicar) {
    const { error: e } = await db.from('estudio_biblioteca').update({ contenido: { ...c, produccion: { ...c.produccion, turnos } } }).eq('id', m.id)
    if (e) console.log('  error', e.message)
    await new Promise((r) => setTimeout(r, 800))
  }
}
if (process.argv.includes('--simular')) {
  const { rellenarAgenda } = await import('../src/lib/marketing/produccion-continua')
  const r = await rellenarAgenda(db, { simular: true })
  const cuenta = new Map<string, number>()
  for (const x of r.creadas) { const k = `${x.marca} ${x.fecha.slice(0, 10)} ${x.tipo}`; cuenta.set(k, (cuenta.get(k) || 0) + 1) }
  console.log('Simulación:', r.creadas.length, 'piezas'); for (const [k, v] of cuenta) console.log(' ', k, v)
  console.log('Omitidos:', r.omitidos.slice(0, 15).join('\n  '))
}
if (!aplicar) console.log('Simulacro: no se escribió nada (usa --aplicar).')
