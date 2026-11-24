// Ebook de AiUDA «Tu negocio con IA en 7 días» (oferta GUIA), nivel Estándar, con un regalo con QR por bloque del libro.
// Byron, decisión #23 (2026-11-23): «sí, nivel estándar, y que dentro del ebook tenga regalos con QR, como ya funciona actualmente».
// Hace los mismos pasos del Estudio de ebooks (Academy → Ebooks → Crear libro) con sus funciones, sin pasar por el navegador:
//   brief → esquema (escrito aquí, un capítulo por día) → redactar cada capítulo (IA económica) → bienvenida y cierre → regalos → generar.
//   npx --yes tsx --env-file=.env.local scripts/ebooks/guia-aiuda-7-dias.mts [--estimar] [--id=<libro>] [--solo-generar]
// Regla C: el libro no trae cifras (no hay datos investigados ni propios con números); los regalos son los cursos y el diagnóstico
// que ya existen en Marketing → Líneas y ofertas, con sus enlaces reales.
import { getServiceClient } from '../../src/lib/supabase'
import { limpiarBrief } from '../../src/lib/ebook/estudio/brief'
import { estimarLibroCompleto, redactarCapitulo, redactarExtras } from '../../src/lib/ebook/estudio/ia'
import { generarArchivos } from '../../src/lib/ebook/estudio/servicio'
import { puntajeCalidad, revisarCalidad } from '../../src/lib/ebook/estudio/calidad'
import { academyUrl } from '../../src/lib/empresa'
import type { Esquema, LibroFila, Regalo } from '../../src/lib/ebook/estudio/tipos'

const db = getServiceClient()
const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3)
const BYRON_AGENTE = '2e88d9bf-19df-4632-a780-a8b3886b30a0'   // facilitador «Byron Cujano» de Academy (agents.id)

const { data: marca } = await db.from('academy_config').select('valor').eq('clave', 'marca').maybeSingle()
const wa = String(marca?.valor?.whatsapp || '').replace(/\D/g, '')
if (!wa) throw new Error('Falta el WhatsApp de la marca de Academy (Academy → Configuración).')
const waDiagnostico = `https://wa.me/${wa}?text=${encodeURIComponent('Hola, leí el ebook «Tu negocio con IA en 7 días» y quiero mi DIAGNOSTICO gratis')}`
const curso = (slug: string) => `${academyUrl()}/${slug}?utm_source=ebook&utm_medium=qr&utm_campaign=guia-7-dias`

const brief = limpiarBrief({
  tema: 'Tu negocio con IA en 7 días: una tarea por día para atender, responder, vender y ordenar a tus clientes con inteligencia artificial, sin saber programar.',
  publico: 'Dueños y equipos de negocios pequeños y medianos (tiendas, consultorios, restaurantes, servicios) que atienden a sus clientes por WhatsApp y no saben programar.',
  promesa: 'En una semana, con una tarea por día, el lector sabe qué puede hacer la IA en su negocio, prepara su primer asistente de WhatsApp, escribe fichas que venden, ordena a sus clientes y decide su siguiente paso.',
  tono: 'cercano', nivel: 2, capitulos: 7,
  autor_nombre: 'Byron Cujano', autor_titulo: 'Fundador y CEO de AiUDA',
  autor_bio: 'Fundador y CEO de AiUDA. Desarrolla sistemas operativos con IA para empresas y agentes de IA para atención al cliente.',
  datos_propios: [
    'En AiUDA armamos asistentes de IA para WhatsApp que responden, califican, transcriben audios, leen imágenes, agendan y pasan la conversación a una persona cuando hace falta, con una bandeja compartida para el equipo.',
    'También armamos un CRM con IA para ordenar las ventas: clientes, pipeline visual, calificación automática y agenda conectada al calendario.',
    'Cada capítulo de este libro tiene un regalo: un curso gratis de AiUDA Academy o, al final, un diagnóstico gratis del negocio por conversación.',
  ].join('\n'),
  estilo: 'conversion', cta_texto: 'Pide tu diagnóstico gratis', cta_url: waDiagnostico, imagenes: false,
})

