// Modelo de viralidad propio (Byron, 2026-11-19: «un modelo nunca INVENTE números; obvio debemos tener nuestro propio modelo de cálculo,
// predicción y todo de viralidad… me entregas una herramienta funcional real y útil, no una mentira»). Diseño: docs/50-clipping-y-yapping.md §7.
//
// Qué aprende: el resultado real de cada pieza publicada (metricas_piezas) frente a la mediana de su cuenta y formato en ese momento.
// Con qué: lo que se sabe de la pieza ANTES de publicarla (cuenta, formato, estilo, motor, hora, día, duración, gancho, palabra clave y, en
// clips, sus criterios). Cómo: regresión lineal con penalización (ridge), pesos aprendidos de los datos; nadie los pone a mano.
// Validación honesta: semana a semana, entrena solo con lo anterior y predice la semana siguiente; se compara con la base simple (la mediana
// del estilo en su cuenta). Si no le gana a la base, `usar=false` y la pantalla lo dice: no se usa para decidir.
// Todo es código puro (sin base ni red) para poder probarlo y simularlo; la lectura de datos y el guardado están en modelo-viral-datos.ts.

export const VERSION_MODELO = 1
/** Días que tiene que llevar publicada una pieza para entrar al entrenamiento: antes el alcance todavía crece (regla de trabajo, docs/50 §7). */
export const DIAS_MADURA = 3
/** Piezas previas de la misma cuenta y formato que hacen falta para tener mediana con la cual comparar. */
export const MIN_PREVIAS = 3
/** Un estilo entra como variable propia solo si tiene al menos estas piezas en el entrenamiento; si no, cae en «otro estilo». */
export const MIN_POR_ESTILO = 3
/** Piezas de entrenamiento mínimas para que el modelo prediga (con menos, 40 variables aprenden ruido). Vale igual en la validación. */
export const MIN_ENTRENO = 60

export type Objetivo = 'alcance' | 'compartidos' | 'guardados' | 'seg_promedio' | 'salto_pct'
export const OBJETIVOS: { id: Objetivo; nombre: string; solo_reel?: boolean; menor_mejor?: boolean }[] = [
  { id: 'alcance', nombre: 'Alcance' },
  { id: 'compartidos', nombre: 'Compartidos por alcance' },
  { id: 'guardados', nombre: 'Guardados por alcance' },
  { id: 'seg_promedio', nombre: 'Segundos vistos en promedio', solo_reel: true },
  { id: 'salto_pct', nombre: 'Tasa de salto', solo_reel: true, menor_mejor: true },
]

/** Lo que se sabe de una pieza antes de publicarla. */
export interface PiezaModelo {
  cuenta: string
  tipo: string                  // reel | carrusel | imagen
  estilo?: string | null
  motor?: string | null         // hyperframes | carrusel | clipping | yapping | …
  fecha: string                 // ISO de publicación (o la programada, para predecir)
  segundos?: number | null      // duración del reel
  texto?: string | null         // caption: la primera línea es el gancho
  palabra_clave?: string | null
  criterios?: { id: string; cumple: boolean | null }[]   // clips y yapping
}
/** Resultado real de una pieza publicada. */
export interface ResultadoReal { alcance: number | null; compartidos: number | null; guardados: number | null; seg_promedio: number | null; salto_pct: number | null }
export type FilaEntreno = PiezaModelo & ResultadoReal & { id: string }

