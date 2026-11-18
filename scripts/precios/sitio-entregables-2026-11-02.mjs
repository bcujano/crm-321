// Entregables del sitio de 321 → su precio sale del Catálogo 321 por código (nada escrito a mano).
// Avalúo con informe → AVALUO · Control de obra → CONTROL_OBRA · Estudio de mercado → ESTUDIO_MERCADO (Byron lo reactivó el 2026-11-02).
// Toca solo `entregables` en lo publicado y en el borrador. Respaldo previo. node scripts/precios/sitio-entregables-2026-11-02.mjs [--aplicar]
import fs from 'fs'
import os from 'os'
import path from 'path'
const aplicar = process.argv.includes('--aplicar')
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')] }))
const U = env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/', K = env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
const EMPRESA = env.EMPRESA_ID || '00000000-0000-0000-0000-000000000321'
const CODIGO = { 'Avalúo con informe': 'AVALUO', 'Control de obra': 'CONTROL_OBRA', 'Estudio de mercado': 'ESTUDIO_MERCADO' }
const OCULTAR = new Set([])

const [fila] = await (await fetch(`${U}sitio_empresa?select=empresa_id,contenido,borrador&empresa_id=eq.${EMPRESA}`, { headers: H })).json()
if (!fila) throw new Error('Sin sitio para la empresa')
const arreglar = (cont) => {
  if (!cont?.entregables?.items) return cont
  const items = cont.entregables.items.map((e) => {
    if (CODIGO[e.titulo]) { const { precio: _p, ...resto } = e; return { ...resto, codigo: CODIGO[e.titulo], visible: true } }
    if (OCULTAR.has(e.titulo)) return { ...e, visible: false }
    return e
  })
  return { ...cont, entregables: { ...cont.entregables, items } }
}
const nuevo = { contenido: arreglar(fila.contenido), borrador: arreglar(fila.borrador) }
for (const k of ['contenido', 'borrador']) console.log(k, JSON.stringify((nuevo[k]?.entregables?.items || []).map((e) => [e.titulo, e.codigo || e.precio || '', e.visible === false ? 'oculto' : ''])))
if (aplicar) {
  const dir = path.join(os.homedir(), 'Documents', 'respaldos-crm321', new Date().toISOString().slice(0, 10) + '-sitio')
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `sitio-antes-${Date.now()}.json`), JSON.stringify(fila))
  const r = await fetch(`${U}sitio_empresa?empresa_id=eq.${EMPRESA}`, { method: 'PATCH', headers: H, body: JSON.stringify(nuevo) })
  console.log('sitio', r.status, '· respaldo en', dir)
}
