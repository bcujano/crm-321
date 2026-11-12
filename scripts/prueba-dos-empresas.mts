// Prueba de aislamiento entre empresas contra la base REAL (Nivel 3 de docs/27: «prueba con dos empresas reales de prueba sin cruces
// de datos, informe firmado»). Crea tres empresas de prueba (A, B y una demo), prueba que ninguna ve ni toca lo de la otra con el MISMO
// cliente por empresa que usan las rutas (`clienteDe`), prueba las reglas de las demos (SQL 094 y 095) y borra todo al terminar.
// No toca ninguna empresa real. No envía nada: el candado de envíos se prueba sin llamar a WhatsApp.
//
// Uso (en tu PC, con las variables de .env.local; necesita las migraciones 060, 061, 094 y 095 aplicadas):
//   npx tsx --env-file=.env.local --tsconfig tsconfig.json scripts/prueba-dos-empresas.mts            (solo imprime)
//   npx tsx --env-file=.env.local --tsconfig tsconfig.json scripts/prueba-dos-empresas.mts --informe  (además escribe docs/informes/)
import { writeFileSync } from 'node:fs'
import { getServiceClient } from '../src/lib/supabase'
import { clienteDe } from '../src/lib/cliente-empresa'
import { enviarNativo } from '../src/lib/whatsapp-nativo'
import { telefonoDemo, correoDemo } from '../src/lib/demo'

const db = getServiceClient()
const como = (empresa_id: string) => ({ agent: { empresa_id } }) as never // la sesión mínima que lee `clienteDe`
const SLUGS = { A: 'prueba-aislamiento-a', B: 'prueba-aislamiento-b', D: 'prueba-aislamiento-demo' }
const resultados: { prueba: string; ok: boolean; detalle: string }[] = []
const probar = (prueba: string, ok: boolean, detalle = '') => { resultados.push({ prueba, ok, detalle }); console.log(`${ok ? '✓' : '✗'} ${prueba}${detalle ? ` — ${detalle}` : ''}`) }

async function empresa(nombre: string, slug: string, demo: boolean): Promise<string> {
  await db.from('empresas').delete().eq('slug', slug)
  const { data, error } = await db.from('empresas').insert({ nombre, slug, ...(demo ? { es_demo: true } : {}) }).select('id').single()
  if (error || !data) throw new Error(`No se pudo crear la empresa ${slug}: ${error?.message} (¿están aplicadas las migraciones 060 y 094?)`)
  return data.id as string
}

