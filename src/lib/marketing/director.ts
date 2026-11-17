// DIRECTOR DE MARKETING AUTOMÁTICO (Byron, 2026-11-11: «todo lo que debe hacer el sistema debe ser automático… tomar decisiones, mejorar, cambiar
// de estrategias, como si fuera mi gerente director de marketing»; «dale las dos»).
// Cada semana, por marca, sobre las métricas guardadas de cada pieza (SQL 108) y lo que la producción continua encargó:
//  · estilos en prueba que completaron sus 4 piezas → núcleo, optimizar (v2) o archivo, por regla;
//  · núcleos que rinden muy por debajo → se proponen a Byron (retirar un núcleo necesita su «dale»);
//  · formas de gancho a prueba → la que gana pesa el doble en la rotación; la que pierde sale (queda archivada);
//  · fuentes (guardado, Radar, propia) y horas de cada turno → informe;
//  · piezas que pasan 2× lo normal → candidatas a anuncio (para las sesiones de anuncios);
//  · cumplimiento de la semana (encargadas, publicadas, con error).
// Regla C: toda decisión es una cuenta sobre números del sistema, con su origen; ningún número lo escribe un modelo. Todo queda en
// director_informes (SQL 109) con el antes y el después, y se puede deshacer.
import { diaQuito, PRUEBAS_POR_ESTILO, type Marca, type ProduccionMarca, type ReglasDirector } from '@/lib/marketing/produccion-continua'

type Db = { from: (t: string) => any }   // cliente de Supabase (de servicio en el cron, con sesión en el botón)

export const REGLAS_DIRECTOR: Required<ReglasDirector> = {
  activo: true,
  nucleo_desde: 1,            // un estilo en prueba que llega a lo normal de la cuenta (1× la mediana) entra al núcleo
  archivo_bajo: 0.5,          // por debajo de la mitad de lo normal se archiva (nunca se borra)
  retirar_nucleo_bajo: 0.5,   // un núcleo con 6 piezas o más bajo la mitad de lo normal se propone a Byron (no se aplica solo)
  gancho_gana_desde: 1.5,     // la forma de gancho que pasa 1,5× lo normal entra el doble en la rotación
  gancho_pierde_bajo: 0.6,    // la que queda bajo 0,6× sale de la rotación
  ganador_desde: 2,           // pieza que pasa 2× lo normal → candidata a anuncio
}
const MIN_NUCLEO = 6, MIN_GANCHO = 4, DIAS = 60

export type EstadoDecision = 'aplicada' | 'por_aprobar' | 'por_hacer' | 'aprobada' | 'descartada' | 'deshecha'
export interface Decision {
  tipo: 'nucleo' | 'archivo' | 'optimizar' | 'retirar_nucleo' | 'gancho_gana' | 'gancho_sale'
  estilo?: string; gancho?: string; turnos?: string[]
  que: string; por_que: string; estado: EstadoDecision
}
export interface FilaRendimiento { clave: string; n: number; x: number | null; alcance_med: number | null; guardados_mil: number | null; compartidos_mil: number | null; seg: number | null }
export interface DatosDirector {
  desde: string; hasta: string; reglas: Required<ReglasDirector>
  medianas: Record<string, number | null>   // por tipo (reel, carrusel): mediana de alcance de la cuenta
  piezas_medidas: number
  estilos: (FilaRendimiento & { pruebas?: number; rol: 'nucleo' | 'prueba' | 'otro' })[]
  ganchos: FilaRendimiento[]
  fuentes: FilaRendimiento[]
  horas: FilaRendimiento[]
  ganadores: { media_id: string; enlace: string | null; tipo: string; estilo: string | null; x: number; alcance: number; texto: string }[]
  cumplimiento: { encargadas: number; publicadas: number; con_error: number; canceladas: number; pendientes: number }
  historias: { n: number; alcance_med: number | null; sin_cifras: number }
}
export interface InformeDirector { marca_id: string; marca: string; semana: string; datos: DatosDirector; decisiones: Decision[] }

const mediana = (xs: number[]) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); if (!s.length) return null; const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const r2 = (x: number | null) => (x == null ? null : Math.round(x * 100) / 100)
const fx = (x: number | null) => (x == null ? '—' : `${x.toLocaleString('es-EC', { maximumFractionDigits: 2 })}×`)
/** Lunes (hora de Ecuador) de la semana de `ahora`. */
export function lunesDe(ahora: number) { const d = new Date(Date.parse(diaQuito(ahora))); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) }

