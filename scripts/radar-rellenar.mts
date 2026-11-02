// Relee despacio las cuentas del Radar que quedaron con error o sin leer (Meta limita las consultas por hora: error #4).
// Uso: npx tsx --env-file=../../../.env.local scripts/radar-rellenar.mts [minutos_de_espera_inicial]
import { createClient } from '@supabase/supabase-js'
import { actualizarCuenta } from '../src/lib/radar'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const espera = Number(process.argv[2] || 0)
if (espera) await new Promise((r) => setTimeout(r, espera * 60e3))
const { data } = await db.from('radar_cuentas').select('id,usuario,tipo,empresa_id,ultimo_error,seguidores').eq('activa', true).neq('tipo', 'tema')
const pendientes = (data || []).filter((c) => c.ultimo_error || c.seguidores == null)
let ok = 0
for (const c of pendientes) {
  const r = await actualizarCuenta(db, c)
  if (r.ok) ok++
  else if (/limit/i.test(r.error || '')) { console.log(`Meta volvió a limitar en @${c.usuario}: espero 30 min`); await new Promise((x) => setTimeout(x, 30 * 60e3)); await actualizarCuenta(db, c) }
  console.log(`${r.ok ? 'leída ' : 'error '} @${c.usuario} ${r.error || ''}`)
  await new Promise((x) => setTimeout(x, 20e3))
}
console.log(`listas ${ok} de ${pendientes.length}`)
