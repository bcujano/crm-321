// «Líneas y ofertas» (dirección general 2026-11-22 (3)): carga la matriz de ofertas como PROPUESTA en marketing_recursos.
// Una palabra = un regalo = una línea = una marca. Crea las ofertas que faltan, renombra PLANOS → PRECIO y REELS → KIT, archiva SUITE y
// TERRENO (pasan a palabras viejas de PRECIO), deja cada oferta en una sola marca y reasigna las palabras viejas según la matriz.
//   --aplicar   escribe (sin esto, simulacro: muestra lo que cambiaría y los choques)
//   --lineas    además cuelga cada oferta de su línea (necesita sql/116)
//   --activar   deja activas las que ya corrían en la producción: POTENCIAL, VALOR, KIT, DIAGNOSTICO, ASISTENTE, SISTEMA
//               (solo después de reiniciar el estudio con postpro 70daa48)
// Uso: npx tsx scripts/lineas-ofertas-2026-11-22.mts [--aplicar] [--lineas] [--activar]
import fs from 'fs'
import { problemasDe, normalPalabra, type Recurso } from '../src/lib/marketing/recursos'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar'), conLineas = process.argv.includes('--lineas'), activar = process.argv.includes('--activar')
const pausa = () => new Promise((r) => setTimeout(r, 400))   // regla H: de a una, con pausa

const M321 = '408e9218-163c-4845-9b30-d9fbf337d841', BYRON = 'a08afc6b-f987-4275-9bf5-1e837824a2db', AIUDA = '434a1df5-96c0-4a5d-9203-6606fbf8557f'
const ACTIVAS = ['POTENCIAL', 'VALOR', 'KIT', 'DIAGNOSTICO', 'ASISTENTE', 'SISTEMA']
const RESP = '¡Listo! Te escribí por mensaje directo 📩'

const p321 = async (nombre: string) => (await db.from('catalogo_321').select('id').eq('nombre', nombre).limit(1)).data?.[0]?.id as string | undefined
const pAiuda = async (codigo: string) => (await db.from('catalogo_aiuda').select('id').eq('codigo', codigo).limit(1)).data?.[0]?.id as string | undefined
const pCurso = async (slug: string) => (await db.from('academy_cursos').select('id').eq('slug', slug).limit(1)).data?.[0]?.id as string | undefined

