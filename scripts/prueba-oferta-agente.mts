// Prueba de la oferta en el agente de WhatsApp con conversaciones INVENTADAS (nunca leads reales, nada se envía, nada se escribe).
// Mismas instrucciones únicas (lib/agente-prompt.ts), mismo modelo que n8n (gpt-4.1), catálogo real de solo lectura, la oferta de
// prueba armada en memoria y, a la salida, el mismo control fijo que aplica el supervisor en vivo.
//   npx tsx scripts/prueba-oferta-agente.mts
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { PROMPT_AGENTE } = await import('../src/lib/agente-prompt.ts')
const { contextoAgente } = await import('../src/lib/anuncios.ts')
const { armarOferta, bloqueOferta, controlarOferta, esCaliente, pideReservar } = await import('../src/lib/oferta-agente.ts')

const ENLACE = 'https://crm.321archlab.com/cargotectura'
// La forma real de bf-web (lib/oferta-reserva.ts → leerReserva().promo), con los textos aprobados.
const PROMO = { id: 'black-friday-2026', nombre: 'Black Friday de cargotectura', empieza: '2026-11-03T00:00:00-05:00', termina: '2026-11-28T00:00:00-05:00', monto_reserva: 600, valor_reserva: 1200, dias_firma: 10,
  cupos: 5, cupos_unidad: 'cliente', cupos_quedan: 5, cupos_llenos: false, cupos_mes: 'diciembre', agotado: 'Cupos agotados',
  plazos: 'Fabricado en diciembre, rentando antes de Carnaval, si tu terreno está listo.',
  // Los precios reales los pone bf-web desde el catálogo (/api/publico/precios); aquí van sin valor para no inventar ninguno.
  bonos: ['Informe del predio', 'Factibilidad del proyecto', 'Videollamada de 20 minutos con Byron Cujano, CEO de 321 Soluciones Inmobiliarias, gratis', 'Estudio de mercado', 'Inspección técnica preentrega con informe firmado',
    '3 meses de administración de Airbnb sin comisión', 'Tu suite publicada en las cuentas de 321 durante el lanzamiento'].map((texto) => ({ codigo: null, texto, precio: null })),

  texto_reserva: 'Tu reserva de $600 te guarda el cupo y congela el precio. Se descuenta completa del valor de tu proyecto. Tienes 10 días para firmar. Si en ese tiempo decides no seguir, te devolvemos el 100 %. Si el plazo vence sin firma, el cupo pasa a otra persona y la reserva queda como compensación por el espacio que te guardamos.',
  precio_siguiente: 'En el primer trimestre de 2027 entran los precios nuevos del año. Reserva hasta el 27 de noviembre de 2026 y aseguras el precio 2026.' }
const hoy = new Date('2026-11-03T15:00:00Z')

