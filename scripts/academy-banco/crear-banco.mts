// Crea el BANCO DE CURSOS GRATIS en Academy (docs/17-banco-cursos-gratis.md): borradores completos con precio $0, ordenados por nivel de
// complejidad (primero los más complejos). Cada curso trae malla y contenido/landing/anuncio generados con IA (modelo económico).
//   npx --yes tsx --env-file=.env.local scripts/academy-banco/crear-banco.mts --estimar     → solo muestra el costo
//   npx --yes tsx --env-file=.env.local scripts/academy-banco/crear-banco.mts                → crea (se salta los que ya existen)
//   ... --solo=<parte del título>                                                           → crea solo los que coincidan
import { getServiceClient } from '../../src/lib/supabase'
import { estimar, generarContenido, generarMalla, type ParametrosCurso } from '../../src/lib/academy/ia'
import { slugUnico } from '../../src/lib/academy/servidor'

type Linea = 'general' | 'agentes' | 'empresarios'
interface Def { titulo: string; nivel: 1 | 2 | 3 | 4 | 5; linea: Linea; tema: string; perfil: string; sistema: string; puente: string }

const D: Def[] = [
  // ───────── Nivel 5
  { titulo: 'Avalúo con datos reales', nivel: 5, linea: 'general', tema: 'Cómo se calcula el valor de un inmueble con datos reales: método comparativo y método de costo, y cómo un sistema lo hace en minutos con trazabilidad.', perfil: 'Dueños de negocios, inversionistas, agentes y profesionales que necesitan saber cuánto vale un inmueble', sistema: 'módulo de Avalúos (comparables, costo de construcción, marco legal)', puente: 'consultoría de avalúos y valoración con datos' },
  { titulo: 'Cómo se arma un sistema como el de 321', nivel: 5, linea: 'general', tema: 'La arquitectura de un sistema operativo con IA para una empresa: CRM, agentes de WhatsApp y de voz, marketing, datos y automatizaciones, y cómo se conectan entre sí.', perfil: 'Dueños de empresa y equipos que quieren entender qué se necesita para operar con IA de verdad', sistema: 'todo el sistema 321 en vivo (CRM, agentes, marketing, datos, automatizaciones)', puente: 'consultoría y compra del sistema operativo con IA' },
  { titulo: 'El sistema operativo de tu inmobiliaria', nivel: 5, linea: 'empresarios', tema: 'Cómo es una inmobiliaria que opera con CRM, agentes de IA, marketing y datos conectados: del anuncio al cierre y a la administración, con tableros que avisan lo importante.', perfil: 'Dueños y gerentes de inmobiliarias, constructoras y administradoras', sistema: 'CRM, agente de WhatsApp, marketing, avalúos, obras y gerentes de IA', puente: 'compra del sistema operativo con IA para la inmobiliaria' },
  // ───────── Nivel 4
  { titulo: 'Un agente de voz que llama a tus clientes', nivel: 4, linea: 'general', tema: 'Cómo un agente de voz con IA llama, califica y agenda con clientes, y qué se necesita para ponerlo a funcionar sin perder la parte humana.', perfil: 'Dueños de negocios y equipos comerciales con muchos contactos por atender', sistema: 'agente de voz (llamadas salientes y entrantes) y su registro de reuniones', puente: 'consultoría de agentes de voz' },
  { titulo: 'Tu gerente de IA: directores que te avisan lo importante', nivel: 4, linea: 'general', tema: 'Un equipo de gerentes de IA (ventas, marketing, operaciones, finanzas) que miran tu negocio todos los días y te avisan, o te llaman, cuando algo importa.', perfil: 'Dueños de empresa que quieren dejar de revisar todo a mano', sistema: 'Super agente y gerentes de IA, notificaciones y reuniones con dirección', puente: 'sistema operativo con IA' },
  { titulo: 'Seguimiento que no persigue: WhatsApp y voz que califican', nivel: 4, linea: 'agentes', tema: 'Cómo dar seguimiento a cada interesado sin ser pesado: secuencias de WhatsApp dentro de la ventana permitida y un agente de voz que califica antes de que el agente humano llame.', perfil: 'Agentes y corredores inmobiliarios con muchos leads', sistema: 'seguimientos automáticos y agente de voz', puente: 'consultoría de seguimiento comercial' },
  { titulo: 'Controla tu obra con IA: fases, presupuesto y avance', nivel: 4, linea: 'empresarios', tema: 'Cómo llevar una obra con orden: fases, presupuesto preliminar y definitivo, registros con foto, avance global y reportes al propietario, apoyado por IA.', perfil: 'Constructores, desarrolladores y propietarios que supervisan obras', sistema: 'módulo de Obras (fases, registros, presupuesto, enlace público)', puente: 'consultoría de control de obra' },
  { titulo: 'Tu gerente de IA para la inmobiliaria', nivel: 4, linea: 'empresarios', tema: 'Los indicadores que importan en una inmobiliaria (leads, respuesta, cierre, cartera) leídos por un gerente de IA que te avisa de lo urgente y propone qué hacer.', perfil: 'Dueños y gerentes de inmobiliarias', sistema: 'panel Hoy, lecturas, gerentes de IA y notificaciones', puente: 'sistema operativo con IA' },
  // ───────── Nivel 3
  { titulo: 'Un mes de contenido en redes en una hora', nivel: 3, linea: 'general', tema: 'Cómo planificar y producir un mes de publicaciones con IA: estrategia, calendario, piezas aprobadas por una persona y publicación programada.', perfil: 'Emprendedores y equipos de marketing con poco tiempo', sistema: 'Marketing IA (estrategia, calendario, motor de contenido, aprobación)', puente: 'consultoría de marketing con IA' },
  { titulo: 'Lee el mercado con datos oficiales', nivel: 3, linea: 'general', tema: 'Dónde buscar y cómo leer datos oficiales (INEC, Banco Central, municipio) para decidir con cifras que se pueden verificar, y cómo un sistema los trae ya ordenados.', perfil: 'Dueños de negocios e inversionistas que deciden con datos', sistema: 'módulos de Mercado y Municipio con fuente en cada dato', puente: 'consultoría de inteligencia de mercado' },
  { titulo: 'Capta propietarios, no solo compradores', nivel: 3, linea: 'agentes', tema: 'Cómo encontrar y abordar a propietarios que quieren vender o arrendar: prospección inteligente, perfil del inmueble y primer mensaje que no suena a spam.', perfil: 'Agentes y corredores inmobiliarios', sistema: 'módulo de Prospección', puente: 'consultoría de captación' },
  { titulo: 'Cuánto vale de verdad esta propiedad', nivel: 3, linea: 'agentes', tema: 'Cómo explicarle a un propietario cuánto vale su propiedad con comparables y costo de reposición, sin tecnicismos y con argumentos que se pueden defender.', perfil: 'Agentes y corredores inmobiliarios', sistema: 'Avalúos (comparativo y costo)', puente: 'consultoría de avalúos' },
  { titulo: 'Lee el mercado de Quito con datos', nivel: 3, linea: 'empresarios', tema: 'Precios, oferta y zonas del mercado inmobiliario de Quito leídos con datos del municipio y del propio inventario, para decidir dónde comprar, construir o vender.', perfil: 'Desarrolladores, inversionistas y gerentes de inmobiliarias', sistema: 'Mercado, Municipio e Índice', puente: 'consultoría de inversión' },
  { titulo: 'Factibilidad de un proyecto en una hora', nivel: 3, linea: 'empresarios', tema: 'Cómo evaluar si un proyecto inmobiliario conviene: costos, ingresos, rentabilidad y escenarios, con una herramienta que hace las cuentas y muestra sus supuestos.', perfil: 'Desarrolladores e inversionistas', sistema: 'módulos de Factibilidad e Inversión', puente: 'consultoría de factibilidad' },
  // ───────── Nivel 2
  { titulo: 'Recupera a quienes no contestaron', nivel: 2, linea: 'general', tema: 'Cómo retomar la conversación con quienes dejaron de responder: secuencias de seguimiento por WhatsApp dentro de la ventana permitida, con mensajes útiles y no insistentes.', perfil: 'Dueños de negocios y vendedores', sistema: 'seguimientos automáticos y secuencias', puente: 'consultoría de seguimiento' },
  { titulo: 'Tu anuncio en Meta en 20 minutos', nivel: 2, linea: 'general', tema: 'Cómo pasar de la idea a un anuncio listo para Meta: pieza gráfica vectorial, texto, formato y destino, sin diseñador.', perfil: 'Emprendedores y equipos de marketing', sistema: 'Marketing → Diseño vectorial y Publicidad', puente: 'consultoría de publicidad' },
  { titulo: 'Del lead al cierre: el pipeline del agente inmobiliario', nivel: 2, linea: 'agentes', tema: 'Cómo ordenar a cada interesado en un pipeline y saber qué mirar cada día para cerrar más, con lecturas que explican qué hacer con cada número.', perfil: 'Agentes y corredores inmobiliarios', sistema: 'CRM y pipeline con lecturas', puente: 'consultoría de CRM' },
  { titulo: 'Anuncios de propiedades en Meta sin diseñador', nivel: 2, linea: 'agentes', tema: 'Cómo crear anuncios de propiedades con fotos y datos reales (precio, ubicación, características) y subirlos a Meta con el formato correcto.', perfil: 'Agentes y corredores inmobiliarios', sistema: 'Diseño vectorial con propiedades y Publicidad', puente: 'consultoría de marketing inmobiliario' },
  { titulo: 'Administra alquileres y Airbnb con IA', nivel: 2, linea: 'empresarios', tema: 'Cómo llevar la administración de alquileres y alojamientos: calendario, check-in autónomo, mantenimiento y reportes al propietario, con apoyo de IA.', perfil: 'Administradores de propiedades y dueños de alojamientos', sistema: 'Admin Airbnb (calendario, mantenimiento, enlace público)', puente: 'consultoría de administración' },
  // ───────── Nivel 1
  { titulo: 'Tu primer asistente de WhatsApp con IA', nivel: 1, linea: 'general', tema: 'Cómo un asistente de IA atiende por WhatsApp a tus clientes a cualquier hora: qué responde, cuándo pasa a una persona y qué resultados da. Demostración en vivo.', perfil: 'Dueños de negocios que reciben muchos mensajes', sistema: 'agente de WhatsApp con Chatwoot', puente: 'Taller de Prompting y consultoría de agente propio' },
  { titulo: 'Ordena tus clientes sin Excel', nivel: 1, linea: 'general', tema: 'Cómo pasar de una hoja de cálculo a un CRM con pipeline: dónde quedan tus clientes, qué sigue con cada uno y qué hacer hoy.', perfil: 'Emprendedores y pequeños equipos de ventas', sistema: 'CRM y pipeline', puente: 'consultoría de CRM' },
  { titulo: 'Responde en minutos, también a las 2 a.m.', nivel: 1, linea: 'agentes', tema: 'Cómo un agente de WhatsApp con IA atiende a compradores y arrendatarios con el catálogo real de propiedades, a cualquier hora, y pasa a una persona cuando hace falta.', perfil: 'Agentes y corredores inmobiliarios', sistema: 'agente de WhatsApp con el catálogo de propiedades', puente: 'Taller de Prompting y consultoría de agente propio' },
  { titulo: 'Fichas y descripciones que venden', nivel: 1, linea: 'agentes', tema: 'De las fotos al texto del portal en 10 minutos: cómo describir una propiedad con claridad y honestidad, y cómo preparar las piezas para redes.', perfil: 'Agentes y corredores inmobiliarios', sistema: 'Propiedades y generador de piezas', puente: 'Taller de Prompting' },
]

