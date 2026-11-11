// Prueba sin escribir: lo que mediría el cron de métricas por pieza en cada cuenta de marca.
//   npx tsx scripts/prueba-metricas-piezas.mts
import fs from 'fs'
for (const l of fs.readFileSync(fs.existsSync('.env.local') ? '.env.local' : 'C:/dev/crm-321/.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { medirCuenta } = await import('../src/lib/marketing/metricas-piezas.ts')
for (const [n, ig] of [['321', '17841445688986577'], ['Byron', '17841401168631269'], ['AiUDA', '17841412271290888']]) {
  const r = await medirCuenta(ig)
  const por = (t: string) => r.filas.filter((f) => f.tipo === t)
  const med = (xs: (number | null)[]) => { const s = xs.filter((x): x is number => x != null).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null }
  console.log(`${n}: ${r.filas.length} piezas · reels ${por('reel').length} (mediana alcance ${med(por('reel').map((f) => f.alcance))}) · carruseles ${por('carrusel').length} · imágenes ${por('imagen').length} · historias ${por('historia').length}`)
  const top = [...por('reel')].sort((a, b) => (b.alcance ?? 0) - (a.alcance ?? 0))[0]
  if (top) console.log(`  mejor reel: alcance ${top.alcance}, guardados ${top.guardados}, compartidos ${top.compartidos}, ${top.seg_promedio}s vistos, ${top.enlace}`)
  for (const h of por('historia')) console.log(`  historia ${h.publicado_at}: alcance ${h.alcance} ${h.datos.aviso ? `(${h.datos.aviso})` : ''}`)
  if (r.avisos.length) console.log('  avisos:', r.avisos)
}
