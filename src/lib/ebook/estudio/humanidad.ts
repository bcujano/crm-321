// Estudio de ebooks: «Humanidad» del texto. NO es un detector de IA (esos son probabilísticos y se reentrenan): mide señales de redacción genérica que un lector nota y que
// delatan texto de plantilla: muletillas de relleno, frases de igual largo, estructuras repetidas y falta de detalle concreto (nombres, lugares, cifras tuyas).
// Todo es una cuenta sobre el texto (regla C); la fórmula está a la vista en `puntuarTexto`. También arma la guía de voz del autor a partir de sus propios textos.
import type { Bloque, CapituloLibro } from './tipos'

// ───────── Léxico de relleno (español). Peso = qué tan «de plantilla» suena.
export const MULETILLAS: { re: RegExp; texto: string; peso: number; en: string }[] = [
  { re: /\ben el mundo (actual|de hoy|moderno)\b/gi, texto: 'en el mundo actual', peso: 3, en: 'di directamente de qué mundo hablas (Quito, 2026, el sector de la construcción…)' },
  { re: /\bhoy en d[ií]a\b/gi, texto: 'hoy en día', peso: 2, en: 'pon la fecha o el hecho concreto' },
  { re: /\ben la era (digital|actual|moderna)\b/gi, texto: 'en la era digital', peso: 3, en: 'quítalo: no aporta' },
  { re: /\bes (importante|fundamental|crucial|esencial|necesario) (destacar|se[ñn]alar|mencionar|resaltar|tener en cuenta|recordar|comprender|entender)\b/gi, texto: 'es importante destacar…', peso: 3, en: 'di la cosa directamente, sin anunciarla' },
  { re: /\bcabe (destacar|se[ñn]alar|mencionar|resaltar)\b/gi, texto: 'cabe destacar', peso: 3, en: 'di la cosa directamente' },
  { re: /\bjuega(n)? un papel (crucial|fundamental|clave|esencial|vital|importante)\b/gi, texto: 'juega un papel crucial', peso: 3, en: 'di qué hace exactamente' },
  { re: /\bdesempe[ñn]a(n)? un papel\b/gi, texto: 'desempeña un papel', peso: 2, en: 'di qué hace exactamente' },
  { re: /\bun (abanico|sinf[ií]n|crisol|tapiz|mar) de\b/gi, texto: 'un abanico / sinfín de', peso: 3, en: 'usa un número o nombra las opciones' },
  { re: /\b(sin duda alguna|sin lugar a dudas|sin duda)\b/gi, texto: 'sin duda', peso: 2, en: 'quítalo o demuéstralo' },
  { re: /\ben (conclusi[oó]n|resumen|definitiva|s[ií]ntesis)\b/gi, texto: 'en conclusión / en resumen', peso: 2, en: 'cierra con la idea, no con la etiqueta' },
  { re: /\b(asimismo|por ende|por consiguiente|en este sentido|de esta manera|de este modo)\b/gi, texto: 'asimismo / por ende / en este sentido', peso: 2, en: 'usa «y», «pero», «por eso» o un punto' },
  { re: /\bpor otro lado\b/gi, texto: 'por otro lado', peso: 1, en: 'usa «pero» o empieza otra idea' },
  { re: /\b(navegar|navegando) (por|el|la|los|las) /gi, texto: 'navegar por…', peso: 3, en: 'di qué se hace de verdad (revisar, comparar, decidir)' },
  { re: /\bsum[eé]rgete|sumergirse en|adentrarse en|adentr[ae]mos\b/gi, texto: 'sumergirse en', peso: 3, en: 'empieza por el tema' },
  { re: /\b(potenciar|impulsar|fomentar|optimizar|maximizar) (tu|su|el|la|los|las)\b/gi, texto: 'potenciar / impulsar / maximizar', peso: 2, en: 'usa un verbo de oficio: bajar, ahorrar, ganar, evitar' },
  { re: /\b(robust[oa]s?|hol[ií]stic[oa]s?|integral(es)?|sin[eé]rgic[oa]s?|paradigma|vanguardia|de primer nivel|de clase mundial|de manera efectiva|de forma eficaz)\b/gi, texto: 'robusto / holístico / integral / vanguardia', peso: 2, en: 'cambia el adjetivo por un hecho' },
  { re: /\bdesbloque(ar|a|e)\b|\blibera(r)? (todo )?el potencial\b/gi, texto: 'desbloquear el potencial', peso: 3, en: 'di qué consigue la persona' },
  { re: /\ba lo largo de (este|todo|la)\b/gi, texto: 'a lo largo de este…', peso: 1, en: 'quítalo' },
  { re: /\b(no es casualidad|no es un secreto|como sabemos|como todos sabemos|todos sabemos)\b/gi, texto: 'no es casualidad / como todos sabemos', peso: 2, en: 'quítalo' },
  { re: /\b(en un mundo (cada vez m[aá]s|donde))\b/gi, texto: 'en un mundo cada vez más…', peso: 3, en: 'quítalo' },
  { re: /\b(clave|crucial|fundamental|esencial|vital)\b/gi, texto: 'clave / crucial / fundamental', peso: 0.5, en: 'si todo es clave, nada lo es: elige lo que de verdad lo es' },
]

