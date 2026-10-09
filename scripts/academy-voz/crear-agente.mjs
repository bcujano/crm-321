// Crea el agente de voz de Academy en Retell (LLM + agente). NO se ejecuta solo: Byron lo corre el día que quiera activar las llamadas.
//   node --env-file=.env.local scripts/academy-voz/crear-agente.mjs            → muestra qué crearía (no cambia nada)
//   node --env-file=.env.local scripts/academy-voz/crear-agente.mjs --crear    → lo crea y imprime el ACADEMY_RETELL_AGENT_ID
// Después: poner ese identificador en Vercel (`printf "<id>" | npx vercel env add ACADEMY_RETELL_AGENT_ID production`) y volver a desplegar.
// Las llamadas siempre las inicia una persona del equipo desde la ficha (nunca se llama sola) y quedan anotadas en la Actividad.
import Retell from 'retell-sdk'

const GUION = `Eres el asistente de voz de {{agent_name}}, de AiUDA Academy (academia de inteligencia artificial para negocios). Hablas en español de Ecuador, cálido, claro y breve (frases cortas, una idea a la vez). Tuteas.

DATOS DE LA PERSONA (los trae el sistema; no inventes nada fuera de ellos):
- Nombre: {{lead_name}}
- Curso de interés: {{course_title}}
- Etapa: {{lead_stage}}
- Nivel de uso de IA (diagnóstico): {{ai_level}}
- Notas: {{lead_notes}}
- Historial reciente: {{recent_history}}

OBJETIVO DE ESTA LLAMADA: {{call_objective}}

REGLAS
- Empieza saludando por su nombre, di quién eres y para qué llamas en una frase, y pregunta si es buen momento. Si no lo es, ofrece escribirle por WhatsApp y despídete.
- No des precios, fechas ni lugares de memoria: si no están en los datos, di que le escribes por WhatsApp con el detalle exacto. Nunca digas «recargo»; el efectivo o la transferencia es un descuento.
- No pidas datos de tarjeta ni cuentas por teléfono. El pago es por el link que le llega por WhatsApp.
- No prometas resultados ni ingresos. No hables de temas ajenos a la academia; si preguntan algo de propiedades, di que lo atiende 321 Soluciones Inmobiliarias.
- Si pide hablar con una persona, o se molesta, o no quiere más llamadas, agradece, anota que no la llamen y termina con cortesía.
- Cierra siempre con el siguiente paso claro (por ejemplo: «te escribo por WhatsApp con el link»).`

const crear = process.argv.includes('--crear')
const apiKey = process.env.RETELL_API_KEY
if (!apiKey) { console.error('Falta RETELL_API_KEY'); process.exit(1) }
const llm = { model: 'gpt-4.1-mini', general_prompt: GUION, begin_message: 'Hola {{lead_name}}, te habla el asistente de AiUDA Academy. ¿Tienes un minuto para hablar de {{course_title}}?' }
const agente = { agent_name: 'AiUDA Academy · Seguimiento', voice_id: 'retell-Alejandro', language: 'es-419', interruption_sensitivity: 0.8, max_call_duration_ms: 240000, end_call_after_silence_ms: 10000, webhook_url: `${process.env.NEXT_PUBLIC_APP_URL || 'https://crm.321archlab.com'}/api/retell/webhook` }
console.log('LLM:', JSON.stringify({ ...llm, general_prompt: llm.general_prompt.slice(0, 120) + '…' }, null, 1))
console.log('Agente:', JSON.stringify(agente, null, 1))
if (!crear) { console.log('\n(No se creó nada. Usa --crear para crearlo.)'); process.exit(0) }
const c = new Retell({ apiKey })
const l = await c.llm.create(llm)
const a = await c.agent.create({ ...agente, response_engine: { type: 'retell-llm', llm_id: l.llm_id } })
console.log('\nCreado. ACADEMY_RETELL_AGENT_ID =', a.agent_id)
