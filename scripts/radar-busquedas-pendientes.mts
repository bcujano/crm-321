// Explorador de la Biblioteca de anuncios: las búsquedas que Byron pidió desde el Radar y siguen en cola (SQL 109). Solo lee; imprime JSON.
// La tarea del Radar las resuelve con el conector oficial de Meta (ads_library_search) y las guarda con radar-anuncios-guardar.mts,
// poniendo en cada lote el `busqueda_id` (así la búsqueda queda «hecha» con su número de anuncios).
// Uso: npx tsx --env-file=../../../.env.local scripts/radar-busquedas-pendientes.mts
import { createClient } from '@supabase/supabase-js'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { data, error } = await db.from('radar_busquedas').select('id,marca,termino,page_id,page_name,paises,created_at').eq('estado', 'pendiente').order('created_at').limit(30)
if (error) { console.log(JSON.stringify({ error: error.message })); process.exit(0) }
console.log(JSON.stringify(data || [], null, 1))
