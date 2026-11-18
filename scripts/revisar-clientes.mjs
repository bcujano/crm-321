// Guardia de multiempresa: una ruta con sesión (verifyAuth) debe leer y escribir con `clienteDe(auth)`, no con `getServiceClient()`.
// La lista de pendientes ya está vacía y no puede crecer. Una ruta nueva que mezcle sesión y cliente de servicio hace fallar la revisión.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

// Vacía desde 2026-11-01: toda ruta con sesión usa `clienteDe(auth)`. Las rutas de sistema (cron, n8n) usan `autorizadoSistema`
// (lib/auth-sistema.ts) y las que sirven a los dos `clienteDeOServicio(auth)` (lib/cliente-empresa.ts). No se agregan más.
const PENDIENTES = new Set([])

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