interface Medida { media_id: string; tipo: string; pieza_id: string | null; publicado_at: string | null; enlace: string | null; texto: string | null; alcance: number | null
  guardados: number | null; compartidos: number | null; seg_promedio: number | null; datos: { aviso?: string } | null }
interface Pieza { id: string; tipo: string; estado: string; fecha_programada: string; estilo: string | null; gancho: string | null; prueba: string | null; radar: string | null; guardado: string | null }

function filas<T>(items: T[], clave: (t: T) => string | null | undefined, x: (t: T) => number, m: (t: T) => Medida): FilaRendimiento[] {
  const grupos = new Map<string, T[]>()
  for (const t of items) { const k = clave(t); if (k) grupos.set(k, [...(grupos.get(k) || []), t]) }
  return [...grupos].map(([k, l]) => {
    const alc = l.reduce((a, t) => a + (m(t).alcance || 0), 0)
    return { clave: k, n: l.length, x: r2(mediana(l.map(x))), alcance_med: mediana(l.map((t) => m(t).alcance || 0)),
      guardados_mil: alc ? r2((1000 * l.reduce((a, t) => a + (m(t).guardados || 0), 0)) / alc) : null,
      compartidos_mil: alc ? r2((1000 * l.reduce((a, t) => a + (m(t).compartidos || 0), 0)) / alc) : null,
      seg: r2(mediana(l.map((t) => m(t).seg_promedio ?? NaN))) }
  }).sort((a, b) => (b.x ?? -1) - (a.x ?? -1))
}

