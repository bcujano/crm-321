// Depura las fichas (notas) de todos los leads con la regla «solo se agrega» (lib/notas-lead.ts): agrega las líneas Campo: valor que faltan
// con los datos que ya tiene el lead. No borra ni reescribe nada. Escribe en lotes lentos (regla H). Simulacro por defecto.
//   npx tsx --env-file=.env.local scripts/depurar-fichas.mts [--aplicar]
import { getServiceClient } from '../src/lib/supabase'
import { componerNotas } from '../src/lib/notas-lead'
const aplicar = process.argv.includes('--aplicar')
const db = getServiceClient()
const { data: leads } = await db.from('leads').select('*').limit(5000)
const cambios = (leads || []).map((l) => ({ l, nueva: componerNotas(l, l.notas) })).filter((x) => (x.nueva || '') !== String(x.l.notas || '').trim())
console.log(`${aplicar ? 'APLICANDO' : 'SIMULACRO'}: ${cambios.length} de ${leads?.length} fichas reciben líneas nuevas`)
for (const { l, nueva } of cambios.slice(0, 6)) console.log('-', l.nombre, '→ +', String(nueva).split('\n').slice(String(l.notas || '').split('\n').filter(Boolean).length).join(' | '))
if (aplicar) {
  let ok = 0
  for (const { l, nueva } of cambios) {
    const { error } = await db.from('leads').update({ notas: nueva }).eq('id', l.id)
    if (!error) ok++
    await new Promise((r) => setTimeout(r, 300))
  }
  console.log(`listo: ${ok}/${cambios.length}`)
}