// ── Variables ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const horaQuito = (iso: string) => (new Date(iso).getUTCHours() + 19) % 24   // Quito = UTC−5, sin horario de verano
const diaQuito = (iso: string) => new Date(Date.parse(iso) - 5 * 3600e3).getUTCDay()
export const franja = (iso: string) => { const h = horaQuito(iso); return h >= 5 && h < 11 ? 'mañana' : h < 15 ? 'mediodía' : h < 19 ? 'tarde' : 'noche' }
export function gancho(texto?: string | null) {
  const l = String(texto || '').split(/\r?\n/).map((x) => x.trim()).find(Boolean) || ''
  const n = l.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  return {
    pregunta: /[¿?]/.test(l), numero: /\d/.test(l), palabras: l ? l.split(/\s+/).length : 0,
    tu: /(^|[^a-z])(tu|tus|te|ti|usted)([^a-z]|$)/.test(n), explicador: /^(como|que es|por que|cuanto|cual|cuales)\b/.test(n.replace(/^[¿¡"«\s]+/, '')),
  }
}

/** Nombres legibles de cada variable (para decir qué sube o baja la predicción). */
const MOTORES: Record<string, string> = { hyperframes: 'animación con código (HyperFrames)', remotion: 'animación con código (Remotion)', carrusel: 'la Fábrica de carruseles',
  clipping: 'clips de un video largo', yapping: 'video hablado a cámara', creativo_ia: 'imagen hecha con IA', ugc_ia: 'video con avatar', manual: 'subida a mano', crm: 'fichas del CRM',
  marca_personal: 'video de marca personal', tema: 'el estudio (tema libre)', skia: 'el motor clásico' }
export function nombreVariable(v: string, cuentas: Record<string, string> = {}): string {
  const [k, ...r] = v.split(':'), x = r.join(':')
  return ({ cuenta: `Cuenta ${cuentas[x] || x}`, tipo: `Formato ${x}`, estilo: x === '_otro' ? 'Estilo poco usado' : `Estilo ${x}`, motor: `Hecho con ${MOTORES[x] || x}`, franja: `Publicado en la ${x}`,
    finde: 'Fin de semana', seg: 'Duración del reel', pregunta: 'Gancho con pregunta', numero: 'Gancho con número', palabras: 'Largo del gancho', tu: 'Gancho que habla de «tú»',
    explicador: 'Gancho de explicador («cómo…», «qué es…»)', palabra: 'Pide comentar una palabra', crit: `Criterio del clip: ${x}` } as Record<string, string>)[k] || v
}

export interface Esquema { categorias: Record<string, string[]>; criterios: string[] }

/** Esquema de variables a partir del entrenamiento: qué cuentas, estilos y motores tienen piezas suficientes. */
export function esquemaDe(filas: PiezaModelo[]): Esquema {
  const cuenta = (k: keyof PiezaModelo, min: number) => {
    const c = new Map<string, number>()
    for (const f of filas) { const v = String(f[k] || ''); if (v) c.set(v, (c.get(v) || 0) + 1) }
    return [...c.entries()].filter(([, n]) => n >= min).map(([v]) => v).sort()
  }
  const crit = new Map<string, number>()
  for (const f of filas) for (const c of f.criterios || []) if (c.cumple != null) crit.set(c.id, (crit.get(c.id) || 0) + 1)
  return { categorias: { cuenta: cuenta('cuenta', 1), tipo: cuenta('tipo', 1), estilo: cuenta('estilo', MIN_POR_ESTILO), motor: cuenta('motor', MIN_POR_ESTILO) },
    criterios: [...crit.entries()].filter(([, n]) => n >= MIN_POR_ESTILO).map(([id]) => id).sort() }
}

/** Nombres de columnas del esquema. Cada categoría tiene su columna (sin categoría de referencia): así «qué la sube» nombra lo que la pieza
 *  ES y no lo que no es. La penalización (ridge) permite columnas redundantes. */
export function columnas(e: Esquema): string[] {
  const cols: string[] = []
  for (const [k, vals] of Object.entries(e.categorias)) {
    if (vals.length < 2) continue   // una sola cuenta o un solo formato no distingue nada
    for (const v of vals) cols.push(`${k}:${v}`)
    if (k === 'estilo' && vals.length) cols.push('estilo:_otro')
  }
  cols.push('franja:mañana', 'franja:mediodía', 'franja:tarde', 'franja:noche', 'finde', 'seg', 'pregunta', 'numero', 'palabras', 'tu', 'explicador', 'palabra')
  for (const c of e.criterios) cols.push(`crit:${c}`)
  return cols
}

export function vector(p: PiezaModelo, e: Esquema, cols: string[]): number[] {
  const g = gancho(p.texto), fr = franja(p.fecha), d = diaQuito(p.fecha)
  const crit = new Map((p.criterios || []).map((c) => [c.id, c.cumple]))
  const estiloConocido = !!p.estilo && e.categorias.estilo.includes(p.estilo)
  return cols.map((c) => {
    const [k, ...r] = c.split(':'), v = r.join(':')
    switch (k) {
      case 'cuenta': return p.cuenta === v ? 1 : 0
      case 'tipo': return p.tipo === v ? 1 : 0
      case 'motor': return p.motor === v ? 1 : 0
      case 'estilo': return v === '_otro' ? (p.estilo && !estiloConocido ? 1 : 0) : p.estilo === v ? 1 : 0
      case 'franja': return fr === v ? 1 : 0
      case 'finde': return d === 0 || d === 6 ? 1 : 0
      case 'seg': return p.tipo === 'reel' && p.segundos ? Math.log(Math.max(5, p.segundos)) : 0
      case 'pregunta': return g.pregunta ? 1 : 0
      case 'numero': return g.numero ? 1 : 0
      case 'palabras': return Math.min(g.palabras, 30) / 10
      case 'tu': return g.tu ? 1 : 0
      case 'explicador': return g.explicador ? 1 : 0
      case 'palabra': return p.palabra_clave ? 1 : 0
      case 'crit': return crit.get(v) === true ? 1 : crit.get(v) === false ? -1 : 0
      default: return 0
    }
  })
}

// ── Objetivo: resultado ÷ mediana previa de su cuenta y formato (en logaritmo) ──────────────────────────────────────────────────────
export function valorObjetivo(f: ResultadoReal, o: Objetivo): number | null {
  const a = f.alcance
  switch (o) {
    case 'alcance': return a != null ? a : null
    case 'compartidos': return a && a > 0 && f.compartidos != null ? f.compartidos / a : null
    case 'guardados': return a && a > 0 && f.guardados != null ? f.guardados / a : null
    case 'seg_promedio': return f.seg_promedio != null && f.seg_promedio > 0 ? f.seg_promedio : null
    case 'salto_pct': return f.salto_pct != null ? f.salto_pct : null
  }
}
const mediana = (xs: number[]) => { if (!xs.length) return NaN; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const cuantil = (xs: number[], q: number) => { if (!xs.length) return NaN; const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo) }
// Suavizado para que 0 compartidos no dé logaritmo infinito: medio evento sobre el alcance de la cuenta (proporciones) o 1 (alcance).
const suave = (o: Objetivo) => (o === 'alcance' ? 1 : o === 'seg_promedio' ? 0.5 : o === 'salto_pct' ? 1 : 0.002)

/** Para cada pieza, su objetivo como ln(valor ÷ mediana de las piezas ANTERIORES de su cuenta y formato). Sin previas suficientes, queda fuera. */
export function conObjetivo<T extends FilaEntreno>(filas: T[], o: Objetivo): (T & { y: number; base: number })[] {
  const orden = [...filas].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const previas = new Map<string, number[]>(), out: (T & { y: number; base: number })[] = []
  const def = OBJETIVOS.find((x) => x.id === o)!
  for (const f of orden) {
    if (def.solo_reel && f.tipo !== 'reel') continue
    const v = valorObjetivo(f, o)
    if (v == null) continue
    const k = `${f.cuenta}|${f.tipo}`, ant = previas.get(k) || []
    if (ant.length >= MIN_PREVIAS) {
      const base = mediana(ant.slice(-30))
      out.push({ ...f, y: Math.log((v + suave(o)) / (base + suave(o))), base })
    }
    previas.set(k, [...ant, v])
  }
  return out
}

// ── Ridge (variables estandarizadas, sin penalizar el intercepto) ───────────────────────────────────────────────────────────────────
export interface Ajuste { cols: string[]; medias: number[]; escalas: number[]; coefs: number[]; intercepto: number; lambda: number }

function resolver(A: number[][], b: number[]): number[] {
  const n = b.length, M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    if (Math.abs(M[c][c]) < 1e-12) continue
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k] }
  }
  return M.map((r, i) => (Math.abs(r[i]) < 1e-12 ? 0 : r[n] / r[i]))
}