/** Para el prompt de redacción: lo que NO debe aparecer. */
export const PROHIBIDAS_PROMPT = MULETILLAS.filter((m) => m.peso >= 2).map((m) => `«${m.texto}»`).join(', ')

const norm = (t: string) => t.replace(/\s+/g, ' ').trim()
export const frasesDe = (texto: string): string[] => norm(texto).split(/(?<=[.!?…])\s+(?=[A-ZÁÉÍÓÚÑ¿¡"«“(])/).map((s) => s.trim()).filter((s) => s.length > 2)
const palabrasDe = (t: string) => (t.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || [])
const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
const desv = (xs: number[]) => { const m = media(xs); return Math.sqrt(media(xs.map((x) => (x - m) ** 2))) }
const cv = (xs: number[]) => { const m = media(xs); return m ? desv(xs) / m : 0 }

/** Texto en prosa de un bloque (lo que se lee como párrafo). */
export function prosaDe(b: Bloque): string {
  switch (b.t) {
    case 'p': return b.texto
    case 'destacado': return b.texto
    case 'caso': return [b.contexto, b.accion, b.resultado, b.aprendizaje].join(' ')
    case 'cita': return ''
    default: return ''
  }
}
export const prosaCapitulo = (c: CapituloLibro) => c.bloques.map(prosaDe).filter(Boolean).join('\n')

export interface Marca { bloque: number; frase: string; motivo: string; sugerencia: string }
export interface Analisis {
  palabras: number; frases: number; largo_medio: number; variacion: number // coeficiente de variación del largo de frase (≈0,6 o más suena humano)
  especificidad: number // proporción de frases con algo concreto (cifra, nombre propio, cita)
  muletillas: { texto: string; veces: number; en: string }[]
  densidad_muletillas: number; contrastes: number; trios: number; rayas: number; inicios_repetidos: number
  puntaje: number; banda: 'alta' | 'media' | 'baja'; marcas: Marca[]; motivos: string[]
}

const reContraste = /\bno (es|son|fue|se trata de|solo|solamente|s[oó]lo)\b[^.!?]{2,70}?(,|;)?\s*(sino|es|son|se trata)\b/i
const reTrio = /\b[\p{L}-]{3,}, [\p{L}-]{3,},? (y|o|e) [\p{L}-]{3,}\b/iu
const reConcreto = /\d|[«“"][^»”"]{3,}[»”"]|(?<![.!?¿¡]\s)(?<!^)\b[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}/u

/** Analiza un texto en prosa. `bloqueDe[i]` dice a qué bloque pertenece la frase i (para señalar dónde corregir). */
export function analizarProsa(frasesBloque: { bloque: number; frase: string }[]): Analisis {
  const frases = frasesBloque.map((x) => x.frase)
  const pal = frases.reduce((a, f) => a + palabrasDe(f).length, 0)
  const largos = frases.map((f) => palabrasDe(f).length)
  const marcas: Marca[] = []
  const cuenta = new Map<string, { veces: number; en: string }>()
  let peso = 0
  for (const { bloque, frase } of frasesBloque) {
    for (const m of MULETILLAS) {
      const hits = frase.match(m.re)
      if (!hits) continue
      m.re.lastIndex = 0
      const c = cuenta.get(m.texto) || { veces: 0, en: m.en }; c.veces += hits.length; cuenta.set(m.texto, c)
      peso += m.peso * hits.length
      if (m.peso >= 1) marcas.push({ bloque, frase, motivo: `Muletilla: «${m.texto}»`, sugerencia: m.en })
    }
  }
  const mil = Math.max(pal, 1) / 1000
  const contrastes = frases.filter((f) => reContraste.test(f)).length
  const trios = frases.filter((f) => reTrio.test(f)).length
  const rayas = frases.reduce((a, f) => a + (f.match(/—/g) || []).length, 0)
  const inicios = frases.map((f) => (palabrasDe(f)[0] || '').toLowerCase())
  let rep = 0; for (let i = 1; i < inicios.length; i++) if (inicios[i] && inicios[i] === inicios[i - 1]) rep++
  const iniciosRep = frases.length > 1 ? rep / (frases.length - 1) : 0
  const concretas = frases.filter((f) => reConcreto.test(f)).length
  const espec = frases.length ? concretas / frases.length : 0
  const variacion = cv(largos)
  const densidad = peso / mil
  for (const { bloque, frase } of frasesBloque) {
    if (reContraste.test(frase)) marcas.push({ bloque, frase, motivo: 'Estructura repetida: «no es X, sino Y»', sugerencia: 'dilo en positivo y directo, una vez' })
  }

  // Fórmula (a la vista): 100 menos penalizaciones; cada una con tope.
  const motivos: string[] = []
  let pen = 0
  const p1 = Math.min(35, densidad * 5); if (p1 >= 3) motivos.push(`Muletillas de relleno (${densidad.toFixed(1)} por cada 1.000 palabras)`); pen += p1
  const p2 = variacion < 0.35 ? 20 : variacion < 0.5 ? 10 : variacion < 0.6 ? 4 : 0; if (p2) motivos.push('Las frases miden casi lo mismo: falta ritmo (mezcla cortas y largas)'); pen += p2
  const p3 = iniciosRep > 0.15 ? 10 : iniciosRep > 0.08 ? 4 : 0; if (p3) motivos.push('Muchas frases seguidas empiezan igual'); pen += p3
  const p4 = trios / mil > 8 ? 8 : trios / mil > 5 ? 4 : 0; if (p4) motivos.push('Demasiadas enumeraciones de tres («A, B y C»)'); pen += p4
  const p5 = contrastes / mil > 3 ? 8 : contrastes / mil > 1.5 ? 4 : 0; if (p5) motivos.push('Abuso de «no es X, sino Y»'); pen += p5
  const p6 = rayas / mil > 5 ? 6 : 0; if (p6) motivos.push('Exceso de rayas largas (—)'); pen += p6
  const p7 = espec < 0.12 ? 15 : espec < 0.2 ? 8 : 0; if (p7) motivos.push('Falta detalle concreto: nombres, lugares, cifras o frases tuyas'); pen += p7
  const puntaje = pal < 60 ? 100 : Math.max(0, Math.round(100 - pen))
  return {
    palabras: pal, frases: frases.length, largo_medio: Math.round(media(largos) * 10) / 10, variacion: Math.round(variacion * 100) / 100, especificidad: Math.round(espec * 100) / 100,
    muletillas: [...cuenta.entries()].map(([texto, v]) => ({ texto, ...v })).sort((a, b) => b.veces - a.veces), densidad_muletillas: Math.round(densidad * 10) / 10,
    contrastes, trios, rayas, inicios_repetidos: Math.round(iniciosRep * 100) / 100, puntaje, banda: puntaje >= 80 ? 'alta' : puntaje >= 60 ? 'media' : 'baja', marcas, motivos,
  }
}

export function analizarCapitulo(c: CapituloLibro): Analisis {
  const fs: { bloque: number; frase: string }[] = []
  c.bloques.forEach((b, i) => { for (const f of frasesDe(prosaDe(b))) fs.push({ bloque: i, frase: f }) })
  return analizarProsa(fs)
}

export function analizarLibro(caps: CapituloLibro[]): { global: number; porCapitulo: Analisis[]; muletillas: { texto: string; veces: number; en: string }[] } {
  const por = caps.map(analizarCapitulo)
  const con = por.filter((a) => a.palabras >= 60)
  const palabras = con.reduce((a, x) => a + x.palabras, 0)
  const global = palabras ? Math.round(con.reduce((a, x) => a + x.puntaje * x.palabras, 0) / palabras) : 100
  const m = new Map<string, { veces: number; en: string }>()
  for (const a of por) for (const x of a.muletillas) { const c = m.get(x.texto) || { veces: 0, en: x.en }; c.veces += x.veces; m.set(x.texto, c) }
  return { global, porCapitulo: por, muletillas: [...m.entries()].map(([texto, v]) => ({ texto, ...v })).sort((a, b) => b.veces - a.veces) }
}

/** Qué párrafos conviene reescribir: los que tienen marcas; si el capítulo suena plano y no hay marcas, los más largos y menos concretos. */
export function parrafosAReescribir(c: CapituloLibro, tope = 10): number[] {
  const a = analizarCapitulo(c)
  const marcados = [...new Set(a.marcas.map((m) => m.bloque))].filter((i) => c.bloques[i]?.t === 'p')
  if (a.puntaje >= 80) return marcados.slice(0, tope)
  // Si el capítulo suena plano (ritmo parejo o poco detalle), además de los marcados se reescriben los párrafos más largos.
  const largos = c.bloques.map((b, i) => ({ b, i })).filter((x) => x.b.t === 'p' && !marcados.includes(x.i)).sort((x, y) => (y.b as { texto: string }).texto.length - (x.b as { texto: string }).texto.length).slice(0, Math.max(0, Math.min(tope - marcados.length, 4))).map((x) => x.i)
  return [...marcados, ...largos].slice(0, tope).sort((x, y) => x - y)
}

// ───────── Tu mano en el texto: qué parte del libro escribiste o corregiste tú (aproximado).
const tokens = (t: string) => new Set(palabrasDe(t.toLowerCase()))
const parecido = (a: string, b: string) => { const A = tokens(a), B = tokens(b); if (!A.size || !B.size) return 0; let i = 0; for (const x of A) if (B.has(x)) i++; return i / (A.size + B.size - i) }

/** Porcentaje de palabras de los párrafos que cambiaste o escribiste tú (frente a lo que dejó la IA). Aproximado: un párrafo cuenta como tuyo si cambiaste más del 10 %. */
export function tuMano(caps: CapituloLibro[]): { pct: number; palabras_tuyas: number; palabras: number; sinBase: boolean } {
  let total = 0, tuyas = 0, sinBase = true
  for (const c of caps) {
    const base = c.ia
    if (base) sinBase = false
    for (const b of c.bloques) {
      if (b.t !== 'p') continue
      const n = palabrasDe(b.texto).length; total += n
      const igual = base?.some((x) => parecido(x, b.texto) >= 0.9)
      if (base ? !igual : false) tuyas += n
    }
  }
  return { pct: total ? Math.round((tuyas / total) * 100) : 0, palabras_tuyas: tuyas, palabras: total, sinBase }
}

// ───────── Voz del autor: a partir de textos suyos (no hace falta IA).
export interface GuiaVoz { palabras: number; largo_frase: number; variacion: number; preguntas: number; persona: 'tú' | 'usted' | 'sin definir'; expresiones: string[]; inicios: string[]; frases_cortas: number; muestra: string }
const VACIAS = new Set('de la que el en y a los se del las un por con no una su para es al lo como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos e esto mí antes algunos qué unos yo otro otras otra él tanto esa estos mucho quienes nada muchos cual poco ella estar estas algunas algo nosotros mi mis tú te ti tu tus ellas nosotras vosotros vosotras os mío mía míos mías tuyo tuya tuyos tuyas suyo suya suyos suyas nuestro nuestra nuestros nuestras vuestro vuestra vuestros vuestras esos esas estoy estás está estamos estáis están esté estés estemos estéis estén estaré'.split(' '))

export function guiaDeVoz(muestras: string): GuiaVoz | null {
  const t = muestras.trim()
  const pal = palabrasDe(t)
  if (pal.length < 120) return null
  const fs = frasesDe(t), largos = fs.map((f) => palabrasDe(f).length)
  const bajo = t.toLowerCase()
  const tu = (bajo.match(/\b(t[uú]|tu|tus|te|ti|contigo|puedes|tienes|haz|mira)\b/g) || []).length, usted = (bajo.match(/\b(usted|ustedes|su empresa|puede|tiene)\b/g) || []).length
  // expresiones propias: bigramas y trigramas que se repiten y no son de relleno
  const ng = new Map<string, number>()
  const w = pal.map((x) => x.toLowerCase())
  for (let n = 2; n <= 3; n++) for (let i = 0; i + n <= w.length; i++) { const g = w.slice(i, i + n); if (VACIAS.has(g[0]) || VACIAS.has(g[g.length - 1])) continue; const k = g.join(' '); ng.set(k, (ng.get(k) || 0) + 1) }
  const expresiones = [...ng.entries()].filter(([, v]) => v >= 2).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 8).map(([k]) => k)
  const inicios = new Map<string, number>(); for (const f of fs) { const p = palabrasDe(f).slice(0, 2).join(' ').toLowerCase(); if (p) inicios.set(p, (inicios.get(p) || 0) + 1) }
  return {
    palabras: pal.length, largo_frase: Math.round(media(largos) * 10) / 10, variacion: Math.round(cv(largos) * 100) / 100, preguntas: fs.filter((f) => f.includes('?')).length,
    persona: tu > usted * 1.5 ? 'tú' : usted > tu * 1.5 ? 'usted' : 'sin definir', expresiones,
    inicios: [...inicios.entries()].filter(([, v]) => v >= 2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k),
    frases_cortas: Math.round((largos.filter((l) => l <= 8).length / Math.max(largos.length, 1)) * 100), muestra: fs.slice(0, 6).join(' ').slice(0, 700),
  }
}

/** Guía que se le entrega a la IA al redactar para que suene a la persona. */
export function textoGuiaVoz(g: GuiaVoz | null): string {
  if (!g) return ''
  return [
    `Imita el RITMO y las costumbres de este autor (sin copiar sus frases): frases de ${g.largo_frase} palabras en promedio con mucha variación (${g.frases_cortas} % son cortas, de 8 palabras o menos); ${g.preguntas ? 'usa preguntas al lector' : 'casi no usa preguntas'}; trata al lector de ${g.persona === 'sin definir' ? 'tú' : g.persona}.`,
    g.expresiones.length ? `Expresiones que él usa: ${g.expresiones.map((e) => `«${e}»`).join(', ')}.` : '',
    g.inicios.length ? `Suele empezar frases con: ${g.inicios.map((e) => `«${e}…»`).join(', ')}.` : '',
    `Muestra de su escritura (solo para captar el tono): «${g.muestra}»`,
  ].filter(Boolean).join('\n')
}

/** Las cinco preguntas que sacan el material propio de cada capítulo. */
export const PREGUNTAS_MATERIAL = [
  'Cuenta una vez que viviste esto en una obra o con un cliente: dónde fue, quién, qué pasó.',
  'Cuál fue el error más caro (en dinero, tiempo o disgustos) que viste sobre este tema.',
  'Qué cifra o dato tuyo puedes dar (un costo, un plazo, un porcentaje real) y de dónde sale.',
  'Qué le dices siempre a un cliente sobre esto, con tus propias palabras.',
  'Qué creen casi todos sobre este tema que tú sabes que es falso.',
]
