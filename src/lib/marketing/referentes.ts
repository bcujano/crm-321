// Referentes (Byron, 2026-11-07: «necesito que se ponga o etiquete a los proyectos referentes como tal, en primer lugar, para que cumpla»).
// Una pieza de redes que muestra fotos o videos de una obra que NO es de 321 lleva tres cosas, y sin ellas no se programa ni se publica:
//   1. en la foto, abajo, pequeñísima y casi transparente (Byron, 2.ª vuelta): «referencia local» → el generador la dibuja, comprueba
//      que está y deja `etiqueta_visible: true`;
//   2. al FINAL del texto de la publicación (después de los hashtags), la línea «Referente: <obra> (cuenta).», con la cuenta SIN «@» y sin «No es una obra de 321»
//      (Byron, 2026-11-07: «tampoco pongas "no es una obra de 321"»)
//      (Byron, 2026-11-07: «no quiero que pongas "@" cuando mencionas al referente»: la @ etiqueta y le avisa a la otra cuenta);
//   3. `parametros.referentes = [{ obra, cuenta, etiqueta_visible }]` (vacío si todo es propio): el dato fijo que lee el agente de respuestas.
// De quién es cada obra: src/data/obras-fotos.json (un solo lugar; lo leen también los generadores en Python).
import registro from '@/data/obras-fotos.json'

export interface Referente { obra: string; cuenta?: string | null; etiqueta_visible?: boolean }
interface Obra { obra: string; alias: string[]; propia: boolean; cuenta: string | null }

const OBRAS = registro.obras as Obra[]
const PREFIJO = registro.caption.prefijo
const CIERRE = registro.caption.cierre

const normal = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Cuenta del referente sin «@» (se nombra, no se etiqueta). */
export const sinArroba = (cuenta?: string | null) => (cuenta || '').trim().replace(/^@+/, '')

/** La línea que va en el caption: «Referente: La Aldea, Olón (la.aldea.olon); Gas Plaza, Riobamba.» */
export function lineaReferentes(refs: Referente[]): string {
  if (!refs.length) return ''
  const obras = refs.map((r) => `${r.obra}${sinArroba(r.cuenta) ? ` (${sinArroba(r.cuenta)})` : ''}`).join('; ')
  return `${PREFIJO}: ${obras}.${CIERRE ? ` ${CIERRE}` : ''}`
}

/** El dato del registro para una obra (por nombre o alias). */
export function obraDelRegistro(nombre: string): Obra | undefined {
  const n = normal(nombre)
  return OBRAS.find((o) => [o.obra, ...o.alias].some((x) => normal(x) === n))
}

/** Obras de otras empresas (registro) que nombra un texto: así se reconoce una pieza vieja que usa sus fotos sin decirlo. */
export function referentesEnTexto(texto: string): Obra[] {
  const t = normal(texto)
  return OBRAS.filter((o) => !o.propia && [o.obra, ...o.alias].some((x) => x.length >= 5 && t.includes(normal(x))))
}

/** Un archivo de la Biblioteca adjuntado a un reel o carrusel: la sección se llama «Referencias», así que todo archivo es referente salvo
 *  que esté marcado como propio (contenido.propia = true, o etiqueta «obra-propia» / «foto-byron»). La obra es su nombre; la cuenta, la del original. */
export function referenteDeArchivo(it: { tipo?: string; nombre?: string; tags?: string[] | null; contenido?: Record<string, unknown> | null }): Referente | null {
  if (it.tipo !== 'archivo') return null
  const c = it.contenido || {}
  const tags = it.tags || []
  if (c.propia === true || tags.includes('obra-propia') || tags.includes('foto-byron')) return null
  const reg = obraDelRegistro(String(c.obra || it.nombre || ''))
  if (reg?.propia) return null
  const cuenta = String(c.cuenta || reg?.cuenta || '').trim()
  return { obra: String(c.obra || reg?.obra || it.nombre || 'obra de otra empresa').slice(0, 120), cuenta: cuenta ? (cuenta.startsWith('@') ? cuenta : `@${cuenta}`) : null }
}

type PiezaRevisable = { caption?: string | null; propiedad_nombre?: string | null; parametros?: Record<string, any> | null }

/** Control fijo antes de programar y de publicar. Devuelve el motivo para no dejarla salir, o null si cumple. */
export function motivoReferentes(pieza: PiezaRevisable): string | null {
  const p = pieza.parametros || {}
  const caption = pieza.caption || ''
  const declarados: Referente[] = Array.isArray(p.referentes) ? p.referentes.filter((r: Referente) => r && typeof r.obra === 'string' && r.obra.trim()) : []
  // Lo que la pieza dice mostrar (textos alternativos y nombre) contra lo declarado: una obra ajena nombrada y no declarada no sale.
  const nombradas = referentesEnTexto([...((p.alt_textos || []) as string[]), pieza.propiedad_nombre || ''].join(' '))
  const sinDeclarar = nombradas.filter((o) => !declarados.some((r) => normal(r.obra) === normal(o.obra) || o.alias.some((a) => normal(a) === normal(r.obra))))
  if (sinDeclarar.length) {
    return `Usa fotos de ${sinDeclarar.map((o) => o.obra).join(', ')}, que no ${sinDeclarar.length > 1 ? 'son obras' : 'es una obra'} de 321, y no está marcada como referente. `
      + 'Rehazla para que lleve «referencia local» en la foto y la línea «Referente: …» al final del texto.'
  }
  if (!declarados.length) return null
  const sinEtiqueta = declarados.filter((r) => r.etiqueta_visible !== true)
  if (sinEtiqueta.length) return `Le falta la etiqueta «referencia local» en la foto de ${sinEtiqueta[0].obra}. Rehazla.`
  const lineas = caption.split('\n').map((l) => l.trim()).filter(Boolean)
  const linea = lineas.find((l) => l.startsWith(`${PREFIJO}:`))
  if (!linea) return `Al texto de la publicación le falta, al final, la línea «${lineaReferentes(declarados)}».`
  if (lineas[lineas.length - 1] !== linea) return `La línea «${PREFIJO}: …» tiene que ir al final del texto, después de todo (también de los hashtags).`
  if (/@[\w.]/.test(linea)) return `La línea «${PREFIJO}: …» nombra la cuenta con «@»: va sin «@» (${lineaReferentes(declarados)}).`
  const faltan = declarados.filter((r) => !normal(linea).includes(normal(r.obra)))
  if (faltan.length) return `La línea «${PREFIJO}: …» del texto no nombra ${faltan.map((r) => r.obra).join(', ')}.`
  if (/no (es una obra|son obras) de /i.test(linea)) {
    return `La línea «${PREFIJO}: …» no lleva «No es una obra de 321»: solo «${lineaReferentes(declarados)}».`
  }
  return null
}