export function ajustar(X: number[][], y: number[], cols: string[], lambda: number): Ajuste {
  const n = X.length, p = cols.length
  const medias = cols.map((_, j) => X.reduce((s, r) => s + r[j], 0) / Math.max(1, n))
  const escalas = cols.map((_, j) => Math.sqrt(X.reduce((s, r) => s + (r[j] - medias[j]) ** 2, 0) / Math.max(1, n)) || 1)
  const Z = X.map((r) => r.map((v, j) => (v - medias[j]) / escalas[j]))
  const my = y.reduce((s, v) => s + v, 0) / Math.max(1, n)
  const A = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => Z.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? lambda : 0)))
  const b = Array.from({ length: p }, (_, i) => Z.reduce((s, r, k) => s + r[i] * (y[k] - my), 0))
  return { cols, medias, escalas, coefs: p ? resolver(A, b) : [], intercepto: my, lambda }
}
export const predecirAjuste = (a: Ajuste, x: number[]) => a.intercepto + a.coefs.reduce((s, c, j) => s + c * (x[j] - a.medias[j]) / a.escalas[j], 0)
/** Cuánto aporta cada variable (en logaritmo) frente a la pieza promedio del entrenamiento. */
export const aportes = (a: Ajuste, x: number[]) => a.cols.map((c, j) => ({ variable: c, aporte: a.coefs[j] * (x[j] - a.medias[j]) / a.escalas[j] }))

