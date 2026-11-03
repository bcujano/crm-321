// Tablero del copiloto de ejecución (solo lectura). Cuentas sobre el CRM, ningún número lo escribe un modelo.
// Uso: node --env-file=C:/dev/crm-321/.env.local scripts/copiloto-tablero.mjs [--json]
// Lee: leads, publicaciones_programadas, cobros. No escribe nada.
const U = process.env.NEXT_PUBLIC_SUPABASE_URL
const K = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!U || !K) { console.error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY (use --env-file).'); process.exit(1) }

const get = async (tabla, q) => {
  const r = await fetch(`${U}/rest/v1/${tabla}?${q}`, { headers: { apikey: K, Authorization: `Bearer ${K}` } })
  const j = await r.json()
  if (!r.ok) throw new Error(`${tabla}: ${JSON.stringify(j).slice(0, 200)}`)
  return j
}
const cuenta = (arr, f) => { const m = {}; for (const x of arr) { const k = f(x) ?? '(vacío)'; m[k] = (m[k] || 0) + 1 } return m }
const dia = (iso) => (iso || '').slice(0, 10)

const ahora = new Date()
const hace = (d) => new Date(ahora.getTime() - d * 864e5).toISOString()
const en = (d) => new Date(ahora.getTime() + d * 864e5).toISOString()

const leadsTodos = (await get('leads', 'select=id,created_at,nombre,stage,temperature,service_type,monto_cerrado,fecha_cierre,ultimo_contacto,ultimo_inbound_at,proximo_seguimiento,no_contactar,es_prueba,pieza_codigo,pieza_via,anuncio_id,empresa_id&limit=2000'))
  .filter((l) => !l.es_prueba)
const abiertos = (l) => !l.no_contactar && !/cerrado|perdido/i.test(l.stage || '')

const l7 = leadsTodos.filter((l) => l.created_at >= hace(7))
const l30 = leadsTodos.filter((l) => l.created_at >= hace(30))
const conPieza = (a) => a.filter((l) => l.pieza_codigo).length

const ventas = leadsTodos.filter((l) => Number(l.monto_cerrado) > 0)
const ventas30 = ventas.filter((l) => (l.fecha_cierre || '') >= dia(hace(30)))

const vencidos = leadsTodos
  .filter((l) => abiertos(l) && l.proximo_seguimiento && l.proximo_seguimiento < ahora.toISOString())
  .sort((a, b) => a.proximo_seguimiento.localeCompare(b.proximo_seguimiento))

const cercaDelDinero = leadsTodos.filter((l) => abiertos(l) && /cotiz|negoci|videollamada/i.test(l.stage || ''))

const pubs = await get('publicaciones_programadas', `select=id,estado,fecha_programada,parametros,tipo,plataformas,linea&fecha_programada=gte.${hace(7)}&fecha_programada=lte.${en(7)}&limit=2000`)
const marcaDe = (p) => p.parametros?.cuenta_nombre || (p.parametros?.cuenta_ig ? `ig:${p.parametros.cuenta_ig}` : null) || p.linea || '(sin marca)'
const pasadas = pubs.filter((p) => p.fecha_programada <= ahora.toISOString())
const futuras = pubs.filter((p) => p.fecha_programada > ahora.toISOString())
const diasFuturosPorMarca = {}
for (const p of futuras) { const m = marcaDe(p); (diasFuturosPorMarca[m] ||= new Set()).add(dia(p.fecha_programada)) }

const cobros = await get('cobros', `select=id,estado,monto,pagado_at,created_at,fuente&created_at=gte.${hace(30)}&limit=2000`)

const t = {
  generado: ahora.toISOString(),
  nota: 'Cuentas sobre el CRM; excluye leads de prueba. Una cifra sin base se marca; no se rankea con menos de 10.',
  leads: {
    total_reales: leadsTodos.length,
    nuevos_7d: l7.length,
    nuevos_30d: l30.length,
    por_servicio_30d: cuenta(l30, (l) => l.service_type),
    por_etapa_abiertos: cuenta(leadsTodos.filter(abiertos), (l) => l.stage),
    por_temperatura_abiertos: cuenta(leadsTodos.filter(abiertos), (l) => l.temperature),
    por_servicio_abiertos: cuenta(leadsTodos.filter(abiertos), (l) => l.service_type),
    por_servicio_cerca_del_dinero: cuenta(cercaDelDinero, (l) => l.service_type),
    cerca_del_dinero: cercaDelDinero.map((l) => ({ id: l.id, nombre: l.nombre, etapa: l.stage, servicio: l.service_type, ultimo_contacto: dia(l.ultimo_contacto) || 'sin dato' })),
    calientes_abiertos: leadsTodos.filter((l) => abiertos(l) && /caliente|hot/i.test(l.temperature || '')).length,
    nuevos_7d_sin_ultimo_contacto: l7.filter((l) => !l.ultimo_contacto).length,
    seguimientos_vencidos: vencidos.length,
    seguimientos_vencidos_mas_antiguos: vencidos.slice(0, 5).map((l) => ({ id: l.id, nombre: l.nombre, vencio: dia(l.proximo_seguimiento), etapa: l.stage })),
  },
  atribucion: {
    con_pieza_30d: conPieza(l30),
    sin_pieza_30d: l30.length - conPieza(l30),
    porcentaje_con_pieza_30d: l30.length ? Math.round((100 * conPieza(l30)) / l30.length) : null,
    por_via_30d: cuenta(l30.filter((l) => l.pieza_codigo), (l) => l.pieza_via),
    con_anuncio_30d: l30.filter((l) => l.anuncio_id).length,
    muestra_suficiente: l30.length >= 10,
  },
  dinero: {
    ventas_total: ventas.length,
    dolares_total: ventas.reduce((s, l) => s + Number(l.monto_cerrado), 0),
    ventas_30d: ventas30.length,
    dolares_30d: ventas30.reduce((s, l) => s + Number(l.monto_cerrado), 0),
    cobros_30d_por_estado: cuenta(cobros, (c) => c.estado),
  },
  contenido: {
    ventana: 'últimos 7 días y próximos 7',
    pasadas_por_estado: cuenta(pasadas, (p) => p.estado),
    pasadas_por_marca: cuenta(pasadas, marcaDe),
    programadas_proximos_7d_por_marca: cuenta(futuras, marcaDe),
    dias_distintos_con_pieza_proximos_7d_por_marca: Object.fromEntries(Object.entries(diasFuturosPorMarca).map(([m, s]) => [m, s.size])),
  },
}

if (process.argv.includes('--json')) { console.log(JSON.stringify(t, null, 2)); process.exit(0) }
const li = (o) => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join(' · ') || '—'
console.log(`TABLERO ${dia(t.generado)} (${t.nota})`)
console.log(`\nLEADS reales ${t.leads.total_reales} · nuevos 7d ${t.leads.nuevos_7d} · 30d ${t.leads.nuevos_30d}`)
console.log(`  por servicio (30d): ${li(t.leads.por_servicio_30d)}`)
console.log(`  abiertos por etapa: ${li(t.leads.por_etapa_abiertos)}`)
console.log(`  abiertos por temperatura: ${li(t.leads.por_temperatura_abiertos)}`)
console.log(`  abiertos por servicio: ${li(t.leads.por_servicio_abiertos)} · calientes: ${t.leads.calientes_abiertos}`)
console.log(`  cerca del dinero (${t.leads.cerca_del_dinero.length}) por servicio: ${li(t.leads.por_servicio_cerca_del_dinero)}`)
for (const v of t.leads.cerca_del_dinero) console.log(`    * ${v.nombre} (${v.etapa}, ${v.servicio || 'sin servicio'}) último contacto ${v.ultimo_contacto}`)
console.log(`  nuevos 7d sin último contacto: ${t.leads.nuevos_7d_sin_ultimo_contacto} · seguimientos vencidos: ${t.leads.seguimientos_vencidos}`)
for (const v of t.leads.seguimientos_vencidos_mas_antiguos) console.log(`    - ${v.nombre} (${v.etapa}) venció ${v.vencio}`)
console.log(`\nATRIBUCIÓN 30d: con pieza ${t.atribucion.con_pieza_30d} · sin pieza ${t.atribucion.sin_pieza_30d} · ${t.atribucion.porcentaje_con_pieza_30d ?? 'sin dato'}% · vías: ${li(t.atribucion.por_via_30d)}${t.atribucion.muestra_suficiente ? '' : ' · MUESTRA INSUFICIENTE (<10)'}`)
console.log(`\nDINERO: ventas ${t.dinero.ventas_total} ($${t.dinero.dolares_total}) · 30d ${t.dinero.ventas_30d} ($${t.dinero.dolares_30d}) · cobros 30d: ${li(t.dinero.cobros_30d_por_estado)}`)
console.log(`\nCONTENIDO (±7d): pasadas por estado ${li(t.contenido.pasadas_por_estado)} · por marca ${li(t.contenido.pasadas_por_marca)}`)
console.log(`  próximos 7d por marca: ${li(t.contenido.programadas_proximos_7d_por_marca)} · días distintos con pieza: ${li(t.contenido.dias_distintos_con_pieza_proximos_7d_por_marca)}`)
