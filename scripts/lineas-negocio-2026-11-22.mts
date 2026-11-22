// Dirección general 2026-11-22 (2), aprobado por Byron: ofertas de captación por línea de negocio en las 3 marcas (docs/handoff/direccion-general.md).
// Escribe contenido.produccion.lineas_negocio en la ficha de cada marca. SOCIO, RENTA y OBRA de 321 quedan sin activar (activa: false) hasta que
// Byron apruebe sus textos: esas líneas salen como Guardar o Conversar, sin palabra.
// Uso: npx tsx scripts/lineas-negocio-2026-11-22.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')

const LINEAS: Record<string, unknown[]> = {
  '408e9218-163c-4845-9b30-d9fbf337d841': [   // 321
    { id: 'aportantes', nombre: 'Aportantes de terreno', publico: 'dueños de un terreno parado en Quito y los valles', regalo: 'revisión gratis de qué se puede construir en su terreno y cómo ganaría asociándose (formas en que le pagan su terreno)', palabras: ['POTENCIAL'], encuesta: '«¿Tienes un terreno sin usar en Quito o los valles?» → SÍ · NO · ES DE MI FAMILIA.', activa: true },
    { id: 'inversionistas', nombre: 'Inversionistas', publico: 'personas con capital que buscan rendimiento', regalo: 'números de un proyecto real de 321: costo, precio de venta, plazo y retorno, con su fuente', palabras: ['SOCIO'], encuesta: '«¿Invertirías en un proyecto inmobiliario?» → SÍ · TAL VEZ · YA INVIERTO.', activa: false },
    { id: 'captacion', nombre: 'Captación de propiedades', publico: 'quien quiere vender o arrendar su propiedad', regalo: 'estimación de valor gratis de su propiedad (y luego venta con exclusiva)', palabras: ['VALOR'], encuesta: '«¿Tienes una propiedad para vender o arrendar?» → VENDER · ARRENDAR · NO.', activa: true },
    { id: 'administracion', nombre: 'Administración y Airbnb', publico: 'dueños de un departamento vacío o mal arrendado', regalo: 'cuánto facturaría su departamento en Airbnb, con datos públicos de la zona y su fuente (y luego administración)', palabras: ['RENTA'], encuesta: '«¿Tu departamento está vacío o mal arrendado?» → VACÍO · ARRENDADO · NO TENGO.', activa: false },
    { id: 'cargotectura', nombre: 'Cargotectura de lujo', publico: 'dueños de terreno, ecuatorianos que viven afuera e inversionistas de playa', regalo: 'el precio de su casa de lujo en contenedores en su terreno', palabras: ['TERRENO', 'ECUADOR', 'AIRBNB'], encuesta: '«¿Tienes terreno?» → SÍ · AÚN NO · BUSCO.', activa: true },
    { id: 'construccion', nombre: 'Construcción y servicios', publico: 'quien va a construir o remodelar', regalo: 'la lista de qué revisar antes de construir (y luego presupuesto en 72 h, diseño y crédito acompañado)', palabras: ['OBRA'], encuesta: '«¿Vas a construir o remodelar este año?» → CONSTRUIR · REMODELAR · AÚN NO.', activa: false },
  ],
  'a08afc6b-f987-4275-9bf5-1e837824a2db': [   // Byron
    { id: 'sistemas', nombre: 'Sistemas IA para constructoras e inmobiliarias', publico: 'dueños de constructora o inmobiliaria', regalo: 'te muestro por dentro el sistema de mi constructora (y luego diagnóstico y sistema)', palabras: ['SISTEMA'], encuesta: '«¿Tu constructora ya usa IA?» → NADA · CHATGPT · MÁS.', activa: true },
    { id: 'desarrollo', nombre: 'Desarrollo inmobiliario', publico: 'quien quiere empezar o crecer como desarrollador', regalo: '30 ideas de contenido y el plan de lanzamiento de una preventa (y luego mentoría de 90 días o factibilidad)', palabras: ['IDEAS'], encuesta: '«¿Ya desarrollaste tu primer proyecto?» → SÍ · EN CAMINO · QUIERO EMPEZAR.', activa: true },
    { id: 'socios', nombre: 'Socios de proyecto', publico: 'inversionistas que buscan un desarrollador', regalo: 'las preguntas que hay que hacer antes de poner tu dinero con un desarrollador', palabras: ['SOCIO', 'PREGUNTAS'], encuesta: '«¿Pondrías tu dinero en el proyecto de otro?» → SÍ · DEPENDE · NO.', activa: true },
  ],
  '434a1df5-96c0-4a5d-9203-6606fbf8557f': [   // AiUDA
    { id: 'sistemas', nombre: 'Sistemas IA a medida', publico: 'dueños de negocio', regalo: 'diagnóstico gratis de su negocio (y luego iAgente o CRM)', palabras: ['DIAGNOSTICO'], encuesta: '«¿Ya usas IA en tu negocio?» → NADA · CHATGPT · MÁS.', activa: true },
    { id: 'academy', nombre: 'Academy', publico: 'personas en nivel básico de IA', regalo: 'el curso gratis «Tu primer asistente de WhatsApp con IA» (y luego el Taller de Prompting)', palabras: ['ASISTENTE'], encuesta: '«¿Tu WhatsApp ya responde solo?» → SÍ · NO · QUIERO.', activa: true },
    { id: 'kit', nombre: 'Kit de reels', publico: 'corredores inmobiliarios', regalo: '1 plantilla de reel gratis (y luego el kit de $25)', palabras: ['KIT'], encuesta: '«¿Eres corredor inmobiliario?» → SÍ · NO · EMPEZANDO.', activa: true },
    { id: 'ebooks', nombre: 'Ebooks', publico: 'personas que aprenden solas', regalo: '1 capítulo gratis (y luego el ebook)', palabras: ['EBOOK'], encuesta: '«¿Cómo aprendes mejor?» → LEYENDO · VIDEOS · LAS DOS.', activa: true },
  ],
}

for (const [id, lineas] of Object.entries(LINEAS)) {
  const { data: m } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('id', id).single()
  if (!m) { console.log('no está', id); continue }
  const pr = (m as any).contenido.produccion
  console.log(m.nombre, '· líneas:', (lineas as any[]).map((l) => `${l.id}(${l.palabras.join('/')}${l.activa ? '' : ', sin activar'})`).join(' '), pr.lineas_negocio ? '(reemplaza)' : '')
  if (!aplicar) continue
  const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...(m as any).contenido, produccion: { ...pr, lineas_negocio: lineas } } }).eq('id', id)
  console.log(error ? `error: ${error.message}` : 'aplicado')
  await new Promise((r) => setTimeout(r, 500))
}