type Spec = Partial<Recurso> & { palabra: string; marca: string; linea: string; de?: string; producto?: [Recurso['producto_tabla'], string | undefined] }
const MATRIZ: Spec[] = [
  // 321
  { palabra: 'CASA', marca: M321, linea: 'cargotectura', alias: ['ECUADOR', 'CONTENEDOR'] },
  { palabra: 'PRECIO', de: 'PLANOS', marca: M321, linea: 'cargotectura', nombre: 'Qué casa te cabe en tu terreno y cuánto cuesta', alias: ['TERRENO', 'AIRBNB', 'SUITE', 'GLAMPING', 'PLANOS', 'PLANO'],
    nota: 'Falta el «dale» de Byron al privado (era el de PLANOS).' },
  { palabra: 'POTENCIAL', marca: M321, linea: 'aportantes', tipo: 'reunion', nombre: 'Revisión de qué se construye en tu terreno y cómo te pagan si te asocias (videollamada de 20 min)',
    producto: ['catalogo_321', await p321('Desarrollo integral de proyectos')], alias: ['APORTE', 'LOTE', 'PREDIO', 'PARADO'],
    mensaje_privado: 'Hola, gracias por comentar POTENCIAL. Mándanos la ubicación (o la clave catastral) y cuánto mide tu terreno. Revisamos sin costo qué permite la normativa en ese terreno y te contamos cómo sería aportarlo a un proyecto de 321.',
    respuesta_publica: '¡Listo! Te escribí por privado para revisar tu terreno 📩', preguntas: ['¿Dónde está tu terreno y cuánto mide?', '¿Tiene escrituras a tu nombre?'], entrega_tras_preguntas: false },
  { palabra: 'RETORNO', marca: M321, linea: 'inversionistas', tipo: 'reunion', nombre: 'Números de un proyecto real: cabaña Airbnb en Olón (14,85 % y 16,09 % al año, con fuentes)',
    producto: ['catalogo_321', await p321('Desarrollo integral de proyectos')], alias: ['INVERSION', 'LIQUIDEZ'],
    mensaje_privado: '¡Hola! Gracias por comentar RETORNO. Te paso los números de un proyecto real de 321. Para empezar: ¿cuánto capital piensas invertir y en qué plazo?',
    respuesta_publica: RESP, preguntas: ['¿Cuánto capital piensas invertir y en qué plazo?'], nota: 'Falta el «dale» de Byron al privado y el documento con los números como enlace (Plan estratégico bc343ba9).' },
  { palabra: 'VALOR', marca: M321, linea: 'captacion', tipo: 'diagnostico', nombre: 'Estimación de valor de tu propiedad, gratis',
    producto: ['catalogo_321', await p321('Corretaje de venta (con exclusiva)')], alias: [],
    mensaje_privado: 'Hola, gracias por comentar VALOR. Para estimar el valor de tu propiedad: ¿la quieres vender o arrendar?',
    respuesta_publica: 'Te escribí por privado para estimar el valor de tu propiedad, gratis.', preguntas: ['¿La quieres vender o arrendar?', '¿Dónde está y cuántos metros tiene?'], entrega_tras_preguntas: false },
  { palabra: 'RENTA', marca: M321, linea: 'administracion', tipo: 'diagnostico', nombre: 'Cuánto facturaría tu departamento en Airbnb (datos públicos con fuente)',
    producto: ['catalogo_321', await p321('Administración de Airbnb (renta corta)')], alias: ['ARRIENDO', 'OCUPACION', 'ANFITRION'],
    mensaje_privado: '¡Hola! Gracias por comentar RENTA. ¿En qué zona está tu departamento y cuántas habitaciones tiene?',
    respuesta_publica: RESP, preguntas: ['¿En qué zona está tu departamento y cuántas habitaciones tiene?'], nota: 'Falta el «dale» de Byron. Sin dato de Quito y valles: solo zonas con fuente.' },
  { palabra: 'PRESUPUESTO', marca: M321, linea: 'construccion', tipo: 'reunion', nombre: 'Qué revisar antes de construir → presupuesto en 72 h',
    producto: ['catalogo_321', await p321('Presupuesto de obra con análisis de precios unitarios')], alias: ['REMODELA'],
    mensaje_privado: '¡Hola! Gracias por comentar PRESUPUESTO. ¿Qué vas a construir o remodelar y dónde?',
    respuesta_publica: RESP, preguntas: ['¿Qué vas a construir o remodelar y dónde?', '¿Para cuándo lo necesitas?'], nota: 'Falta el «dale» de Byron y la lista «qué revisar antes de construir» como enlace.' },
  // Byron
  { palabra: 'SISTEMA', marca: BYRON, linea: 'sistemas', alias: ['SINEXCEL', 'SEGUIMIENTO'], entrega_tras_preguntas: false },
  { palabra: 'LANZAMIENTO', marca: BYRON, linea: 'desarrollo', alias: ['IDEAS', 'PREVENTA'] },
  { palabra: 'MERCADO', marca: BYRON, linea: 'desarrollo', alias: [] },
  { palabra: 'CREDITO', marca: BYRON, linea: 'desarrollo', alias: ['PUENTE'] },
  { palabra: 'ANTEPROYECTO', marca: BYRON, linea: 'desarrollo', alias: ['CROQUIS', 'CABIDA'] },
  { palabra: 'OBRA', marca: BYRON, linea: 'desarrollo', alias: ['ARRANQUE'] },
  { palabra: 'ENTREGA', marca: BYRON, linea: 'desarrollo', alias: [] },
  { palabra: 'PROYECTO', marca: BYRON, linea: 'desarrollo', alias: ['GUION'] },
  { palabra: 'INVERSIONISTAS', marca: BYRON, linea: 'desarrollo', alias: ['INVERSIONISTA'] },
  { palabra: 'PREGUNTAS', marca: BYRON, linea: 'socios', tipo: 'landing', nombre: 'Las preguntas antes de poner tu dinero con un desarrollador',
    producto: ['catalogo_321', await p321('Desarrollo integral de proyectos')], alias: ['FIDEICOMISO'],
    mensaje_privado: '¡Hola! Gracias por comentar PREGUNTAS. ¿Ya tienes un proyecto en mente para poner tu dinero?',
    respuesta_publica: RESP, preguntas: ['¿Ya tienes un proyecto en mente para poner tu dinero?'], nota: 'Falta la página del regalo.' },
  // AiUDA
  // KIT ya está aprobado (Byron, 22-nov: el kit de $25 solo en AiUDA): no se tocan sus textos ni su regalo
  { palabra: 'KIT', marca: AIUDA, linea: 'kit', alias: ['REELS', 'VERTICAL'] },
  { palabra: 'DIAGNOSTICO', marca: AIUDA, linea: 'sistemas', tipo: 'diagnostico', nombre: 'Diagnóstico gratis de tu negocio', producto: ['catalogo_aiuda', await pAiuda('IAGENTE_WA')], alias: ['IAGENTE'],
    mensaje_privado: '¡Hola! Gracias por responder DIAGNOSTICO. Para empezar tu diagnóstico gratis: ¿qué es lo que más te preguntan tus clientes por mensaje durante el día?',
    respuesta_publica: '¡Recibido! Te escribo por privado para tu diagnóstico gratis.', preguntas: ['¿Qué es lo que más te preguntan tus clientes por mensaje durante el día?'], entrega_tras_preguntas: false,
    nota: 'Diagnóstico por conversación (la página de diagnóstico es la de SISTEMA, de Byron).' },
  { palabra: 'ASISTENTE', marca: AIUDA, linea: 'academy', alias: ['AGENTE', 'WHATSAPP'], producto: ['academy_cursos', await pCurso('taller-prompting')], entrega_tras_preguntas: false },
  { palabra: 'FICHAS', marca: AIUDA, linea: 'academy', alias: ['VITRINA', 'PRODUCTO', 'DETALLE'], producto: ['academy_cursos', await pCurso('taller-prompting')] },
  { palabra: 'MADRUGADA', marca: AIUDA, linea: 'academy', alias: ['2AM'], producto: ['academy_cursos', await pCurso('taller-prompting')] },
  { palabra: 'CLIENTES', marca: AIUDA, linea: 'academy', alias: ['CUADERNO'], producto: ['academy_cursos', await pCurso('taller-prompting')] },
  { palabra: 'PROMPTING', marca: AIUDA, linea: 'academy', alias: ['TECLADO', 'DATOS', 'PROMPT'] },
  { palabra: 'GUIA', marca: AIUDA, linea: 'ebooks', alias: ['EBOOK'], nota: 'Falta el enlace de entrega del ebook «Tu negocio con IA en 7 días».' },
]
const ARCHIVAR = ['SUITE', 'TERRENO']