let ids: { A: string; B: string; D: string } | null = null
try {
  ids = { A: await empresa('Prueba A', SLUGS.A, false), B: await empresa('Prueba B', SLUGS.B, false), D: await empresa('Prueba Demo', SLUGS.D, true) }
  const A = await clienteDe(como(ids.A)), B = await clienteDe(como(ids.B))

  // ── 1 · Cada empresa solo ve lo suyo
  const lead = (n: string, tel: string) => ({ nombre: n, telefono: tel, source: 'prueba', stage: 'nuevo', temperature: 'frio' })
  const a = await A.from('leads').insert([lead('Lead A1', '+593990000001'), lead('Lead A2', '+593990000002')]).select('id')
  const b = await B.from('leads').insert([lead('Lead B1', '+593990000011'), lead('Lead B2', '+593990000012'), lead('Lead B3', '+593990000013')]).select('id')
  const idsA = (a.data || []).map((x) => x.id as string), idsB = (b.data || []).map((x) => x.id as string)
  probar('A y B pudieron crear sus leads', idsA.length === 2 && idsB.length === 3, a.error?.message || b.error?.message || '')
  const veA = ((await A.from('leads').select('id').in('id', [...idsA, ...idsB])).data || []).map((x) => x.id as string)
  const veB = ((await B.from('leads').select('id').in('id', [...idsA, ...idsB])).data || []).map((x) => x.id as string)
  probar('A ve solo sus 2 leads y ninguno de B', veA.length === 2 && veA.every((i) => idsA.includes(i)), `ve ${veA.length}`)
  probar('B ve solo sus 3 leads y ninguno de A', veB.length === 3 && veB.every((i) => idsB.includes(i)), `ve ${veB.length}`)

  // ── 2 · No se puede escribir a nombre de la otra empresa
  const falso = await A.from('leads').insert({ ...lead('Lead falsificado', '+593990000099'), empresa_id: ids.B }).select('id,empresa_id').single()
  probar('Un insert de A con empresa_id de B queda en A', falso.data?.empresa_id === ids.A, `quedó en ${falso.data?.empresa_id === ids.A ? 'A' : falso.data?.empresa_id === ids.B ? 'B (FALLO)' : 'otra'}`)

  // ── 3 · No se puede modificar ni borrar lo de la otra empresa
  await A.from('leads').update({ nombre: 'HACKEADO' }).eq('id', idsB[0])
  await A.from('leads').delete().eq('id', idsB[1])
  const intactos = (await db.from('leads').select('id,nombre').in('id', idsB.slice(0, 2))).data || []
  probar('A no pudo cambiar ni borrar leads de B', intactos.length === 2 && intactos.every((x) => x.nombre !== 'HACKEADO'), `${intactos.length} de 2 siguen intactos`)

  // ── 4 · Otra tabla: reglas del agente
  await A.from('agente_reglas').insert({ texto: 'regla de A', activa: false, origen: 'prueba' })
  await B.from('agente_reglas').insert({ texto: 'regla de B', activa: false, origen: 'prueba' })
  const rA = ((await A.from('agente_reglas').select('texto').eq('origen', 'prueba')).data || []).map((x) => x.texto)
  const rB = ((await B.from('agente_reglas').select('texto').eq('origen', 'prueba')).data || []).map((x) => x.texto)
  probar('Las reglas del agente tampoco se cruzan', rA.length === 1 && rA[0] === 'regla de A' && rB.length === 1 && rB[0] === 'regla de B')

  // ── 5 · Empresa demo: solo datos ficticios y fuera de toda automatización (SQL 094 y 095)
  const real = await db.from('leads').insert({ ...lead('Demo con teléfono real', '+593991234567'), empresa_id: ids.D })
  probar('La demo rechaza un teléfono real', !!real.error, real.error?.message.slice(0, 80) || 'LO ACEPTÓ')
  const correoReal = await db.from('leads').insert({ ...lead('Demo con correo real', telefonoDemo(2)), email: 'persona@gmail.com', empresa_id: ids.D })
  probar('La demo rechaza un correo real', !!correoReal.error, correoReal.error?.message.slice(0, 80) || 'LO ACEPTÓ')
  const demo = await db.from('leads').insert({ ...lead('Demo ficticio', telefonoDemo(1)), email: correoDemo('Demo ficticio'), empresa_id: ids.D }).select('id,es_prueba,no_contactar').single()
  probar('La demo acepta datos ficticios y los marca de prueba y no contactar', !!demo.data && demo.data.es_prueba === true && demo.data.no_contactar === true, demo.error?.message || '')
  if (demo.data) {
    const quitar = await db.from('leads').update({ es_prueba: false, no_contactar: false }).eq('id', demo.data.id).select('es_prueba,no_contactar').single()
    probar('Nadie puede quitarle esas marcas a un lead de demo', quitar.data?.es_prueba === true && quitar.data?.no_contactar === true)
  }
  const mover = await db.from('leads').update({ empresa_id: ids.D }).eq('id', idsA[0])
  probar('Un lead real no puede pasarse a una empresa demo', !!mover.error, mover.error?.message.slice(0, 80) || 'LO ACEPTÓ')

  // ── 6 · Candado de envíos: a un teléfono ficticio no sale nada (no llama a WhatsApp)
  const envio = await enviarNativo({ telefono: telefonoDemo(1), tipo: 'texto', texto: 'prueba' }) as { ok: boolean; demo?: boolean }
  probar('El envío de WhatsApp a un teléfono de demo se detiene', envio.ok === false && envio.demo === true)
} catch (e) {
  probar('La prueba pudo correr completa', false, (e as Error).message)
} finally {
  // Se borra todo lo de la prueba, pase lo que pase.
  if (ids) {
    for (const id of Object.values(ids)) {
      await db.from('leads').delete().eq('empresa_id', id)
      await db.from('agente_reglas').delete().eq('empresa_id', id)
    }
  }
  for (const slug of Object.values(SLUGS)) await db.from('empresas').delete().eq('slug', slug)
}

const fallos = resultados.filter((r) => !r.ok)
const fecha = new Date().toISOString().slice(0, 10)
console.log(`\n${fallos.length ? `FALLÓ: ${fallos.length} de ${resultados.length} pruebas` : `TODO BIEN: ${resultados.length} de ${resultados.length} pruebas`}`)
if (process.argv.includes('--informe')) {
  const md = `# Informe de aislamiento entre empresas — ${fecha}\n\nPrueba contra la base real con tres empresas de prueba (A, B y una demo), creadas y borradas por \`scripts/prueba-dos-empresas.mts\`. ` +
    `Usa el mismo cliente por empresa que las rutas del CRM (\`clienteDe\`).\n\n**Resultado: ${fallos.length ? `FALLÓ (${fallos.length} de ${resultados.length})` : `APROBADO (${resultados.length} de ${resultados.length})`}**\n\n| | Prueba | Detalle |\n|---|---|---|\n` +
    resultados.map((r) => `| ${r.ok ? '✅' : '❌'} | ${r.prueba} | ${r.detalle.replace(/\|/g, '/')} |`).join('\n') + '\n'
  writeFileSync(`docs/informes/aislamiento-empresas-${fecha}.md`, md)
  console.log(`Informe: docs/informes/aislamiento-empresas-${fecha}.md`)
}
process.exit(fallos.length ? 1 : 0)
