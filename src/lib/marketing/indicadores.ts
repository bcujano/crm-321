// Tablero de indicadores por cuenta y día (orden de Dirección general, 2026-11-22, punto D): además de conversaciones, lo que Instagram mide de
// cada cuenta y lo que el CRM sabe de la gente que escribió, citas, ventas y dólares. Cuenta pura sobre datos ya leídos; ningún número lo escribe
// un modelo. Lo que la API no entrega queda en `null` y la pantalla dice «sin dato» (no se rellena ni se estima).

export const DIAS_TABLERO = 7
const DIA = 86400e3
const AVANZO = ['calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado']

/** Una publicación o historia medida (metricas_piezas). */
export interface MedidaPieza {
  linea?: string | null; oferta?: string | null; cuenta_ig: string; tipo: string; publicado_at: string | null
  alcance: number | null; vistas: number | null; me_gusta: number | null; comentarios: number | null; guardados: number | null; compartidos: number | null
  seg_promedio: number | null; salto_pct: number | null; respuestas: number | null
}
/** Lo que Instagram da por cuenta y por día (insights de la cuenta). */
export interface DiaCuentaIg { alcance: number | null; noSeguidores: number | null; visitasPerfil: number | null; seguidoresNuevos: number | null }
export interface EventoCrm { cuenta: string; fecha: string; linea?: string | null; oferta?: string | null; /** comentario con palabra o WhatsApp con Ref (por omisión, conversación de WhatsApp) */ tipo?: 'comentario' | 'whatsapp' } // conversación iniciada (comentario con palabra o WhatsApp con Ref)
export interface LeadCrm { linea?: string | null; oferta?: string | null; cuenta: string; creado: string; stage: string; fechaCierre: string | null; monto: number | null }
export interface CitaCrm { cuenta: string; creada: string; linea?: string | null; oferta?: string | null }

export interface Indicadores {
  piezas: number
  alcance: number | null // de la cuenta (Instagram), no suma de piezas
  noSeguidores: number | null
  saltoPct: number | null // mediana de los reels del periodo
  tiempoSeg: number | null // mediana de los reels del periodo
  enviosPor1000: number | null
  guardadosPor1000: number | null
  meGustaPor1000: number | null
  comentarios: number | null
  visitasPerfil: number | null
  seguidoresNuevos: number | null
  respuestasHistorias: number | null
  votosEncuesta: null // Instagram no los entrega por la API
  conversaciones: number
  conDatos: number // leads de ese día que llegaron a «calificado» o más
  citas: number | null // null si falta la migración 113
  ventas: number
  dolares: number
}
export interface CuentaTablero { cuenta: string; ig: string | null; dias: { dia: string; v: Indicadores }[]; semana: Indicadores; anterior: Indicadores }
export interface Tablero { dias: string[]; cuentas: CuentaTablero[]; sinDato: string[]; lineas?: FilaLinea[]; ofertas?: FilaLinea[]; lineasOfertas?: FilaLinea[] }

export const diaQuito = (t: number | string) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
const mediana = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const suma = (xs: (number | null | undefined)[]) => xs.reduce<number>((s, x) => s + (x ?? 0), 0)
const por1000 = (n: number, alcance: number) => (alcance >= 100 ? (n / alcance) * 1000 : null)
const hay = (xs: (number | null | undefined)[]) => xs.some((x) => x != null)

function calcular(dias: Set<string>, ig: Record<string, DiaCuentaIg | undefined>, piezas: MedidaPieza[], ev: EventoCrm[], leads: LeadCrm[], citas: CitaCrm[] | null): Indicadores {
  const ps = piezas.filter((p) => p.publicado_at && dias.has(diaQuito(p.publicado_at)))
  const reels = ps.filter((p) => p.tipo === 'reel'), post = ps.filter((p) => p.tipo !== 'historia')
  const cuentaDias = [...dias].map((d) => ig[d]).filter((x): x is DiaCuentaIg => !!x)
  const alcPost = suma(post.map((p) => p.alcance))
  const sg = (campo: keyof DiaCuentaIg) => (hay(cuentaDias.map((d) => d[campo])) ? suma(cuentaDias.map((d) => d[campo])) : null)
  const salto = reels.map((p) => p.salto_pct).filter((x): x is number => x != null), tiempo = reels.map((p) => p.seg_promedio).filter((x): x is number => x != null)
  const historias = ps.filter((p) => p.tipo === 'historia')
  const dentro = (f: string) => dias.has(diaQuito(f))
  const ganados = leads.filter((l) => l.stage === 'cerrado_ganado' && l.fechaCierre && dentro(l.fechaCierre))
  return {
    piezas: ps.length,
    alcance: sg('alcance'), noSeguidores: sg('noSeguidores'),
    saltoPct: mediana(salto), tiempoSeg: mediana(tiempo),
    enviosPor1000: por1000(suma(post.map((p) => p.compartidos)), alcPost), guardadosPor1000: por1000(suma(post.map((p) => p.guardados)), alcPost), meGustaPor1000: por1000(suma(post.map((p) => p.me_gusta)), alcPost),
    comentarios: hay(post.map((p) => p.comentarios)) ? suma(post.map((p) => p.comentarios)) : null,
    visitasPerfil: sg('visitasPerfil'), seguidoresNuevos: sg('seguidoresNuevos'),
    respuestasHistorias: hay(historias.map((p) => p.respuestas)) ? suma(historias.map((p) => p.respuestas)) : null,
    votosEncuesta: null,
    conversaciones: ev.filter((e) => dentro(e.fecha)).length,
    conDatos: leads.filter((l) => dentro(l.creado) && AVANZO.includes(l.stage)).length,
    citas: citas ? citas.filter((c) => dentro(c.creada)).length : null,
    ventas: ganados.length, dolares: ganados.reduce((s, l) => s + (Number(l.monto) || 0), 0),
  }
}

