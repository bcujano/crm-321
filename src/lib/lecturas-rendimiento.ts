// Lecturas de «Qué está funcionando» (regla B). Cada una es una cuenta sobre las métricas reales de Instagram de lo publicado por las
// fábricas (lib/marketing/rendimiento.ts); ninguna la escribe un modelo. Sin datos suficientes, la lectura no sale y se dice qué falta.
import type { Lectura } from './hoy-lectura'
import type { Rendimiento } from './marketing/rendimiento'

const num = (x: number | null, d = 0) => (x == null ? '—' : x.toLocaleString('es-EC', { maximumFractionDigits: d }))

export function lecturasRendimiento(r: Rendimiento, nombre: (id: string) => string): Lectura[] {
  const c: Lectura[] = []
  // Los «Ads» que ya ganaron a las 72 h: pasan a anuncio con la misma publicación
  const ganaron = r.ads.filter((a) => a.veredicto === 'ganó')
  if (ganaron.length) c.push({ titulo: `${ganaron.length === 1 ? 'Un «Ads» ganó' : `${ganaron.length} «Ads» ganaron`}: pásalos a anuncio`,
    texto: 'Rindieron mejor que tus publicaciones anteriores a las 72 h. En Publicidad → «De las fábricas» elige la misma publicación: conserva sus guardados y comentarios.',
    fuente: ganaron.map((a) => `«${a.pieza.tema.slice(0, 40)}»: ${a.pieza.semaforo?.motivo || ''}`).join(' · ').slice(0, 300), tono: 'oportunidad', para: 'Marketing',
    cruzar: { texto: 'Ir a Publicidad', href: '/marketing/publicidad' } })
  const perdieron = r.ads.filter((a) => a.veredicto === 'no ganó')
  if (perdieron.length) c.push({ titulo: `${perdieron.length === 1 ? 'Un «Ads» no ganó' : `${perdieron.length} «Ads» no ganaron`}: no los pautes`,
    texto: 'Quedaron por debajo de tus publicaciones anteriores. Reescribe esos conceptos con otro gancho u otra historia antes de pagar por ellos.',
    fuente: perdieron.map((a) => `«${a.pieza.tema.slice(0, 40)}»`).join(' · ').slice(0, 300), tono: 'alerta', para: 'Marketing' })
  const esperando = r.ads.filter((a) => a.veredicto === 'esperando')
  if (esperando.length && !ganaron.length && !perdieron.length) {
    const prox = Math.min(...esperando.map((a) => a.faltan_h))
    c.push({ titulo: `${esperando.length} «Ads» en prueba: el primer veredicto en ${prox} h`, texto: 'Las primeras horas engañan. A las 72 h se compara cada uno con la mediana de tu cuenta y aquí aparece cuál pasa a anuncio.',
      fuente: `${esperando.length} piezas con etiqueta «Ads» publicadas hace menos de 72 h (Instagram).`, tono: 'dato', para: 'Marketing' })
  }
  // El estilo que mejor rinde contra el que menos (solo estilos con 3 o más piezas medidas)
  const reels = r.porEstilo.filter((g) => g.tipo === 'reel' && g.medidas >= 3 && g.clave !== 'anterior' && g.vistas != null).sort((a, b) => b.vistas! - a.vistas!)
  if (reels.length >= 2) {
    const a = reels[0], z = reels[reels.length - 1]
    c.push({ titulo: `${nombre(a.clave)} rinde ${num(a.vistas! / Math.max(1, z.vistas!), 1)} veces más que ${nombre(z.clave)}`,
      texto: `Pide más reels en ${nombre(a.clave)}. El plan del mes ya rota los estilos en este orden; ${nombre(z.clave)} necesita otro gancho o sale menos.`,
      fuente: reels.map((g) => `${nombre(g.clave)}: mediana ${num(g.vistas)} vistas en ${g.medidas} reels`).join(' · '), tono: 'oportunidad', para: 'Marketing',
      cruzar: { texto: 'Pedir un reel', href: '/marketing/animaciones' } })
  }
  const sinDatos = r.porEstilo.filter((g) => g.clave !== 'anterior' && g.medidas < 3).map((g) => nombre(g.clave))
  if (sinDatos.length) c.push({ titulo: `${sinDatos.length} estilos todavía sin datos suficientes`, texto: 'Un estilo se juzga con al menos 3 piezas de más de 48 h y 100 de alcance. Hasta entonces, no lo descartes ni lo priorices.',
    fuente: sinDatos.join(' · ').slice(0, 300), tono: 'dato', para: 'Marketing' })
  return c
}