// Títulos de regalo ≤ 33 caracteres y descripciones ≤ 75: es lo que cabe en la caja del PDF sin cortarse.
// Un capítulo por día. El regalo de cada bloque va en el capítulo que lo enseña (Día 1–2 → Día 2; Día 3–4 → Día 3).
const esquema: Esquema = {
  titulo: 'Tu negocio con IA en 7 días',
  subtitulo: 'Una tarea por día para atender, responder, vender y ordenar a tus clientes con inteligencia artificial, sin saber programar',
  capitulos: [
    { titulo: 'Día 1 · Mira dónde se te va el día', objetivo: 'Anotar las preguntas que más se repiten en tus mensajes y elegir qué tareas puede tomar la IA primero.', pregunta: '¿Qué parte de mi negocio puede hacer la IA desde mañana?', dato_a_buscar: '', caso: 'La dueña de una tienda anota durante un día cada pregunta que le llega por WhatsApp y descubre que casi todas son las mismas.' },
    { titulo: 'Día 2 · Tu primer asistente de WhatsApp', objetivo: 'Entender qué es un asistente de IA para WhatsApp, qué responde solo y cuándo pasa la conversación a una persona.', pregunta: '¿Cómo funciona un asistente de IA en el WhatsApp de mi negocio?', dato_a_buscar: '', caso: 'Un consultorio deja que el asistente responda horarios y precios, y que pase a la recepcionista lo que necesita criterio.' },
    { titulo: 'Día 3 · Responde en minutos, también a las 2 a. m.', objetivo: 'Ver cómo un agente atiende fuera de horario usando tu catálogo real y cuándo entrega la conversación a tu equipo.', pregunta: '¿Qué pasa con los clientes que escriben cuando estoy cerrado?', dato_a_buscar: '', caso: 'Un cliente escribe de madrugada para preguntar por un producto y recibe respuesta con la información del catálogo.' },
    { titulo: 'Día 4 · Las respuestas que siempre das, listas', objetivo: 'Escribir las respuestas base de tu negocio, el tono con el que hablas y las reglas de cuándo responde una persona.', pregunta: '¿Qué tiene que saber mi asistente para responder como yo?', dato_a_buscar: '', caso: 'Un restaurante escribe en una página sus respuestas de siempre: menú, horarios, reservas y domicilios.' },
    { titulo: 'Día 5 · Fichas y descripciones que venden', objetivo: 'Usar la IA para describir lo que vendes con claridad y honestidad a partir de fotos, y adaptarlo a cada red.', pregunta: '¿Cómo escribo descripciones que vendan sin exagerar?', dato_a_buscar: '', caso: 'Un vendedor sube la foto de un producto y la IA le propone una descripción que él corrige antes de publicarla.' },
    { titulo: 'Día 6 · Ordena tus clientes sin Excel', objetivo: 'Pasar tus clientes de la hoja de cálculo a un pipeline y saber qué hacer hoy con cada uno.', pregunta: '¿Cómo sé a quién llamar hoy y a quién no se me puede olvidar?', dato_a_buscar: '', caso: 'Una empresa de servicios mueve su lista de clientes a un pipeline con etapas y recordatorios.' },
    { titulo: 'Día 7 · Mide tu semana y decide el siguiente paso', objetivo: 'Revisar lo que hiciste en la semana, medir si tu asistente funciona y elegir qué automatizar después.', pregunta: '¿Qué hago ahora con lo que armé esta semana?', dato_a_buscar: '', caso: 'Un negocio revisa al final de la semana qué preguntas atendió el asistente y cuáles tuvo que pasar a una persona.' },
  ],
}

