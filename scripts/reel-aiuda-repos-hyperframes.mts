// Reel de AiUDA (Byron, 2026-11-20): copia del short «10 GitHub Repos That Level Up HyperFrames Videos» (CookstarCode) en español y con la
// marca AiUDA. Se copia la estructura, el ritmo y la estética; los dibujos son nuestros (las vistas previas del original son renders de cada
// repo). Datos reales: estrellas y licencias leídas de la API de GitHub el 2026-11-20. Palabra clave KIT (la de la cuenta). Aprobación manual.
// Uso: npx tsx scripts/reel-aiuda-repos-hyperframes.mts <ruta del mp4 original> [--aplicar]
import fs from 'fs'
import { createHash, createHmac } from 'crypto'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { parametrosBase, filaPieza, contextoMarca } = await import('../src/lib/marketing/produccion-continua')
const { prepararParaFabrica } = await import('../src/lib/marketing/fabrica')
const { registrarEventos } = await import('../src/lib/marketing/eventos')
const aplicar = process.argv.includes('--aplicar')
const mp4 = process.argv.slice(2).find((a) => !a.startsWith('--'))
if (!mp4 || !fs.existsSync(mp4)) throw new Error('Falta la ruta del mp4 original')

// Subida a R2 con firma S3 v4 (igual que scripts/kit-bombardeo.mts)
const R2 = process.env.R2_PUBLIC_URL!.replace(/\/$/, '') + '/'
async function subirR2(llave: string, datos: Buffer, tipo: string): Promise<string> {
  const publica = R2 + llave.split('/').map(encodeURIComponent).join('/')
  if ((await fetch(publica, { method: 'HEAD' })).status === 200) return publica
  const e = process.env, endpoint = e.R2_ENDPOINT!.replace(/\/$/, ''), host = new URL(endpoint).host
  const camino = `/${e.R2_BUCKET}/` + llave.split('/').map(encodeURIComponent).join('/')
  const ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), fecha = ahora.slice(0, 8)
  const carga = createHash('sha256').update(datos).digest('hex')
  const cab: Record<string, string> = { 'content-type': tipo, host, 'x-amz-content-sha256': carga, 'x-amz-date': ahora }
  const firmadas = Object.keys(cab).sort().join(';')
  const canonica = ['PUT', camino, '', Object.keys(cab).sort().map((k) => `${k}:${cab[k]}\n`).join(''), firmadas, carga].join('\n')
  const alcance = `${fecha}/auto/s3/aws4_request`
  const texto = ['AWS4-HMAC-SHA256', ahora, alcance, createHash('sha256').update(canonica).digest('hex')].join('\n')
  const h = (k: Buffer | string, t: string) => createHmac('sha256', k).update(t).digest()
  const k = h(h(h(h('AWS4' + e.R2_SECRET_ACCESS_KEY, fecha), 'auto'), 's3'), 'aws4_request')
  const firma = createHmac('sha256', k).update(texto).digest('hex')
  const { host: _h, ...resto } = cab
  const r = await fetch(endpoint + camino, { method: 'PUT', body: new Uint8Array(datos), headers: { ...resto, Authorization: `AWS4-HMAC-SHA256 Credential=${e.R2_ACCESS_KEY_ID}/${alcance}, SignedHeaders=${firmadas}, Signature=${firma}` } })
  if (!r.ok) throw new Error(`R2 ${r.status}`)
  if ((await fetch(publica, { method: 'HEAD' })).status !== 200) throw new Error('R2 no lo sirve')
  return publica
}