export function calcularTablero(d: {
  cuentas: { cuenta: string; ig: string | null }[]
  ig: Record<string, Record<string, DiaCuentaIg>> // ig_id → día → valores
  piezas: MedidaPieza[]; eventos: EventoCrm[]; leads: LeadCrm[]; citas: CitaCrm[] | null
}, ahora = Date.now()): Tablero {
  const dias = Array.from({ length: DIAS_TABLERO }, (_, i) => diaQuito(ahora - (DIAS_TABLERO - 1 - i) * DIA))
  const previos = Array.from({ length: DIAS_TABLERO }, (_, i) => diaQuito(ahora - (2 * DIAS_TABLERO - 1 - i) * DIA))
  const cuentas = d.cuentas.map((c) => {
    const ig = (c.ig && d.ig[c.ig]) || {}
    const piezas = d.piezas.filter((p) => c.ig && p.cuenta_ig === c.ig)
    const ev = d.eventos.filter((e) => e.cuenta === c.cuenta), leads = d.leads.filter((l) => l.cuenta === c.cuenta), citas = d.citas && d.citas.filter((x) => x.cuenta === c.cuenta)
    return {
      cuenta: c.cuenta, ig: c.ig,
      dias: dias.map((dia) => ({ dia, v: calcular(new Set([dia]), ig, piezas, ev, leads, citas) })),
      semana: calcular(new Set(dias), ig, piezas, ev, leads, citas), anterior: calcular(new Set(previos), ig, piezas, ev, leads, citas),
    }
  })
  const sinDato = ['Votos de encuesta (Instagram no los entrega por la API)']
  if (d.citas === null) sinDato.push('Citas (falta pegar la migración 113)')
  const todas = cuentas.flatMap((c) => c.dias.map((x) => x.v))
  if (!todas.some((v) => v.saltoPct != null)) sinDato.push('Salto de 3 s (ningún reel medido en estos días)')
  if (!todas.some((v) => v.alcance != null)) sinDato.push('Alcance de la cuenta (Instagram no respondió)')
  const base = { cuentas: d.cuentas, piezas: d.piezas, eventos: d.eventos, leads: d.leads, citas: d.citas }
  return { dias, cuentas, sinDato, lineas: calcularCorte(base, 'linea', ahora), ofertas: calcularCorte(base, 'oferta', ahora), lineasOfertas: calcularCorte(base, 'linea_oferta', ahora) }
}

/** Reels de prueba: la ficha de cada pieza trae su grupo, variante, si ganó y si pasó a seguidores (CONTENIDO registra grupo, variante y ganador en `parametros.prueba_reel`; «pasó» no se guarda y sale sin dato). */
export interface PiezaPrueba { codigo: string | null; cuenta: string | null; tema: string; grupo: string | null; variante: string | null; ganador: boolean; graduada: boolean | null; saltoPct: number | null; tiempoSeg: number | null; enviosPor1000: number | null }
export interface GrupoPrueba { grupo: string; cuenta: string; variantes: number; ganador: PiezaPrueba | null; graduada: boolean | null; piezas: PiezaPrueba[] }
export function agruparPruebas(ps: PiezaPrueba[]): GrupoPrueba[] {
  const m = new Map<string, PiezaPrueba[]>()
  for (const p of ps) if (p.grupo) (m.get(p.grupo) || m.set(p.grupo, []).get(p.grupo)!).push(p)
  return [...m.entries()].map(([grupo, piezas]) => ({
    grupo, cuenta: piezas[0].cuenta || 'sin dato', variantes: piezas.length, ganador: piezas.find((p) => p.ganador) || null, graduada: piezas.some((p) => p.graduada) ? true : piezas.every((p) => p.graduada === null) ? null : false, piezas,
  }))
}