/** Mide y decide para una marca. No escribe nada: devuelve el informe y la producción con las decisiones aplicadas. */
/** `omitir`: claves «tipo:estilo|gancho» que ya se decidieron (esta semana, o que Byron deshizo o descartó): no se vuelven a decidir. */
export const claveDecision = (d: Pick<Decision, 'tipo' | 'estilo' | 'gancho'>) => `${d.tipo}:${d.estilo || d.gancho}`
export async function evaluarMarca(db: Db, m: Marca, ahora = Date.now(), omitir = new Set<string>()): Promise<{ informe: InformeDirector; produccion: ProduccionMarca; roles: { estilo: string; rol: 'nucleo' | 'archivo' }[] } | null> {
  const pr = m.contenido.produccion, ig = m.contenido.redes?.ig_id
  if (!pr || !ig) return null
  const reglas = { ...REGLAS_DIRECTOR, ...(pr.director || {}) }
  const desde = new Date(ahora - DIAS * 86400e3).toISOString()
  const { data: med } = await db.from('metricas_piezas').select('media_id,tipo,pieza_id,publicado_at,enlace,texto,alcance,guardados,compartidos,seg_promedio,datos')
    .eq('cuenta_ig', ig).gte('publicado_at', desde).order('publicado_at', { ascending: false }).limit(600)
  const medidas = (med || []) as Medida[]
  const ids = [...new Set(medidas.map((x) => x.pieza_id).filter(Boolean))] as string[]
  const piezas = new Map<string, Pieza>()
  for (let i = 0; i < ids.length; i += 100) {
    const { data } = await db.from('publicaciones_programadas').select('id,tipo,estado,fecha_programada,estilo:parametros->>estilo,gancho:parametros->>gancho_prueba,prueba:parametros->>prueba_estilo,radar:parametros->>radar_pub,guardado:parametros->>guardado_id')
      .in('id', ids.slice(i, i + 100))
    for (const p of (data || []) as Pieza[]) piezas.set(p.id, p)
  }
  // Solo piezas maduras (más de 48 h: antes el número todavía crece), sin historias; cada una contra la mediana de su tipo en la cuenta
  const maduras = medidas.filter((x) => x.tipo !== 'historia' && x.alcance != null && x.publicado_at && ahora - Date.parse(x.publicado_at) > 48 * 3600e3)
  const medianas: Record<string, number | null> = {}
  for (const t of ['reel', 'carrusel', 'imagen']) medianas[t] = mediana(maduras.filter((x) => x.tipo === t).map((x) => x.alcance!))
  const conX = maduras.filter((x) => medianas[x.tipo]).map((x) => ({ m: x, p: x.pieza_id ? piezas.get(x.pieza_id) : undefined, x: x.alcance! / medianas[x.tipo]! }))
  const delSistema = conX.filter((c) => c.p)

  const nucleo = new Set(pr.turnos.flatMap((t) => t.estilos)), prueba = new Set(pr.turnos.flatMap((t) => t.prueba || []))
  const estilos = filas(delSistema, (c) => c.p!.estilo, (c) => c.x, (c) => c.m).map((f) => ({ ...f, rol: (prueba.has(f.clave) ? 'prueba' : nucleo.has(f.clave) ? 'nucleo' : 'otro') as 'nucleo' | 'prueba' | 'otro', pruebas: 0 }))
  // La prueba de un estilo cuenta solo sus piezas de prueba (las marcadas desde el protocolo del 2026-11-11): lo de antes no la decide
  // (Byron: «los de bajo rendimiento no se sacan: se optimizan con la guía de ganchos y se prueban»).
  const deprueba = new Map(filas(delSistema.filter((c) => c.p!.prueba === 'true'), (c) => c.p!.estilo, (c) => c.x, (c) => c.m).map((f) => [f.clave, f]))
  for (const e of estilos) e.pruebas = deprueba.get(e.clave)?.n || 0
  const ganchos = filas(delSistema, (c) => c.p!.gancho, (c) => c.x, (c) => c.m)
  const fuentes = filas(conX, (c) => (!c.p ? 'Fuera del sistema' : c.p.guardado ? 'Guardado' : c.p.radar ? 'Radar' : 'Propia'), (c) => c.x, (c) => c.m)
  const horas = filas(delSistema, (c) => { const d = new Date(Date.parse(c.p!.fecha_programada) - 5 * 3600e3); return `${String(d.getUTCHours()).padStart(2, '0')}:00 ${c.p!.tipo}` }, (c) => c.x, (c) => c.m)
  const ganadores = conX.filter((c) => c.x >= reglas.ganador_desde && ahora - Date.parse(c.m.publicado_at!) < 21 * 86400e3).sort((a, b) => b.x - a.x).slice(0, 10)
    .map((c) => ({ media_id: c.m.media_id, enlace: c.m.enlace, tipo: c.m.tipo, estilo: c.p?.estilo || null, x: r2(c.x)!, alcance: c.m.alcance!, texto: (c.m.texto || '').split('\n')[0].slice(0, 120) }))

  // Cumplimiento de los últimos 7 días
  const { data: sem } = await db.from('publicaciones_programadas').select('estado').eq('parametros->>cuenta_ig', ig)
    .gte('fecha_programada', new Date(ahora - 7 * 86400e3).toISOString()).lte('fecha_programada', new Date(ahora).toISOString())
  const est = ((sem || []) as { estado: string }[]).map((s) => s.estado)
  const cumplimiento = { encargadas: est.filter((e) => e !== 'cancelado').length, publicadas: est.filter((e) => e === 'publicado').length,
    con_error: est.filter((e) => e === 'error').length, canceladas: est.filter((e) => e === 'cancelado').length,
    pendientes: est.filter((e) => !['publicado', 'error', 'cancelado'].includes(e)).length }
  const hist = medidas.filter((x) => x.tipo === 'historia' && x.publicado_at && ahora - Date.parse(x.publicado_at) < 7 * 86400e3)
  const historias = { n: hist.length, alcance_med: mediana(hist.filter((h) => h.alcance != null).map((h) => h.alcance!)), sin_cifras: hist.filter((h) => h.alcance == null).length }

  // Decisiones
  const decisiones: Decision[] = [], roles: { estilo: string; rol: 'nucleo' | 'archivo' }[] = []
  const nuevo: ProduccionMarca = JSON.parse(JSON.stringify(pr))
  const origen = (f: FilaRendimiento) => `Mediana de ${f.n} ${f.n === 1 ? 'pieza' : 'piezas'} = ${fx(f.x)} lo normal de la cuenta (alcance de cada pieza ÷ mediana de su tipo, piezas con más de 48 h de los últimos ${DIAS} días, Instagram).`
  const ya = (tipo: Decision['tipo'], k: string) => omitir.has(claveDecision(tipo === 'gancho_gana' || tipo === 'gancho_sale' ? { tipo, gancho: k } : { tipo, estilo: k }))
  for (const f of [...deprueba.values()].filter((e) => prueba.has(e.clave) && e.n >= PRUEBAS_POR_ESTILO && e.x != null && !(['nucleo', 'archivo', 'optimizar'] as const).some((t) => ya(t, e.clave)))) {
    const turnos = nuevo.turnos.filter((t) => t.prueba?.includes(f.clave)).map((t) => `${t.hora} ${t.tipo}`)
    if (f.x! >= reglas.nucleo_desde) {
      for (const t of nuevo.turnos) if (t.prueba?.includes(f.clave)) { t.prueba = t.prueba.filter((e) => e !== f.clave); if (!t.estilos.includes(f.clave)) t.estilos.push(f.clave) }
      roles.push({ estilo: f.clave, rol: 'nucleo' })
      decisiones.push({ tipo: 'nucleo', estilo: f.clave, turnos, que: `«${f.clave}» pasa al núcleo (${turnos.join(', ')})`, por_que: `Llegó a lo normal de la cuenta en su prueba (regla: ≥ ${fx(reglas.nucleo_desde)}). ${origen(f)}`, estado: 'aplicada' })
    } else if (f.x! < reglas.archivo_bajo) {
      for (const t of nuevo.turnos) if (t.prueba?.includes(f.clave)) t.prueba = t.prueba.filter((e) => e !== f.clave)
      roles.push({ estilo: f.clave, rol: 'archivo' })
      decisiones.push({ tipo: 'archivo', estilo: f.clave, turnos, que: `«${f.clave}» sale de la prueba y se archiva en esta cuenta`, por_que: `Quedó bajo la mitad de lo normal en su prueba (regla: < ${fx(reglas.archivo_bajo)}). Se archiva, no se borra. ${origen(f)}`, estado: 'aplicada' })
    } else {
      decisiones.push({ tipo: 'optimizar', estilo: f.clave, turnos, que: `«${f.clave}» se optimiza: rehacer como v2 con la guía de ganchos y volver a probar`, por_que: `Entre ${fx(reglas.archivo_bajo)} y ${fx(reglas.nucleo_desde)}: tiene algo, pero no llega a lo normal. ${origen(f)}`, estado: 'por_hacer' })
    }
  }
  for (const f of estilos.filter((e) => e.rol === 'nucleo' && e.n >= MIN_NUCLEO && e.x != null && e.x < reglas.retirar_nucleo_bajo && !ya('retirar_nucleo', e.clave)))
    decisiones.push({ tipo: 'retirar_nucleo', estilo: f.clave, que: `¿Retirar «${f.clave}» del núcleo?`, por_que: `En sus últimas ${f.n} piezas quedó bajo la mitad de lo normal (regla: < ${fx(reglas.retirar_nucleo_bajo)}). Retirar un núcleo necesita tu «dale». ${origen(f)}`, estado: 'por_aprobar' })
  for (const f of ganchos.filter((g) => g.n >= MIN_GANCHO && g.x != null)) {
    const g = (nuevo.ganchos_prueba || []).find((x) => x.id === f.clave)
    if (!g) continue
    if (f.x! >= reglas.gancho_gana_desde && (g.peso || 1) < 2 && !ya('gancho_gana', f.clave)) {
      g.peso = 2
      decisiones.push({ tipo: 'gancho_gana', gancho: f.clave, que: `La forma de gancho «${f.clave}» entra el doble en la rotación`, por_que: `Pasa ${fx(reglas.gancho_gana_desde)} lo normal. ${origen(f)}`, estado: 'aplicada' })
    } else if (f.x! < reglas.gancho_pierde_bajo && !ya('gancho_sale', f.clave)) {
      nuevo.ganchos_prueba = (nuevo.ganchos_prueba || []).filter((x) => x.id !== f.clave)
      nuevo.ganchos_archivados = [...(nuevo.ganchos_archivados || []).filter((x) => x.id !== f.clave), g]
      decisiones.push({ tipo: 'gancho_sale', gancho: f.clave, que: `La forma de gancho «${f.clave}» sale de la rotación`, por_que: `Queda bajo ${fx(reglas.gancho_pierde_bajo)} lo normal. Queda archivada y se puede devolver. ${origen(f)}`, estado: 'aplicada' })
    }
  }
  return {
    informe: { marca_id: m.id, marca: m.nombre, semana: lunesDe(ahora), decisiones,
      datos: { desde: desde.slice(0, 10), hasta: new Date(ahora).toISOString().slice(0, 10), reglas, medianas, piezas_medidas: maduras.length, estilos, ganchos, fuentes, horas, ganadores, cumplimiento, historias } },
    produccion: nuevo, roles,
  }
}

