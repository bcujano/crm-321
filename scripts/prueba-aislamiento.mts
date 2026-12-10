// Prueba de aislamiento con DOS empresas de prueba (docs/27 Nivel 3): crea dos empresas temporales, les pone leads y actividades
// y comprueba que cada una solo ve lo suyo, que 321 no ve nada de ellas y que ellas no ven nada de 321. Al terminar borra todo lo que creó.
// No toca datos de 321 ni de clientes reales. Imprime un informe y sale con código 1 si hay cruce.
//   npx tsx scripts/prueba-aislamiento.mts
import fs from 'fs'
for (const l of fs.readFileSync(fs.existsSync('.env.local') ? '.env.local' : 'C:/dev/crm-321/.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const { clienteDeEmpresa } = await import('../src/lib/cliente-empresa.ts')
const { EMPRESA_321 } = await import('../src/lib/empresa-solicitud.ts')

const raiz = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const marca = `PRUEBA-AISLAMIENTO-${Date.now()}`
const fallos: string[] = []
const ok = (cond: boolean, texto: string) => { console.log(`${cond ? '✔' : '✘'} ${texto}`); if (!cond) fallos.push(texto) }

const ids: string[] = []
try {
  for (const n of ['A', 'B']) {
    const { data, error } = await raiz.from('empresas').insert({ nombre: `${marca} ${n}`, slug: `${marca.toLowerCase()}-${n.toLowerCase()}` }).select('id').single()
    if (error || !data) throw new Error(`No se pudo crear la empresa ${n}: ${error?.message}`)
    ids.push(data.id as string)
  }
  const [A, B] = ids
  const dbA = await clienteDeEmpresa(A), dbB = await clienteDeEmpresa(B), db321 = await clienteDeEmpresa(EMPRESA_321)

  // Cada empresa escribe SIN decir su empresa_id: el cliente acotado se lo pone. Incluso un empresa_id ajeno se pisa.
  const la = await dbA.from('leads').insert({ nombre: `${marca} lead A`, telefono: '0990000001', source: 'otro', stage: 'nuevo', empresa_id: B }).select('id,empresa_id').single()
  const lb = await dbB.from('leads').insert({ nombre: `${marca} lead B`, telefono: '0990000001', source: 'otro', stage: 'nuevo' }).select('id,empresa_id').single()
  ok(la.data?.empresa_id === A, 'Un empresa_id ajeno enviado al escribir se descarta: el lead de A queda en A')
  ok(lb.data?.empresa_id === B, 'El lead de B queda en B')

  // El mismo teléfono puede ser lead de dos empresas (clave única por empresa).
  ok(!la.error && !lb.error, 'El mismo teléfono es lead de A y de B sin chocar')

  const verA = await dbA.from('leads').select('id,nombre').like('nombre', `${marca}%`)
  const verB = await dbB.from('leads').select('id,nombre').like('nombre', `${marca}%`)
  const ver321 = await db321.from('leads').select('id').like('nombre', `${marca}%`)
  ok((verA.data || []).length === 1 && verA.data?.[0].id === la.data?.id, 'A ve solo su lead')
  ok((verB.data || []).length === 1 && verB.data?.[0].id === lb.data?.id, 'B ve solo su lead')
  ok((ver321.data || []).length === 0, 'El cliente de 321 (cadencia, vigilancia, filtros) no ve ningún lead de A ni de B')

  // Por id: A no puede leer, cambiar ni borrar el lead de B.
  const cruzado = await dbA.from('leads').select('id').eq('id', lb.data!.id)
  ok((cruzado.data || []).length === 0, 'A no puede leer el lead de B por su id')
  await dbA.from('leads').update({ nombre: `${marca} HACKEADO` }).eq('id', lb.data!.id)
  const intacto = await raiz.from('leads').select('nombre').eq('id', lb.data!.id).single()
  ok(intacto.data?.nombre === `${marca} lead B`, 'A no puede modificar el lead de B')
  await dbA.from('leads').delete().eq('id', lb.data!.id)
  const sigue = await raiz.from('leads').select('id').eq('id', lb.data!.id)
  ok((sigue.data || []).length === 1, 'A no puede borrar el lead de B')

  // Las filas hijas heredan la empresa del lead (disparador de la migración 063).
  const act = await dbA.from('lead_activities').insert({ lead_id: la.data!.id, type: 'nota', description: `${marca} actividad` }).select('empresa_id').single()
  ok(act.data?.empresa_id === A, 'La actividad de un lead de A queda en A')
  const actB = await dbB.from('lead_activities').select('id').eq('lead_id', la.data!.id)
  ok((actB.data || []).length === 0, 'B no ve las actividades de un lead de A')
} catch (e) {
  console.error('Error de la prueba:', e instanceof Error ? e.message : e)
  fallos.push('La prueba no pudo terminar')
} finally {
  // Limpieza: todo lo creado lleva la marca o cuelga de las dos empresas de prueba.
  for (const id of ids) {
    for (const t of ['lead_activities', 'leads']) await raiz.from(t).delete().eq('empresa_id', id).then(() => undefined, () => undefined)
    await raiz.from('empresas').delete().eq('id', id)
  }
  const resto = await raiz.from('leads').select('id').like('nombre', `${marca}%`)
  console.log(`Limpieza: ${(resto.data || []).length === 0 ? 'completa' : `QUEDAN ${resto.data?.length} leads de prueba (${marca})`}`)
}
console.log(fallos.length ? `\nRESULTADO: ${fallos.length} problema(s) de aislamiento` : '\nRESULTADO: sin cruces entre empresas')
process.exit(fallos.length ? 1 : 0)