// Lo que enseña cada curso gratis (malla de cada curso en Academy) y lo que pregunta el diagnóstico: es el material del autor de cada día.
const material: string[][] = [
  ['Lo que más llega por WhatsApp suele ser lo mismo: precio, horario, ubicación, disponibilidad y cómo pagar.', 'El diagnóstico de AiUDA empieza con una sola pregunta: qué es lo que más te preguntan tus clientes por mensaje durante el día.'],
  ['Qué es un asistente de IA para WhatsApp y los beneficios de la atención automática para un negocio.', 'Cómo responde el agente, qué tipos de respuestas automáticas hay y su lógica.', 'Cuándo y cómo el agente pasa la conversación a una persona.', 'Cómo medir la efectividad del agente y qué resultados esperar con un asistente activo.'],
  ['Qué es un agente de WhatsApp con IA y la ventaja de atender las 24 horas.', 'Cómo se conecta el catálogo real del negocio para que el agente responda con información verdadera.', 'Cómo el agente transfiere la conversación a una persona cuando es necesario.'],
  ['Las respuestas automáticas siguen una lógica: el asistente responde con lo que tú le das y nada más.', 'Hay preguntas que necesitan criterio humano y deben pasar a una persona.'],
  ['Generar textos a partir de fotos con IA.', 'Describir con claridad y honestidad: qué incluir y qué evitar, con ejemplos de descripciones efectivas y no efectivas.', 'Preparar piezas para redes sociales y adaptar el texto a cada plataforma.'],
  ['Qué es un CRM y las limitaciones de las hojas de cálculo para manejar clientes.', 'Qué es un pipeline de ventas, sus estados y etapas.', 'Cargar los clientes desde la hoja de cálculo al CRM.', 'Qué hacer hoy con cada cliente según el pipeline, tareas y recordatorios, y cómo priorizar.'],
  ['Cómo medir la efectividad del asistente: qué preguntas atendió solo y cuáles pasó a una persona.', 'El diagnóstico gratis de AiUDA es una conversación por WhatsApp: empieza con qué es lo que más te preguntan tus clientes por mensaje durante el día.', 'Después del diagnóstico, AiUDA arma sistemas de IA a medida: asistentes de WhatsApp con bandeja compartida y CRM con IA.'],
]

const regalos: Regalo[] = [
  { id: 'asistente', palabra: 'ASISTENTE', tipo: 'enlace', capitulo: 1, titulo: 'Tu primer asistente de WhatsApp', descripcion: 'Curso gratis: mira en vivo cómo atiende y cuándo pasa a una persona.', url: curso('tu-primer-asistente-de-whatsapp-con-ia') },
  { id: 'madrugada', palabra: 'MADRUGADA', tipo: 'enlace', capitulo: 2, titulo: 'Responde también a las 2 a. m.', descripcion: 'Curso gratis: agente 24/7 con catálogo real (ejemplos inmobiliarios).', url: curso('responde-en-minutos-tambien-a-las-2-a-m') },
  { id: 'fichas', palabra: 'FICHAS', tipo: 'enlace', capitulo: 4, titulo: 'Fichas y descripciones que venden', descripcion: 'Curso gratis: textos honestos desde fotos (ejemplos de propiedades).', url: curso('fichas-y-descripciones-que-venden') },
  { id: 'clientes', palabra: 'CLIENTES', tipo: 'enlace', capitulo: 5, titulo: 'Ordena tus clientes sin Excel', descripcion: 'Curso gratis: de la hoja de cálculo a un pipeline, y qué hacer hoy.', url: curso('ordena-tus-clientes-sin-excel') },
  { id: 'diagnostico', palabra: 'DIAGNOSTICO', tipo: 'enlace', capitulo: 6, titulo: 'Diagnóstico gratis de tu negocio', descripcion: 'Una conversación por WhatsApp para ver qué puede hacer la IA por ti.', url: waDiagnostico },
]

const est = estimarLibroCompleto(brief, false)
console.log(`Costo de IA ≈ $${est.tipico_usd} (máx. $${est.maximo_usd}) · ${est.modelo}`)
if (process.argv.includes('--estimar')) process.exit(0)