const NIVEL_TXT = { 1: 'Principiante', 2: 'Principiante', 3: 'Intermedio', 4: 'Avanzado', 5: 'Avanzado' } as const
// Quién puede inscribirse según el nivel de IA (diagnóstico). Ningún curso es «para todos» (Byron, 2026-10-07): 1 = desde cero y básico · 2 = solo básico · 3 = solo intermedio · 4 = intermedio y avanzado · 5 = solo avanzado.
const RANGO = { 1: { min: 0, max: 30 }, 2: { min: 20, max: 30 }, 3: { min: 31, max: 67 }, 4: { min: 31, max: 100 }, 5: { min: 67, max: 100 } } as const
const HORAS = { 1: 2, 2: 2, 3: 3, 4: 3, 5: 4 } as const
const ESTILOS_POR_LINEA: Record<Linea, string[]> = { general: ['aurora', 'tecnologico', 'minimalista', 'vibrante'], agentes: ['conversion', 'corporativo', 'kraft', 'vibrante'], empresarios: ['lujo', 'corporativo', 'editorial', 'sereno'] }

const estimarSolo = process.argv.includes('--estimar')
const solo = process.argv.find((a) => a.startsWith('--solo='))?.slice(7).toLowerCase()
const db = getServiceClient()

if (estimarSolo) {
  const m = await estimar('malla', 'economico', 900), c = await estimar('contenido', 'economico', 900 + 2600)
  const porCurso = m.costo_tipico_usd + c.costo_tipico_usd, maxCurso = m.costo_maximo_usd + c.costo_maximo_usd
  console.log(`${D.length} cursos · por curso ≈ $${porCurso.toFixed(4)} (máx. $${maxCurso.toFixed(4)}) · TOTAL ≈ $${(porCurso * D.length).toFixed(3)} (máx. $${(maxCurso * D.length).toFixed(3)}) · gasto del mes $${m.gasto_mes_usd} de $${m.tope_mes_usd}`)
  process.exit(0)
}

