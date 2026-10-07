// Un ebook (nivel Estándar) por cada curso gratis del banco, marcado como material gratis «al terminar el curso» (`contenido.ebook_entrega`).
//   npx --yes tsx --env-file=.env.local scripts/academy-banco/ebooks-banco.mts [--estimar] [--solo=<texto del título>] [--nivel=2]
// Idempotente: se salta los cursos que ya tienen ebook_entrega. Costo ≈ $0,004 por curso (modelo económico); --estimar solo lo muestra.
import { getServiceClient } from '../../src/lib/supabase'
import { estimarEbook, generarEbook, type NivelEbook } from '../../src/lib/ebook'

const estimar = process.argv.includes('--estimar')
const solo = process.argv.find((a) => a.startsWith('--solo='))?.slice(7).toLowerCase()
const nivel = Number(process.argv.find((a) => a.startsWith('--nivel='))?.slice(8) || 2) as NivelEbook
const db = getServiceClient()
const { data: cursos } = await db.from('academy_cursos').select('id,titulo,contenido,estilo').not('contenido->banco', 'is', null)
let total = 0, hechos = 0
const lista = (cursos || []).filter((c) => !solo || c.titulo.toLowerCase().includes(solo)).sort((a, b) => (a.contenido.banco.orden ?? 99) - (b.contenido.banco.orden ?? 99))
for (const c of lista) {
  if (c.contenido?.ebook_entrega?.medio_id && !solo) { console.log('ya tiene:', c.titulo.slice(0, 50)); continue }
  const est = await estimarEbook(c.id, nivel)
  total += est?.costo_tipico_usd || 0
  if (estimar) { console.log(`≈ $${est?.costo_tipico_usd} (máx $${est?.costo_maximo_usd}) · ${est?.capitulos} cap · ${c.titulo.slice(0, 50)}`); continue }
  let r: Awaited<ReturnType<typeof generarEbook>> | null = null
  for (let intento = 1; intento <= 3 && !r; intento++) {
    try { r = await generarEbook({ cursoId: c.id, nivel, estilo: c.estilo || undefined, maxUsd: est?.costo_maximo_usd }) } catch (e) { console.log(`  intento ${intento} falló: ${(e as Error).message}`); if (intento === 3) throw e }
  }
  if (!r) continue
  const { data: cr } = await db.from('academy_cursos').select('contenido').eq('id', c.id).single()
  await db.from('academy_cursos').update({ contenido: { ...cr?.contenido, ebook_entrega: { medio_id: r.medio_id, momento: 'fin' } }, updated_at: new Date().toISOString() }).eq('id', c.id)
  hechos++
  console.log(`✔ ${r.paginas} págs · $${r.costo_usd} · ${c.titulo.slice(0, 50)}`)
}
console.log(estimar ? `Costo típico total ≈ $${total.toFixed(4)}` : `Listo: ${hechos} ebooks`)
