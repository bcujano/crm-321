// Plan de la exploración diaria del radar: por marca, sus pilares, las cuentas que ya se conocen (radar + candidatas en cualquier estado,
// para no volver a proponerlas) y las búsquedas de anuncios ya hechas (para rotar y no repetir). Solo lee; imprime JSON.
// Uso: npx tsx --env-file=../../../.env.local scripts/radar-explorar-plan.mts
import { createClient } from '@supabase/supabase-js'
import { pilaresPorMarca } from '../src/lib/radar-descubrir'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const pilares = await pilaresPorMarca(db)
const { data: cuentas } = await db.from('radar_cuentas').select('usuario,marca')
const { data: cand } = await db.from('radar_candidatos').select('usuario,marca')
const { data: ads } = await db.from('radar_anuncios').select('marca,termino,visto_at').order('visto_at', { ascending: false }).limit(2000)
const plan = Object.entries(pilares).filter(([, ps]) => ps.length).map(([marca, ps]) => ({
  marca,
  pilares: ps.map((p) => ({ id: p.id, nombre: p.nombre, palabras: p.palabras, cruza: p.cruza || [] })),
  ya_conocidas: [...new Set([...(cuentas || []), ...(cand || [])].filter((c) => c.marca === marca).map((c) => c.usuario))],
  busquedas_de_anuncios_hechas: [...new Set((ads || []).filter((a) => a.marca === marca).map((a) => a.termino).filter(Boolean))],
}))
console.log(JSON.stringify(plan, null, 1))