let id = arg('id')
if (!id) {
  const { data, error } = await db.from('ebook_libros').insert({ titulo: esquema.titulo, brief, esquema, capitulos: esquema.capitulos.map((c) => ({ titulo: c.titulo, bajada: '', bloques: [], redactado: false })), hechos: [], estado: 'esquema', created_by: BYRON_AGENTE }).select('id').single()
  if (error) throw new Error(error.message)
  id = data.id as string
  console.log('Libro creado:', id)
}
const cargar = async () => (await db.from('ebook_libros').select('*').eq('id', id).single()).data as LibroFila
const sumar = async (usd: number, cambios: Record<string, unknown>) => {
  const f = await cargar()
  const { error } = await db.from('ebook_libros').update({ ...cambios, costo_ia_usd: Math.round((Number(f.costo_ia_usd || 0) + usd) * 10000) / 10000, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw new Error(error.message)
}
const pro = (f: LibroFila) => ({ ...(f.extras?.pro || {}), regalos, etiquetas: ['AiUDA', 'GUIA'], portada: { ...(f.extras?.pro?.portada || {}), etiqueta: 'Guía práctica gratis' } })

// --preparar: deja el libro listo para redactarlo en el Estudio de producción (la IA del CRM corre con Claude, cuya llave no sale de Vercel):
// esquema, el material de cada día (la pestaña «Material» del capítulo) y los regalos. Luego, en el Estudio: Redactar cada capítulo → Extras → Generar.
if (process.argv.includes('--preparar')) {
  const f = await cargar()
  const caps = esquema.capitulos.map((c, i) => ({ ...(f.capitulos[i] || { titulo: c.titulo, bajada: '', bloques: [], redactado: false }), material: material[i] }))
  const { error } = await db.from('ebook_libros').update({ brief, esquema, titulo: esquema.titulo, capitulos: caps, extras: { ...(f.extras || {}), pro: pro(f) }, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw new Error(error.message)
  console.log(`Preparado: ${caps.length} capítulos con su material y ${regalos.length} regalos.`)
  process.exit(0)
}

if (!process.argv.includes('--solo-generar')) {
  for (let i = 0; i < esquema.capitulos.length; i++) {
    const f = await cargar()
    if (f.capitulos[i]?.redactado) { console.log(`  ya redactado: ${esquema.capitulos[i].titulo}`); continue }
    let hecho = false
    for (let intento = 1; intento <= 3 && !hecho; intento++) {
      try {
        const r = await redactarCapitulo(brief, esquema, i, [], { agentId: BYRON_AGENTE, material: material[i] })
        const caps = [...f.capitulos]; caps[i] = r.capitulo
        await sumar(r.costo_usd, { capitulos: caps, estado: 'redaccion' })
        console.log(`  ✔ ${esquema.capitulos[i].titulo} · ${r.capitulo.bloques.length} bloques · $${r.costo_usd}`)
        hecho = true
      } catch (e) { console.log(`  intento ${intento} falló: ${(e as Error).message}`); if (intento === 3) throw e }
    }
  }
  const f = await cargar()
  const x = await redactarExtras(brief, esquema, f.capitulos, { agentId: BYRON_AGENTE })
  await sumar(x.costo_usd, { extras: { ...(f.extras || {}), ...x.extras, pro: pro(f) } })
  console.log(`  ✔ bienvenida, cierre y contraportada · $${x.costo_usd}`)
}

const f = await cargar()
console.log('Calidad:', puntajeCalidad(revisarCalidad(f)), revisarCalidad(f).filter((c) => c.nivel !== 'ok').map((c) => c.texto).join(' | '))
const r = await generarArchivos(f)
await db.from('ebook_libros').update({ archivos: r.archivos, paginas: r.paginas, estado: 'listo', updated_at: new Date().toISOString() }).eq('id', id)
console.log(`Listo: ${r.paginas} páginas · costo IA total $${(await cargar()).costo_ia_usd}`)
for (const a of r.archivos) console.log(' ', a.clave, a.url)
if (r.avisos.length) console.log('Avisos:', r.avisos.join(' | '))
