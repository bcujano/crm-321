// Dirección 2026-11-21 (Byron: «no puede quedar parte 1 sueltas»): las tres «parte 1» sueltas pasan a ser series de 3 con su continuación y final.
// - La parte 1 queda marcada como parte 1 de 3 (la del 23-nov, que aún no sale, vuelve a «por aprobar» y su texto dice «Parte 1 de 3»).
// - Partes 2 y 3 nuevas, por generar, con el estilo de la parte 1 (la de Byron era un video manual: dúo de pizarra). Parte 2 = Seguir; la final
//   Guardar (terreno: referencia de las tres formas) o Compartir (historias de AiUDA): las palabras del catálogo (KIT, SISTEMA) no encajan con estas historias.
// - Se crean con fecha de creación anterior para que el estudio las haga primero (toma la cola por orden de creación).
// Uso: npx tsx scripts/series-sueltas-2026-11-21.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { contextoMarca, parametrosBase, filaPieza } = await import('../src/lib/marketing/produccion-continua')
const { prepararParaFabrica } = await import('../src/lib/marketing/fabrica')
const { conPalabrasDelCatalogo, listarRecursos } = await import('../src/lib/marketing/recursos')
const { motivoSerie } = await import('../src/lib/marketing/series')
const { registrarEventos } = await import('../src/lib/marketing/eventos')
const aplicar = process.argv.includes('--aplicar')

const COMUN = 'Es una serie hecha completa antes de publicarse: no prometas nada que esta serie no cuente. Nada de cifras inventadas: si pones un número de ejemplo, en pantalla dice «ejemplo ilustrativo».'
const SERIES = [
  { parte1: 'ea34c095-249c-4032-ad5b-6c9c3fe82a2a', nombre: 'La foto de los seis dedos', ig: '17841412271290888', estilo: 'pov-cuarto-calido', linea: undefined as string | undefined, final: 'compartir',
    fechas: ['2026-11-23T02:30:00Z', '2026-11-24T02:30:00Z'],
    arco: ['PARTE 2 DE 3. La parte 1 (publicada el 20-nov) terminó con «Y entonces llega otra foto. Esta vez…». Esta parte arranca con esa otra foto (o un audio o un video) que llega al grupo de la familia: esta vez la duda es más difícil y alguien de la familia se la cree. El protagonista (50 y tantos, aprendió a usar la IA hace un mes) usa lo que aprendió para revisarla, paso a paso y sin términos técnicos. Termina con la tensión sin resolver: lo que descubre se cuenta en la parte final.',
      'PARTE 3 DE 3, FINAL. Cierra la historia de la foto de los seis dedos: lo que descubrió el protagonista con la otra foto, cómo reacciona la familia y qué cambia (ya no se reenvía nada sin preguntar primero; ahora él le enseña a otro de la familia). Resuelve todo lo que quedó abierto.'] },
  { parte1: 'c6d998f8-4f64-4de6-a7d2-f344ed15bbe2', nombre: 'Formas poco obvias de ganar con un terreno', ig: '17841401168631269', estilo: 'duo-de-pizarra', linea: 'inmobiliaria', final: 'guardar',
    fechas: ['2026-11-23T00:30:00Z', '2026-11-24T00:30:00Z'],
    arco: ['PARTE 2 DE 3. La parte 1 (publicada el 11-nov, video de Byron) contó la primera forma: «Casi todos hacen una casa. El desarrollador hace departamentos, los vende antes de construir y, con esas preventas, el banco le presta (crédito puente)». Esta parte cuenta la segunda forma poco obvia: la permuta o canje, el dueño del terreno lo aporta a un promotor y recibe a cambio departamentos o locales del proyecto en vez de venderlo. Qué gana, qué riesgo corre y qué debe quedar firmado. Termina dejando abierta la tercera forma, que se cuenta en la parte final.',
      'PARTE 3 DE 3, FINAL. La tercera forma poco obvia de ganar con un terreno: entrar como socio del proyecto a través de un fideicomiso inmobiliario (el terreno queda protegido en el fideicomiso y el dueño cobra su parte de las ventas). Qué es en palabras simples, por qué protege al dueño y qué preguntar antes de firmar. Cierra la serie: casa, permuta o socio, y cuándo conviene cada una.'] },
  { parte1: '25399529-f271-41e2-b7b4-4ce7927de678', nombre: 'La ferretería La Tuerca', ig: '17841412271290888', estilo: 'pov-cuarto-calido', linea: undefined, final: 'compartir',
    fechas: ['2026-11-24T23:30:00Z', '2026-11-25T23:30:00Z'],
    arco: ['PARTE 2 DE 3. La parte 1 contó cómo el dueño de la ferretería La Tuerca entendió que la IA adivina palabra por palabra y que con detalle adivina mejor (hizo su letrero solo). Terminó con «Y entonces entra el panadero de enfrente. Con su…». Esta parte arranca con el panadero y su problema con la IA; el ferretero le enseña lo que aprendió (dar contexto: quién eres, qué vendes, para quién, qué quieres). Termina con un nuevo tropiezo sin resolver que se cuenta en la parte final.',
      'PARTE 3 DE 3, FINAL. Cierra la historia de la ferretería La Tuerca y el panadero de enfrente: cómo resuelven el último tropiezo con la IA y en qué terminan los dos negocios (la cuadra ahora le pregunta al ferretero). Resuelve todo lo que quedó abierto.'] },
]

