// Guardados de Instagram → CRM (POST /api/marketing/guardados). Lo usa la tarea programada «guardados-instagram».
//   node --env-file=C:/dev/crm-321/.env.local scripts/guardados/enviar-guardados.mjs --conocidos soybyroncujano   → imprime los códigos ya vistos
//   node --env-file=C:/dev/crm-321/.env.local scripts/guardados/enviar-guardados.mjs <archivo.json> [--probar]     → envía { cuenta, items }
//   node --env-file=C:/dev/crm-321/.env.local scripts/guardados/enviar-guardados.mjs --resumen                       → qué hay por cuenta
// Manda de a 10 (cada uno se clasifica y se copia a Storage). Nunca imprime la llave.
import fs from 'node:fs'
const BASE = process.env.CRM_URL || 'https://crm.321archlab.com'
const H = { 'Content-Type': 'application/json', 'x-service-key': process.env.SUPABASE_SERVICE_ROLE_KEY || '' }
const args = process.argv.slice(2)
if (args[0] === '--conocidos') {
  const r = await fetch(`${BASE}/api/marketing/guardados?codigos=${encodeURIComponent(args[1] || '')}`, { headers: H })
  const j = await r.json()
  console.log(JSON.stringify(j.codigos || j))
} else if (args[0] === '--reclasificar') {   // --reclasificar [cuenta]: vuelve a etiquetar tema y anuncio de los de contenido sin usar
  const r = await fetch(`${BASE}/api/marketing/guardados`, { method: 'POST', headers: H, body: JSON.stringify({ reclasificar: true, ...(args[1] ? { cuenta: args[1] } : {}), tope: 120 }) })
  console.log(JSON.stringify(await r.json().catch(() => ({ error: `respuesta ${r.status}` }))))
} else if (args[0] === '--resumen') {
  const r = await fetch(`${BASE}/api/marketing/guardados`, { headers: H })
  console.log(JSON.stringify(await r.json(), null, 1))
} else {
  const datos = JSON.parse(fs.readFileSync(args[0], 'utf8'))
  if (datos.error) { console.log('El navegador avisó:', datos.error); if (!datos.items?.length) process.exit(1) }
  const items = datos.items || []
  const total = { cuenta: datos.cuenta, recibidos: 0, nuevos: 0, ya_vistos: 0, guardados: 0, estilos_pedidos: [], estilo_repetido: 0, errores: [] }
  for (let i = 0; i < items.length; i += 10) {
    const r = await fetch(`${BASE}/api/marketing/guardados`, { method: 'POST', headers: H, body: JSON.stringify({ cuenta: datos.cuenta, items: items.slice(i, i + 10), probar: args.includes('--probar') }) })
    const j = await r.json().catch(() => ({ error: `respuesta ${r.status}` }))
    if (j.error) { total.errores.push(j.error); continue }
    for (const k of ['recibidos', 'nuevos', 'ya_vistos', 'guardados', 'estilo_repetido']) total[k] += j[k] || 0
    total.estilos_pedidos.push(...(j.estilos_pedidos || [])); total.errores.push(...(j.errores || []))
  }
  console.log(JSON.stringify(total, null, 1))
}