const { data: org } = await db.from('academy_organizaciones').select('id,nombre')
const orgAiuda = org?.find((o) => o.nombre === 'AiUDA')?.id, org321 = org?.find((o) => /321/.test(o.nombre))?.id
const { data: facs } = await db.from('academy_facilitadores').select('id,nombre').eq('nombre', 'Byron Cujano').limit(1)
const facId = facs?.[0]?.id
if (!facId) throw new Error('No encuentro al facilitador Byron Cujano')

let creados = 0, saltados = 0, costoTotal = 0
for (const [i, d] of D.entries()) {
  if (solo && !d.titulo.toLowerCase().includes(solo)) continue
  const orden = i + 1
  const { data: ya } = await db.from('academy_cursos').select('id').eq('titulo', d.titulo).maybeSingle()
  if (ya) { console.log(`= ya existe: ${d.titulo}`); saltados++; continue }
  const enfoque = `Curso GRATUITO en línea de ${HORAS[d.nivel]} horas. Muestra el ${d.sistema} funcionando en vivo y deja claro qué se logra y cuánto vale. NO enseñes paso a paso el método del taller de prompting de pago; cada módulo debe poder verse como una demostración con una práctica corta. Sin precios, sin promesas de ingresos y sin cifras inventadas. Siguiente paso natural: ${d.puente}.`
  const p: ParametrosCurso = { tema: d.tema, duracion_horas: HORAS[d.nivel], sesiones: HORAS[d.nivel] > 2 ? 2 : 1, modalidad: 'en línea', asistentes: 100, nivel: NIVEL_TXT[d.nivel], perfil: d.perfil, objetivo: `Que la persona vea el resultado con un caso real y decida dar el siguiente paso: ${d.puente}.`, enfoque, dicta: 'Byron Cujano', lugar: 'En línea' }
  const inicio = Date.now()
  const malla = await generarMalla(p, { modelo: 'economico' })
  const gen = await generarContenido(p, malla, { modelo: 'economico' })
  const es321 = d.linea !== 'general'
  const estilos = ESTILOS_POR_LINEA[d.linea]
  const { data: c, error } = await db.from('academy_cursos').insert({
    slug: await slugUnico(d.titulo), titulo: d.titulo, tema: d.tema, duracion_horas: HORAS[d.nivel], sesiones: p.sesiones, modalidad: 'en línea', lugar: 'En línea', cupo: 100,
    nivel: NIVEL_TXT[d.nivel], perfil_asistente: d.perfil, objetivo: p.objetivo, dicta_marca: es321 ? '321' : 'aiuda', dicta_nombre: es321 ? '321 Soluciones Inmobiliarias' : 'AiUDA',
    estilo: estilos[i % estilos.length], estado: 'borrador', facilitador_ids: [facId], organizacion_id: (es321 ? org321 : orgAiuda) || null,
    malla, contenido: { ...gen.contenido, madurez_maxima: RANGO[d.nivel].max, madurez_minima: RANGO[d.nivel].min, banco: { orden, nivel: d.nivel, linea: d.linea, puente: d.puente, sistema: d.sistema } },
    landing: gen.landing, anuncio: gen.anuncio, wa_mensaje: gen.wa_mensaje || null, objetivo_negocio: 'consultorias',
  }).select('id,slug').single()
  if (error) { console.log(`✗ ${d.titulo}: ${error.message}`); continue }
  const pr = await db.from('academy_precios').insert({ curso_id: c.id, nombre: 'Gratis', orden: 1, precio: 0, precio_lista: null, iva_pct: 0, desde: null, hasta: null, activo: true })
  if (pr.error) console.log(`  ! precio: ${pr.error.message}`)
  creados++
  console.log(`✓ [nivel ${d.nivel} · ${d.linea}] ${d.titulo} → /${c.slug} · ${malla.length} módulos · ${((Date.now() - inicio) / 1000).toFixed(0)} s`)
}
const { data: uso } = await db.from('ia_uso').select('costo_usd').in('modulo', ['academy_malla', 'academy_contenido']).gte('created_at', new Date(Date.now() - 3 * 3600 * 1000).toISOString())
costoTotal = (uso || []).reduce((t, x) => t + Number(x.costo_usd || 0), 0)
console.log(`\nCreados: ${creados} · ya existían: ${saltados} · gasto de IA de las últimas 3 h (malla + contenido): $${costoTotal.toFixed(4)}`)
