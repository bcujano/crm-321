// Órdenes del plan estratégico del 4-dic (docs/handoff/marketing-estrategia-contenido.md §«Órdenes del plan estratégico (2026-12-04)»), 1 a 5.
// Solo turnos, estilos, encargos y cierres de la ficha de cada marca; las ofertas y líneas siguen en la matriz «Líneas y ofertas».
// Uso: npx tsx scripts/plan-viernes-2026-12-04.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')
const M321 = '408e9218-163c-4845-9b30-d9fbf337d841', AIUDA = '434a1df5-96c0-4a5d-9203-6606fbf8557f', BYRON = 'a08afc6b-f987-4275-9bf5-1e837824a2db'
const HOY = '2026-12-04', AYER = '2026-12-03'
const fuera = (pr: any, ids: string[]) => { pr.estilos_fuera = [...new Set([...(pr.estilos_fuera || []), ...ids])]; for (const t of pr.turnos) t.estilos = t.estilos.filter((e: string) => !ids.includes(e)) }

const cambios: Record<string, (pr: any) => string[]> = {
  [AIUDA]: (pr) => {
    const notas: string[] = []
    // 1) Más turnos para Diorama nocturno y POV cuarto cálido; Interfaz nocturna sigue. 1 de cada 3 cierra con DIAGNOSTICO.
    const fuertes = ['diorama-nocturno', 'pov-cuarto-calido', 'interfaz-nocturna']
    for (const t of pr.turnos) if (t.tipo === 'reel' && ['07:30', '13:00', '18:00', '19:30', '21:00'].includes(t.hora)) t.estilos = fuertes
    pr.intencion_por_estilo = { ...(pr.intencion_por_estilo || {}),
      'diorama-nocturno': { cada: 3, intencion: 'captar', resto: 'guardar', palabra: 'DIAGNOSTICO' },
      'pov-cuarto-calido': { cada: 3, intencion: 'captar', resto: 'guardar', palabra: 'DIAGNOSTICO' } }
    // Con 3 estilos para 6 turnos, «un estilo, una vez al día» dejaba la mitad vacíos: Diorama y POV pueden repetirse hasta el 40 %
    pr.repetir_estilos = ['diorama-nocturno', 'pov-cuarto-calido']
    notas.push('reels 07:30, 13:00, 18:00, 19:30 y 21:00 → diorama, POV, interfaz; 1 de 3 DIAGNOSTICO; diorama y POV se repiten hasta el 40 %')
    // 2) Se suspenden los carruseles: el turno de las 12:00 pasa a reel con los estilos que rinden
    for (const t of pr.turnos) if (t.tipo === 'carrusel') { t.tipo = 'reel'; t.estilos = fuertes; notas.push(`carrusel ${t.hora} → reel`) }
    // 5) Kit a la mitad: quedan 2 encargos de kit (09:00 y 14:15) con KIT fijo; tope de 2 KIT al día por rotación; los turnos libres a DIAGNOSTICO
    const plan = (pr.plan || []) as any[]
    const kit = plan.filter((e) => e.orden === 'plan-2026-11-19/kit')
    for (const e of kit) {
      if (e.tipo === 'reel' && ['09:00', '14:15'].includes(e.hora)) e.palabra = 'KIT'
      else if (e.hasta >= HOY) e.hasta = AYER
    }
    pr.tope_palabra_dia = { ...(pr.tope_palabra_dia || {}), KIT: 2 }
    pr.plan = plan.filter((e) => e.orden !== 'plan-2026-12-04/diagnostico')
    for (const hora of ['07:30', '10:30', '13:00', '21:00'])
      pr.plan.push({ desde: HOY, hasta: '2026-12-31', hora, tipo: 'reel', intencion: 'captar', palabra: 'DIAGNOSTICO', orden: 'plan-2026-12-04/diagnostico' })
    notas.push(`kit: ${kit.filter((e) => e.palabra === 'KIT').length} encargos con KIT, ${kit.filter((e) => e.hasta === AYER).length} cerrados; tope KIT 2/día; 4 turnos a DIAGNOSTICO`)
    return notas
  },
  [BYRON]: (pr) => {
    // 2) Un carrusel al día (12:30), sin Ficha técnica oscura ni Interfaz nocturna (carrusel)
    fuera(pr, ['ficha-tecnica-oscura', 'interfaz-nocturna-con-cursor-carrusel'])
    // KIT es solo de AiUDA en la matriz (Palabra única, 23-nov): los encargos de kit de esta cuenta pedían comentar KIT sin poder darlo
    const kit = (pr.plan || []).filter((e: any) => e.orden === 'plan-2026-11-19/kit' && e.hasta >= HOY)
    for (const e of kit) e.hasta = AYER
    return [`carruseles al día: ${pr.turnos.filter((t: any) => t.tipo === 'carrusel').length}`, 'fuera: ficha técnica oscura, interfaz nocturna (carrusel)', `encargos de kit cerrados: ${kit.length}`]
  },
  [M321]: (pr) => {
    // 4) Se corta Cartoon en penumbra; Ficha técnica oscura y Por dentro en 3D (carrusel) siguen afuera
    fuera(pr, ['cartoon-en-penumbra', 'ficha-tecnica-oscura', 'por-dentro-3d-carrusel'])
    // 3) El carrusel de oferta diario copia C-JPKB (Ayangue) en Plantas animadas, con una cifra de renta o precio de una zona y su fuente
    const e = (pr.plan || []).find((x: any) => x.orden === 'plan-lunes-2026-11-23-oferta')
    if (e) {
      e.estilo = 'plantas-animadas-carrusel'; e.palabra = 'RENTA'; e.orden = 'plan-lunes-2026-11-23-oferta'
      e.texto = 'CARRUSEL DE OFERTA, copia el formato de C-JPKB (Ayangue: el carrusel de 321 que más se compartió): la portada es UNA cifra de ' +
        'renta o de precio de UNA zona concreta de Ecuador (una playa, un valle, un barrio), dicha como la diría alguien de ahí; luego el dato con ' +
        'su fuente escrita («AirROI, 12 meses a…», «Catálogo 321»), «es un dato del mercado, no una garantía», qué casa o suite del Catálogo 321 ' +
        'encaja en esa zona con su precio exacto, y cierra pidiendo comentar RENTA. Cada día otra zona. Solo cifras del catálogo o de una fuente ' +
        'con nombre; si no tienes la cifra, no la pongas.'
    }
    return ['fuera: cartoon en penumbra (+ ficha técnica oscura y por dentro 3D carrusel confirmados)', e ? 'carrusel de oferta 10:00 → Plantas animadas, RENTA' : 'SIN encargo de oferta']
  },
}

for (const [id, f] of Object.entries(cambios)) {
  const { data: m } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('id', id).single()
  const contenido = (m as any).contenido
  const pr = JSON.parse(JSON.stringify(contenido.produccion))
  console.log((m as any).nombre, '·', f(pr).join(' · '))
  if (!aplicar) continue
  fs.mkdirSync('scripts/respaldos', { recursive: true })
  fs.writeFileSync(`scripts/respaldos/ficha-${id.slice(0, 8)}-${Date.now()}.json`, JSON.stringify(contenido.produccion, null, 1))
  const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...contenido, produccion: pr } }).eq('id', id)
  console.log(error ? `error: ${error.message}` : 'aplicado')
  await new Promise((r) => setTimeout(r, 500))
}