// Datos reales (API de GitHub, 2026-11-20). «licencia» = la que declara GitHub; donde no declara, lo que dice el repo.
const REPOS = [
  { n: '01', cat: 'FRAGMENTOS DE MOVIMIENTO', repo: 'gongnyang/reelforge', estrellas: 113, licencia: 'Apache-2.0', que: 'Biblioteca de fragmentos de movimiento: golpes de texto, contadores, movimientos de cámara y transiciones de corte. Cada uno probado al renderizar antes de entrar.', chip: 'probado al renderizar' },
  { n: '02', cat: 'ESCRITURA A MANO', repo: 'gkurt/tegaki', estrellas: 3326, licencia: 'MIT', que: 'Anima escritura a mano real desde cualquier fuente, trazo a trazo, en muchos alfabetos; y se adelanta y atrasa limpio en la línea de tiempo.', chip: 'trazo a trazo' },
  { n: '03', cat: 'DIAGRAMAS', repo: 'omkamal/animated-diagrams-skill', estrellas: 41, licencia: 'Apache-2.0', que: 'Convierte una descripción en un diagrama que se dibuja solo, con una cámara que lo recorre, en 12 estilos.', chip: 'se dibuja solo' },
  { n: '04', cat: 'SONIDO', repo: 'AgentsORG/design-engineering', estrellas: 13, licencia: 'MIT', que: 'Convierte el movimiento en sonido: el tamaño pone el tono y la posición pone el lado (izquierda o derecha). Todo el sonido de esta parte sale de ahí.', chip: 'sonido del movimiento' },
  { n: '05', cat: 'CÁMARA', repo: 'alchaincyf/huashu-design', estrellas: 29957, licencia: 'MIT', que: 'Un rig de cámara que no falla al renderizar: el tiempo del zoom crece con cuánto se acerca y las etiquetas mantienen su tamaño cuando la cámara entra.', chip: 'cámara estable' },
  { n: '06', cat: 'PLANTILLAS Y CORTES', repo: 'nateherkai/herk-edit-kit', estrellas: 2992, licencia: 'MIT + permiso del kit', que: 'Antes «hyperframes-student-kit»: 400 plantillas de tarjetas y herramientas que cortan silencios y retomas de un video a cámara.', chip: 'corta silencios' },
  { n: '07', cat: 'PLANTILLAS DE MOVIMIENTO', repo: 'nutllwhy/hyperframes-motion-library', estrellas: 317, licencia: 'MIT', que: '23 plantillas, de gráficos a explicadores, incluidos gráficos y contadores que llenas con tus propios números.', chip: 'tus números' },
  { n: '08', cat: 'ESTILOS', repo: 'tugrawork-creator/saas-motion-kit', estrellas: 281, licencia: 'MIT', que: 'Un mismo guion en seis estilos, y una auditoría del storyboard que avisa si repites transiciones.', chip: 'auditoría de variedad' },
  { n: '09', cat: 'LANZAMIENTOS', repo: 'AbubakrChan/product-launch-motion', estrellas: 509, licencia: 'MIT', que: 'Agrega movimientos y clics del cursor, grano de película y un chequeo de volumen para sus efectos de sonido.', chip: 'cursor y clics' },
  { n: '10', cat: 'SKILLS OFICIALES', repo: 'openai/plugins', estrellas: 8034, licencia: 'Apache-2.0 (el plugin)', que: 'OpenAI publica las skills oficiales de HyperFrames de HeyGen como plugin de Codex: transiciones, efectos de resaltado y un script que encuentra zonas muertas en la animación.', chip: 'zonas muertas' },
]
const miles = (x: number) => (x >= 1000 ? `${(x / 1000).toFixed(1).replace('.', ',')} mil` : String(x))

const { data: marcas } = await db.from('estudio_biblioteca').select('id,nombre,empresa_id,contenido').eq('tipo', 'marca')
const m = (marcas || []).find((x: any) => x.contenido?.cuenta === '@aiuda.ia') as any
if (!m) throw new Error('No encontré la ficha de AiUDA')

