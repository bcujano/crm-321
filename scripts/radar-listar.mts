// Lista las cuentas del Radar de referentes con su estado (solo lee).
import { createClient } from '@supabase/supabase-js'
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { data } = await db.from('radar_cuentas').select('usuario,tipo,marca,seguidores,activa,ultimo_error,nota').order('tipo')
for (const c of data || []) console.log(`${c.tipo.padEnd(11)} @${c.usuario.padEnd(26)} ${String(c.seguidores ?? '-').padStart(9)} ${c.marca || ''} ${c.ultimo_error ? '· ERROR ' + c.ultimo_error.slice(0, 60) : ''}`)
const { count } = await db.from('radar_publicaciones').select('id', { count: 'exact', head: true })
console.log('publicaciones leídas:', count)
