// Servicios de 321: lo que decidió Byron el 2026-11-02 (docs/handoff/comercial.md → «Precio único»).
//   «de servicios 321 quita los servicios irrelevantes y de relleno, deja los que se alinean con la operación actual»
//   «avalúo comercial 1 % mínimo 150» · «dirección técnica 5 %, control de obra dir+admin 25 %»
// Una sola vez, con respaldo y en lote con pausa (regla H):
//   node scripts/precios/servicios-321-2026-11-02.mjs             (simulacro)
//   node scripts/precios/servicios-321-2026-11-02.mjs --aplicar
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
const ahora = new Date().toISOString(), hoy = ahora.slice(0, 10)
const FUENTE = 'Decisión de Byron, 2026-11-02 (docs/handoff/comercial.md)'

const filas = await (await fetch(`${U}catalogo_321?select=*&empresa_id=eq.${EMPRESA}&limit=1000`, { headers: H })).json()
if (!Array.isArray(filas)) throw new Error('No se pudo leer el catálogo: ' + JSON.stringify(filas))
const por = (nombre) => filas.find((f) => f.nombre === nombre)

// 1. Precios que fijó Byron (más IVA).
const cambios = []
const fijar = (nombre, datos) => { const f = por(nombre); if (!f) throw new Error('No existe: ' + nombre); cambios.push({ id: f.id, nombre, datos: { ...datos, especificaciones: { ...(f.especificaciones || {}), ...datos.especificaciones } } }) }
fijar('Avalúo Inmobiliario', {
  nombre: 'Avalúo comercial', precio: null, precio_desde: null, precio_hasta: null,
  especificaciones: { codigo: 'AVALUO', modalidad: 'pct_avaluo', porcentaje: 1, minimo: 150, mas_iva: true, unidad_precio: '% del valor avaluado', precio_cerrado: 1, niveles: {} },
})
fijar('Dirección Técnica de Obras', {
  nombre: 'Dirección técnica de obra', precio: null, precio_desde: null, precio_hasta: null,
  especificaciones: { codigo: 'DIRECCION_TECNICA', modalidad: 'pct_obra', porcentaje: 5, mas_iva: true, unidad_precio: '% del costo de obra', precio_cerrado: 5, niveles: {} },
})
for (const c of cambios) Object.assign(c.datos, { precio_fuente: FUENTE, precio_actualizado_at: ahora, activo: true })

// Control de obra (dirección técnica + administración): fila nueva; absorbe «gestión de construcción para inversionistas».
const control = filas.find((f) => f.especificaciones?.codigo === 'CONTROL_OBRA')
const nueva = control ? null : {
  nombre: 'Control de obra (dirección técnica + administración)', categoria: 'Construccion', subcategoria: 'servicio', empresa_id: EMPRESA,
  descripcion_corta: 'Dirección técnica y administración de la construcción: control de calidad, cronograma, compras, planillas y reportes al propietario.',
  especificaciones: { codigo: 'CONTROL_OBRA', modalidad: 'pct_obra', porcentaje: 25, mas_iva: true, unidad_precio: '% del costo de obra', precio_cerrado: 25 },
  precio_fuente: FUENTE, precio_actualizado_at: ahora, activo: true, moneda: 'USD', orden: 200,
}

// 2. Apagar sin borrar: relleno.
const RELLENO = ['Inspección Técnica Preentrega', 'Auditoría de Calidad en Construcción', 'Fotografia y visualizacion Inmobiliaria',
  'Levantamiento Arquitectónico', 'Diseño de Interiores', 'Diseño de Espacios Comerciales', 'Desarrollo de Integral Proyectos Inmobiliarios',
  'Gestión de Construcción para Inversionistas', 'Asesoría en Inversiones Inmobiliarias', 'dISENIO']
const apagar = RELLENO.map(por).filter((f) => f && f.activo)

console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'} · empresa ${EMPRESA}`)
cambios.forEach((c) => console.log(`  ~ ${c.nombre} → ${c.datos.nombre}: ${c.datos.especificaciones.porcentaje} %${c.datos.especificaciones.minimo ? `, mínimo $${c.datos.especificaciones.minimo}` : ''} + IVA`))
if (nueva) console.log(`  + ${nueva.nombre}: 25 % + IVA`)
apagar.forEach((f) => console.log(`  - ${f.nombre}`))
if (!aplicar) { console.log('(simulacro: agrega --aplicar)') } else {
  const dir = path.join(os.homedir(), 'Documents', 'respaldos-crm321', hoy + '-catalogo-321')
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `servicios-antes-${Date.now()}.json`), JSON.stringify(filas))
  for (const c of cambios) {
    const r = await fetch(`${U}catalogo_321?id=eq.${c.id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ ...c.datos, updated_at: ahora }) })
    console.log('fija', c.datos.nombre, r.status); await pausa(400)
  }
  if (nueva) { const r = await fetch(`${U}catalogo_321`, { method: 'POST', headers: H, body: JSON.stringify(nueva) }); console.log('alta control de obra', r.status, r.ok ? '' : await r.text()); await pausa(400) }
  for (const f of apagar) {
    const r = await fetch(`${U}catalogo_321?id=eq.${f.id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ activo: false, updated_at: ahora, especificaciones: { ...(f.especificaciones || {}), desactivado: { fecha: hoy, motivo: 'relleno, Byron 2026-11-02' } } }) })
    console.log('apaga', f.nombre, r.status); await pausa(400)
  }
  if (env.CRON_SECRET) { const r = await fetch(`${APP}/api/precios/refrescar`, { method: 'POST', headers: { Authorization: 'Bearer ' + env.CRON_SECRET } }).catch(() => null); console.log('refrescar caché:', r ? r.status : 'sin respuesta') }
  console.log('listo · respaldo en', dir)
}
