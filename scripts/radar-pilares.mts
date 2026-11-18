// Pilares del radar de cada marca (Byron, 2026-11-02): se guardan en la ficha de la marca (datos, no código) y se editan en el radar.
// Solo los pone si la marca aún no tiene; con --forzar los reemplaza. Uso: npx tsx --env-file=../../../.env.local scripts/radar-pilares.mts [--forzar]
import { createClient } from '@supabase/supabase-js'

const P = (nombre: string, palabras: string, cruza: string[] = []) => ({ id: nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  nombre, palabras: palabras.split(',').map((w) => w.trim()).filter(Boolean), cruza })
const PILARES: Record<string, ReturnType<typeof P>[]> = {
  '321 Soluciones Inmobiliarias': [
    P('Construcción', 'construcción, construccion, obra, hormigón, losa, cimentación, columna, maestro de obra, albañil, acabados, remodelación, constructora, mampostería, estructura, construction'),
    P('Cargotectura', 'contenedor, container, cargotectura, casa contenedor, container house, modular, prefabricada, tiny house, glamping, cabaña, shipping container'),
    P('Desarrollo inmobiliario', 'desarrollo inmobiliario, proyecto inmobiliario, preventa, en planos, desarrolladora, edificio, torre, lotización, terreno, factibilidad, inversión inmobiliaria, real estate development', ['Byron Cujano']),
    P('Compra, venta y corretaje', 'inmobiliaria, bienes raíces, bienes raices, real estate, corredor, agente inmobiliario, comprar casa, vender casa, departamento, apartamento, arriendo, alquiler, crédito hipotecario, hipoteca, avalúo, plusvalía, realtor, propiedad'),
    P('Arquitectura y distribución', 'arquitectura, arquitecto, planta, plano, distribución, diseño interior, interiorismo, dormitorio, cocina, baño, metros cuadrados, floor plan, architecture, interior design'),
  ],
  'Byron Cujano': [
    P('IA aplicada a inmobiliaria', 'ia inmobiliaria, inteligencia artificial inmobiliaria, real estate ai, proptech, agente de ia, chatbot inmobiliario, automatización inmobiliaria, crm inmobiliario, leads', ['321 Soluciones Inmobiliarias']),
    P('IA para empresas', 'ia para empresas, inteligencia artificial, ia, ai, automatización, agentes de ia, procesos, productividad, chatgpt, claude, n8n, negocio, empresa, emprendedor, startup, saas'),
    P('Desarrollo inmobiliario', 'desarrollo inmobiliario, desarrollador, preventa, proyecto inmobiliario, inversión inmobiliaria, real estate, developer, broker, ceo inmobiliario', ['321 Soluciones Inmobiliarias']),
    P('Capacitaciones y conferencias', 'conferencia, speaker, charla, capacitación, taller, masterclass, mentoría, formación, keynote, coach, coaching, evento'),
    P('Metodología y sistemas', 'metodología, sistema, proceso, framework, método, escalar, operaciones, liderazgo, equipo, ventas, cerrar ventas'),
  ],
  'AiUDA Academy': [
    P('IA para empresas', 'ia para negocios, ia para empresas, inteligencia artificial, ia, ai, chatgpt, gemini, claude, prompt, prompts, productividad, pyme, emprendedor, negocio'),
    P('Sistemas de IA', 'agente, agentes, automatización, automatizar, n8n, make, zapier, flujo, asistente, bot, whatsapp, integración, sistema'),
    P('Cursos', 'curso, clase, aprende, aprender, tutorial, paso a paso, academia, taller, lección, enseño'),
    P('Ebooks y guías', 'ebook, e-book, guía, plantilla, libro, pdf, recurso gratis, descarga, checklist'),
  ],
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const forzar = process.argv.includes('--forzar')
const { data } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
for (const m of (data || []) as { id: string; nombre: string; contenido: { radar?: { pilares?: unknown[] } } | null }[]) {
  const pilares = PILARES[m.nombre]
  if (!pilares) continue
  if (m.contenido?.radar?.pilares?.length && !forzar) { console.log(`${m.nombre}: ya tiene pilares`); continue }
  const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...(m.contenido || {}), radar: { ...(m.contenido?.radar || {}), pilares } } }).eq('id', m.id)
  console.log(`${m.nombre}: ${error ? error.message : `${pilares.length} pilares`}`)
}
