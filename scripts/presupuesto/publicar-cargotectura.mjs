// Publica los precios de la cargotectura (solo Lujo) en el Catálogo 321: la única fuente que leen la página
// /cargotectura, la calculadora, el PDF, el agente de WhatsApp, el catálogo público, los anuncios y la Lista de precios.
// Byron, 2026-11-02: la cargotectura solo hace lujo y todo precio anterior al 1–2 de noviembre es inválido (docs/47 §2b).
//
//   python3 scripts/presupuesto/cargotectura.py              (recalcula src/data/cargotectura-productos.json)
//   node scripts/presupuesto/publicar-cargotectura.mjs        (simulacro: dice qué cambiaría)
//   node scripts/presupuesto/publicar-cargotectura.mjs --aplicar
//
// Qué hace, con respaldo previo en Documentos\respaldos-crm321 y escrituras en lote con pausa (regla H):
//   1. Crea o actualiza una fila por producto de la línea (precio por región, más IVA, origen «cargotectura.py»).
//   2. La reserva de cargotectura ($600) como producto, si no existe (el monto lo decidió Byron; lo cobra «Cobros y clientes»).
//   3. Desactiva (sin borrar) las fichas de contenedor con precios anteriores al 1-nov y los servicios de IA (pasan a AiUDA).
//   4. Pide a producción que refresque la caché de precios (si hay CRON_SECRET), para que se vea sin desplegar.
import fs from 'fs'
import os from 'os'
import path from 'path'

const aplicar = process.argv.includes('--aplicar')
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')] }))
const U = env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
const EMPRESA = env.EMPRESA_ID || '00000000-0000-0000-0000-000000000321'
const APP = env.NEXT_PUBLIC_APP_URL || 'https://crm.321archlab.com'
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))

const linea = JSON.parse(fs.readFileSync('src/data/cargotectura-productos.json', 'utf8'))
const ahora = new Date().toISOString()
const fuente = `Cálculo de 321 (scripts/presupuesto/cargotectura.py, ${String(linea.generado || '').slice(0, 10) || ahora.slice(0, 10)}): m² de la casa tradicional de lujo − ${Math.round(linea.descuento_mercado * 100)} %, tope $${linea.precio_max_m2 ?? 795}/m²; si no cubre costo + 20 %, costo + 20 %. Precio por volumen: Módulo 30 · 1 suite y Módulo 60 · 4 de 15 a $${linea.volumen?.tope_m2 ?? 799}/m² desde ${linea.volumen?.desde ?? 3} unidades donde una sola pasa de eso`

const filas = await (await fetch(`${U}catalogo_321?select=id,nombre,categoria,subcategoria,especificaciones,activo,precio,precio_desde,precio_hasta,precio_fuente&empresa_id=eq.${EMPRESA}&limit=1000`, { headers: H })).json()
if (!Array.isArray(filas)) throw new Error('No se pudo leer el catálogo: ' + JSON.stringify(filas))
const porProducto = new Map(filas.filter((f) => f.especificaciones?.origen === 'cargotectura.py').map((f) => [f.especificaciones.producto_id, f]))

// 1. Una fila por producto, solo Lujo.
const nuevos = [], cambios = []
linea.productos.forEach((p, i) => {
  const reg = Object.fromEntries(Object.entries(p.precios.lujo).map(([z, v]) => [z, Math.round(v.precio * 100) / 100]))
  const vals = Object.values(reg)
  // Precio por volumen (solo donde el cálculo lo trae): por unidad desde linea.volumen.desde unidades.
  const vol = Object.fromEntries(Object.entries(p.precios.lujo).filter(([, v]) => v.volumen).map(([z, v]) => [z, Math.round(v.volumen * 100) / 100]))
  const hayVol = Object.keys(vol).length > 0
  const fila = {
    nombre: `Cargotectura de lujo · ${p.nombre}`, categoria: 'cargotectura', subcategoria: 'lujo',
    descripcion_corta: `${p.detalle}. Acabado Lujo. Precio por región, más IVA; flete de $${linea.flete_contenedor.toLocaleString('es-EC')} por contenedor fuera de Quito y los valles.`,
    precio: null, precio_desde: Math.min(...vals), precio_hasta: Math.max(...vals), metros_cuadrados: p.m2,
    especificaciones: {
      origen: 'cargotectura.py', producto_id: p.id, codigo: `CARGO_${p.id.toUpperCase().replace(/-/g, '_')}`, modalidad: 'fijo', acabado: 'lujo',
      mas_iva: true, precios_region: reg, precios_volumen: hayVol ? vol : null, volumen_desde: hayVol ? (linea.volumen?.desde ?? 3) : null, unidades: p.unidades, contenedores: p.contenedores, usos: p.usos, flete_contenedor: linea.flete_contenedor,
    },
    precio_fuente: fuente, precio_actualizado_at: ahora, activo: true, orden: 100 + i, moneda: 'USD',
  }
  const ya = porProducto.get(p.id)
  if (!ya) nuevos.push({ ...fila, empresa_id: EMPRESA })
  else if (JSON.stringify(ya.especificaciones?.precios_region) !== JSON.stringify(reg) || JSON.stringify(ya.especificaciones?.precios_volumen ?? null) !== JSON.stringify(hayVol ? vol : null) || ya.precio_fuente !== fuente || !ya.activo || ya.nombre !== fila.nombre) cambios.push({ id: ya.id, fila })
})