const LAMBDAS = [1, 3, 10, 30, 100, 300]
/** Elige la penalización con el último 25 % del entrenamiento como prueba (también en orden de tiempo). */
export function entrenar(filas: (FilaEntreno & { y: number })[]): { ajuste: Ajuste; esquema: Esquema } {
  const orden = [...filas].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const corte = Math.max(1, Math.floor(orden.length * 0.75))
  const tr = orden.slice(0, corte), va = orden.slice(corte)
  let mejor = LAMBDAS[2], err = Infinity
  if (va.length >= 5) {
    const e = esquemaDe(tr), cols = columnas(e), X = tr.map((f) => vector(f, e, cols))
    for (const l of LAMBDAS) {
      const a = ajustar(X, tr.map((f) => f.y), cols, l)
      const m = va.reduce((s, f) => s + Math.abs(predecirAjuste(a, vector(f, e, cols)) - f.y), 0) / va.length
      if (m < err) { err = m; mejor = l }
    }
  }
  const esquema = esquemaDe(orden), cols = columnas(esquema)
  return { ajuste: ajustar(orden.map((f) => vector(f, esquema, cols)), orden.map((f) => f.y), cols, mejor), esquema }
}

// ── Base simple: mediana del estilo en su cuenta (si no hay, la de su cuenta y formato = 0 en esta escala) ──────────────────────────
export function base(tr: (PiezaModelo & { y: number })[]) {
  const g = new Map<string, number[]>()
  for (const f of tr) { const k = `${f.cuenta}|${f.tipo}|${f.estilo || ''}`; g.set(k, [...(g.get(k) || []), f.y]) }
  return (p: PiezaModelo) => { const v = g.get(`${p.cuenta}|${p.tipo}|${p.estilo || ''}`); return v && v.length >= 2 ? mediana(v) : 0 }
}

// ── Validación: semana a semana con ventana creciente ────────────────────────────────────────────────────────────────────────────────
export interface Validacion {
  piezas_prueba: number; semanas: number
  error_modelo: number; error_base: number                 // error medio absoluto en logaritmo (0,69 ≈ «se equivoca el doble o la mitad»)
  orden_modelo: number; orden_base: number                 // correlación de rangos (Spearman) entre lo predicho y lo real
  lado_modelo: number; lado_base: number                   // % de veces que acierta si queda arriba o abajo de la mediana
  cobertura: number                                        // % de piezas reales que cayeron dentro del rango 10–90 dado (rango hecho con semanas anteriores)
  confianza: number                                        // % de remuestreos en que el modelo ordena las piezas mejor que la base
  q10: number; q90: number                                 // residuos de la validación: el rango que se da en cada predicción
  usar: boolean; motivo: string
}
function spearman(a: number[], b: number[]) {
  // Rangos promedio en los empates (muchas piezas con 0 compartidos empatan; sin esto la correlación sale inflada)
  const rango = (xs: number[]) => {
    const o = xs.map((v, i) => [v, i] as const).sort((x, y) => x[0] - y[0]), r = new Array<number>(xs.length)
    for (let k = 0; k < o.length;) { let j = k; while (j + 1 < o.length && o[j + 1][0] === o[k][0]) j++; for (let t = k; t <= j; t++) r[o[t][1]] = (k + j) / 2; k = j + 1 }
    return r
  }
  const ra = rango(a), rb = rango(b), n = a.length
  if (n < 3) return NaN
  const ma = ra.reduce((s, v) => s + v, 0) / n, mb = rb.reduce((s, v) => s + v, 0) / n
  const cov = ra.reduce((s, v, i) => s + (v - ma) * (rb[i] - mb), 0), va = Math.sqrt(ra.reduce((s, v) => s + (v - ma) ** 2, 0)), vb = Math.sqrt(rb.reduce((s, v) => s + (v - mb) ** 2, 0))
  return va && vb ? cov / (va * vb) : 0
}
const semanaDe = (iso: string) => Math.floor((Date.parse(iso) - Date.UTC(2026, 0, 5)) / (7 * 86400e3))   // semanas desde un lunes

