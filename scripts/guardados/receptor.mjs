// Receptor local de guardados (respaldo de la tarea «guardados-instagram-diario»). Instagram no deja que su página llame a localhost con fetch:
// la tarea navega a http://127.0.0.1:47322/#<json> y esta página entrega el JSON al servidor, que lo guarda en <carpeta>/guardados-<cuenta>.json.
//   node scripts/guardados/receptor.mjs <carpeta>
import http from 'node:http'; import fs from 'node:fs'
const dir = process.argv[2] || '.'
const PAGINA = `<!doctype html><meta charset="utf-8"><title>receptor</title><p id=e>esperando…</p><script>
if (location.hash.length > 1) fetch('/', { method: 'POST', body: decodeURIComponent(location.hash.slice(1)) }).then(r => r.text()).then(t => { document.getElementById('e').textContent = t; history.replaceState(null, '', '/') })
</script>`
http.createServer((q, s) => {
  if (q.method === 'GET') { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return s.end(PAGINA) }
  let b = ''; q.on('data', (c) => b += c); q.on('end', () => {
    try {
      const j = JSON.parse(b); const f = `${dir}/guardados-${String(j.cuenta || 'sin-cuenta').replace(/[^a-z0-9._]/gi, '')}.json`; fs.writeFileSync(f, b)
      console.log('recibido', j.cuenta, (j.items || []).length); s.writeHead(200); s.end('ok ' + (j.items || []).length)
    } catch (e) { s.writeHead(400); s.end('ERR ' + e.message) }
  })
}).listen(47322, '127.0.0.1', () => console.log('escuchando'))
