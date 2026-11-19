// Entrena y valida el modelo de viralidad con los datos reales, SIN guardar nada (solo lectura). Imprime la validación por objetivo.
//   npx tsx scripts/modelo-viral-prueba.mts            → validación con los datos de hoy
//   npx tsx scripts/modelo-viral-prueba.mts --simular  → además, prueba con datos inventados donde se sabe la respuesta (¿el modelo la encuentra?)
import fs from 'fs'
for (const l of fs.readFileSync(fs.existsSync('.env.local') ? '.env.local' : 'C:/dev/crm-321/.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const { filasEntreno } = await import('../src/lib/marketing/modelo-viral-datos.ts')
const { entrenarTodo, OBJETIVOS, conObjetivo, validar, nombreVariable } = await import('../src/lib/marketing/modelo-viral.ts')

const f2 = (x: number) => (Number.isFinite(x) ? x.toFixed(2) : '—')
function informe(m: ReturnType<typeof entrenarTodo>) {
  console.log(`Piezas maduras: ${m.piezas} (${m.desde.slice(0, 10)} a ${m.hasta.slice(0, 10)})`)
  for (const o of OBJETIVOS) {
    const mo = m.objetivos[o.id]
    if (!mo) { console.log(`\n${o.nombre}: menos de 30 piezas con dato, no se entrena`); continue }
    const v = mo.validacion
    console.log(`\n${o.nombre} · ${mo.n} piezas · probado en ${v.piezas_prueba} piezas de ${v.semanas} semanas`)
    console.log(`  error medio (log): modelo ${f2(v.error_modelo)} vs base ${f2(v.error_base)}  → modelo se equivoca ×${f2(Math.exp(v.error_modelo))}, base ×${f2(Math.exp(v.error_base))}`)
    console.log(`  orden (Spearman): modelo ${f2(v.orden_modelo)} vs base ${f2(v.orden_base)}`)
    console.log(`  arriba/abajo de la mediana: modelo ${f2(v.lado_modelo)} % vs base ${f2(v.lado_base)} %`)
    console.log(`  rango 10–90: ×${f2(Math.exp(v.q10))} a ×${f2(Math.exp(v.q90))} · cobertura real ${f2(v.cobertura)} %`)
    console.log(`  confianza contra la base: ${f2(v.confianza)} % de remuestreos`)
    console.log(`  ¿se usa?: ${v.usar ? 'SÍ' : 'NO'} — ${v.motivo}`)
    const top = mo.ajuste.cols.map((c, j) => ({ c, w: mo.ajuste.coefs[j] })).sort((a, b) => Math.abs(b.w) - Math.abs(a.w)).slice(0, 6)
    console.log(`  variables que más pesan: ${top.map((t) => `${nombreVariable(t.c, m.cuentas)} ${t.w > 0 ? '+' : ''}${f2(t.w)}`).join(' · ')}`)
  }
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const filas = await filasEntreno(db as never)
console.log(`Filas con resultado: ${filas.length}`)
informe(entrenarTodo(filas))

if (process.argv.includes('--simular')) {
  // Simulación: mismas piezas reales, pero el alcance se reemplaza por uno inventado donde el estilo «plantas-animadas» multiplica ×3 y el
  // gancho con pregunta ×0,5, más ruido. Si el modelo es correcto, debe encontrar esos dos efectos y ganarle a la base.
  let s = 7; const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  const sim = filas.map((f) => ({ ...f, alcance: Math.round(500 * (f.estilo === 'plantas-animadas' ? 3 : 1) * (/[¿?]/.test((f.texto || '').split('\n')[0]) ? 0.5 : 1) * Math.exp((azar() - 0.5) * 0.8)) }))
  console.log('\n──── SIMULACIÓN (efectos conocidos: plantas-animadas ×3, gancho con pregunta ×0,5) ────')
  const m = entrenarTodo(sim)
  informe({ ...m, objetivos: { alcance: m.objetivos.alcance } })
  const con = conObjetivo(sim.filter((f) => Date.parse(f.fecha) < Date.now() - 3 * 86400e3), 'alcance')
  console.log(`  validación directa: ${JSON.stringify(validar(con).usar)}`)
}
