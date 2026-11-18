// Prueba del director sin base (datos inventados en memoria): un estilo en prueba que gana → núcleo, uno que pierde → archivo, uno en medio →
// optimizar; un gancho que gana → peso 2, uno que pierde → sale; y «deshacer» devuelve la ficha. No toca Supabase.
//   npx tsx scripts/prueba-director.mts
const { evaluarMarca, cambiarDecision } = await import('../src/lib/marketing/director.ts')
type Fila = Record<string, unknown>
const datos: Record<string, Fila[]> = {}, escritos: { t: string; v: Fila }[] = []
const consulta = (t: string): any => new Proxy({}, { get: (_o, p) => p === 'then' ? (ok: (x: unknown) => void) => ok({ data: datos[t] || [] })
  : p === 'single' || p === 'maybeSingle' ? () => Promise.resolve({ data: (datos[t] || [])[0] }) : p === 'update' ? (v: Fila) => { escritos.push({ t, v }); return consulta(t) } : () => consulta(t) })
const db = { from: (t: string) => consulta(t) }
const hace = (h: number) => new Date(Date.now() - h * 3600e3).toISOString()
let k = 0
const pieza = (estilo: string, alcance: number, extra: Fila = {}) => {
  const id = `p${++k}`
  datos.metricas_piezas.push({ media_id: `m${k}`, tipo: 'reel', pieza_id: id, publicado_at: hace(72 + k), alcance, guardados: 1, compartidos: 1, seg_promedio: 5, texto: estilo, enlace: null, datos: null })
  datos.publicaciones_programadas.push({ id, tipo: 'reel', estado: 'publicado', fecha_programada: hace(72 + k), estilo, gancho: null, prueba: null, radar: null, guardado: null, ...extra })
}
datos.metricas_piezas = []; datos.publicaciones_programadas = []
for (let i = 0; i < 12; i++) pieza('nucleo-a', 1000)
for (let i = 0; i < 4; i++) pieza('gana', 1500, { prueba: 'true' })
for (let i = 0; i < 4; i++) pieza('pierde', 300, { prueba: 'true' })
for (let i = 0; i < 4; i++) pieza('medio', 700, { prueba: 'true' })
for (let i = 0; i < 4; i++) pieza('nucleo-a', 2000, { gancho: 'pregunta' })
for (let i = 0; i < 4; i++) pieza('nucleo-a', 400, { gancho: 'lista' })
const marca = { id: 'marca1', nombre: 'Prueba', contenido: { redes: { ig_id: '1' }, produccion: { activa: true, pilares: '', publico: '',
  turnos: [{ hora: '12:00', tipo: 'reel' as const, estilos: ['nucleo-a'], prueba: ['gana', 'pierde', 'medio'] }],
  ganchos_prueba: [{ id: 'pregunta', texto: 'Pregunta' }, { id: 'lista', texto: 'Lista' }] } } }
const r = (await evaluarMarca(db, marca as never))!
for (const d of r.informe.decisiones) console.log(`[${d.estado}] ${d.tipo} ${d.estilo || d.gancho}`)
console.log('turno después:', JSON.stringify(r.produccion.turnos[0]), '· ganchos:', JSON.stringify(r.produccion.ganchos_prueba), '· archivados:', JSON.stringify(r.produccion.ganchos_archivados))
const ok = r.produccion.turnos[0].estilos.includes('gana') && !r.produccion.turnos[0].prueba!.includes('pierde') && r.produccion.turnos[0].prueba!.includes('medio')
  && r.produccion.ganchos_prueba!.find((g) => g.id === 'pregunta')?.peso === 2 && !r.produccion.ganchos_prueba!.some((g) => g.id === 'lista')
// Deshacer el núcleo de «gana» sobre la ficha ya cambiada
datos.director_informes = [{ id: 'i1', marca_id: 'marca1', decisiones: r.informe.decisiones }]
datos.estudio_biblioteca = [{ id: 'marca1', contenido: { ...marca.contenido, produccion: r.produccion } }]
const idx = r.informe.decisiones.findIndex((d) => d.tipo === 'nucleo')
await cambiarDecision(db, 'i1', idx, 'deshacer')
const ficha = escritos.find((e) => e.t === 'estudio_biblioteca' && (e.v.contenido as { produccion?: unknown })?.produccion)?.v.contenido as { produccion: typeof r.produccion }
console.log('tras deshacer:', JSON.stringify(ficha.produccion.turnos[0]))
const ok2 = !ficha.produccion.turnos[0].estilos.includes('gana') && ficha.produccion.turnos[0].prueba!.includes('gana')
console.log(ok && ok2 ? 'PRUEBA OK' : 'PRUEBA FALLÓ')
