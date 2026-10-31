// Guardia de multiempresa: una ruta con sesión (verifyAuth) debe leer y escribir con `clienteDe(auth)`, no con `getServiceClient()`.
// Las rutas de esta lista siguen con el cliente de servicio (helpers sin sesión, crones, rutas públicas) y están pendientes de migrar:
// la lista solo puede ENCOGER. Una ruta nueva que mezcle sesión y cliente de servicio hace fallar la revisión.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const PENDIENTES = new Set([
  'src/app/api/meta/responder/route.ts', // la usan n8n (sin sesión) y el panel (con sesión)
  'src/app/api/academy/landings/route.ts',
  'src/app/api/aprendizaje/route.ts',
  'src/app/api/cron/noticias/route.ts',
  'src/app/api/follow-ups/recursos/route.ts',
  'src/app/api/index-mercado/route.ts',
  'src/app/api/marketing/resultados/route.ts',
  'src/app/api/mercado/route.ts',
  'src/app/api/municipio/revision/route.ts',
  'src/app/api/obras/[id]/ia/route.ts',
  'src/app/api/panel/route.ts',
  'src/app/api/pipeline/reactivar/route.ts',
  'src/app/api/pipeline/reordenar/route.ts',
  'src/app/api/roi-units/[id]/route.ts',
  'src/app/api/seguimiento/resumen/route.ts',
])

function archivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? archivos(p) : p.endsWith('route.ts') ? [p] : []
  })
}

const nuevos = [], resueltos = []
for (const f of archivos('src/app/api')) {
  const ruta = f.replaceAll('\\', '/')
  const s = readFileSync(f, 'utf8')
  const mezcla = s.includes('verifyAuth') && s.includes('getServiceClient()')
  if (mezcla && !PENDIENTES.has(ruta)) nuevos.push(ruta)
  if (!mezcla && PENDIENTES.has(ruta)) resueltos.push(ruta)
}
if (resueltos.length) console.log('Ya migradas, quítalas de PENDIENTES:\n  ' + resueltos.join('\n  '))
if (nuevos.length) {
  console.error('Rutas con sesión que usan getServiceClient() (usa await clienteDe(auth)):\n  ' + nuevos.join('\n  '))
  process.exit(1)
}
console.log(`Clientes por empresa: OK (${PENDIENTES.size - resueltos.length} rutas pendientes de migrar)`)
