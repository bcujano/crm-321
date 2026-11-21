// Noticias → contenido (Byron, 2026-10-31: «haz que las noticias sean contenido reel y carrusel, cada día refresca noticias y entrega 2 reels y
// 2 carruseles con noticias relevantes del sector»). Corre justo después de que el cron de noticias trae las del día (y con «Llenar ahora»):
// toma las más relevantes que ninguna pieza ha contado todavía y las encarga a las fábricas en la cuenta de cada marca que lo tenga activo
// (su ficha: contenido.produccion.noticias). Una noticia = una pieza; nunca se cuenta dos veces la misma. Cada pieza llega a «Por aprobar», salvo
// los tipos que la ficha aprueba de antemano (`noticias.publicar_al_terminar`): esos salen apenas el motor los termina y revisa.
import { prepararParaFabrica } from '@/lib/marketing/fabrica'
import { conPalabrasDelCatalogo, listarRecursos } from '@/lib/marketing/recursos'
import { registrarEventos } from '@/lib/marketing/eventos'
import { contextoMarca, diaQuito, enQuito, filaPieza, MARGEN_H, parametrosBase, TOPE_COLA, type Db, type Marca } from '@/lib/marketing/produccion-continua'

// Horas por defecto: entre los turnos fijos de las marcas, para no chocar con ellos (cada marca puede poner las suyas)
const HORAS = { reel: ['14:30', '17:30', '21:30'], carrusel: ['11:00', '15:30', '13:00'] }
const DIAS_ATRAS = 3          // noticias de los últimos 3 días
const RELEVANCIA_MIN = 3
// Una desgracia no se vuelve contenido de venta (persuasión ética): esas noticias se leen en Noticias, no se publican
const DESGRACIA = /fallec|muert|v[ií]ctima|afectad|damnificad|inundaci|desbord|lluvias|deslave|asesin|violencia|accidente|terremoto|sismo|incendio|emergencia/i

interface Noticia { id: string; fecha: string; titulo: string; resumen: string; categoria: string; relevancia: number; fuente: string; url: string; usada_en_contenido: boolean }
export interface ResultadoNoticias { creadas: { id: string; marca: string; fecha: string; tipo: string; estilo: string; noticia: string }[]; omitidos: string[] }