export function validar(filas: (FilaEntreno & { y: number })[], minEntreno = MIN_ENTRENO): Validacion {
  const orden = [...filas].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const semanas = [...new Set(orden.map((f) => semanaDe(f.fecha)))].sort((a, b) => a - b)
  const pred: number[] = [], pb: number[] = [], real: number[] = [], dentro: boolean[] = [], oos: number[] = []
  let usadas = 0
  for (const s of semanas) {
    const tr = orden.filter((f) => semanaDe(f.fecha) < s), te = orden.filter((f) => semanaDe(f.fecha) === s)
    if (tr.length < minEntreno || !te.length) continue
    usadas++
    const { ajuste, esquema } = entrenar(tr), cols = columnas(esquema), b = base(tr)
    // El rango de cada semana sale de los errores de las semanas ANTERIORES (fuera de muestra); la primera vez, del entrenamiento.
    const resid = oos.length >= 20 ? oos : tr.map((f) => f.y - predecirAjuste(ajuste, vector(f, esquema, cols)))
    const q10 = cuantil(resid, 0.1), q90 = cuantil(resid, 0.9), nuevos: number[] = []
    for (const f of te) {
      const p = predecirAjuste(ajuste, vector(f, esquema, cols)), r = f.y - p
      pred.push(p); pb.push(b(f)); real.push(f.y); dentro.push(r >= q10 && r <= q90); nuevos.push(r)
    }
    oos.push(...nuevos)
  }
  const n = real.length
  const errs = (p: number[]) => p.map((v, i) => Math.abs(v - real[i]))
  const media = (xs: number[]) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : NaN)
  const lado = (p: number[]) => (n ? (100 * p.filter((v, i) => (v > 0) === (real[i] > 0)).length) / n : NaN)
  const em = errs(pred), eb = errs(pb), om = spearman(pred, real), ob = spearman(pb, real)
  // Para qué sirve el modelo: ordenar las piezas antes de aprobarlas (cuál rinde más). Confianza = % de remuestreos (1.000, con reposición,
  // semilla fija) en que ordena mejor que la base las mismas piezas. Además no puede equivocarse más que la base (tolerancia de 2 %).
  let semilla = 12345, gana = 0
  const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 }
  for (let k = 0; k < 1000 && n >= 3; k++) {
    const idx = Array.from({ length: n }, () => Math.floor(azar() * n))
    const r = idx.map((i) => real[i])
    if (spearman(idx.map((i) => pred[i]), r) > spearman(idx.map((i) => pb[i]), r)) gana++
  }
  const confianza = n >= 3 ? gana / 10 : 0
  const errorOk = media(em) <= media(eb) * 1.02
  const usar = n >= 20 && confianza >= 90 && errorOk && om > 0.1
  const motivo = n < 20 ? `Solo ${n} piezas para probar: hacen falta 20 o más`
    : usar ? `Ordena las piezas mejor que la base en ${confianza.toFixed(0)} % de los remuestreos, sin equivocarse más`
      : !errorOk ? 'Se equivoca más que la base (la mediana del estilo en su cuenta)'
        : confianza < 90 ? `No ordena las piezas mejor que la base con seguridad (gana en ${confianza.toFixed(0)} % de los remuestreos; hace falta 90 %)`
          : 'Casi no ordena las piezas (correlación ≤ 0,1)'
  return { piezas_prueba: n, semanas: usadas, error_modelo: media(em), error_base: media(eb), orden_modelo: om, orden_base: ob, lado_modelo: lado(pred), lado_base: lado(pb),
    cobertura: n ? (100 * dentro.filter(Boolean).length) / n : NaN, confianza, q10: cuantil(oos, 0.1), q90: cuantil(oos, 0.9), usar, motivo }
}

