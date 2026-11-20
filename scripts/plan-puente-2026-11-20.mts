// Plan estratégico 2026-11-20 (tarde): puente a la venta y cupo a reels (docs/handoff/marketing-estrategia-contenido.md).
// A) PLANOS en el catálogo de recursos como «propuesta» (su mensaje privado lo aprueba Byron); mientras tanto los reels de plantas cierran con TERRENO.
// B) 321: regla del puente en los reels de plantas. C) AiUDA y Byron: KIT (REELS no está aprobado en el catálogo) y SISTEMA solo en «Mi constructora».
// D) Turnos: Byron 7 reels + 1 carrusel, AiUDA 9 reels + 1 carrusel (sin pasar de 45). E) Kit: AiUDA 6 reels + 1 carrusel, Byron 3 + 1.
// F) Cancela los carruseles en cola de los turnos quitados. G) Reescribe palabras y reglas en la cola. H) Llena la agenda con los turnos nuevos.
// Uso: npx tsx scripts/plan-puente-2026-11-20.mts [--aplicar]
import fs from 'fs'
import type { EncargoPlan, PalabraDestino, TurnoProduccion } from '../src/lib/marketing/produccion-continua'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { contextoMarca, rellenarAgenda } = await import('../src/lib/marketing/produccion-continua')
const aplicar = process.argv.includes('--aplicar')
const pausa = (ms = 800) => new Promise((r) => setTimeout(r, ms))

// A) PLANOS (propuesta: nada cambia para los clientes hasta que Byron lo apruebe en Marketing → Recursos)
const PLANOS_PRIVADO = '¡Hola! Gracias por escribir PLANOS. Para decirte qué casa te cabe necesito dos datos: ¿en qué ciudad está tu terreno y cuánto mide (frente y fondo, o los metros cuadrados)? Con eso un asesor de 321 te responde con las opciones.'
const { data: ter } = await db.from('marketing_recursos').select('*').eq('palabra', 'TERRENO').single()
const { data: yaPlanos } = await db.from('marketing_recursos').select('id,estado').eq('palabra', 'PLANOS').maybeSingle()
console.log('PLANOS:', yaPlanos ? `ya existe (${yaPlanos.estado})` : 'se registra como propuesta')
if (aplicar && !yaPlanos && ter) {
  const { error } = await db.from('marketing_recursos').insert({ palabra: 'PLANOS', nombre: 'Qué casa te cabe en tu terreno (asesor de 321)', tipo: 'reunion', entregable_id: null, url: null, marcas: ter.marcas,
    producto_tabla: ter.producto_tabla, producto_id: ter.producto_id, respuesta_publica: ter.respuesta_publica, mensaje_privado: PLANOS_PRIVADO,
    preguntas: ['¿En qué ciudad está tu terreno y cuánto mide (frente y fondo, o los metros cuadrados)?'], entrega_tras_preguntas: true, alias: ['PLANO'],
    estado: 'propuesta', nota: 'Plan 2026-11-20 (tarde): puente a la venta de los reels de plantas. El mensaje privado lo aprueba Byron.', orden: 49, empresa_id: ter.empresa_id })
  if (error) console.log('  error PLANOS', error.message)
}

const PUENTE = 'PUENTE A LA VENTA (plan 2026-11-20, tarde): si la pieza es un reel de plantas (estilos «plantas-animadas» o «planta-con-personitas»), termina con una oferta concreta de 321 ligada a lo que se vio: «¿Tienes terreno? Comenta TERRENO y te digo qué casa te cabe». Las demás piezas usan la palabra de su servicio.'
const KIT: PalabraDestino = { palabra: 'KIT', destino: 'el kit «Reels con IA para inmobiliarias» (la persona hace sus propios reels); muestra un reel real hecho con el kit', entregable: 'el kit por WhatsApp con su enlace de pago' }
const SIST: PalabraDestino = { palabra: 'SISTEMA', destino: 'SOLO en las piezas «Mi constructora funciona con este sistema» (el Sistema de Gestión IA); en ninguna otra', entregable: 'conversación con un asesor de AiUDA por WhatsApp' }

const RAI = ['interfaz-nocturna', 'por-dentro-en-3d', 'duo-de-pizarra', 'cronica-vectorial-nocturna', 'pov-cuarto-calido', 'noche-en-palitos', 'cartoon-en-penumbra', 'diorama-nocturno']
const RBY = ['gemelo-digital', 'por-dentro-en-3d', 'cronica-vectorial-nocturna', 'interfaz-nocturna', 'diorama-nocturno', 'duo-de-pizarra', 'noche-en-palitos']
const CAMBIOS: Record<string, { quitar: string[]; reels: string[]; estilos: string[]; nuevosKit: string[]; lineasKit?: boolean }> = {
  '@aiuda.ia': { quitar: ['10:00', '17:00', '20:00'], reels: ['09:00', '14:15', '19:30'], estilos: RAI, nuevosKit: ['09:00', '14:15'] },
  '@soybyroncujano': { quitar: ['09:00', '18:00'], reels: ['08:30', '21:00'], estilos: RBY, nuevosKit: ['21:00'], lineasKit: true },
}

