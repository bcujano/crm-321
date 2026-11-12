// Capa PERMANENTE de bonos de cargotectura (Byron, 2026-11-11: «Dale, implementa»; estrategia en docs/privado/estrategia-bonos-2026-11-11.md).
// Vive en UN lugar: el ítem «Reserva de cargotectura» del Catálogo 321, en `especificaciones.bonos_permanentes` (reglas en
// src/lib/bonos-cargotectura.ts). La capa de promoción va en `especificaciones.promo.bonos` (scripts/precios/oferta-black-friday-2026.mjs)
// y se apaga sola con su fecha; esta sigue siempre. La leen /cargotectura, /cargotectura/black-friday, la tarjeta de reserva, el PDF
// y /api/publico/reserva (agente de WhatsApp). Otra empresa: cambia estos datos, no el código. Con respaldo previo (una sola escritura):
//   node scripts/precios/bonos-cargotectura.mjs              (simulacro)
//   node scripts/precios/bonos-cargotectura.mjs --aplicar
// Cada bono: id, etapa (antes | reserva | firma | despues), texto, miedo que quita y, si está en el catálogo, `codigo` (su precio se lee
// en vivo; nunca se escribe aquí). Sin código: `etiqueta` («Gratis», «Incluido»). «{dias}» se llena con los días de la reserva.
// Público: el foco es el servicio («el equipo de 321»), nunca «hablar con el CEO»; nada de «IA» («sistema propio»).
import fs from 'fs'
import os from 'os'
import path from 'path'

const aplicar = process.argv.includes('--aplicar')
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')] }))
const U = env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
const EMPRESA = env.EMPRESA_ID || '00000000-0000-0000-0000-000000000321'

// La reserva normal (sin oferta) queda con las mismas condiciones aprobadas (Byron y Fagal Abogados): 10 días y 100 % de vuelta.
const DIAS = 10
const REEMBOLSO = 'Tu reserva de $600 te guarda el cupo y congela el precio. Se descuenta completa del valor de tu proyecto. Tienes 10 días para firmar. Si en ese tiempo decides no seguir, te devolvemos el 100 %. Si el plazo vence sin firma, el cupo pasa a otra persona y la reserva queda como compensación por el espacio que te guardamos.'
const INCLUYE = 'Congela el precio de tu configuración {dias} días, separa tu cupo de fabricación y se descuenta completa al firmar. Si desistes dentro de esos días, te devolvemos el 100 %.'

