// Rendimiento de cada estilo de reel por cuenta (solo lectura). Reels publicados por el sistema (publicaciones_programadas, estado publicado)
// → métricas de Instagram de cada uno → mediana por estilo y «× la mediana de la cuenta» (alcance), guardados y compartidos por cada 1000 de alcance
// y segundos vistos en promedio. Ningún número lo escribe un modelo.
//   node --env-file=C:/dev/crm-321/.env.local scripts/copiloto-estilos.mjs [salida.json]
import fs from 'node:fs'
const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, T = process.env.META_PAGE_ACCESS_TOKEN
const H = { apikey: K, Authorization: `Bearer ${K}` }
const CUENTAS = { '17841445688986577': '321', '17841401168631269': 'Byron', '17841412271290888': 'AiUDA' }
const med = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null }
const filas = await (await fetch(`${U}/rest/v1/publicaciones_programadas?select=id,fecha_programada,caption,resultado,cuenta:parametros->>cuenta_ig,estilo:parametros->>estilo,herramienta:parametros->>herramienta&estado=eq.publicado&tipo=eq.reel&order=fecha_programada.desc&limit=400`, { headers: H })).json()
const reels = filas.map((f) => ({ ...f, media: (f.resultado || []).find?.((r) => r.platform === 'instagram')?.media_id, cuenta: CUENTAS[f.cuenta] || (f.cuenta ? 'otra' : '321'), estilo: f.estilo || 'clasico' })).filter((f) => f.media)
const met = {}
for (let i = 0; i < reels.length; i += 40) {
  const ids = reels.slice(i, i + 40).map((r) => r.media).join(',')
  const j = await (await fetch(`https://graph.facebook.com/v22.0/?ids=${ids}&fields=timestamp,insights.metric(reach,saved,shares,views,ig_reels_avg_watch_time,total_interactions)&access_token=${T}`)).json()
  if (j.error) { console.log('Meta:', j.error.message); break }
  for (const [id, m] of Object.entries(j)) met[id] = Object.fromEntries((m.insights?.data || []).map((x) => [x.name, Number(x.values?.[0]?.value)]))
  await new Promise((s) => setTimeout(s, 1500))
}
const datos = reels.filter((r) => met[r.media] && Number.isFinite(met[r.media].reach)).map((r) => ({ ...r, ...met[r.media] }))
const salida = []
for (const cuenta of [...new Set(datos.map((d) => d.cuenta))]) {
  const de = datos.filter((d) => d.cuenta === cuenta), mc = med(de.map((d) => d.reach))
  console.log(`\n== ${cuenta}: ${de.length} reels con datos · mediana de alcance ${mc}`)
  const porEstilo = Object.groupBy(de, (d) => d.estilo)
  const tabla = Object.entries(porEstilo).map(([estilo, l]) => ({
    cuenta, estilo, n: l.length, alcance_med: med(l.map((d) => d.reach)), x_cuenta: mc ? +(med(l.map((d) => d.reach)) / mc).toFixed(2) : null,
    guard_x1000: +(1000 * l.reduce((s, d) => s + (d.saved || 0), 0) / Math.max(1, l.reduce((s, d) => s + d.reach, 0))).toFixed(1),
    comp_x1000: +(1000 * l.reduce((s, d) => s + (d.shares || 0), 0) / Math.max(1, l.reduce((s, d) => s + d.reach, 0))).toFixed(1),
    seg_vistos_med: med(l.map((d) => (d.ig_reels_avg_watch_time || NaN) / 1000)), mejor: l.reduce((a, b) => (b.reach > a.reach ? b : a)),
    desde: l.map((d) => d.fecha_programada).sort()[0].slice(0, 10), hasta: l.map((d) => d.fecha_programada).sort().at(-1).slice(0, 10),
  })).sort((a, b) => (b.x_cuenta || 0) - (a.x_cuenta || 0))
  for (const t of tabla) {
    console.log(`${t.estilo.padEnd(30)} n=${String(t.n).padStart(3)} alc_med=${String(t.alcance_med).padStart(6)} ×${t.x_cuenta} guard/1000=${t.guard_x1000} comp/1000=${t.comp_x1000} seg=${t.seg_vistos_med?.toFixed?.(1)} (${t.desde}→${t.hasta}) mejor: ${t.mejor.reach} «${(t.mejor.caption || '').split('\n')[0].slice(0, 60)}»`)
    salida.push({ ...t, mejor: { alcance: t.mejor.reach, gancho: (t.mejor.caption || '').split('\n')[0].slice(0, 120) } })
  }
}
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(salida, null, 1))