const ref = aplicar ? await subirR2('ai-generated-ads/referencias/cookstarcode-10-repos-hyperframes.mp4', fs.readFileSync(mp4), 'video/mp4') : '(se sube al aplicar)'
const lista = REPOS.map((r) => `- ${r.n} / 10 · ${r.cat} · ${r.repo.split('/')[0]} / **${r.repo.split('/')[1]}** — ${r.que} · etiqueta «${r.chip}» · ★ ${miles(r.estrellas)} · ${r.licencia} · github.com/${r.repo}`).join('\n')
const tema = [
  'COPIA EXACTA EN ESPAÑOL (Byron, 2026-11-20): recrea el short adjunto («10 GitHub Repos That Level Up HyperFrames Videos») plano por plano, con su misma estructura, ritmo, duración (~95 s), orden y estética, traducido al español de Latinoamérica y con la marca AiUDA.',
  'ESTÉTICA DEL ORIGINAL (cópiala): fondo casi negro con un brillo difuso de color distinto detrás de cada repo; arriba una línea fina de color y «NN / 10 CATEGORÍA» en letra monoespaciada pequeña; debajo «dueño /» en monoespaciada; el nombre del repo enorme en negrita; una frase corta; una tarjeta de vista previa con esquinas redondeadas que muestra lo que hace el repo en movimiento; una o dos etiquetas tipo píldora; abajo «★ estrellas · licencia» y el enlace de GitHub con su icono. Apertura: «10 REPOS DE GITHUB» que crece a «10 REPOS DE GITHUB PARA MEJORES VIDEOS DE HYPERFRAMES» (la palabra HYPERFRAMES resaltada) sobre pantallas de ejemplo en 3D. Cierre: «LOS 10 ENLACES ESTÁN EN LA DESCRIPCIÓN» con una flecha y la lista numerada de los 10.',
  'LO QUE NO SE COPIA: las imágenes y videos del original (son de otros). Cada tarjeta de vista previa la dibujas tú con código, mostrando lo que hace ese repo (fragmentos que golpean, una letra que se escribe a mano, un diagrama que se dibuja, una cámara que entra a una etiqueta, un cursor que hace clic, etc.). Los colores de resalte son los de AiUDA (en lugar del verde lima del original). Nunca nombres al autor del video original.',
  'VOZ (traducción fiel de la narración original, natural, en una toma): «10 repos de GitHub que mejoran tus videos de HyperFrames. Leímos el código de cada uno.» y luego una o dos frases por repo con lo de la lista; cierre: «Los 10 enlaces están en la descripción.» + la llamada de la cuenta.',
  `LOS 10 REPOS (datos reales; estrellas y licencias leídas de GitHub el 20-nov-2026: si muestras estrellas, pon «al 20-nov-2026» en pequeño):\n${lista}`,
  'SONIDO: como el original, música electrónica suave y un efecto real del banco en cada entrada de tarjeta (usa `sfx --x --y --w --h` para que el sonido salga del lugar y tamaño de lo que entra). En la parte del repo 04 el sonido sigue al movimiento de forma evidente.',
  'CAPTION: la primera línea «10 repos de GitHub para mejores videos de HyperFrames»; después los 10 como «01 dueño/repo — qué hace» (uno por línea, con github.com/dueño/repo) y la llamada.',
  'LLAMADA: además de «los 10 enlaces están en la descripción», al final pide comentar KIT (el kit de reels con IA de AiUDA, para quien quiere reels así sin programar).',
  `Video original para recrear: ${ref}`,
  contextoMarca(m, 'ia', []),
].join('\n\n')

const p: Record<string, unknown> = { ...parametrosBase(m, 'reel', '', 'manual'), tema, aprobacion_manual: true, recrear_referencia: true,
  adjuntos: [{ tipo: 'referencia', nombre: '10 GitHub Repos That Level Up HyperFrames Videos (short, 95 s)', url: ref, texto: 'VIDEO A RECREAR EXACTO en español con la marca AiUDA: misma estructura, ritmo, orden y estética; dibujos propios.' }] }
delete p.estilo
const err = await prepararParaFabrica(db as never, p, { marca_agua: { marca_id: m.id, modo: 'texto', cada: 5 }, linea: 'ia' })
if (err) throw new Error(err)
const cuando = new Date('2026-11-24T21:45:00Z')   // 16:45 de Quito, lejos de los turnos (15:30 y 18:00): no le quita lugar a otra pieza
const fila = filaPieza(m, 'reel', cuando, p)
console.log('Pieza:', fila.propiedad_nombre, fila.fecha_programada, '| motor', p.motor_imagen, '| palabras', JSON.stringify(p.palabras_permitidas), '| tema', tema.length, 'caracteres')
if (!aplicar) { console.log(tema.slice(0, 1500)); console.log('Simulacro: no se escribió nada (usa --aplicar).'); process.exit(0) }
const { data: ins, error } = await db.from('publicaciones_programadas').insert(fila).select('id').single()
if (error) throw error
await registrarEventos(db as never, [{ pieza_id: ins.id, tipo: 'creada', actor: 'contenido (pedido de Byron)', detalle: { herramienta: 'manual', marca: m.nombre, referencia: ref } }])
console.log('Creada:', ins.id)