/** Aplica el rol del estilo en la ficha de uso del estilo (uso.marcas[marca].rol). Una escritura por estilo que cambia. */
async function aplicarRoles(db: Db, marcaId: string, roles: { estilo: string; rol: 'nucleo' | 'archivo' | 'prueba' }[]) {
  for (const r of roles) {
    const { data } = await db.from('estudio_biblioteca').select('id,contenido').eq('tipo', 'estilo').eq('contenido->>id_estilo', r.estilo).limit(1)
    const e = (data || [])[0] as { id: string; contenido: { uso?: { marcas?: Record<string, { rol: string; para?: string }> } } } | undefined
    if (!e) continue
    const uso = e.contenido.uso || {}
    await db.from('estudio_biblioteca').update({ contenido: { ...e.contenido, uso: { ...uso, marcas: { ...(uso.marcas || {}), [marcaId]: { ...(uso.marcas?.[marcaId] || {}), rol: r.rol } } } } }).eq('id', e.id)
  }
}

/** Corre el director: mide, decide, aplica lo permitido y guarda el informe de la semana. `simular`: no escribe nada. */
export async function correrDirector(db: Db, op: { soloMarca?: string; ahora?: number; simular?: boolean } = {}): Promise<InformeDirector[]> {
  const { data } = await db.from('estudio_biblioteca').select('id,nombre,empresa_id,contenido').eq('tipo', 'marca')
  const marcas = ((data || []) as Marca[]).filter((m) => m.contenido?.produccion?.activa && m.contenido.redes?.ig_id && m.contenido.produccion.director?.activo !== false && (!op.soloMarca || m.id === op.soloMarca))
  const out: InformeDirector[] = []
  for (const m of marcas) {
    // Lo ya decidido esta semana no se repite (las nuevas se suman); lo que Byron deshizo o descartó, o lo que espera su respuesta, no se
    // vuelve a decidir solo en semanas siguientes.
    const semana = lunesDe(op.ahora ?? Date.now())
    const { data: previos } = await db.from('director_informes').select('semana,decisiones').eq('marca_id', m.id).order('semana', { ascending: false }).limit(52)
    const antes = (((previos || []) as { semana: string; decisiones: Decision[] }[]).find((p) => p.semana === semana)?.decisiones || [])
    const omitir = new Set<string>([...antes.map(claveDecision), ...((previos || []) as { decisiones: Decision[] }[]).flatMap((p) => p.decisiones)
      .filter((d) => ['deshecha', 'descartada', 'por_aprobar', 'por_hacer'].includes(d.estado) || d.tipo === 'optimizar').map(claveDecision)])
    const r = await evaluarMarca(db, m, op.ahora, omitir)
    if (!r) continue
    out.push(r.informe)
    if (op.simular) continue
    const nuevas = r.informe.decisiones
    if (nuevas.some((d) => d.estado === 'aplicada')) {
      const { data: fresca } = await db.from('estudio_biblioteca').select('contenido').eq('id', m.id).single()
      await db.from('estudio_biblioteca').update({ contenido: { ...(fresca?.contenido || m.contenido), produccion: r.produccion } }).eq('id', m.id)
      await aplicarRoles(db, m.id, r.roles.filter((x) => nuevas.some((d) => d.estilo === x.estilo)))
    }
    r.informe.decisiones = [...antes, ...nuevas]
    const { error } = await db.from('director_informes').upsert({ marca_id: m.id, marca: m.nombre, semana: r.informe.semana, datos: r.informe.datos, decisiones: r.informe.decisiones,
      empresa_id: (m as Marca & { empresa_id?: string }).empresa_id }, { onConflict: 'marca_id,semana' })
    if (error) throw new Error(error.message)
  }
  return out
}

