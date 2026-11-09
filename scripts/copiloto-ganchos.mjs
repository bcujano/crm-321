const T = process.env.META_PAGE_ACCESS_TOKEN
const CUENTAS = { '321': '17841445688986577', Byron: '17841401168631269', AiUDA: '17841412271290888' }
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0 }
const salida = []
for (const [nombre, ig] of Object.entries(CUENTAS)) {
  const u = `https://graph.facebook.com/v22.0/${ig}/media?fields=timestamp,media_product_type,media_type,caption,permalink,like_count,comments_count,insights.metric(reach,saved,shares)&limit=60&access_token=${T}`
  const r = await (await fetch(u)).json()
  if (r.error) { console.log(nombre, 'ERROR', r.error.message); continue }
  const ps = (r.data || []).map((m) => {
    const ins = Object.fromEntries((m.insights?.data || []).map((i) => [i.name, Number(i.values?.[0]?.value)]))
    return { cuenta: nombre, fecha: m.timestamp.slice(0, 10), fmt: m.media_product_type === 'REELS' ? 'Reel' : m.media_product_type === 'STORY' ? 'Historia' : m.media_type === 'CAROUSEL_ALBUM' ? 'Carrusel' : 'Post',
      gancho: String(m.caption || '').split('\n').find((l) => l.trim())?.slice(0, 110) || '', alcance: ins.reach, guard: ins.saved, comp: ins.shares, com: m.comments_count }
  }).filter((p) => Number.isFinite(p.alcance) && p.fmt !== 'Historia')
  const md = med(ps.map((p) => p.alcance))
  console.log(`\n== ${nombre}: ${ps.length} piezas con datos, mediana de alcance ${md}`)
  for (const p of ps) { p.x = md ? +(p.alcance / md).toFixed(1) : 0; salida.push(p) }
  const orden = [...ps].sort((a, b) => b.x - a.x)
  console.log('TOP'); orden.slice(0, 8).forEach((p) => console.log(`${p.x}× ${p.fmt} alc ${p.alcance} guard ${p.guard} comp ${p.comp} com ${p.com} | ${p.gancho}`))
  console.log('PISO'); orden.slice(-5).forEach((p) => console.log(`${p.x}× ${p.fmt} alc ${p.alcance} guard ${p.guard} comp ${p.comp} | ${p.gancho}`))
}
// rasgos del gancho
const rasgos = {
  'pregunta': (g) => /\?|¿/.test(g), 'número': (g) => /\d/.test(g), 'negación (no/nunca/error)': (g) => /\b(no|nunca|error|mal|sin|ni)\b/i.test(g),
  'corto (≤8 palabras)': (g) => g.trim().split(/\s+/).length <= 8, 'largo (>14 palabras)': (g) => g.trim().split(/\s+/).length > 14,
  'noticia/«según»': (g) => /seg[uú]n|noticia/i.test(g), 'segunda persona (tu/tú/tus)': (g) => /\b(tu|tú|tus|ti|te)\b/i.test(g),
}
const base = salida.filter((p) => p.cuenta !== 'AiUDA' && p.fmt === 'Reel')
console.log('\n== RASGOS solo reels de 321 y Byron, n=' + base.length)
for (const [k, f] of Object.entries(rasgos)) {
  const si = base.filter((p) => f(p.gancho)), no = base.filter((p) => !f(p.gancho))
  console.log(k.padEnd(30), 'con:', si.length, 'mediana×', med(si.map((p) => p.x)), '| sin:', no.length, 'mediana×', med(no.map((p) => p.x)))
}
for (const fmt of ['Reel', 'Carrusel', 'Post']) { const s = salida.filter((p) => p.fmt === fmt); console.log(fmt, s.length, 'mediana×', med(s.map((p) => p.x))) }