// ── El modelo guardado y la predicción ───────────────────────────────────────────────────────────────────────────────────────────────
export interface ModeloObjetivo { ajuste: Ajuste; esquema: Esquema; validacion: Validacion; n: number }
export interface ModeloViral {
  version: number; entrenado_at: string; piezas: number; desde: string; hasta: string
  objetivos: Partial<Record<Objetivo, ModeloObjetivo>>
  /** Nombre de cada cuenta (id de Instagram → marca), para decir «Cuenta Byron Cujano» y no el número. */
  cuentas: Record<string, string>
  /** Mediana actual (últimas 30 piezas) por cuenta|formato y objetivo, para pasar de «× mediana» a la cifra. */
  medianas: Record<string, Partial<Record<Objetivo, number>>>
}

export function entrenarTodo(filas: FilaEntreno[], ahora = new Date(), cuentas: Record<string, string> = {}): ModeloViral {
  const maduras = filas.filter((f) => Date.parse(f.fecha) <= ahora.getTime() - DIAS_MADURA * 86400e3)
  const objetivos: Partial<Record<Objetivo, ModeloObjetivo>> = {}
  for (const o of OBJETIVOS) {
    const con = conObjetivo(maduras, o.id)
    if (con.length < MIN_ENTRENO + 20) continue
    const { ajuste, esquema } = entrenar(con)
    objetivos[o.id] = { ajuste, esquema, validacion: validar(con), n: con.length }
  }
  const medianas: ModeloViral['medianas'] = {}
  const grupos = new Map<string, FilaEntreno[]>()
  for (const f of [...maduras].sort((a, b) => a.fecha.localeCompare(b.fecha))) grupos.set(`${f.cuenta}|${f.tipo}`, [...(grupos.get(`${f.cuenta}|${f.tipo}`) || []), f])
  for (const [k, fs] of grupos) {
    medianas[k] = {}
    for (const o of OBJETIVOS) { const v = fs.map((f) => valorObjetivo(f, o.id)).filter((x): x is number => x != null).slice(-30); if (v.length >= MIN_PREVIAS) medianas[k][o.id] = mediana(v) }
  }
  const fechas = maduras.map((f) => f.fecha).sort()
  return { version: VERSION_MODELO, entrenado_at: ahora.toISOString(), piezas: maduras.length, desde: fechas[0] || '', hasta: fechas[fechas.length - 1] || '', objetivos, medianas, cuentas }
}

export interface Prediccion {
  objetivo: Objetivo; veces: number; rango: [number, number]; usar: boolean; motivo: string
  mediana: number | null                                       // la mediana actual de su cuenta y formato (en la unidad del objetivo)
  sube: { variable: string; nombre: string; veces: number }[]; baja: { variable: string; nombre: string; veces: number }[]
  validacion: Validacion
}

/** Predicción de una pieza: × mediana de su cuenta y formato, el rango (cuantiles 10 y 90 de los errores fuera de muestra; su acierto real
 *  medido está en validacion.cobertura) y qué la sube o la baja. */
export function predecir(m: ModeloViral, p: PiezaModelo, o: Objetivo = 'alcance'): Prediccion | null {
  const mo = m.objetivos[o]
  const def = OBJETIVOS.find((x) => x.id === o)!
  if (!mo || (def.solo_reel && p.tipo !== 'reel')) return null
  // Siempre las columnas CON LAS QUE SE ENTRENÓ (si cambia la forma de armar las columnas, un modelo guardado viejo sigue alineado)
  const cols = mo.ajuste.cols, x = vector(p, mo.esquema, cols)
  const y = predecirAjuste(mo.ajuste, x), v = mo.validacion
  // Solo lo que la pieza TIENE (una casilla en 0 no se nombra: «Estilo X» no puede bajar a una pieza que no es de ese estilo)
  const ap = aportes(mo.ajuste, x).filter((a, j) => x[j] !== 0 && Math.abs(a.aporte) >= 0.05).sort((a, b) => b.aporte - a.aporte)
  const fmt = (a: { variable: string; aporte: number }) => ({ variable: a.variable, nombre: nombreVariable(a.variable, m.cuentas || {}), veces: Math.exp(a.aporte) })
  return { objetivo: o, veces: Math.exp(y), rango: [Math.exp(y + v.q10), Math.exp(y + v.q90)], usar: v.usar, motivo: v.motivo,
    mediana: m.medianas[`${p.cuenta}|${p.tipo}`]?.[o] ?? null,
    sube: ap.filter((a) => a.aporte > 0).slice(0, 3).map(fmt), baja: ap.filter((a) => a.aporte < 0).reverse().slice(0, 3).map(fmt), validacion: v }
}