/** Deshace una decisión aplicada (o aplica una aprobada por Byron) sobre la ficha actual de la marca. */
export async function cambiarDecision(db: Db, informeId: string, idx: number, accion: 'deshacer' | 'aprobar' | 'descartar' | 'hecha'): Promise<Decision> {
  const { data: inf } = await db.from('director_informes').select('id,marca_id,decisiones').eq('id', informeId).single()
  if (!inf) throw new Error('No encuentro ese informe')
  const ds = inf.decisiones as Decision[], d = ds[idx]
  if (!d) throw new Error('No encuentro esa decisión')
  const { data: m } = await db.from('estudio_biblioteca').select('id,contenido').eq('id', inf.marca_id).single()
  const pr = m?.contenido?.produccion as ProduccionMarca | undefined
  if (!pr) throw new Error('La marca no tiene producción')
  const deTurno = (t: { hora: string; tipo: string }) => d.turnos?.includes(`${t.hora} ${t.tipo}`)
  if (accion === 'deshacer') {
    if (d.estado !== 'aplicada' && d.estado !== 'aprobada') throw new Error('Solo se deshace lo aplicado')
    if (d.tipo === 'nucleo' || d.tipo === 'archivo') {
      for (const t of pr.turnos) if (deTurno(t)) { t.estilos = d.tipo === 'nucleo' ? t.estilos.filter((e) => e !== d.estilo) : t.estilos; t.prueba = [...new Set([...(t.prueba || []), d.estilo!])] }
      await aplicarRoles(db, inf.marca_id, [{ estilo: d.estilo!, rol: 'prueba' }])
    } else if (d.tipo === 'retirar_nucleo') {
      for (const t of pr.turnos) if (deTurno(t) && !t.estilos.includes(d.estilo!)) t.estilos.push(d.estilo!)
      await aplicarRoles(db, inf.marca_id, [{ estilo: d.estilo!, rol: 'nucleo' }])
    } else if (d.tipo === 'gancho_gana') {
      const g = (pr.ganchos_prueba || []).find((x) => x.id === d.gancho); if (g) delete g.peso
    } else if (d.tipo === 'gancho_sale') {
      const g = (pr.ganchos_archivados || []).find((x) => x.id === d.gancho)
      if (g) { pr.ganchos_prueba = [...(pr.ganchos_prueba || []), g]; pr.ganchos_archivados = (pr.ganchos_archivados || []).filter((x) => x.id !== d.gancho) }
    }
    d.estado = 'deshecha'
  } else if (accion === 'aprobar') {
    if (d.estado !== 'por_aprobar') throw new Error('Esa decisión no espera aprobación')
    if (d.tipo === 'retirar_nucleo') {
      d.turnos = pr.turnos.filter((t) => t.estilos.includes(d.estilo!)).map((t) => `${t.hora} ${t.tipo}`)
      for (const t of pr.turnos) if (t.estilos.length > 1) t.estilos = t.estilos.filter((e) => e !== d.estilo)
      await aplicarRoles(db, inf.marca_id, [{ estilo: d.estilo!, rol: 'archivo' }])
    }
    d.estado = 'aprobada'
  } else d.estado = accion === 'hecha' ? 'aplicada' : 'descartada'
  if (accion === 'deshacer' || accion === 'aprobar') await db.from('estudio_biblioteca').update({ contenido: { ...m!.contenido, produccion: pr } }).eq('id', inf.marca_id)
  await db.from('director_informes').update({ decisiones: ds }).eq('id', informeId)
  return d
}

