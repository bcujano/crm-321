// Prueba con datos reales de «a qué cuentas aporta» (2026-11-19): marcas de contenido, el guardado que tomaría la producción continua para cada
// marca, y que una referencia decidida para otra cuenta no se tome ni se pueda adjuntar. Deja todo como estaba (restaura el destino).
// Uso: npx tsx scripts/prueba-destino-referencias.mts
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const { marcasDeContenido } = await import('../src/lib/marketing/destino-referencia.ts')
const { siguienteGuardado } = await import('../src/lib/marketing/guardados.ts')
const { prepararParaFabrica } = await import('../src/lib/marketing/fabrica.ts')
const { rellenarAgenda } = await import('../src/lib/marketing/produccion-continua.ts')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const { data: fm } = await db.from('estudio_biblioteca').select('id,nombre,tipo,contenido').eq('tipo', 'marca')
const marcas = marcasDeContenido(fm || [])
console.log('Marcas de contenido:', marcas.map((m) => `${m.corto} (${m.cuenta})`).join(' · '))
const ficha = (id: string) => (fm || []).find((m) => m.id === id) as { contenido: { cuenta: string; identidad: { lineas: string[] } } }
const elegir = (id: string) => siguienteGuardado(db as never, { cuentaMarca: ficha(id).contenido.cuenta, marcaId: id, lineas: ficha(id).contenido.identidad.lineas, tipo: 'reel' })

const m321 = marcas.find((m) => m.corto === '321')!, otra = marcas.find((m) => m.id !== m321.id)!
const g = await elegir(m321.id)
console.log(`Guardado que tomaría ${m321.corto}:`, g ? `${g.nombre.slice(0, 60)} (${g.id})` : 'ninguno')
if (g) {
  const { data: fila } = await db.from('estudio_biblioteca').select('contenido').eq('id', g.id).single()
  const antes = fila!.contenido as Record<string, unknown>
  try {
    await db.from('estudio_biblioteca').update({ contenido: { ...antes, destino: { cuentas: [otra.id], tipos: ['Humor'] } } }).eq('id', g.id)
    const g2 = await elegir(m321.id)
    console.log(`Decidida solo para ${otra.corto} → ${m321.corto} ahora toma:`, g2 ? `${g2.nombre.slice(0, 60)}` : 'ninguno', g2?.id === g.id ? '✗ FALLA' : '✓')
    const g3 = await elegir(otra.id)
    console.log(`Y ${otra.corto} puede tomarla:`, g3?.id === g.id ? `✓ (tipos: ${g3.tipos})` : `(toma otra más antigua: ${g3?.nombre.slice(0, 40)})`)
    const p: Record<string, unknown> = { motor_imagen: 'hyperframes', tipo: 'reel', cuenta_ig: (fm || []).find((m) => m.id === m321.id)!.contenido.redes.ig_id, adjuntos: [{ clave: g.id, tipo: 'archivo', nombre: g.nombre }] }
    console.log('Adjuntarla a una pieza de', m321.corto, '→', await prepararParaFabrica(db as never, p) || '✗ FALLA: la dejó pasar')
  } finally {
    await db.from('estudio_biblioteca').update({ contenido: antes }).eq('id', g.id)
    console.log('Referencia restaurada')
  }
}
const r = await rellenarAgenda(db as never, { simular: true })
console.log('Producción continua (simulación):', r.creadas.length, 'piezas;', r.omitidos.slice(0, 4))
