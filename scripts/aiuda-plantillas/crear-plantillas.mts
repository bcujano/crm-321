// Plantillas de WhatsApp de AiUDA en la cuenta de WhatsApp de AiUDA (ACADEMY_WA_WABA_ID). Byron las autorizó el 2026-11-07.
// Seguridad (Byron: «en la cuenta de aiuda, no en ninguna otra, no quiero errores»): antes de crear nada comprueba que esa cuenta tiene
// UN solo número y que es el de AiUDA (ACADEMY_WA_PHONE_ID o el esperado). Si no, se detiene sin crear nada. Nunca toca otras plantillas.
//   npx --yes tsx --env-file=.env.local scripts/aiuda-plantillas/crear-plantillas.mts          → solo muestra qué haría
//   npx --yes tsx --env-file=.env.local scripts/aiuda-plantillas/crear-plantillas.mts --crear  → las manda a revisión de Meta
import fs from 'node:fs'
import { textoParaMeta, variablesDe } from '../../src/lib/academy/plantillas'

const WABA = process.env.ACADEMY_WA_WABA_ID || '', TOKEN = process.env.ACADEMY_WA_TOKEN || process.env.META_PAGE_ACCESS_TOKEN || ''
const NUMERO_AIUDA = process.env.ACADEMY_WA_PHONE_ID || '1298129666728017'
const crear = process.argv.includes('--crear')

// Las del seguimiento salen de la configuración (sql/104); las otras dos cubren los recordatorios de cita y de curso por el número de AiUDA.
const sql = fs.readFileSync(new URL('../../sql/104_seguimiento_aiuda.sql', import.meta.url), 'utf8')
const config = JSON.parse(sql.slice(sql.indexOf("'{") + 1, sql.indexOf("}'::jsonb") + 1)) as { plantillas: { nombre: string; texto: string; categoria?: string }[] }
const plantillas: { nombre: string; texto: string; categoria: string; idioma?: string }[] = [
  ...config.plantillas.map((p) => ({ ...p, categoria: p.categoria || 'MARKETING' })),
  { nombre: 'aiuda_recordatorio_cita', categoria: 'UTILITY', texto: 'Hola {nombre}, te recordamos tu videollamada con AiUDA {cuando}. Si necesitas cambiarla, responde a este mensaje.' },
  // La aprobada está en inglés («en») por error y el sistema la envía en español: se agrega la versión «es» con el mismo texto.
  { nombre: 'academy_recordatorio_curso', categoria: 'UTILITY', texto: 'Hola {nombre}, tu curso {curso} es el {fecha} a las {hora} en {lugar}. Responde «CONFIRMO» para asistir.😉' },
]
const EJEMPLO: Record<string, string> = { nombre: 'Victor', propuesta: 'AIU-2026-0127', empresa: 'DKB courier', cuando: 'hoy a las 10:00 (hora de Ecuador)', curso: 'Taller de Prompting', fecha: 'sábado 15 de noviembre', hora: '09:00', lugar: 'Quito' }

const g = async (ruta: string, init?: RequestInit) => (await fetch(`https://graph.facebook.com/v22.0/${ruta}${ruta.includes('?') ? '&' : '?'}access_token=${TOKEN}`, init)).json()

if (!WABA || !TOKEN) throw new Error('Falta ACADEMY_WA_WABA_ID o el token.')
const numeros = ((await g(`${WABA}/phone_numbers?fields=id,display_phone_number,verified_name&limit=50`)).data || []) as { id: string; display_phone_number: string; verified_name: string }[]
console.log(`Cuenta ${WABA}: ${numeros.map((n) => `${n.id} ${n.display_phone_number} «${n.verified_name}»`).join(' | ') || 'sin números'}`)
if (numeros.length !== 1 || numeros[0].id !== NUMERO_AIUDA) { console.error('ALTO: la cuenta no tiene exactamente el número de AiUDA. No se crea nada.'); process.exit(1) }

const existentes = ((await g(`${WABA}/message_templates?fields=name,language,status&limit=200`)).data || []) as { name: string; language: string; status: string }[]
for (const p of plantillas) {
  const idioma = p.idioma || 'es'
  const ya = existentes.find((e) => e.name === p.nombre && e.language === idioma)
  const cuerpo = textoParaMeta(p.texto)
  if (ya) { console.log(`= ${p.nombre} (${idioma}) ya existe: ${ya.status}`); continue }
  const ejemplo = variablesDe(p.texto).map((k) => EJEMPLO[k] || k)
  console.log(`${crear ? '+' : '·'} ${p.nombre} (${idioma}, ${p.categoria}): ${cuerpo}  · ejemplo: ${ejemplo.join(' / ')}`)
  if (!crear) continue
  const r = await g(`${WABA}/message_templates`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
    name: p.nombre, language: idioma, category: p.categoria, allow_category_change: true,
    components: [{ type: 'BODY', text: cuerpo, ...(ejemplo.length ? { example: { body_text: [ejemplo] } } : {}) }],
  }) })
  console.log(r.error ? `  ✗ ${r.error.message} ${r.error.error_user_msg || ''}` : `  ✓ enviada: id ${r.id}, estado ${r.status}, categoría ${r.category}`)
}
