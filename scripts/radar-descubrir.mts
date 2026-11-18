// Corre ahora el descubrimiento del radar (lo mismo que la revisión diaria): menciones de los referentes → cola → validar con Meta.
// Uso: npx tsx --env-file=../../../.env.local scripts/radar-descubrir.mts [cuantas_validar]
import { createClient } from '@supabase/supabase-js'
import { cosecharMenciones, validarCandidatos } from '../src/lib/radar-descubrir'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const cosechadas = await cosecharMenciones(db)
const v = await validarCandidatos(db, Number(process.argv[2] || 40))
console.log(JSON.stringify({ cosechadas, ...v }))
const { data } = await db.from('radar_candidatos').select('marca,usuario,estado,virales_fuertes,mejor_interacciones,seguidores,pilar,origen').eq('estado', 'sugerida').order('puntaje', { ascending: false }).limit(40)
for (const c of data || []) console.log(`${c.marca.slice(0, 12).padEnd(12)} @${c.usuario.padEnd(24)} ${String(c.seguidores).padStart(9)} seg · ${c.virales_fuertes} comprobados · mejor ${c.mejor_interacciones} · ${c.pilar} · ${c.origen}`)
process.exit(0)
