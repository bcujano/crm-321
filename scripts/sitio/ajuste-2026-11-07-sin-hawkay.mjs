// Sin Hawkay (Byron, 2026-11-07: «quitamos Hawkay de todo»). Hawkay Ecostays / Hawkay Glamping (Yambo, Tungurahua) reclamó que 321 usa
// sus fotos sin autorización. Este ajuste quita del sitio la tarjeta del proyecto «Hawkay Glamping» y cambia cada foto de glamping-yambo
// por una foto de obra propia de 321 que ya está en el sitio. Toca `contenido` (publicado) y `borrador` por igual, en una sola escritura.
// Antes de escribir guarda la fila completa en scripts/sitio/respaldos/.
// Uso: node --env-file=.env.local scripts/sitio/ajuste-2026-11-07-sin-hawkay.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const ID = 'ab213050-14c0-43c2-82e4-3eea8dffa429'
const C = 'https://crm.321archlab.com/'
const HAWKAY = /hawkay|yambo/i

const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?id=eq.${ID}&select=*`, { headers: H })).json()
if (!fila) throw new Error('No se encontró la fila del sitio')

const dir = new URL('./respaldos/', import.meta.url)
mkdirSync(dir, { recursive: true })
const respaldo = new URL(`sitio_empresa-${ID}-antes-sin-hawkay-${new Date().toISOString().replace(/[:.]/g, '-')}.json`, dir)
writeFileSync(respaldo, JSON.stringify(fila, null, 1))
console.log('respaldo:', respaldo.pathname)

// Foto nueva para cada lugar (todas de obra 321 y ya publicadas en el sitio; ninguna igual a la tarjeta vecina).
const NUEVA = {
  elige_cargotectura: C + 'sitio/fotos/hd/proyectos__cabina-ayangue__09.webp',     // «Una cabina o un contenedor» (vecina: encofrado)
  cierre: C + 'sitio/fotos/le-paysage/terraza-noche.webp',                         // «Tu proyecto empieza aquí.»: Le Paysage de noche
  rol_administracion: C + 'sitio/fotos/hd/pagina__byroncujano__propiedad-edificio.webp', // «Administración de propiedades» (vecina: torres)
  negocio_cargotectura: C + 'sitio/fotos/hd/proyectos__cabina-chimborazo__09.webp', // tarjeta «Cargotectura» (vecina: Consultoría, planos)
}

function limpiar(s, col) {
  const cambios = []
  const poner = (donde, obj, campo, nueva) => {
    if (obj && HAWKAY.test(String(obj[campo] || ''))) { obj[campo] = nueva; cambios.push(donde) }
  }
  s.elige?.opciones?.forEach((o, i) => poner(`elige.opciones[${i}] ${o.titulo}`, o, 'foto', NUEVA.elige_cargotectura))
  poner('cierre', s.cierre, 'foto', NUEVA.cierre)
  s.equipo?.roles?.forEach((r, i) => poner(`equipo.roles[${i}] ${r.nombre}`, r, 'foto', NUEVA.rol_administracion))
  s.negocios?.items?.forEach((n, i) => poner(`negocios.items[${i}] ${n.titulo}`, n, 'foto', NUEVA.negocio_cargotectura))
  if (s.proyectos?.items) {
    const antes = s.proyectos.items.length
    s.proyectos.items = s.proyectos.items.filter((p) => !HAWKAY.test(JSON.stringify(p)))
    if (s.proyectos.items.length !== antes) cambios.push(`proyectos.items: quitada la tarjeta Hawkay (${antes} → ${s.proyectos.items.length})`)
  }
  const resto = []
  const buscar = (o, p) => {
    if (typeof o === 'string') { if (HAWKAY.test(o)) resto.push(`${p} = ${o}`) }
    else if (o && typeof o === 'object') for (const k in o) buscar(o[k], `${p}.${k}`)
  }
  buscar(s, col)
  if (resto.length) throw new Error(`Quedan menciones sin lugar previsto (no se escribió nada):\n${resto.join('\n')}`)
  console.log(col, '→', cambios.join(' · ') || 'nada que cambiar')
  return s
}

const contenido = limpiar(structuredClone(fila.contenido), 'contenido')
const borrador = limpiar(structuredClone(fila.borrador), 'borrador')

const r = await fetch(`${U}/rest/v1/sitio_empresa?id=eq.${ID}`, {
  method: 'PATCH', headers: H, body: JSON.stringify({ contenido, borrador, updated_at: new Date().toISOString() }),
})
const [d] = await r.json()
if (!r.ok || !d) throw new Error('ERROR al escribir: ' + r.status)
const quedan = HAWKAY.test(JSON.stringify(d.contenido)) || HAWKAY.test(JSON.stringify(d.borrador))
console.log('ok · proyectos:', d.contenido.proyectos.items.map((p) => p.nombre).join(', '), '· quedan menciones:', quedan ? 'SÍ' : 'no')
