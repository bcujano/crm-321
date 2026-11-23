// Plan estratégico, lunes 23-nov: cancela con motivo (respaldo antes, en lote) lo que las órdenes sacan de la cola:
//  · los 3 carruseles de AiUDA del 11 al 13-nov en error_generacion (orden 6);
//  · carruseles de AiUDA y Byron sin publicar fuera de su único turno de carrusel (orden 1: queda 1 al día por cuenta);
//  · piezas sin publicar de estilos cortados: Ficha técnica oscura y Por dentro en 3D (carrusel) en 321; Infografía de papel en AiUDA (orden 4).
// Uso: npx tsx scripts/cancelar-plan-lunes-2026-11-23.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')
const IG321 = '17841445688986577', IGAIUDA = '17841412271290888', IGBYRON = '17841401168631269'
const TURNO_CARRUSEL: Record<string, string> = { [IGAIUDA]: '12:00', [IGBYRON]: '12:30' }
const hora = (iso: string) => new Date(Date.parse(iso) - 5 * 3600e3).toISOString().slice(11, 16)
const { data } = await db.from('publicaciones_programadas').select('*').in('estado', ['por_generar', 'por_aprobar', 'pendiente', 'error_generacion']).limit(1000)
const cancelar: { p: any; motivo: string }[] = []
for (const p of (data || []) as any[]) {
  const par = p.parametros || {}, ig = par.cuenta_ig
  if (par.campana) continue
  if (p.estado === 'error_generacion') {
    if (ig === IGAIUDA && p.tipo === 'carrusel' && p.fecha_programada < '2026-11-14') cancelar.push({ p, motivo: 'Carrusel en error de generación con la fecha pasada (plan estratégico, 23-nov).' })
    continue
  }
  if (p.tipo === 'carrusel' && TURNO_CARRUSEL[ig] && hora(p.fecha_programada) !== TURNO_CARRUSEL[ig] && p.fecha_programada >= '2026-11-23')
    cancelar.push({ p, motivo: 'Queda un carrusel al día en esta cuenta: alcance mediano muy bajo (plan estratégico, 23-nov).' })
  else if (ig === IG321 && p.tipo === 'carrusel' && ['ficha-tecnica-oscura', 'por-dentro-3d-carrusel'].includes(par.estilo))
    cancelar.push({ p, motivo: `Estilo cortado en 321 por bajo rendimiento (${par.estilo}; plan estratégico, 23-nov).` })
  else if (ig === IGAIUDA && par.estilo === 'infografia-de-papel-carrusel')
    cancelar.push({ p, motivo: 'Infografía de papel está cortada desde el 19-nov (plan estratégico, 23-nov).' })
}
for (const c of cancelar) console.log(c.p.id.slice(0, 8), c.p.tipo, c.p.estado, c.p.fecha_programada.slice(0, 16), c.p.parametros?.estilo, '|', c.motivo.slice(0, 60))
console.log('total', cancelar.length)
if (!aplicar) process.exit(0)
fs.mkdirSync('scripts/respaldos', { recursive: true })
const archivo = `scripts/respaldos/plan-lunes-${Date.now()}.json`
fs.writeFileSync(archivo, JSON.stringify(cancelar.map((c) => c.p), null, 1))
console.log('respaldo:', archivo)
const ahora = new Date().toISOString()
for (let i = 0; i < cancelar.length; i += 10) {
  const lote = cancelar.slice(i, i + 10)
  for (const c of lote) await db.from('publicaciones_programadas').update({ estado: 'cancelado', error_mensaje: c.motivo, updated_at: ahora }).eq('id', c.p.id).eq('estado', c.p.estado)
  await db.from('publicaciones_eventos').insert(lote.map((c) => ({ pieza_id: c.p.id, tipo: 'cancelada', actor: 'plan estratégico (revisión del lunes)', detalle: { motivo: c.motivo } })))
  await new Promise((r) => setTimeout(r, 800))
}
console.log('hecho')
