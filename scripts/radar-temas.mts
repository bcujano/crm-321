// Siembra los temas (hashtags) de cada marca en el Radar y los lee (lo mismo que «Agregar → Tema» en Marketing → Radar).
// Byron, 2026-10-26: «321 busca inmobiliario, construcción, cargotectura; Byron, IA para negocios e IA inmobiliaria; todos buscan viralidad».
//   npx tsx scripts/radar-temas.mts            (Meta permite 30 temas distintos por semana: aquí van 14, queda margen)
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const { actualizarCuenta, leerTema } = await import('../src/lib/radar.ts')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const EMPRESA = process.env.EMPRESA_ID_PRINCIPAL || '00000000-0000-0000-0000-000000000321'

const TEMAS: Record<string, string[]> = {
  '321 Soluciones Inmobiliarias': ['inmobiliariaquito', 'bienesraicesecuador', 'construccion', 'cargotectura', 'casascontenedor'],
  'Byron Cujano': ['inteligenciaartificial', 'iaparanegocios', 'iainmobiliaria', 'ia', 'automatizacion'],
  'AiUDA Academy': ['iaenespanol', 'iaparaemprendedores'],
  '': ['viralecuador', 'emprendimientoecuador'],   // viralidad general: le sirve a todas las marcas
  // (#reelsviral, #chatgpt y #marketingdigital se quitaron el 26-oct: traían sobre todo hindi y portugués y torcían los patrones)
}
const CUENTAS: Record<string, string> = { speedy_devv: 'Byron Cujano', 'arq.weber': '321 Soluciones Inmobiliarias', uribeschwarzkopf: '321 Soluciones Inmobiliarias', remaxecuador: '321 Soluciones Inmobiliarias' }

for (const [usuario, marca] of Object.entries(CUENTAS))
  await db.from('radar_cuentas').update({ marca }).eq('usuario', usuario).eq('empresa_id', EMPRESA).is('marca', null)
for (const [marca, temas] of Object.entries(TEMAS)) for (const tema of temas) {
  const { data: ya } = await db.from('radar_cuentas').select('id').eq('usuario', tema).eq('tipo', 'tema').eq('empresa_id', EMPRESA).maybeSingle()
  if (ya) { console.log(`= #${tema} ya estaba`); continue }
  try { await leerTema(tema) } catch (e) { console.log(`✗ #${tema}: ${(e as Error).message}`); continue }   // solo se guarda si Meta lo deja leer
  const { data: c, error } = await db.from('radar_cuentas').insert({ usuario: tema, tipo: 'tema', marca: marca || null, empresa_id: EMPRESA }).select('id,usuario,tipo').single()
  if (error || !c) { console.log(`✗ #${tema}: ${error?.message}`); continue }
  const r = await actualizarCuenta(db, { ...c, empresa_id: EMPRESA })
  console.log(r.ok ? `✓ #${tema} (${marca || 'todas'}): ${r.nuevas} publicaciones` : `✗ #${tema}: ${r.error}`)
  await new Promise((s) => setTimeout(s, 1500))   // una a la vez, con pausa (Meta y el disco de Supabase)
}
