// Órdenes del plan estratégico, revisión del lunes 23-nov (docs/handoff/marketing-estrategia-contenido.md). Solo turnos, estilos y encargos de la
// ficha de cada marca; no toca líneas ni palabras (eso es de «Líneas y ofertas»). Uso: npx tsx scripts/plan-lunes-2026-11-23.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')
const M321 = '408e9218-163c-4845-9b30-d9fbf337d841', AIUDA = '434a1df5-96c0-4a5d-9203-6606fbf8557f', BYRON = 'a08afc6b-f987-4275-9bf5-1e837824a2db'

const cambios: Record<string, (pr: any) => string[]> = {
  [M321]: (pr) => {
    const notas: string[] = []
    // 4) Más turnos para los que rinden: los reels de rotación van con estos (Por dentro en 3D queda, en observación)
    const fuertes = ['planta-con-personitas', 'plantas-animadas', 'presentador-maestro-jose', 'duo-de-pizarra', 'por-dentro-en-3d']
    for (const t of pr.turnos) if (t.tipo === 'reel' && ['07:00', '09:30', '16:00', '19:00', '22:30'].includes(t.hora)) { t.estilos = fuertes; notas.push(`reel ${t.hora} → ${fuertes.length} estilos que rinden`) }
    // 4) Se cortan los carruseles de Ficha técnica oscura y Por dentro en 3D
    const cortados = ['ficha-tecnica-oscura', 'por-dentro-3d-carrusel']
    for (const t of pr.turnos) if (t.tipo !== 'reel') t.estilos = t.estilos.filter((e: string) => !cortados.includes(e))
    pr.estilos_fuera = [...new Set([...(pr.estilos_fuera || []), ...cortados])]
    notas.push(`fuera: ${cortados.join(', ')}`)
    // 5) Un carrusel de oferta al día (formato de C-JPKB, C-DVT4 y C-YHJZ)
    pr.plan = (pr.plan || []).filter((e: any) => e.orden !== 'plan-lunes-2026-11-23-oferta')
    pr.plan.push({ desde: '2026-11-24', hasta: '2026-12-31', hora: '10:00', tipo: 'carrusel', intencion: 'captar', orden: 'plan-lunes-2026-11-23-oferta',
      texto: 'CARRUSEL DE OFERTA (formato que más se comparte en 321): la portada es UNA cifra concreta y real que le importa al público —cuánto ' +
        'factura un Airbnb en una playa o un valle según AirROI, el precio de una casa de lujo del Catálogo 321, o cómo construye un ecuatoriano que ' +
        'vive afuera—; luego el dato con su fuente escrita («AirROI, 12 meses a…», «Catálogo 321»), «es un dato del mercado, no una garantía», el ' +
        'precio exacto del catálogo de la casa o suite que corresponde y la oferta con su palabra. Solo cifras que vengan del catálogo o de una ' +
        'fuente con nombre; si no tienes la cifra, no la pongas.' })
    notas.push('encargo diario 10:00 carrusel de oferta')
    return notas
  },
  [AIUDA]: (pr) => {
    // 4) Infografía de papel se cortó el 19-nov y seguía en la lista de sus turnos: fuera, por todos los caminos
    for (const t of pr.turnos) t.estilos = t.estilos.filter((e: string) => e !== 'infografia-de-papel-carrusel')
    pr.estilos_fuera = [...new Set([...(pr.estilos_fuera || []), 'infografia-de-papel-carrusel'])]
    return ['fuera: infografia-de-papel-carrusel', `carruseles al día: ${pr.turnos.filter((t: any) => t.tipo === 'carrusel').length}`]
  },
  [BYRON]: (pr) => {
    // 3) 1 de cada 3 reels de Crónica vectorial nocturna y de Por dentro en 3D cierra con la oferta de SISTEMA; las demás, Guardar
    // (Seguir es solo para partes de una serie completa, regla del 21-nov)
    pr.intencion_por_estilo = { ...(pr.intencion_por_estilo || {}),
      'cronica-vectorial-nocturna': { cada: 3, intencion: 'captar', resto: 'guardar' },
      'por-dentro-en-3d': { cada: 3, intencion: 'captar', resto: 'guardar' } }
    return ['cierre por estilo: crónica vectorial y por dentro en 3D, 1 de cada 3 captar', `carruseles al día: ${pr.turnos.filter((t: any) => t.tipo === 'carrusel').length}`]
  },
}

for (const [id, f] of Object.entries(cambios)) {
  const { data: m } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('id', id).single()
  const contenido = (m as any).contenido
  const pr = JSON.parse(JSON.stringify(contenido.produccion))
  console.log((m as any).nombre, '·', f(pr).join(' · '))
  if (!aplicar) continue
  const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...contenido, produccion: pr } }).eq('id', id)
  console.log(error ? `error: ${error.message}` : 'aplicado')
  await new Promise((r) => setTimeout(r, 500))
}