const { data: marcasData } = await db.from('estudio_biblioteca').select('id,nombre,empresa_id,contenido').eq('tipo', 'marca')
const marcas = conPalabrasDelCatalogo((marcasData || []) as any[], await listarRecursos(db, { soloAprobados: true }))
let orden = 0
for (const s of SERIES) {
  const m = marcas.find((x: any) => x.contenido?.redes?.ig_id === s.ig)
  if (!m) throw new Error('sin marca ' + s.ig)
  const { data: p1 } = await db.from('publicaciones_programadas').select('id,estado,caption,parametros,fecha_programada').eq('id', s.parte1).single()
  if ((p1.parametros as any)?.serie) { console.log('ya es serie:', s.nombre); continue }
  const serie = { id: crypto.randomUUID(), nombre: s.nombre, total: 3 }
  const filas = []
  for (const [i, arco] of s.arco.entries()) {
    const parte = i + 2, intencion = parte < 3 ? 'seguir' : s.final
    const tema = [`SERIE «${s.nombre}» — ${arco}`, COMUN, contextoMarca(m, s.linea, [], intencion as any)].join('\n')
    const p: Record<string, unknown> = { ...parametrosBase(m, 'reel', s.estilo, 'serie', intencion as any), tema, serie: { ...serie, parte } }
    const err = await prepararParaFabrica(db, p, { marca_agua: { marca_id: m.id, modo: 'texto', cada: 5 }, linea: s.linea })
    if (err) throw new Error(`${s.nombre} parte ${parte}: ${err}`)
    filas.push({ ...filaPieza(m, 'reel', new Date(s.fechas[i]), p), created_at: new Date(Date.UTC(2026, 10, 15, 0, 0, orden++)).toISOString() })
  }
  const nuevoP1: Record<string, unknown> = { parametros: { ...(p1.parametros as object), serie: { ...serie, parte: 1 } }, updated_at: new Date().toISOString() }
  if (p1.estado === 'pendiente') {   // aún no sale: vuelve a «por aprobar» y su texto dice qué parte es
    nuevoP1.estado = 'por_aprobar'
    nuevoP1.aprobado_at = null
    nuevoP1.caption = String(p1.caption).replace(/Parte 1 de la ferreter/i, 'Parte 1 de 3 de la ferreter')
  }
  console.log(`\n== ${s.nombre} (${m.nombre}) — parte 1 ${p1.estado} ${p1.fecha_programada}${nuevoP1.estado ? ' → por_aprobar' : ''}`)
  if (nuevoP1.caption) console.log('   texto parte 1:', String(nuevoP1.caption).split('\n').filter((x) => /parte/i.test(x)).join(' ⏎ '))
  for (const f of filas) console.log(`   parte ${(f.parametros as any).serie.parte}: ${f.fecha_programada} ${(f.parametros as any).estilo} intención ${(f.parametros as any).intencion} palabras ${JSON.stringify(((f.parametros as any).palabras_permitidas || []).map((x: any) => x.palabra))}`)
  if (!aplicar) continue
  const { error: e1 } = await db.from('publicaciones_programadas').update(nuevoP1).eq('id', s.parte1)
  if (e1) throw e1
  const { data: ins, error: e2 } = await db.from('publicaciones_programadas').insert(filas).select('id')
  if (e2) throw e2
  await registrarEventos(db, [{ pieza_id: s.parte1, tipo: 'editada', actor: 'series completas', detalle: { serie: serie.nombre, parte: 1, total: 3, motivo: 'dirección 2026-11-21: ninguna parte 1 suelta' } },
    ...(ins || []).map((x: any) => ({ pieza_id: x.id, tipo: 'creada' as const, actor: 'series completas', detalle: { herramienta: 'serie', serie: serie.nombre } }))])
  console.log('   creadas:', (ins || []).map((x: any) => x.id).join(', '), '| motivo serie de la parte 1 ahora:', await motivoSerie(db, { parametros: nuevoP1.parametros, caption: (nuevoP1.caption as string) || p1.caption }))
  await new Promise((r) => setTimeout(r, 800))
}
console.log(aplicar ? '\nAplicado.' : '\nSimulación (usa --aplicar).')