/** Corte por línea de negocio y por oferta (la palabra clave) (órdenes de Dirección general, 2026-11-22 (2) y (3)): la línea sale de `parametros.linea_negocio` de la pieza y la oferta
 *  de su `parametros.palabra_clave`; lo que no las trae queda en «Sin línea» y «Sin oferta». Conversaciones, citas y ventas van a la pieza que trajo a la persona. */
export const SIN_LINEA = 'Sin línea'
export const SIN_OFERTA = 'Sin oferta'
export type Corte = 'linea' | 'oferta' | 'linea_oferta'
export interface GrupoLinea { piezas: number; alcance: number; comentarios: number; conversaciones: number; conDatos: number; citas: number | null; ventas: number; dolares: number; conversacionesPor1000: number | null }
export interface FilaLinea { cuenta: string; linea: string; oferta: string; semana: GrupoLinea; anterior: GrupoLinea }

export const normalizarOferta = (x?: string | null) => (x && x.trim() ? x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim() : '')

export function calcularCorte(d: { cuentas: { cuenta: string; ig: string | null }[]; piezas: MedidaPieza[]; eventos: EventoCrm[]; leads: LeadCrm[]; citas: CitaCrm[] | null }, corte: Corte, ahora = Date.now()): FilaLinea[] {
  const sem = new Set(Array.from({ length: DIAS_TABLERO }, (_, i) => diaQuito(ahora - i * DIA)))
  const ant = new Set(Array.from({ length: DIAS_TABLERO }, (_, i) => diaQuito(ahora - (DIAS_TABLERO + i) * DIA)))
  const lin = (x?: string | null) => (x && x.trim() ? x.trim() : SIN_LINEA)
  const ofe = (x?: string | null) => normalizarOferta(x) || SIN_OFERTA
  // La clave del grupo: solo lo que el corte pide (si es por oferta, la línea no separa)
  const k = (x: { linea?: string | null; oferta?: string | null }) => `${corte === 'oferta' ? '' : lin(x.linea)}|${corte === 'linea' ? '' : ofe(x.oferta)}`
  const grupo = (dias: Set<string>, cuenta: string, ig: string | null, clave: string): GrupoLinea => {
    const dentro = (f: string) => dias.has(diaQuito(f))
    const ps = d.piezas.filter((p) => ig && p.cuenta_ig === ig && k(p) === clave && p.publicado_at && dentro(p.publicado_at))
    const alcance = suma(ps.filter((p) => p.tipo !== 'historia').map((p) => p.alcance))
    const evs = d.eventos.filter((e) => e.cuenta === cuenta && k(e) === clave && dentro(e.fecha))
    const ls = d.leads.filter((l) => l.cuenta === cuenta && k(l) === clave), ganados = ls.filter((l) => l.stage === 'cerrado_ganado' && l.fechaCierre && dentro(l.fechaCierre))
    return {
      piezas: ps.length, alcance, comentarios: evs.filter((e) => e.tipo === 'comentario').length, conversaciones: evs.length, conversacionesPor1000: por1000(evs.length, alcance),
      conDatos: ls.filter((l) => dentro(l.creado) && AVANZO.includes(l.stage)).length,
      citas: d.citas ? d.citas.filter((c) => c.cuenta === cuenta && k(c) === clave && dentro(c.creada)).length : null,
      ventas: ganados.length, dolares: ganados.reduce((s, l) => s + (Number(l.monto) || 0), 0),
    }
  }
  const filas: FilaLinea[] = []
  for (const c of d.cuentas) {
    const claves = new Set<string>([...d.piezas.filter((p) => c.ig && p.cuenta_ig === c.ig).map(k), ...d.eventos.filter((e) => e.cuenta === c.cuenta).map(k), ...d.leads.filter((l) => l.cuenta === c.cuenta).map(k)])
    for (const clave of claves) {
      const [linea, oferta] = clave.split('|')
      const f = { cuenta: c.cuenta, linea, oferta, semana: grupo(sem, c.cuenta, c.ig, clave), anterior: grupo(ant, c.cuenta, c.ig, clave) }
      if (f.semana.piezas || f.anterior.piezas || f.semana.conversaciones || f.anterior.conversaciones || f.semana.ventas) filas.push(f)
    }
  }
  return filas.sort((a, b) => a.cuenta.localeCompare(b.cuenta) || b.semana.conversaciones - a.semana.conversaciones || b.semana.piezas - a.semana.piezas)
}
