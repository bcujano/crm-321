// Lecturas del «Director de marketing» (regla B): cuentas sobre el informe semanal (lib/marketing/director.ts); ninguna la escribe un modelo.
// Sin datos suficientes, la lectura no sale.
import type { Lectura } from './hoy-lectura'
import type { DatosDirector } from './marketing/director'

const fx = (x: number | null) => (x == null ? '—' : `${x.toLocaleString('es-EC', { maximumFractionDigits: 2 })}×`)
const MIN = 4

export function lecturasDirector(d: DatosDirector | undefined): Lectura[] {
  const c: Lectura[] = []
  if (!d) return c
  if (d.ganadores.length) c.push({ titulo: `${d.ganadores.length} ${d.ganadores.length === 1 ? 'pieza reciente pasa' : 'piezas recientes pasan'} ${fx(d.reglas.ganador_desde)} lo normal: son tus mejores anuncios`,
    texto: 'Ya probaron que enganchan sin pagar. Pásalas a la pauta antes de crear anuncios nuevos desde cero, y repite su tema y su estilo.',
    fuente: `Alcance ÷ mediana de su tipo en la cuenta, piezas de los últimos 21 días con más de 48 h (Instagram).`, tono: 'oportunidad', para: 'Anuncios',
    cruzar: { texto: 'Ver Anuncios', href: '/marketing/anuncios' } })
  const horas = d.horas.filter((h) => h.n >= MIN && h.x != null)
  if (horas.length >= 2) {
    const mejor = horas[0], peor = horas[horas.length - 1]
    if (mejor.x! - peor.x! >= 0.5) c.push({ titulo: `${mejor.clave} rinde ${fx(mejor.x)} y ${peor.clave} ${fx(peor.x)}: la hora pesa`,
      texto: `Si la diferencia se mantiene otra semana, mueve el turno de ${peor.clave} más cerca de ${mejor.clave.split(' ')[0]}.`,
      fuente: `Mediana de ${mejor.n} y ${peor.n} piezas por hora de publicación (Instagram, ${d.desde} a ${d.hasta}).`, tono: 'dato', para: 'Marketing' })
  }
  const propia = d.fuentes.find((f) => f.clave === 'Propia')
  for (const f of d.fuentes.filter((x) => (x.clave === 'Guardado' || x.clave === 'Radar') && x.n >= MIN && x.x != null))
    if (propia?.x != null) c.push({ titulo: `Las ideas de ${f.clave === 'Radar' ? 'el Radar' : 'tus guardados'} rinden ${fx(f.x)} frente a ${fx(propia.x)} de las propias`,
      texto: f.x! >= propia.x! ? 'Dale más turnos a esa fuente: lo que ya pegó afuera vuelve a pegar con tu voz.' : 'Esa fuente todavía no supera a las ideas propias: revisa qué referentes estás usando.',
      fuente: `Mediana de ${f.n} piezas de esa fuente y ${propia.n} propias (Instagram).`, tono: f.x! >= propia.x! ? 'oportunidad' : 'dato', para: 'Marketing',
      cruzar: { texto: 'Ver el Radar', href: '/marketing/radar' } })
  const cu = d.cumplimiento
  if (cu.con_error) c.push({ titulo: `${cu.con_error} ${cu.con_error === 1 ? 'pieza no salió' : 'piezas no salieron'} esta semana por error`,
    texto: 'Cada pieza que falla es un turno perdido. Revisa el error y vuelve a programarla.', fuente: `Piezas de los últimos 7 días en estado de error (${cu.publicadas} de ${cu.encargadas} publicadas).`,
    tono: 'alerta', para: 'Marketing', cruzar: { texto: 'Ver Animaciones', href: '/marketing/animaciones' } })
  if (!d.historias.n) c.push({ titulo: 'Sin historias esta semana', texto: 'Las historias sostienen a quienes ya te siguen y llevan a WhatsApp. Publica al menos una al día enlazando tu mejor reel.',
    fuente: 'Historias publicadas en los últimos 7 días (Instagram).', tono: 'alerta', para: 'Marketing' })
  return c
}