export async function noticiasAContenido(db: Db, op: { soloMarca?: string; ahora?: number; simular?: boolean } = {}): Promise<ResultadoNoticias> {
  const ahora = op.ahora ?? Date.now(), omitidos: string[] = []
  const { data: marcasData } = await db.from('estudio_biblioteca').select('id,nombre,empresa_id,contenido').eq('tipo', 'marca')
  const marcas = conPalabrasDelCatalogo((marcasData || []) as Marca[], await listarRecursos(db, { soloAprobados: true })).filter((m) => m.contenido?.produccion?.noticias?.activa && m.contenido.redes?.ig_id && (!op.soloMarca || m.id === op.soloMarca))
  if (!marcas.length) return { creadas: [], omitidos: op.soloMarca ? [] : ['Ninguna cuenta tiene activas las noticias del día'] }
  const { count: enCola } = await db.from('publicaciones_programadas').select('id', { count: 'exact', head: true }).eq('estado', 'por_generar')
  let cupo = Math.max(0, TOPE_COLA - (enCola || 0))
  if (!cupo) return { creadas: [], omitidos: [`Ya hay ${enCola} piezas esperando en la cola de la PC`] }

  // Noticias candidatas: recientes, relevantes y sin pieza. La misma noticia se guarda cada día que sigue en portada: se agrupa por enlace.
  const desde = diaQuito(ahora - DIAS_ATRAS * 86400e3)
  const { data: ns } = await db.from('noticias').select('id,fecha,titulo,resumen,categoria,relevancia,fuente,url,usada_en_contenido')
    .gte('fecha', desde).gte('relevancia', RELEVANCIA_MIN).order('fecha', { ascending: false }).limit(200)
  const { data: yaHechas } = await db.from('publicaciones_programadas').select('url:parametros->noticia->>url').not('parametros->noticia', 'is', null).neq('estado', 'cancelado')
  const contadas = new Set(((yaHechas || []) as { url: string | null }[]).map((x) => x.url).filter(Boolean))
  const porUrl = new Map<string, Noticia>()
  for (const n of (ns || []) as Noticia[]) {
    if (!n.url || contadas.has(n.url) || DESGRACIA.test(n.titulo)) continue
    const ya = porUrl.get(n.url)   // la más reciente de cada una, con la mayor relevancia que tuvo y marcada si alguna vez se marcó
    if (!ya) porUrl.set(n.url, { ...n })
    else { ya.relevancia = Math.max(ya.relevancia, n.relevancia); ya.usada_en_contenido ||= n.usada_en_contenido }
  }
  // Primero las que marcaste para contenido en Noticias; luego las del sector (vivienda, crédito, construcción, normas, Airbnb, modular),
  // después las de inversión afuera y al final la macro general; dentro de cada grupo, por relevancia y fecha
  const grupo = (n: Noticia) => (n.categoria === 'inversion_diaspora' ? 1 : n.categoria === 'macro' ? 2 : 0)
  const candidatas = [...porUrl.values()].sort((a, b) => Number(b.usada_en_contenido) - Number(a.usada_en_contenido) || grupo(a) - grupo(b)
    || b.relevancia - a.relevancia || b.fecha.localeCompare(a.fecha))
  if (!candidatas.length) return { creadas: [], omitidos: ['No hay noticias nuevas y relevantes de los últimos días que no se hayan contado ya'] }

  const { data: est } = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'estilo').eq('contenido->>estado', 'aprobado')
  const aprobados = new Set(((est || []) as { contenido: { id_estilo?: string } }[]).map((e) => e.contenido.id_estilo).filter(Boolean))
  const { data: ag } = await db.from('publicaciones_programadas').select('fecha_programada,tipo,cuenta:parametros->>cuenta_ig,estilo:parametros->>estilo,herramienta:parametros->>herramienta')
    .in('estado', ['por_generar', 'generando', 'por_aprobar', 'pendiente', 'publicando', 'publicado'])
    .gte('fecha_programada', new Date(ahora - 86400e3).toISOString()).lte('fecha_programada', new Date(ahora + 3 * 86400e3).toISOString())
  const agenda = (ag || []) as { fecha_programada: string; tipo: string; cuenta: string | null; estilo: string | null; herramienta: string | null }[]
  const cuentaDe = (c: string | null) => c || process.env.META_INSTAGRAM_USER_ID || ''

  const filas: Record<string, unknown>[] = [], usadas: Noticia[] = []
  for (const m of marcas) {
    const cfg = m.contenido.produccion!.noticias!, ig = m.contenido.redes!.ig_id!
    const lineas = ((m.contenido as { identidad?: { lineas?: string[] } }).identidad?.lineas || []) as string[]
    if (lineas.length && !lineas.includes('inmobiliaria')) { omitidos.push(`${m.nombre}: las noticias son del sector inmobiliario y esta cuenta no habla de eso`); continue }
    // El día de las piezas: hoy si todavía da tiempo, si no mañana. Si ese día ya tiene sus noticias, no se encarga otra vez.
    for (const tipo of ['reel', 'carrusel'] as const) {
      const cuantas = Math.max(0, Math.min(4, Math.floor(Number(tipo === 'reel' ? cfg.reels : cfg.carruseles) || 0)))
      const horas = ((tipo === 'reel' ? cfg.horas_reel : cfg.horas_carrusel) || HORAS[tipo]).slice(0, cuantas)
      const estilos = (m.contenido.produccion!.turnos || []).filter((t) => t.tipo === tipo).flatMap((t) => t.estilos).filter((e, i, a) => aprobados.has(e) && a.indexOf(e) === i)
      if (cuantas && !estilos.length) { omitidos.push(`${m.nombre}: ningún estilo de ${tipo} aprobado en sus turnos`); continue }
      for (const hora of horas) {
        if (cupo <= 0 || !candidatas.length) break
        let cuando = enQuito(new Date(Date.parse(diaQuito(ahora))), hora)
        if (cuando.getTime() < ahora + MARGEN_H * 3600e3) cuando = new Date(cuando.getTime() + 86400e3)
        const dia = diaQuito(cuando.getTime())
        const delDia = agenda.filter((a) => cuentaDe(a.cuenta) === ig && diaQuito(a.fecha_programada) === dia)
        if (delDia.some((a) => a.herramienta === 'noticias' && a.tipo === tipo && Math.abs(new Date(a.fecha_programada).getTime() - cuando.getTime()) <= 45 * 60e3)) continue
        // Estilo de los turnos de la marca, en rotación y, si se puede, uno que ese día todavía no sale en la cuenta
        const usados = new Set(delDia.map((a) => a.estilo)), giro = Math.floor(cuando.getTime() / 86400e3) + horas.indexOf(hora)
        const orden = [...estilos.slice(giro % estilos.length), ...estilos.slice(0, giro % estilos.length)]
        const estilo = orden.find((e) => !usados.has(e)) || orden[0]
        const n = candidatas.shift()!
        const tema = [`NOTICIA DEL DÍA para ${m.nombre} (${m.contenido.cuenta || ''}): «${n.titulo}» (${n.fuente}, ${n.fecha}).`,
          `LO QUE DICE: ${n.resumen}`,
          'Cuenta esta noticia y qué significa para el público de la cuenta, desde lo que la marca sabe y hace. Usa SOLO los datos de la noticia: ninguna cifra inventada ni más precisa que la fuente.',
          `Nombra el medio en el caption («según ${n.fuente}»). No pongas enlaces (en Instagram no se abren).`,
          // Noticias = Conversar (dirección 2026-11-20 noche): cierran con pregunta abierta, sin palabra clave
          contextoMarca(m, lineas.length > 1 ? 'inmobiliaria' : undefined, [], 'conversar')].join('\n')
        const p: Record<string, unknown> = { ...parametrosBase(m, tipo, estilo, 'noticias', 'conversar'), tema,
          noticia: { id: n.id, titulo: n.titulo, fuente: n.fuente, url: n.url, fecha: n.fecha } }
        // Aprobada de antemano si la ficha lo dice para este tipo: el motor la publica apenas pasa la revisión (no espera su hora ni «Por aprobar»)
        const pre = cfg.publicar_al_terminar
        if (pre?.aprobado_por && pre[tipo]) p.publicar_al_terminar = { aprobado_por: pre.aprobado_por, cuando: new Date(ahora).toISOString(), regla: 'noticias' }
        const err = await prepararParaFabrica(db, p, { marca_agua: { marca_id: m.id, modo: 'texto', cada: 5 }, linea: lineas.length > 1 ? 'inmobiliaria' : undefined })
        if (err) { omitidos.push(`${m.nombre} ${hora}: ${err}`); candidatas.unshift(n); continue }
        filas.push(filaPieza(m, tipo, cuando, p)); usadas.push(n)
        agenda.push({ fecha_programada: cuando.toISOString(), tipo, cuenta: ig, estilo, herramienta: 'noticias' })
        cupo--
      }
    }
  }
  if (!filas.length) return { creadas: [], omitidos }
  const resumen = (x: Record<string, unknown>, i: number) => ({ marca: String(x.propiedad_nombre), fecha: String(x.fecha_programada), tipo: String(x.tipo),
    estilo: String((x.parametros as { estilo?: string }).estilo || ''), noticia: usadas[i].titulo })
  if (op.simular) return { creadas: filas.map((x, i) => ({ id: '(simulación)', ...resumen(x, i) })), omitidos }
  // Una sola escritura para las piezas y otra para marcar las noticias (disco limitado, regla H)
  const { data: ins, error } = await db.from('publicaciones_programadas').insert(filas).select('id')
  if (error) throw error
  await db.from('noticias').update({ usada_en_contenido: true }).in('url', usadas.map((n) => n.url))
  const creadas = ((ins || []) as { id: string }[]).map((x, i) => ({ id: x.id, ...resumen(filas[i], i) }))
  await registrarEventos(db, creadas.map((c) => ({ pieza_id: c.id, tipo: 'creada' as const, actor: 'noticias del día', detalle: { herramienta: 'noticias', marca: c.marca, estilo: c.estilo, tipo: c.tipo, noticia: c.noticia } })))
  return { creadas, omitidos }
}
