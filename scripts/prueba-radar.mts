// Prueba del Radar de referentes con datos reales (sin tocar la base): lee cuentas candidatas con Meta y arma las lecturas.
//   npx tsx scripts/prueba-radar.mts cuenta1 cuenta2 …
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { leerCuenta, leerPublicaciones, lasQuePegan } = await import('../src/lib/radar.ts')
const { lecturasRadar } = await import('../src/lib/lecturas-radar.ts')
const cuentas: any[] = [], pubs: any[] = []
for (const u of process.argv.slice(2)) {
  const id = `c-${u}`
  try {
    const d = await leerCuenta(u)
    cuentas.push({ id, usuario: u, nombre: d.nombre, tipo: 'referente', seguidores: d.seguidores, publicaciones: d.publicaciones, foto_url: null, activa: true, nota: null, ultimo_error: null, actualizado_at: null })
    d.media.forEach((m, k) => pubs.push({ ...m, id: `${u}-${k}`, cuenta_id: id }))
    console.log(`✓ @${u}: ${d.seguidores.toLocaleString('es-EC')} seguidores, ${d.media.length} publicaciones leídas`)
  } catch (e) {
    cuentas.push({ id, usuario: u, nombre: null, tipo: 'referente', seguidores: null, publicaciones: null, foto_url: null, activa: true, nota: null, ultimo_error: (e as Error).message, actualizado_at: null })
    console.log(`✗ @${u}: ${(e as Error).message}`)
  }
}
const leidas = leerPublicaciones(cuentas, pubs)
console.log('\nLo que pega:')
for (const p of lasQuePegan(leidas).slice(0, 6)) console.log(`  ${(p.veces ?? 0).toFixed(1)}× @${p.usuario} | ${p.palabra_clave ? `comenta ${p.palabra_clave} | ` : ''}${(p.gancho || '').slice(0, 70)}`)
console.log('\nLecturas:')
for (const l of lecturasRadar(cuentas, leidas)) console.log(`  [${l.tono}] ${l.titulo}\n      ${l.fuente.slice(0, 160)}`)
