// Black Friday de cargotectura 2026 (aprobado por Byron y Fagal Abogados el 2026-11-03). La oferta vive en UN lugar: el ítem
// «Reserva de cargotectura» del Catálogo 321, en `especificaciones.promo` (reglas en src/lib/oferta-reserva.ts). La leen
// /api/publico/reserva (página, PDF, cobro, sitio de 321, cotiza.321 y el agente de WhatsApp). Se apaga sola al llegar `termina`.
// Otra empresa u otra oferta: se cambia este bloque de datos, no el código. Con respaldo previo (regla H: una sola escritura):
//   node scripts/precios/oferta-black-friday-2026.mjs             (simulacro)
//   node scripts/precios/oferta-black-friday-2026.mjs --aplicar
//   node scripts/precios/oferta-black-friday-2026.mjs --quitar    (saca la promo antes de tiempo)
import fs from 'fs'
import os from 'os'
import path from 'path'

const aplicar = process.argv.includes('--aplicar') || process.argv.includes('--quitar')
const quitar = process.argv.includes('--quitar')
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')] }))
const U = env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
const EMPRESA = env.EMPRESA_ID || '00000000-0000-0000-0000-000000000321'

// Textos aprobados tal cual (no se reescriben). Nada de «IA», nada de «turnos»: «cupos».
const PROMO = {
  id: 'black-friday-2026',
  nombre: 'Black Friday de cargotectura',
  empieza: '2026-11-03T00:00:00-05:00',
  // Exclusivo: el viernes 27 a las 23:59:59 todavía vale; el sábado 28 a las 00:00 de Ecuador ya no.
  termina: '2026-11-28T00:00:00-05:00',
  termina_texto: 'viernes 27 de noviembre de 2026 a las 23:59, hora de Ecuador',
  // Descuento por tamaño de módulo (Byron, 2026-11-03, noche; reemplaza «tu reserva de $600 vale $1.200»): a cada módulo le toca el
  // porcentaje del tramo más alto que alcanza, sobre su precio vigente del catálogo con el flete dentro, más su IVA.
  descuentos: [{ desde_m2: 30, pct: 5 }, { desde_m2: 60, pct: 10 }],
  dias_firma: 10,
  texto_reserva: 'Tu reserva de $600 te guarda el cupo y congela el precio. Se descuenta completa del valor de tu proyecto. Tienes 10 días para firmar. Si en ese tiempo decides no seguir, te devolvemos el 100 %. Si el plazo vence sin firma, el cupo pasa a otra persona y la reserva queda como compensación por el espacio que te guardamos.',
  // Un cupo es un cliente (una reserva pagada), sin importar el tamaño del proyecto. INTERNO: tandas de 8 (el conteo solo en el CRM).
  // Al público solo «Cupos limitados», sin número. Para cerrar antes de tiempo: cerrada: true (Byron, 2026-11-03).
  tanda: 8,
  cerrada: false,
  // Capa de PROMOCIÓN de la lista única de bonos (src/lib/bonos-cargotectura.ts; Byron, 2026-11-11): solo lo que es de Black Friday.
  // Lo que todo cliente recibe siempre (videollamada, estudio de mercado básico, inspección, obra en vivo, suite publicada, kit de
  // Airbnb, referido) vive en la capa permanente (scripts/precios/bonos-cargotectura.mjs) y sigue después del 28-nov. Antes salieron el
  // crédito acompañado y el informe del predio (2026-11-03) y la factibilidad (2026-11-11: es para proyectos por unidades en Quito).
  // Cada bono lleva el precio real del catálogo (la lista única de /api/publico/precios); el que no está, su `etiqueta`.
  bonos: [
    // La reserva es SOLO de Black Friday (Byron, 2026-11-11): «el precio se congela con la reserva… se reembolsa 100 % dentro de los
    // 10 días… esta metodología solo por Black Friday». «{dias}» = dias_firma.
    { id: 'devolucion', etapa: 'reserva', texto: 'Te devolvemos el 100 % si desistes dentro de los {dias} días', miedo: '¿Y si me arrepiento?', etiqueta: 'Garantizado' },
    { id: 'precio_congelado', etapa: 'reserva', texto: 'Tu precio queda congelado', detalle: 'Firmas con el precio del día en que reservaste.', miedo: '¿Y si suben los precios?', etiqueta: 'Incluido' },
    { id: 'se_descuenta', etapa: 'reserva', texto: 'La reserva se descuenta completa del total', miedo: '¿La reserva es un pago extra?', etiqueta: 'Incluido' },
    { codigo: 'ADMIN_AIRBNB', texto: 'Los 3 primeros meses de administración de Airbnb sin comisión', condicion: 'si 321 administra tu proyecto', etapa: 'despues', miedo: '¿Quién me lo administra al arrancar?' },
  ],
  precio_siguiente: 'En el primer trimestre de 2027 entran los precios nuevos del año. Reserva hasta el 27 de noviembre de 2026 y aseguras el precio 2026.',
  plazos: 'Fabricado en diciembre, rentando antes de Carnaval, si tu terreno está listo.',
  // Lo que completa las condiciones en /cargotectura/black-friday (además de los campos de arriba).
  condiciones: [
    'La fecha de cierre no se extiende. El sábado 28 de noviembre de 2026 a las 00:00, hora de Ecuador, la oferta desaparece y la reserva vuelve a sus condiciones normales.',
    'Un cupo es un cliente: cuenta cada reserva pagada y confirmada, sin importar el tamaño del proyecto.',
    'Quien reservó dentro del plazo conserva sus condiciones y sus bonos aunque la oferta ya haya terminado.',
    'La promesa de plazos (fabricado en diciembre, rentando antes de Carnaval) solo vale si el terreno está listo para instalar.',
  ],
  aprobado: 'Byron Cujano y Fagal Abogados, 2026-11-03',
}

const filas = await (await fetch(`${U}catalogo_321?select=id,nombre,precio,especificaciones,activo&empresa_id=eq.${EMPRESA}&especificaciones->>codigo=eq.RESERVA_CARGOTECTURA`, { headers: H })).json()
const r = filas[0]
if (!r) throw new Error('No existe el ítem RESERVA_CARGOTECTURA en el Catálogo 321 (lo crea publicar-cargotectura.mjs).')
if (Number(r.precio) !== 600) console.warn(`Ojo: la reserva cuesta $${r.precio} en el catálogo y el texto aprobado dice $600.`)
const { promo: _previa, ...resto } = r.especificaciones || {}
const especificaciones = quitar ? resto : { ...resto, promo: PROMO }

console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'} · ${r.nombre} ($${r.precio}, ${r.activo ? 'activo' : 'INACTIVO'})`)
console.log(quitar ? '  - quita la promo' : `  ~ promo ${PROMO.id}: ${PROMO.empieza} → ${PROMO.termina} · descuentos ${PROMO.descuentos.map((d) => `${d.pct} % desde ${d.desde_m2} m²`).join(', ')} · tandas de ${PROMO.tanda} · ${PROMO.bonos.length} bonos · ${PROMO.dias_firma} días`)
if (!aplicar) console.log('(simulacro: agrega --aplicar)')
else {
const dir = path.join(os.homedir(), 'Documents', 'respaldos-crm321', new Date().toISOString().slice(0, 10) + '-oferta-reserva')
fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `reserva-antes-${Date.now()}.json`), JSON.stringify(r))
const res = await fetch(`${U}catalogo_321?id=eq.${r.id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ especificaciones, updated_at: new Date().toISOString() }) })
console.log('guardado', res.status, res.ok ? '' : await res.text())
if (!res.ok) process.exitCode = 1
}
