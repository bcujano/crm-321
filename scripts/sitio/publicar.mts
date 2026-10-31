// Publica el borrador del sitio igual que el botón «Publicar» del panel (misma limpieza, lib/sitio/esquema.ts).
// Solo con la orden de Byron (2026-10-31: «publícalo, de aquí en adelante lo vamos puliendo»).
// Uso: npx --yes tsx --env-file=.env.local scripts/sitio/publicar.mts
import { limpiarContenido } from '../../src/lib/sitio/esquema'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: K!, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const EMP = process.env.SITIO_EMPRESA_ID || '00000000-0000-0000-0000-000000000321'
const [fila] = await (await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}&select=borrador`, { headers: H })).json()
const contenido = limpiarContenido(fila.borrador)
const ahora = new Date().toISOString()
const r = await fetch(`${U}/rest/v1/sitio_empresa?empresa_id=eq.${EMP}`, { method: 'PATCH', headers: H, body: JSON.stringify({ contenido, publicado: true, publicado_at: ahora, updated_at: ahora }) })
const [d] = await r.json()
console.log(r.ok ? 'ok' : 'ERROR', '· publicado:', d?.publicado, '· apartados:', Object.keys(d?.contenido || {}).join(', '))
