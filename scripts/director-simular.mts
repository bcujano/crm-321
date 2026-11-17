// Director de marketing: corre la evaluación de la semana SIN escribir nada (o la guarda y aplica con --aplicar). Imprime lo medido y decidido.
//   npx tsx scripts/director-simular.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync(fs.existsSync('.env.local') ? '.env.local' : 'C:/dev/crm-321/.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const { correrDirector, resumenWhatsApp } = await import('../src/lib/marketing/director.ts')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const inf = await correrDirector(db, { simular: !process.argv.includes('--aplicar') })
for (const i of inf) {
  const d = i.datos
  console.log(`\n== ${i.marca} · ${d.piezas_medidas} piezas maduras · medianas ${JSON.stringify(d.medianas)} · cumplimiento ${JSON.stringify(d.cumplimiento)} · historias ${JSON.stringify(d.historias)}`)
  console.log('estilos:', d.estilos.map((e) => `${e.clave}[${e.rol}] n=${e.n} ${e.x}×`).join(' | '))
  console.log('ganchos:', d.ganchos.map((e) => `${e.clave} n=${e.n} ${e.x}×`).join(' | ') || '—')
  console.log('fuentes:', d.fuentes.map((e) => `${e.clave} n=${e.n} ${e.x}×`).join(' | '))
  console.log('horas:', d.horas.map((e) => `${e.clave} n=${e.n} ${e.x}×`).join(' | '))
  console.log('ganadores:', d.ganadores.map((g) => `${g.x}× ${g.estilo} «${g.texto.slice(0, 40)}»`).join(' | ') || '—')
  for (const x of i.decisiones) console.log(`  [${x.estado}] ${x.que} — ${x.por_que}`)
}
console.log('\n--- WhatsApp ---\n' + resumenWhatsApp(inf))
