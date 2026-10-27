// Agrega cuentas al Radar de referentes y las lee (lo mismo que el botón «Agregar» de Marketing → Radar de referentes).
//   npx tsx scripts/radar-agregar.mts usuario:referente usuario:competencia …
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const { actualizarCuenta, leerPublicaciones, lasQuePegan, limpiarUsuario } = await import('../src/lib/radar.ts')
const { lecturasRadar } = await import('../src/lib/lecturas-radar.ts')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const EMPRESA = process.env.EMPRESA_ID_PRINCIPAL || '00000000-0000-0000-0000-000000000321'

for (const arg of process.argv.slice(2)) {
  const [u, t] = arg.split(':'), usuario = limpiarUsuario(u), tipo = t === 'competencia' ? 'competencia' : 'referente'
  const { data: ya } = await db.from('radar_cuentas').select('id,usuario').eq('usuario', usuario).eq('empresa_id', EMPRESA).maybeSingle()
  const c = ya || (await db.from('radar_cuentas').insert({ usuario, tipo, empresa_id: EMPRESA }).select('id,usuario').single()).data
  if (!c) { console.log(`✗ @${usuario}: no se pudo guardar`); continue }
  const r = await actualizarCuenta(db, { ...c, empresa_id: EMPRESA })
  console.log(r.ok ? `✓ @${usuario} (${tipo}): ${r.nuevas} publicaciones` : `✗ @${usuario}: ${r.error}`)
}
const { data: cuentas } = await db.from('radar_cuentas').select('*').eq('empresa_id', EMPRESA)
const { data: pubs } = await db.from('radar_publicaciones').select('*').in('cuenta_id', (cuentas || []).map((c: any) => c.id))
const leidas = leerPublicaciones((cuentas || []) as any, (pubs || []) as any)
console.log(`\n${(cuentas || []).length} cuentas · ${leidas.length} publicaciones · ${lasQuePegan(leidas).length} pegan`)
for (const p of lasQuePegan(leidas).slice(0, 8)) console.log(`  ${(p.veces ?? 0).toFixed(1)}× @${p.usuario} | ${p.palabra_clave ? `comenta ${p.palabra_clave} | ` : ''}${(p.gancho || '').slice(0, 80)}`)
console.log('\nLecturas:')
for (const l of lecturasRadar((cuentas || []) as any, leidas)) console.log(`  [${l.tono}] ${l.titulo}`)
