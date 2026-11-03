// Oferta de velocidad aprobada por Byron (2026-11-02): «velocidad de la oferta, no se menciona ia, si sistema propio super inteligente».
// Garantía en presupuesto con APU y planificación; en las ofertas de 321 y del lado inmobiliario de Byron Cujano nunca se dice «IA»
// ni se nombra al proveedor. Con respaldo y en lote con pausa (regla H):
//   node scripts/precios/oferta-velocidad-2026-11-02.mjs             (simulacro)
//   node scripts/precios/oferta-velocidad-2026-11-02.mjs --aplicar
import fs from 'fs'
import os from 'os'
import path from 'path'

const aplicar = process.argv.includes('--aplicar')
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')] }))
const U = env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
const EMPRESA = env.EMPRESA_ID || '00000000-0000-0000-0000-000000000321'
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))
const ahora = new Date().toISOString()
const GARANTIA = 'Presupuesto con APU en 72 h; si no llega, no lo pagas'
const SISTEMA = 'nuestro sistema propio, súper inteligente'

const filas = await (await fetch(`${U}catalogo_321?select=*&empresa_id=eq.${EMPRESA}&activo=eq.true&limit=1000`, { headers: H })).json()
const aiuda = await (await fetch(`${U}catalogo_aiuda?select=*&marca=eq.Byron%20Cujano`, { headers: H })).json()
const porCodigo = (c) => filas.find((f) => f.especificaciones?.codigo === c)

const cambios = []
const apu = porCodigo('PRESUPUESTO_APU'), plan = porCodigo('PLANIFICACION_OBRA')
if (!apu || !plan) throw new Error('Faltan PRESUPUESTO_APU o PLANIFICACION_OBRA')
cambios.push({ tabla: 'catalogo_321', id: apu.id, nombre: apu.nombre, datos: {
  descripcion_corta: `Cantidades de obra y análisis de precios unitarios de cada rubro, listo para contratar. ${GARANTIA}: lo hacemos con ${SISTEMA}.`,
  especificaciones: { ...apu.especificaciones, nota_precio: `garantía: presupuesto con APU en 72 h; si no llega, no lo pagas. Si preguntan cómo es tan rápido: ${SISTEMA}` } } })
cambios.push({ tabla: 'catalogo_321', id: plan.id, nombre: plan.nombre, datos: {
  descripcion_corta: `Cronograma, ruta crítica, curva S y flujo de caja de la obra, hechos con ${SISTEMA}. Va con la garantía del presupuesto: ${GARANTIA}.`,
  especificaciones: { ...plan.especificaciones, nota_precio: 'va con la garantía del presupuesto: con APU en 72 h; si no llega, no lo pagas' } } })
// Lado inmobiliario de Byron Cujano: sin «IA» en el nombre.
const IA = /\bIA\b/
for (const f of aiuda.filter((x) => x.categoria === 'inmobiliario' && IA.test(String(x.nombre_es || '')))) {
  cambios.push({ tabla: 'catalogo_aiuda', id: f.id, nombre: f.nombre_es, datos: { nombre_es: f.nombre_es.replace(/\s*con IA\b/, ''), nombre_en: String(f.nombre_en || '').replace(/\bAI\s+/, 'Property ') } })
}

console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'}`)
cambios.forEach((c) => console.log(`  ~ ${c.tabla} · ${c.nombre}\n    ${JSON.stringify({ ...c.datos, especificaciones: c.datos.especificaciones?.nota_precio })}`))
if (aplicar) {
  const dir = path.join(os.homedir(), 'Documents', 'respaldos-crm321', ahora.slice(0, 10) + '-catalogo-321')
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `oferta-velocidad-antes-${Date.now()}.json`), JSON.stringify({ filas, aiuda }))
  for (const c of cambios) {
    const extra = c.tabla === 'catalogo_321' ? { updated_at: ahora, precio_actualizado_at: ahora } : {}
    const r = await fetch(`${U}${c.tabla}?id=eq.${c.id}`, { method: 'PATCH', headers: H, body: JSON.stringify({ ...c.datos, ...extra }) })
    console.log('fija', c.nombre, r.status, r.ok ? '' : await r.text()); await pausa(400)
  }
  console.log('listo · respaldo en', dir)
}
