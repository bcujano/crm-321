// Lecturas del Radar de referentes (regla B). Cada una es una cuenta sobre los likes y comentarios que da Meta; ninguna la escribe un
// modelo. Si no hay datos suficientes para una comparación, esa lectura no aparece.
import type { Lectura } from './hoy-lectura'
import { MULTIPLO_PEGA, lasQuePegan, patrones, type Cuenta, type PublicacionLeida } from './radar'

const mediana = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const veces = (x: number) => x.toLocaleString('es-EC', { maximumFractionDigits: 1 })
const FORMATO: Record<string, string> = { REELS: 'Reels', FEED: 'Publicaciones de foto', CAROUSEL_ALBUM: 'Carruseles', IMAGE: 'Fotos', VIDEO: 'Videos' }

export function lecturasRadar(cuentas: Cuenta[], pubs: PublicacionLeida[]): Lectura[] {
  const c: Lectura[] = []
  const conError = cuentas.filter((x) => x.activa && x.ultimo_error)
  if (conError.length) c.push({
    titulo: `Meta no deja leer ${conError.length === 1 ? `@${conError[0].usuario}` : `${conError.length} cuentas`}`,
    texto: 'Solo se pueden seguir cuentas de empresa o de creador. Si es una cuenta personal, quítala; si cambió de usuario, agrégala con el nuevo.',
    fuente: conError.map((x) => `@${x.usuario}: ${x.ultimo_error}`).join(' · ').slice(0, 300), tono: 'alerta', para: 'Marketing',
  })
  if (!pubs.length) return c

  const top = lasQuePegan(pubs)[0]
  if (top) c.push({
    titulo: `Lo que más pegó: @${top.usuario}, ${veces(top.veces ?? 0)} veces lo normal de su cuenta`,
    texto: `Arranca con «${(top.gancho || '').slice(0, 90)}»${top.palabra_clave ? ` y pide comentar «${top.palabra_clave}»` : ''}. Toma el formato (cómo engancha, el ritmo, qué pide), nunca el contenido, y llévalo a un reel nuestro.`,
    fuente: `${top.interacciones.toLocaleString('es-EC')} likes + comentarios contra la mediana de ${Math.round(top.normal).toLocaleString('es-EC')} en sus últimas publicaciones (Meta).`,
    tono: 'oportunidad', para: 'Marketing', cruzar: { texto: 'Pedir un reel con ese formato', href: '/marketing/animaciones' },
  })

  // ¿Pedir que comenten una palabra trae más comentarios? Solo si hay al menos 3 de cada lado.
  const con = pubs.filter((p) => p.palabra_clave && p.comentarios != null), sin = pubs.filter((p) => !p.palabra_clave && p.comentarios != null)
  if (con.length >= 3 && sin.length >= 3) {
    const mc = mediana(con.map((p) => p.comentarios ?? 0)), ms = mediana(sin.map((p) => p.comentarios ?? 0))
    if (ms > 0) c.push({
      titulo: mc >= ms ? `Las que piden comentar una palabra tienen ${veces(mc / ms)} veces más comentarios` : 'Pedir una palabra clave no está sumando comentarios en estas cuentas',
      texto: mc >= ms ? 'Cada reel nuestro lleva su palabra clave propia y un entregable real: es lo que convierte la vista en conversación.'
        : 'Revisa que la palabra se pida en voz y en pantalla, y que lo que se entrega valga la pena.',
      fuente: `Mediana de comentarios: ${Math.round(mc)} con palabra clave (${con.length} publicaciones) y ${Math.round(ms)} sin ella (${sin.length}).`,
      tono: mc >= ms ? 'dato' : 'alerta', para: 'Marketing', cruzar: { texto: 'Ver los reels y sus palabras clave', href: '/marketing/animaciones' },
    })
  }

  // ¿Qué formato rinde más frente a lo normal de cada cuenta? Solo formatos con al menos 3 publicaciones.
  const porFormato = new Map<string, number[]>()
  for (const p of pubs) if (p.formato && p.veces != null) porFormato.set(p.formato, [...(porFormato.get(p.formato) || []), p.veces])
  const formatos = [...porFormato.entries()].filter(([, v]) => v.length >= 3).map(([f, v]) => ({ f, m: mediana(v), n: v.length })).sort((a, b) => b.m - a.m)
  // Solo si la diferencia es real (al menos un 30 % más): 1,1 contra 1 no es una decisión
  if (formatos.length >= 2 && formatos[0].m >= 1.3 * formatos[formatos.length - 1].m) c.push({
    titulo: `${FORMATO[formatos[0].f] || formatos[0].f} rinden más que ${FORMATO[formatos[formatos.length - 1].f] || formatos[formatos.length - 1].f} en estas cuentas`,
    texto: 'Pon el esfuerzo en el formato que más rinde frente a lo normal de cada cuenta, no en el que más se publica.',
    fuente: formatos.map((x) => `${FORMATO[x.f] || x.f}: ${veces(x.m)} veces lo normal (${x.n})`).join(' · '), tono: 'dato', para: 'Marketing',
  })

  // Patrones de viralidad: los rasgos que aparecen mucho más en lo que pega que en el resto (≥ 15 puntos de diferencia, con ≥ 5 de cada lado)
  for (const r of patrones(pubs).filter((x) => x.pegan - x.resto >= 15).slice(0, 3)) c.push({
    titulo: `Patrón: «${r.nombre}» está en el ${r.pegan} % de lo que pega y solo en el ${r.resto} % del resto`,
    texto: 'Úsalo en el próximo reel: es un rasgo que se repite en lo que funciona en estas cuentas y temas, no una opinión.',
    fuente: `Conteo sobre ${r.nPegan} publicaciones que pegan y ${r.nResto} que no (Meta).`, tono: 'oportunidad', para: 'Marketing',
    cruzar: { texto: 'Pedir un reel con ese patrón', href: '/marketing/animaciones' },
  })

  const pegan = lasQuePegan(pubs).length
  if (!pegan) c.push({
    titulo: `Ninguna publicación pasa de ${MULTIPLO_PEGA} veces lo normal de su cuenta`,
    texto: 'Ahora mismo no hay nada que destaque. Suma más cuentas al radar o vuelve después de la revisión diaria.',
    fuente: `${pubs.length} publicaciones revisadas de ${cuentas.filter((x) => x.activa).length} cuentas.`, tono: 'dato', para: 'Marketing',
  })
  return c
}