const BONOS = [
  // Antes de comprar: gratis, para todos, sin pedir nada
  { id: 'calculadora', etapa: 'antes', texto: 'El precio real de tu proyecto, al instante', detalle: 'En la calculadora eliges tu módulo, tu ciudad y tu acabado, y ves el precio con IVA y el transporte incluido.', miedo: '¿Cuánto me cuesta de verdad?', etiqueta: 'Gratis', enlace: '#arma' },
  { id: 'proyeccion_renta', ayuda: 'proyeccion_renta', etapa: 'antes', texto: 'La proyección de renta de tu suite en tu zona', detalle: 'Con la ocupación y el precio por noche medidos en tu ciudad, cuánto te deja al mes y en cuánto la recuperas. Si no hay datos de tu zona, no se muestra.', miedo: '¿Esto se paga solo?', etiqueta: 'Gratis', enlace: '#arma' },
  { id: 'papeles_terreno', ayuda: 'papeles_terreno', etapa: 'antes', texto: 'La lista de papeles que tu terreno necesita para construir', detalle: 'Cada municipio puede pedir algo más: lo revisamos contigo antes de firmar.', miedo: '¿Mi terreno sirve?', etiqueta: 'Gratis',
    puntos: [
      'Escritura del terreno a tu nombre, inscrita en el Registro de la Propiedad.',
      'Certificado de gravámenes actualizado, sin hipotecas ni prohibiciones que impidan construir.',
      'Impuesto predial al día.',
      'Informe de regulación del municipio (en Quito, el IRM; en otros cantones, la línea de fábrica): dice qué y cuánto se puede construir.',
      'Acceso para el camión y la grúa, y cómo llegan el agua y la luz.',
    ] },
  // Al reservar
  { id: 'devolucion', etapa: 'reserva', texto: 'Te devolvemos el 100 % si desistes dentro de los {dias} días', miedo: '¿Y si me arrepiento?', etiqueta: 'Garantizado' },
  { id: 'precio_congelado', etapa: 'reserva', texto: 'Tu precio queda congelado', detalle: 'Firmas con el precio del día en que reservaste.', miedo: '¿Y si suben los precios?', etiqueta: 'Incluido' },
  { id: 'se_descuenta', etapa: 'reserva', texto: 'La reserva se descuenta completa del total', miedo: '¿La reserva es un pago extra?', etiqueta: 'Incluido' },
  { id: 'videollamada', etapa: 'reserva', texto: 'Videollamada de 20 minutos con el equipo de 321 para revisar tu proyecto', detalle: 'Si tienes dudas antes de pagar.', miedo: 'Todavía tengo dudas', etiqueta: 'Gratis' },
  // Al firmar: todo cliente, siempre
  { id: 'estudio_mercado', ayuda: 'estudio_mercado_basico', etapa: 'firma', codigo: 'ESTUDIO_MERCADO', nivel: 'básico', texto: 'Estudio de mercado básico de tu zona', miedo: '¿Hay demanda donde voy a construir?' },
  { id: 'inspeccion', ayuda: 'inspeccion_preentrega', etapa: 'firma', codigo: 'INSPECCION_PREENTREGA', texto: 'Inspección técnica preentrega con informe firmado', miedo: '¿Y si me entregan con fallas?' },
  // Obras: el enlace del dueño (/obra-publica/{token}) muestra fases, registros y fotos; NO tiene comentarios (no se promete).
  { id: 'obra_en_vivo', ayuda: 'obra_en_vivo', etapa: 'firma', texto: 'Tu obra en vivo', detalle: 'Un enlace propio donde ves el avance por fase y las fotos de tu obra en tiempo real, y el informe del taller al terminar la fabricación.', miedo: '¿Y si me dejan botado?', etiqueta: 'Incluido' },
  { id: 'suite_publicada', etapa: 'firma', texto: 'Tu suite publicada en las cuentas de 321, con su reel propio', miedo: '¿Quién va a conocer mi suite?', etiqueta: 'Incluido' },
  { id: 'kit_airbnb', ayuda: 'kit_airbnb', etapa: 'firma', texto: 'Kit de lanzamiento en Airbnb', detalle: 'Tu anuncio redactado, las fotos de entrega y un precio sugerido por temporada.', miedo: '¿Cómo arranco a rentar?', etiqueta: 'Incluido' },
  // Después de entregar
  { id: 'referido', ayuda: 'referido_321', etapa: 'despues', texto: 'Te pagamos $500 por cada contrato firmado que nos traigas', miedo: '¿Recomendar me deja algo?', etiqueta: '$500 por contrato' },
]

const filas = await (await fetch(`${U}catalogo_321?select=id,nombre,precio,especificaciones,activo&empresa_id=eq.${EMPRESA}&especificaciones->>codigo=eq.RESERVA_CARGOTECTURA`, { headers: H })).json()
const r = filas[0]
if (!r) throw new Error('No existe el ítem RESERVA_CARGOTECTURA en el Catálogo 321 (lo crea publicar-cargotectura.mjs).')
const especificaciones = { ...(r.especificaciones || {}), bonos_permanentes: BONOS, dias_congelado: DIAS, reembolso: REEMBOLSO, incluye: INCLUYE.replace('{dias}', String(DIAS)) }

console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'} · ${r.nombre} ($${r.precio})`)
for (const e of ['antes', 'reserva', 'firma', 'despues']) console.log(`  ${e}: ${BONOS.filter((b) => b.etapa === e).map((b) => b.id).join(', ')}`)
console.log(`  reserva normal: ${DIAS} días, 100 % de vuelta (texto aprobado)`)
if (!aplicar) console.log('(simulacro: agrega --aplicar)')
else {
  const dir = path.join(os.homedir(), 'Documents', 'respaldos-crm321', new Date().toISOString().slice(0, 10) + '-bonos-cargotectura')
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `reserva-antes-${Date.now()}.json`), JSON.stringify(r))
  const res = await fetch(`${U}catalogo_321?id=eq.${r.id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ especificaciones, updated_at: new Date().toISOString() }) })
  console.log('guardado', res.status, res.ok ? '' : await res.text())
  if (!res.ok) process.exitCode = 1
}
