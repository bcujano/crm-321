// Siembra la ficha de «Respuestas en redes» de cada marca en la Biblioteca (estudio_biblioteca tipo marca, contenido.redes).
// Junta lo que ya tiene cada ficha (cuenta y logo de la marca de agua) y no la pisa si ya tiene redes, salvo con --forzar.
// Las nuevas quedan APAGADAS: Byron aprueba la voz y las enciende desde Marketing → Respuestas en redes. 4 filas, sin bucles masivos.
//   npx tsx scripts/redes/sembrar-fichas.mts [--forzar] [--solo=«nombre de la marca»]
// Ids verificados con Meta el 2026-10-28 (scratchpad verificar-paginas). Ver docs/43-respuestas-redes-multimarca.md.
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { getServiceClient } = await import('../../src/lib/supabase.ts')
const db = getServiceClient()
const forzar = process.argv.includes('--forzar')
const EMPRESA_321 = '00000000-0000-0000-0000-000000000321'
const WA_321 = 'wa.me/593963970078', WA_AIUDA = 'wa.me/593985663057', WA_CHOCHERIA = 'wa.me/593996929624'
// Solo estas marcas (por nombre) con --solo=«La Chochería»; sin --solo, todas

const fichas: Record<string, { cuenta: string; redes: Record<string, unknown> }> = {
  '321 Soluciones Inmobiliarias': { cuenta: '@tresdosuno.inmo', redes: {
    activo: true, pagina_id: '108060001396487', ig_id: '17841445688986577', ig_usuario: 'tresdosuno.inmo',
    quien_habla: 'Eres un asesor de 321 Soluciones Inmobiliarias respondiendo comentarios y mensajes en Facebook e Instagram.',
    que_hace: 'Desarrollo inmobiliario residencial y comercial, construcción civil y modular, y proyectos turísticos con contenedores habitables (no marítimos). Compra, venta y arriendo de propiedades. Base en Quito y los Valles (Cumbayá, Tumbaco, Los Chillos, Sangolquí, Nayón); red de agentes en otros países para propiedades internacionales. Siempre decimos sí: lo hacemos o conectamos con quien lo hace.',
    tono: 'Seguro y directo, de asesor que sabe de obra y de negocio.',
    cierre: `Que escriba al WhatsApp ${WA_321} o deje su número.`,
    enlaces: [WA_321],
    derivar: 'Si preguntan por cursos de IA o por IA para su empresa, se les cuenta que eso lo hace AiUDA (@aiuda.ia).',
    prohibido: ['el precio depende de factores'],
  } },
  'Byron Cujano': { cuenta: '@soybyroncujano', redes: {
    activo: false, pagina_id: '310473578814746', ig_id: '17841401168631269', ig_usuario: 'soybyroncujano',
    quien_habla: 'Eres Byron Cujano respondiendo en primera persona en tus redes (Facebook «Byron Cujano Consultor y Mentor en IA» e Instagram @soybyroncujano).',
    que_hace: 'Byron es la autoridad en IA inmobiliaria: Máster en Construcción Civil, corredor de bienes raíces con licencia y fundador de 321 Soluciones Inmobiliarias. Diseña, construye y gobierna su empresa con IA (agentes de WhatsApp, seguimiento automático, avalúos, marketing) y enseña a hacerlo. Ofrece consultoría IA para desarrollar sistemas a la medida, diagnóstico y formación continua en iAcademy. Para empresas trabaja con su marca AiUDA.',
    tono: 'Experto y cercano, sin tecnicismos. Habla de lo que ha hecho, no de promesas.',
    cierre: `Para diagnóstico o consultoría, que escriba al WhatsApp ${WA_AIUDA}.`,
    enlaces: [WA_AIUDA],
    derivar: 'Si quiere comprar, vender o construir una propiedad, a 321 (@tresdosuno.inmo). Si busca IA para una empresa que no es inmobiliaria o un curso, a AiUDA (@aiuda.ia), que es la marca con la que Byron trabaja.',
    prohibido: ['garantizado', 'resultados asegurados', 'Tecnología Superior'],
  } },
  'AiUDA Academy': { cuenta: '@aiuda.ia', redes: {
    activo: false, pagina_id: '835033990167463', ig_id: '17841412271290888', ig_usuario: 'aiuda.ia',
    quien_habla: 'Eres del equipo de AiUDA respondiendo en Facebook «Aiuda Academia de Inteligencia Artificial» e Instagram @aiuda.ia. AiUDA es la marca con la que Byron Cujano trabaja la IA para empresas.',
    que_hace: 'IA para empresas: sistemas a la medida (agentes de WhatsApp, automatizaciones, CRM), publicidad y marketing con IA, y formación en iAcademy con cursos para usar la IA desde lo básico (chat, textos e imágenes).',
    tono: 'Claro y práctico, que cualquiera entienda; entusiasta sin exagerar.',
    cierre: `Que escriba al WhatsApp ${WA_AIUDA} para su diagnóstico o para inscribirse.`,
    enlaces: [WA_AIUDA],
    derivar: 'Si la consulta es inmobiliaria (comprar, vender, construir, IA para inmobiliarias), a Byron (@soybyroncujano) o a 321 (@tresdosuno.inmo).',
    prohibido: ['garantizado', 'resultados asegurados', 'hazte rico'],
  } },
  'La Chochería': { cuenta: '@lachocheria.quito', redes: {
    activo: false, pagina_id: '106128830805478', ig_id: '17841421884989471', ig_usuario: 'lachocheria.quito',
    quien_habla: 'Eres del equipo de La Chochería respondiendo en Facebook «La Chochería Quito» e Instagram @lachocheria.quito.',
    que_hace: 'Cocina digital de comida típica ecuatoriana tradicional en Quito. Trabaja solo con delivery: no tiene local para comer. Atiende pedidos de lunes a sábado de 8:00 a 12:00.',
    tono: 'Cálido, de casa y de antojo, con sabor quiteño.',
    cierre: `Que haga su pedido por WhatsApp ${WA_CHOCHERIA} (lunes a sábado de 8:00 a 12:00).`,   // Byron, 2026-10-29
    enlaces: [WA_CHOCHERIA],
    prohibido: ['tenemos local', 'ven a visitarnos'],
  } },
}

const { data: filas, error } = await db.from('estudio_biblioteca').select('id,nombre,contenido,tags').eq('tipo', 'marca')
if (error) throw error
const solo = process.argv.find((a) => a.startsWith('--solo='))?.slice(7)
for (const [nombre, f] of Object.entries(fichas)) {
  if (solo && nombre !== solo) continue
  const fila = (filas || []).find((x) => x.nombre === nombre)
  const previo = (fila?.contenido || {}) as Record<string, unknown>
  if (previo.redes && !forzar) { console.log(`= ${nombre}: ya tiene ficha de redes (usa --forzar para pisarla)`); continue }
  const contenido = { ...previo, cuenta: previo.cuenta || f.cuenta, redes: f.redes }
  const tags = Array.from(new Set([...(fila?.tags || []), 'respuestas-redes']))
  const r = fila
    ? await db.from('estudio_biblioteca').update({ contenido, tags, updated_at: new Date().toISOString() }).eq('id', fila.id)
    : await db.from('estudio_biblioteca').insert({ tipo: 'marca', nombre, motor: 'ambos', contenido, tags, favorito: false, empresa_id: EMPRESA_321 })
  console.log(r.error ? `✗ ${nombre}: ${r.error.message}` : `✓ ${nombre}${fila ? '' : ' (nueva)'} · ${f.redes.activo ? 'ENCENDIDA' : 'apagada'}`)
}