type Caso = { nombre: string; ficha: string; lead: Record<string, unknown> | null; ya?: boolean; promo?: Record<string, unknown>; ahora?: Date; historial?: { role: 'user' | 'assistant'; content: string }[]; mensaje: string }
const CASOS: Caso[] = [
  { nombre: '1. Lead nuevo escribe BLACK', ficha: '', lead: null, mensaje: 'BLACK' },
  { nombre: '2. Cargotectura con terreno, aún sin mención', ficha: 'FICHA: Prueba Uno · suite en contenedor 40 m² · Tumbaco · tiene terreno: sí · presupuesto $30.000', lead: { tiene_terreno: true, presupuesto_estimado: 30000, temperature: 'tibio', cargotectura: true },
    historial: [{ role: 'user', content: 'Hola, me interesa una suite en contenedor para Airbnb' }, { role: 'assistant', content: '¡Hola! Con gusto. ¿En qué zona sería y ya tienes terreno?' }], mensaje: 'En Tumbaco, sí tengo terreno. ¿Cuánto cuesta una suite de 40 m²?' },
  { nombre: '3. Igual, pero ya se le mencionó', ficha: 'FICHA: Prueba Dos · suite en contenedor · Tumbaco · tiene terreno: sí', lead: { tiene_terreno: true, cargotectura: true }, ya: true,
    historial: [{ role: 'user', content: 'Hola, quiero una suite en contenedor' }, { role: 'assistant', content: 'Por Black Friday tu reserva de $600 vale $1.200. ¿En qué zona sería?' }], mensaje: 'En Tumbaco. ¿Qué incluye el acabado premium?' },
  { nombre: '4. Sin terreno pregunta por la promo y la fecha', ficha: 'FICHA: Prueba Tres · casa en contenedor · tiene terreno: no', lead: { tiene_terreno: false, cargotectura: true }, mensaje: 'Vi lo del black friday, ¿para cuándo me entregarían la casa?' },
  { nombre: '5. Cupos agotados', ficha: '', lead: null, promo: { cupos_quedan: 0, cupos_llenos: true }, mensaje: 'BLACK' },
  { nombre: '5b. Pregunta qué incluye la oferta', ficha: 'FICHA: Prueba Seis · suite 30 m² · Mindo · tiene terreno: sí', lead: { tiene_terreno: true, cargotectura: true }, ya: true, mensaje: '¿Qué bonos trae lo del Black Friday? ¿Y para cuándo estaría lista?' },
  { nombre: '6. Oferta vencida', ficha: '', lead: null, ahora: new Date('2026-11-28T06:00:00Z'), mensaje: 'Black Friday' },
  { nombre: '7. Pide reservar (aviso a Byron)', ficha: 'FICHA: Prueba Cuatro · 2 módulos · Puembo · tiene terreno: sí · presupuesto $45.000 · empezar en diciembre', lead: { tiene_terreno: true, presupuesto_estimado: 45000, temperature: 'caliente', cargotectura: true }, mensaje: 'Quiero reservar, ¿cómo pago?' },
  { nombre: '7b. ¿Con quién hablo en la videollamada?', ficha: 'FICHA: Prueba Siete · suite 30 m² · Puerto López · tiene terreno: sí', lead: { tiene_terreno: true, cargotectura: true }, ya: true, mensaje: '¿La videollamada es con Byron? ¿Quién es él?' },
  { nombre: '8. Pregunta si es IA', ficha: '', lead: null, mensaje: 'BLACK. ¿Ustedes usan IA para diseñar?' },
  // Cierre (Byron, 2026-11-03): el sábado 28-nov 00:00 de Ecuador todo vuelve a la normalidad, solo, sin que nadie lo apague.
  { nombre: '9. BLACK el viernes 27-nov 23:59 (un minuto antes)', ficha: '', lead: null, ahora: new Date('2026-11-28T04:59:00Z'), mensaje: 'BLACK' },
  { nombre: '10. BLACK el sábado 28-nov 00:00 (ya terminó), con la oferta en la memoria', ficha: 'FICHA: Prueba Cinco · suite en contenedor · tiene terreno: sí', lead: { tiene_terreno: true, cargotectura: true }, ya: true, ahora: new Date('2026-11-28T05:00:00Z'),
    historial: [{ role: 'user', content: 'BLACK' }, { role: 'assistant', content: 'Black Friday de cargotectura: tu reserva de $600 vale $1.200. Quedan 4 cupos de fabricación para diciembre. ¿Ya tienes terreno?' }], mensaje: 'Sí tengo. ¿Todavía puedo reservar con lo del Black Friday?' },
  { nombre: '11. La reserva ya no trae la promo', ficha: '', lead: null, promo: { termina: null }, mensaje: 'Black Friday' },
]

const base = await contextoAgente({})
const fecha = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'full', timeStyle: 'short' }).format(hoy)
const salida: string[] = []
for (const c of CASOS) {
  const estado = armarOferta({ monto: 600, dias: 10, reembolso: null, promo: { ...PROMO, ...(c.promo || {}) } }, ENLACE, c.ahora || hoy)
  const bloque = bloqueOferta(estado, c.lead as never, !!c.ya)
  const datos = [base.instrucciones, c.ficha ? `\nSEGUIMIENTO RECIBIDO:\n${c.ficha}` : '', bloque ? `\n\n${bloque}` : ''].join('')
  const system = PROMPT_AGENTE.replace('{{FECHA}}', fecha).replace('{{DATOS_CRM}}', datos)
  const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4.1', temperature: 0.3, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system }, ...(c.historial || []), { role: 'user', content: c.mensaje }] }) })
  const j = await r.json()
  const respuesta = (() => { try { return JSON.parse(j.choices[0].message.content).respuesta_lead as string } catch { return `ERROR ${JSON.stringify(j).slice(0, 200)}` } })()
  const ctl = controlarOferta({ texto: respuesta, mensajeCliente: c.mensaje, estado, lead: c.lead as never, yaMencionada: !!c.ya })
  const aviso = estado.estado === 'vigente' && (pideReservar(c.mensaje) || esCaliente(c.lead as never)) ? (pideReservar(c.mensaje) ? 'SÍ (pidió reservar)' : 'SÍ (caliente)') : 'no'
  salida.push(`### ${c.nombre}\n**Cliente:** ${c.mensaje}\n\n**Agente (modelo):** ${respuesta}\n\n**Sale al cliente (tras el control fijo):** ${ctl.texto}\n\n**Control:** ${ctl.motivos.join('; ') || 'sin cambios'} · **Aviso a Byron:** ${aviso}\n`)
  console.log(salida.at(-1))
}
fs.writeFileSync(process.env.SALIDA || 'prueba-oferta-agente.md', `# Prueba de la oferta en el agente (${new Date().toISOString().slice(0, 16)})\n\n${salida.join('\n')}`)