const { data: actuales } = await db.from('marketing_recursos').select('*')
const porPalabra = new Map(((actuales || []) as Recurso[]).map((r) => [r.palabra, r]))
// Lo que queda después: para revisar choques con la misma regla de la pantalla
const final: Recurso[] = []
const cambios: { id?: string; fila: Record<string, unknown>; nueva: boolean; palabra: string }[] = []
for (const s of MATRIZ) {
  const previo = (s.de && porPalabra.get(s.de)) || porPalabra.get(s.palabra)
  const fila: Record<string, unknown> = { palabra: s.palabra, marcas: [s.marca], alias: (s.alias || []).map(normalPalabra) }
  for (const k of ['nombre', 'tipo', 'mensaje_privado', 'respuesta_publica', 'preguntas', 'entrega_tras_preguntas', 'nota'] as const) if (s[k] !== undefined) fila[k] = s[k]
  if (s.producto?.[1]) { fila.producto_tabla = s.producto[0]; fila.producto_id = s.producto[1] }
  if (!previo) Object.assign(fila, { estado: 'propuesta', orden: 100 + MATRIZ.indexOf(s) * 10 })
  cambios.push({ id: previo?.id, fila, nueva: !previo, palabra: s.palabra })
  final.push({ ...(previo || {} as Recurso), ...(fila as Partial<Recurso>), id: previo?.id || `nuevo-${s.palabra}`, estado: (previo?.estado || 'propuesta') } as Recurso)
}
for (const r of (actuales || []) as Recurso[]) if (!MATRIZ.some((s) => s.palabra === r.palabra || s.de === r.palabra) && !ARCHIVAR.includes(r.palabra) && r.estado !== 'archivado') final.push(r)
let choques = 0
for (const r of final) { const p = problemasDe(r, final); if (p.length) { choques++; console.log('CHOQUE', r.palabra, p) } }
console.log(`${cambios.filter((c) => c.nueva).length} nuevas, ${cambios.filter((c) => !c.nueva).length} actualizadas, archivar ${ARCHIVAR.join(', ')}; choques: ${choques}`)
for (const c of cambios) console.log(c.nueva ? '+' : '~', c.palabra, '| marca', String((c.fila.marcas as string[])[0]).slice(0, 4), '| viejas', (c.fila.alias as string[]).join(',') || '—')
if (choques) { console.log('Hay choques: no se escribe nada.'); process.exit(1) }

