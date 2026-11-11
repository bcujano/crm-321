// Prueba REAL (sale por WhatsApp): manda a un número propio el mismo seguimiento que recibió un lead (misma plantilla y mismas variables)
// y deja la nota privada en Chatwoot, igual que la corrida automática. No escribe nada en el CRM. Además, con --anotar-lead, deja en
// Chatwoot la nota del último seguimiento que ya recibió ese lead (sin enviarle nada).
//   npx --yes tsx --env-file=.env.local --env-file=<produccion.env> scripts/aiuda-pruebas/seguimiento-a-mi-numero.mts <tel destino> <tel del lead> [--anotar-lead]
import { getServiceClient } from '../../src/lib/supabase'
import { enviarPlantilla } from '../../src/lib/academy/plantillas'
import { getMarca } from '../../src/lib/academy/servidor'
import { bandejaAiuda, notaEnChatwoot } from '../../src/lib/aiuda/chatwoot'
import { leerConfig, notaSeguimiento } from '../../src/lib/aiuda/seguimiento'
import { rellenarTexto, variablesDeLead, type LeadAiuda } from '../../src/lib/aiuda/seguimiento-reglas'

const [destino, telLead] = process.argv.slice(2)
if (!destino || !telLead) throw new Error('Faltan el teléfono destino y el del lead')
const db = getServiceClient()
const { data: lead } = await db.from('leads').select('id,nombre,telefono,stage,cotizacion_numero,notas,created_at').like('telefono', `%${telLead.replace(/\D/g, '').slice(-9)}`).single()
const { data: ult } = await db.from('lead_activities').select('metadata,created_at').eq('lead_id', lead!.id).contains('metadata', { canal: 'aiuda', direccion: 'out' }).not('metadata->paso', 'is', null).order('created_at', { ascending: false }).limit(1).single()
const paso = Number((ult!.metadata as { paso: number }).paso), nombrePlantilla = (ult!.metadata as { plantilla: string }).plantilla
const plantilla = ((await leerConfig()).plantillas || []).find((p) => p.nombre === nombrePlantilla)!
const v = variablesDeLead(lead as LeadAiuda, (await getMarca()).nombre)
const texto = rellenarTexto(plantilla.texto, v)
const bandeja = await bandejaAiuda()
console.log('Lead:', lead!.nombre, '· paso', paso, '·', nombrePlantilla, '· bandeja', bandeja, '\n', texto)

const tel = `+593${destino.replace(/\D/g, '').replace(/^593/, '').replace(/^0/, '')}`
const r = await enviarPlantilla(tel, { nombre: plantilla.nombre, titulo: plantilla.nombre, texto: plantilla.texto }, v)
console.log('Envío a', tel, '→', JSON.stringify(r))
if (r.ok && bandeja) console.log('Nota destino →', JSON.stringify(await notaEnChatwoot({ telefono: tel, nombre: 'Prueba seguimiento AiUDA', bandeja, texto: `🧪 PRUEBA (copia del enviado a ${lead!.nombre}).\n\n${notaSeguimiento(paso, nombrePlantilla, texto)}` })))
if (process.argv.includes('--anotar-lead') && bandeja) console.log('Nota del lead →', JSON.stringify(await notaEnChatwoot({ telefono: lead!.telefono!, nombre: lead!.nombre || '', bandeja, texto: notaSeguimiento(paso, nombrePlantilla, texto) })))