// 2. Reserva de $600.
const reserva = filas.find((f) => f.especificaciones?.codigo === 'RESERVA_CARGOTECTURA')
if (!reserva) nuevos.push({
  nombre: 'Reserva de cargotectura', categoria: 'cargotectura', subcategoria: 'reserva', empresa_id: EMPRESA,
  descripcion_corta: 'Separa tu proyecto de cargotectura: congela el precio de tu cotización 30 días, separa tu turno de fabricación y se descuenta al firmar.',
  precio: 600, precio_desde: null, precio_hasta: null, metros_cuadrados: null, moneda: 'USD', activo: true, orden: 99,
  especificaciones: { codigo: 'RESERVA_CARGOTECTURA', modalidad: 'fijo', mas_iva: false, incluye: 'Congela el precio de la cotización 30 días, separa el turno de fabricación y se descuenta al firmar. Las condiciones de reembolso quedan por escrito en el contrato.' },
  precio_fuente: 'Decisión de Byron, 2026-11-02 (docs/47 §2b)', precio_actualizado_at: ahora,
})

// 3. Desactivar (no borrar) lo que tiene precios inválidos o no es de 321.
const VIEJAS = new Set(['cabinas_container', 'Container Personalizado', 'Container Prediseñado', 'Proyecto Container full equipo', 'iA Inmobiliaria'])
const apagar = filas.filter((f) => f.activo && f.especificaciones?.origen !== 'cargotectura.py' && f.especificaciones?.codigo !== 'RESERVA_CARGOTECTURA' && (
  VIEJAS.has(f.categoria) || f.categoria === 'cargotectura' || /contenedor/i.test(f.nombre)))
  .map((f) => ({ id: f.id, nombre: f.nombre, motivo: f.categoria === 'iA Inmobiliaria' ? 'La IA es de AiUDA (catalogo_aiuda), no de 321' : 'Precio anterior al 1-nov-2026: la cargotectura solo hace lujo y su precio sale del cálculo', especificaciones: f.especificaciones || {} }))

console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'} · empresa ${EMPRESA}`)
console.log(`  nuevas: ${nuevos.length}`); nuevos.forEach((n) => console.log(`    + ${n.nombre}: ${n.precio ? '$' + n.precio : Object.entries(n.especificaciones.precios_region).map(([z, v]) => `${z} $${v}`).join(' · ')}`))
console.log(`  actualizadas: ${cambios.length}`); cambios.forEach((c) => console.log(`    ~ ${c.fila.nombre}`))
console.log(`  desactivadas: ${apagar.length}`); apagar.forEach((a) => console.log(`    - ${a.nombre} (${a.motivo})`))
if (!aplicar) { console.log("(simulacro: agrega --aplicar)") } else {

const dir = path.join(os.homedir(), 'Documents', 'respaldos-crm321', ahora.slice(0, 10) + '-catalogo-321')
fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `catalogo-antes-${Date.now()}.json`), JSON.stringify(filas))

if (nuevos.length) {
  const r = await fetch(`${U}catalogo_321`, { method: 'POST', headers: H, body: JSON.stringify(nuevos) })
  console.log('alta en lote', r.status, r.ok ? '' : await r.text())
  // Sin las filas nuevas no se apaga nada: el catálogo nunca queda sin cargotectura.
  if (!r.ok) process.exitCode = 1
  await pausa(1200)
}
for (const c of cambios) {
  const r = await fetch(`${U}catalogo_321?id=eq.${c.id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ ...c.fila, updated_at: ahora }) })
  console.log('actualiza', c.fila.nombre, r.status); await pausa(400)
}
if (apagar.length && !process.exitCode) {
  // Cada una guarda por qué y cuándo se apagó (se puede reactivar desde el Catálogo 321).
  for (const a of apagar) {
    const r = await fetch(`${U}catalogo_321?id=eq.${a.id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ activo: false, updated_at: ahora, especificaciones: { ...a.especificaciones, desactivado: { fecha: ahora.slice(0, 10), motivo: a.motivo } } }) })
    console.log('desactiva', a.nombre, r.status); await pausa(400)
  }
}
if (env.CRON_SECRET) {
  const r = await fetch(`${APP}/api/precios/refrescar`, { method: 'POST', headers: { Authorization: 'Bearer ' + env.CRON_SECRET } }).catch(() => null)
  console.log('refrescar caché en producción:', r ? r.status : 'sin respuesta (vence sola en 5 min)')
}
console.log('listo · respaldo en', dir)
}