if (aplicar && !process.argv.includes('--solo-activar')) {   // --solo-activar: no reescribe ofertas (pudieron editarse en pantalla)
  for (const p of ARCHIVAR) { const r = porPalabra.get(p); if (r && r.estado !== 'archivado') { const { error } = await db.from('marketing_recursos').update({ estado: 'archivado', actualizado_en: new Date().toISOString() }).eq('id', r.id); console.log('archivada', p, error?.message || ''); await pausa() } }
  // Primero las que cambian de palabra (liberan la suya), después el resto
  for (const c of [...cambios].sort((a, b) => Number(!!b.id && b.palabra !== (porPalabra.get(b.palabra)?.palabra)) - Number(!!a.id && a.palabra !== porPalabra.get(a.palabra)?.palabra))) {
    const { error } = c.id ? await db.from('marketing_recursos').update({ ...c.fila, actualizado_en: new Date().toISOString() }).eq('id', c.id) : await db.from('marketing_recursos').insert(c.fila)
    console.log(c.nueva ? 'creada' : 'actualizada', c.palabra, error?.message || ''); await pausa()
  }
}
if (conLineas) {
  const { data: lineas, error } = await db.from('marketing_lineas').select('id,marca_id,clave')
  if (error) { console.log('Sin la tabla de líneas (falta pegar sql/116):', error.message); process.exit(1) }
  const { data: recs } = await db.from('marketing_recursos').select('id,palabra,linea_id').neq('estado', 'archivado')
  for (const s of MATRIZ) {
    const l = (lineas || []).find((x: { marca_id: string; clave: string }) => x.marca_id === s.marca && x.clave === s.linea)
    const r = (recs || []).find((x: { palabra: string }) => x.palabra === s.palabra)
    if (!l || !r) { console.log('sin línea u oferta', s.palabra, s.linea); continue }
    if (r.linea_id === l.id) continue
    console.log('línea', s.palabra, '→', s.linea)
    if (aplicar) { await db.from('marketing_recursos').update({ linea_id: l.id }).eq('id', r.id); await pausa() }
  }
}
if (activar) {
  for (const p of ACTIVAS) {
    const r = ((await db.from('marketing_recursos').select('id,estado').eq('palabra', p).neq('estado', 'archivado')).data || [])[0]
    if (!r || r.estado === 'aprobado') continue
    console.log('activar', p)
    if (aplicar) { await db.from('marketing_recursos').update({ estado: 'aprobado', aprobado_por: 'Dirección general (ya corría en la producción, 2026-11-22)', aprobado_en: new Date().toISOString() }).eq('id', r.id); await pausa() }
  }
}
if (!aplicar) console.log('Simulacro: no se escribió nada (usa --aplicar).')
