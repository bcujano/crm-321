// Sin Stellar Suite (Byron, 2026-11-08: «quita Stellar y Hawkay de todo»). Quita la tarjeta del proyecto y cambia cada foto de
// cabina-chimborazo por una foto de obra propia de 321 (Le Paysage / Cargotectura 321) ya publicada. Toca `contenido` y `borrador`.
// Respaldo antes de escribir en scripts/sitio/respaldos/. Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-11-08-sin-stellar.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const ID = 'ab213050-14c0-43c2-82e4-3eea8dffa429'
const C = 'https://crm.321archlab.com/sitio/fotos/'
const RE = /stellar|chimborazo/i
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?id=eq.${ID}&select=*`, { headers: H })).json()
if (!fila) throw new Error('No se encontró la fila del sitio')
const dir = new URL('./respaldos/', import.meta.url); mkdirSync(dir, { recursive: true })
writeFileSync(new URL(`sitio_empresa-${ID}-antes-sin-stellar-${new Date().toISOString().replace(/[:.]/g, '-')}.json`, dir), JSON.stringify(fila, null, 1))
const NUEVA = {
  'elige.opciones.1.foto': C + 'le-paysage/jardin-muro.webp',
  'metodo.frases.4.foto': C + 'le-paysage/fachada-dia.webp',
  'negocios.items.5.foto': C + 'hd/proyectos__cabana-30m2__06.webp',
}
function limpiar(s, col) {
  const cambios = []
  if (s.proyectos?.items) { const a = s.proyectos.items.length; s.proyectos.items = s.proyectos.items.filter((p) => !RE.test(JSON.stringify(p))); if (a !== s.proyectos.items.length) cambios.push('tarjeta Stellar quitada') }
  const resto = []
  const rec = (o, p) => {
    if (o && typeof o === 'object') for (const k in o) {
      const ruta = p ? `${p}.${k}` : k
      if (typeof o[k] === 'string' && RE.test(o[k])) { if (NUEVA[ruta]) { o[k] = NUEVA[ruta]; cambios.push(ruta) } else resto.push(`${ruta} = ${o[k]}`) }
      else rec(o[k], ruta)
    }
  }
  rec(s, '')
  if (resto.length) throw new Error('Quedan menciones sin lugar previsto:\n' + resto.join('\n'))
  console.log(col, '→', cambios.join(' · ') || 'nada')
  return s
}
const contenido = limpiar(structuredClone(fila.contenido), 'contenido'), borrador = limpiar(structuredClone(fila.borrador), 'borrador')
const r = await fetch(`${U}/rest/v1/sitio_empresa?id=eq.${ID}`, { method: 'PATCH', headers: H, body: JSON.stringify({ contenido, borrador, updated_at: new Date().toISOString() }) })
const [d] = await r.json()
if (!r.ok || !d) throw new Error('ERROR al escribir ' + r.status)
console.log('ok · quedan:', /stellar|hawkay|chimborazo|yambo/i.test(JSON.stringify([d.contenido, d.borrador])) ? 'SÍ' : 'no', '· proyectos:', d.contenido.proyectos.items.map((p) => p.nombre).join(', '))