/** Resumen corto para WhatsApp de dirección (cuentas, sin opiniones). */
export function resumenWhatsApp(informes: InformeDirector[]): string {
  const partes = informes.map((i) => {
    const d = i.datos, c = d.cumplimiento
    const linea = [`*${i.marca}*: ${c.publicadas} de ${c.encargadas} piezas publicadas en 7 días${c.con_error ? ` · ${c.con_error} con error` : ''}.`]
    if (d.ganadores.length) linea.push(`🏆 ${d.ganadores.length} ${d.ganadores.length === 1 ? 'pasa' : 'pasan'} ${fx(d.reglas.ganador_desde)} lo normal (la mejor: ${fx(d.ganadores[0].x)}, ${d.ganadores[0].estilo || 'sin estilo'}).`)
    const aplicadas = i.decisiones.filter((x) => x.estado === 'aplicada'), pend = i.decisiones.filter((x) => x.estado === 'por_aprobar' || x.estado === 'por_hacer')
    for (const x of aplicadas) linea.push(`✅ ${x.que}`)
    for (const x of pend) linea.push(`👉 ${x.que}`)
    return linea.join('\n')
  })
  return `📈 Director de marketing · semana del ${informes[0]?.semana || ''}\n\n${partes.join('\n\n')}\n\nDetalle y deshacer: Marketing → Resultados → Director de marketing.`
}
