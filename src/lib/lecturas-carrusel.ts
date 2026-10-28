// Lecturas de la Fábrica de carruseles (regla B). Cada una es una cuenta sobre las métricas que da Instagram de los carruseles publicados
// (semaforo-viral.ts) y la forma que declaró el agente al hacerlos; ninguna la escribe un modelo. Sin datos suficientes, la lectura no sale.
import type { Lectura } from './hoy-lectura'
import type { Semaforo } from './semaforo-viral'

export interface CarruselMedido { id: string; tema: string; forma?: string | null; semaforo?: Semaforo | { error: string } }

const NOMBRE_FORMA: Record<string, string> = {
  historia: 'historia lámina a lámina', antes_despues: 'antes y después', caso: 'caso', mito: 'mito desmontado', comparacion: 'comparación',
  demostracion: 'demostración', dato: 'dato que sorprende', conversacion: 'conversación', pov: 'POV', tutorial: 'tutorial', lista: 'lista', otra: 'otra forma',
}
const mediana = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const num = (x: number) => x.toLocaleString('es-EC', { maximumFractionDigits: 1 })
const guardadosPor100 = (s: Semaforo) => (s.metricas.guardados != null && s.metricas.alcance ? (s.metricas.guardados / s.metricas.alcance) * 100 : null)

export function lecturasCarrusel(piezas: CarruselMedido[], publicados: number): Lectura[] {
  const c: Lectura[] = []
  const medidos = piezas.filter((p): p is CarruselMedido & { semaforo: Semaforo } => !!p.semaforo && !('error' in p.semaforo) && p.semaforo.color !== 'gris')
  if (publicados > 0 && !medidos.length) {
    c.push({ titulo: 'Todavía no hay carruseles con datos para juzgar', texto: 'Se juzgan a las 48 horas de publicados y con al menos 100 de alcance, contra tus carruseles anteriores. Mientras tanto, no compares a ojo.',
      fuente: `${publicados} carrusel(es) publicados desde aquí; ninguno cumple aún las 48 h y los 100 de alcance, o la cuenta tiene menos de 3 carruseles anteriores.`, tono: 'dato', para: 'Marketing' })
    return c
  }
  const conGuardados = medidos.map((p) => ({ p, g: guardadosPor100(p.semaforo) })).filter((x): x is { p: typeof medidos[number]; g: number } => x.g != null)
  if (conGuardados.length) {
    const mejor = conGuardados.reduce((a, b) => (b.g > a.g ? b : a))
    c.push({ titulo: `El que más se guardó: «${mejor.p.tema.slice(0, 60)}»`, texto: `Repite su forma${mejor.p.forma ? ` (${NOMBRE_FORMA[mejor.p.forma] || mejor.p.forma})` : ''} y su tipo de portada con otro tema; el guardado es lo que más empuja un carrusel.`,
      fuente: `${num(mejor.g)} guardados por cada 100 personas alcanzadas (Instagram), el más alto de ${conGuardados.length} carruseles medidos.`, tono: 'oportunidad', para: 'Marketing',
      cruzar: { texto: 'Hacer un reel del mismo tema (lo que se guarda en carrusel suele funcionar en reel)', href: '/marketing/animaciones' } })
  }
  // ¿Qué forma rinde más? Solo con al menos 2 carruseles medidos en cada una de dos formas distintas
  const porForma = new Map<string, number[]>()
  for (const x of conGuardados) if (x.p.forma) porForma.set(x.p.forma, [...(porForma.get(x.p.forma) || []), x.g])
  const formas = [...porForma.entries()].filter(([, v]) => v.length >= 2).map(([f, v]) => ({ f, m: mediana(v), n: v.length })).sort((a, b) => b.m - a.m)
  if (formas.length >= 2) c.push({ titulo: `Lo que más se guarda: ${NOMBRE_FORMA[formas[0].f] || formas[0].f}`, texto: `Pide la próxima en esa forma; ${NOMBRE_FORMA[formas[formas.length - 1].f] || formas[formas.length - 1].f} es la que menos se guarda.`,
    fuente: formas.map((x) => `${NOMBRE_FORMA[x.f] || x.f}: mediana ${num(x.m)} guardados por 100 de alcance (${x.n})`).join(' · '), tono: 'dato', para: 'Marketing' })
  const rojos = medidos.filter((p) => p.semaforo.color === 'rojo')
  if (rojos.length) c.push({ titulo: `${rojos.length === 1 ? 'Un carrusel rinde' : `${rojos.length} carruseles rinden`} por debajo de tus anteriores`, texto: 'Lo primero que se cambia es la portada: si no se entiende sola en la cuadrícula, nadie desliza. Rehaz una versión con otra portada y compara.',
    fuente: rojos.map((p) => `«${p.tema.slice(0, 40)}»: ${p.semaforo.motivo}`).join(' · ').slice(0, 300), tono: 'alerta', para: 'Marketing' })
  return c
}
