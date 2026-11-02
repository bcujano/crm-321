// Propone cuentas al radar de una marca (las que encuentra la búsqueda diaria en la web o a mano) y las valida con Meta.
// Uso: npx tsx --env-file=../../../.env.local scripts/radar-proponer.mts "<marca>" "<origen>" usuario1 usuario2 …
import { createClient } from '@supabase/supabase-js'
import { proponer, validarCandidatos } from '../src/lib/radar-descubrir'

const [marca, origen, ...usuarios] = process.argv.slice(2)
if (!marca || !usuarios.length) { console.error('Uso: radar-proponer.mts "<marca>" "<origen>" usuario…'); process.exit(1) }
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const n = await proponer(db, usuarios.map((u) => ({ usuario: u, marca, origen: origen || 'propuesta' })), '00000000-0000-0000-0000-000000000321')
const v = await validarCandidatos(db, Math.max(n, 1) + 5)
console.log(JSON.stringify({ nuevas: n, ...v }))
const { data } = await db.from('radar_candidatos').select('usuario,estado,virales_fuertes,mejor_interacciones,motivo').eq('marca', marca).in('usuario', usuarios.map((u) => u.replace(/^@/, '').toLowerCase()))
for (const c of data || []) console.log(`${c.estado.padEnd(11)} @${c.usuario.padEnd(24)} ${c.virales_fuertes ?? '-'} comprobados · mejor ${c.mejor_interacciones ?? '-'} · ${String(c.motivo || '').slice(0, 90)}`)
