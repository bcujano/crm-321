// Termina un libro del Estudio de ebooks en PRODUCCIÓN (la IA del CRM corre con Claude, cuya llave no sale de Vercel), con un
// administrador temporal de Academy que se borra al terminar (mismo patrón que scripts/academy-pruebas/material-ia.mjs).
// Pasos, con las mismas acciones de la pantalla Academy → Ebooks → Crear libro: Redactar cada capítulo pendiente → Extras → Generar.
// Cada paso pide su costo antes y manda el tope (max_usd); el servidor se niega si el costo real lo superaría.
//   node --env-file=.env.local scripts/ebooks/estudio-produccion.mjs <libro_id> [--sin-generar | --solo-generar]
const B = process.env.BASE || 'https://crm.321archlab.com'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, A = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const libro = process.argv[2]
if (!/^[0-9a-f-]{36}$/i.test(libro || '')) { console.error('Falta el id del libro.'); process.exit(1) }
const email = `ebook-${Date.now()}@prueba.invalid`, pass = 'Prueba-' + Math.random().toString(36).slice(2) + 'A1!'
const au = await (await fetch(`${U}/auth/v1/admin/users`, { method: 'POST', headers: H, body: JSON.stringify({ email, password: pass, email_confirm: true }) })).json()
try {
  const ag = await fetch(`${U}/rest/v1/agents`, { method: 'POST', headers: H, body: JSON.stringify({ auth_user_id: au.id, nombre: 'Estudio de ebooks (temporal)', email, role: 'superadmin', active: true, acceso_inmo: false, acceso_academy: true, academy_rol: 'admin' }) })
  if (!ag.ok) throw new Error(`No se pudo crear el administrador temporal: ${await ag.text()}`)
  const tok = (await (await fetch(`${U}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: A, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })).json()).access_token
  const api = async (metodo, body) => {
    const r = await fetch(`${B}/api/academy/ebooks-estudio/${libro}`, { method: metodo, headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) })
    const j = await r.json().catch(() => null)
    if (!r.ok) throw new Error(`${r.status} ${j?.error || ''}`)
    return j
  }
  let { libro: f } = await api('GET')
  const est = await api('POST', { accion: 'estimar_paso', capitulo: 0 })
  console.log(`«${f.titulo}» · capítulo ≈ $${est.capitulo.tipico_usd} (tope $${est.capitulo.maximo_usd}) · extras ≈ $${est.extras.tipico_usd}`)
  // --solo-generar: el texto ya está redactado y revisado a mano (no se vuelve a pedir nada a la IA, para no pisar la edición).
  if (!process.argv.includes('--solo-generar')) {
    for (let i = 0; i < f.capitulos.length; i++) {
      if (f.capitulos[i]?.redactado) { console.log(`  ya redactado: ${f.capitulos[i].titulo}`); continue }
      for (let intento = 1; intento <= 3; intento++) {
        try { const r = await api('POST', { accion: 'redactar', capitulo: i, max_usd: est.capitulo.maximo_usd }); console.log(`  ✔ ${f.capitulos[i].titulo} · $${r.costo_usd}`); break }
        catch (e) { console.log(`  intento ${intento} falló: ${e.message}`); if (intento === 3) throw e }
      }
    }
    const x = await api('POST', { accion: 'extras', max_usd: est.extras.maximo_usd })
    console.log(`  ✔ bienvenida, cierre y contraportada · $${x.costo_usd}`)
  }
  if (!process.argv.includes('--sin-generar')) {
    const g = await api('POST', { accion: 'generar' })
    console.log(`Generado: ${g.paginas} páginas`)
    for (const a of g.archivos) console.log(' ', a.clave, a.url)
    if (g.avisos?.length) console.log('Avisos:', g.avisos.join(' | '))
  }
  ;({ libro: f } = await api('GET'))
  console.log(`Estado: ${f.estado} · costo IA total $${f.costo_ia_usd}`)
} finally {
  await fetch(`${U}/rest/v1/agents?auth_user_id=eq.${au.id}`, { method: 'DELETE', headers: H })
  await fetch(`${U}/auth/v1/admin/users/${au.id}`, { method: 'DELETE', headers: H })
  console.log('administrador temporal borrado')
}