const { data: marcas, error } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
if (error) throw error
const fichas: any[] = []
for (const m of marcas || []) {
  const c = m.contenido as any; if (!c.produccion) continue
  let pr = { ...c.produccion }
  if (c.cuenta === '@tresdosuno.inmo') pr.reglas_contenido = `${String(pr.reglas_contenido || '').split('\nPUENTE A LA VENTA')[0]}\n${PUENTE}`
  const cb = CAMBIOS[c.cuenta]
  if (cb) {
    pr.palabras_clave = [KIT, SIST]
    const L = ['ia'] as TurnoProduccion['lineas']
    let turnos = (pr.turnos as TurnoProduccion[]).filter((t) => !(t.tipo === 'carrusel' && cb.quitar.includes(t.hora)))
    // Los turnos de reel que agregó el plan (sin pruebas propias) rotan con la lista ampliada; el original de la cuenta queda igual
    turnos = turnos.map((t) => t.tipo === 'reel' && !t.prueba?.length ? { ...t, estilos: cb.estilos } : t)
    for (const hora of cb.reels) if (!turnos.some((t) => t.hora === hora && t.tipo === 'reel'))
      turnos.push({ hora, tipo: 'reel', estilos: cb.estilos, ...(cb.lineasKit ? { lineas: cb.nuevosKit.includes(hora) ? L : ['inmobiliaria', 'ia', 'inmobiliaria'] as TurnoProduccion['lineas'] } : {}) })
    pr.turnos = turnos.sort((a, b) => a.hora.localeCompare(b.hora))
    const plan = (pr.plan || []) as EncargoPlan[]
    const kitR = plan.find((e) => e.orden === 'plan-2026-11-19/kit' && e.tipo === 'reel')
    const nuevos = kitR ? cb.nuevosKit.filter((h) => !plan.some((e) => e.orden === kitR.orden && e.hora === h && e.tipo === 'reel')).map((hora) => ({ ...kitR, hora })) : []
    pr.plan = [...nuevos, ...plan.filter((e) => !(e.orden === 'plan-2026-11-19/kit' && e.tipo === 'carrusel' && cb.quitar.includes(String(e.hora))))]
    const n = (tp: string) => pr.turnos.filter((t: TurnoProduccion) => t.tipo === tp).length
    const kit = (tp: string) => pr.plan.filter((e: EncargoPlan) => e.orden === 'plan-2026-11-19/kit' && e.tipo === tp && pr.turnos.some((t: TurnoProduccion) => t.hora === e.hora && t.tipo === tp)).length
    console.log(m.nombre, `→ ${n('reel')} reels y ${n('carrusel')} carrusel de turno; kit ${kit('reel')} reels y ${kit('carrusel')} carrusel`, pr.turnos.map((t: TurnoProduccion) => `${t.hora} ${t.tipo}`).join(' · '))
  }
  fichas.push({ ...m, contenido: { ...c, produccion: pr } })
  if (aplicar) { const { error: e } = await db.from('estudio_biblioteca').update({ contenido: { ...c, produccion: pr } }).eq('id', m.id); if (e) console.log('  error', e.message); await pausa() }
}

// F) Carruseles en cola de los turnos quitados (desde ahora)
const porIg = new Map(fichas.filter((m) => m.contenido?.redes?.ig_id).map((m) => [String(m.contenido.redes.ig_id), m]))
const { data: cola } = await db.from('publicaciones_programadas').select('id,tipo,fecha_programada,parametros').eq('estado', 'por_generar')
const hm = (iso: string) => new Date(Date.parse(iso) - 5 * 3600e3).toISOString().slice(11, 16)
const cancelar = (cola || []).filter((p: any) => { const m = porIg.get(String(p.parametros?.cuenta_ig)); const cb = m && CAMBIOS[m.contenido.cuenta]; return p.tipo === 'carrusel' && cb && cb.quitar.includes(hm(p.fecha_programada)) && p.parametros?.herramienta === 'continua' })
console.log('Carruseles en cola que se cancelan:', cancelar.length)
if (aplicar && cancelar.length) {
  await db.from('publicaciones_programadas').update({ estado: 'cancelado', updated_at: new Date().toISOString() }).in('id', cancelar.map((p: any) => p.id))
  await db.from('publicaciones_eventos').insert(cancelar.map((p: any) => ({ pieza_id: p.id, tipo: 'cancelada', actor: 'plan estratégico', detalle: { motivo: 'Plan 2026-11-20 (tarde): el cupo de carruseles de esta cuenta pasa a reels' } })))
}

// G) Palabras y reglas nuevas en la cola que queda
let n = 0
for (const p of (cola || []).filter((x: any) => !cancelar.includes(x))) {
  const m = porIg.get(String((p.parametros as any)?.cuenta_ig)); if (!m) continue
  const par = { ...(p.parametros as any) }
  par.palabras_permitidas = m.contenido.produccion.palabras_clave.map((x: PalabraDestino) => ({ palabra: x.palabra.toUpperCase(), destino: x.destino }))
  const bloque = contextoMarca(m, undefined, []), nuevo = bloque.slice(bloque.indexOf('PALABRA CLAVE (obligatoria'))
  const tema = String(par.tema || ''), ini = tema.indexOf('PALABRA CLAVE (obligatoria')
  if (ini >= 0) { const fin = tema.indexOf('\nNO REPITAS ESTOS TEMAS', ini); par.tema = tema.slice(0, ini) + nuevo + (fin >= 0 ? tema.slice(fin) : '') } else par.tema = `${tema}\n${nuevo}`
  if (aplicar) { const { error: e } = await db.from('publicaciones_programadas').update({ parametros: par }).eq('id', p.id).eq('estado', 'por_generar'); if (!e) n++; await pausa(300) }
}
console.log('Cola reescrita:', aplicar ? n : '(simulacro)')

// H) Agenda
const r = await rellenarAgenda(db, { simular: !aplicar })
console.log('Agenda: piezas nuevas', r.creadas.length, '| omitidos:', r.omitidos.join(' | '))
if (!aplicar) console.log('Simulacro: no se escribió nada (usa --aplicar).')
