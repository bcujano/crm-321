// Lecturas del tablero de indicadores por cuenta y día (regla B; lectura de los lunes). Cuentas sobre lib/marketing/indicadores.ts; ninguna la escribe un modelo.
import type { Lectura } from './hoy-lectura'
import { SIN_LINEA, SIN_OFERTA, type Indicadores, type Tablero } from './marketing/indicadores'

const num = (n: number) => n.toLocaleString('es-EC', { maximumFractionDigits: 1 })
const cambio = (a: number | null, b: number | null) => (a != null && b != null && b > 0 ? (a - b) / b : null)
const pct = (x: number) => `${x > 0 ? '+' : ''}${Math.round(x * 100)} %`

const CLAVES: { k: keyof Indicadores; t: string; base: number; masEsMejor: boolean }[] = [
  { k: 'noSeguidores', t: 'el alcance a gente que no te sigue', base: 500, masEsMejor: true },
  { k: 'alcance', t: 'el alcance total', base: 500, masEsMejor: true },
  { k: 'saltoPct', t: 'el salto de los primeros 3 s', base: 1, masEsMejor: false },
  { k: 'tiempoSeg', t: 'el tiempo promedio de visualización', base: 1, masEsMejor: true },
  { k: 'enviosPor1000', t: 'los envíos por 1.000 de alcance', base: 0.1, masEsMejor: true },
  { k: 'visitasPerfil', t: 'las visitas al perfil', base: 20, masEsMejor: true },
  { k: 'conversaciones', t: 'las conversaciones iniciadas', base: 5, masEsMejor: true },
]

export function lecturasIndicadores(t: Tablero): Lectura[] {
  const c: Lectura[] = []
  for (const cu of t.cuentas) {
    if (!cu.semana.piezas && cu.semana.alcance == null) continue
    // Lo que más cambió frente a la semana anterior en esta cuenta, solo con base suficiente (si no, un % sería azar)
    const cambios = CLAVES.map((x) => ({ x, d: cambio(cu.semana[x.k] as number | null, cu.anterior[x.k] as number | null), b: cu.anterior[x.k] as number | null }))
      .filter((y) => y.d != null && (y.b as number) >= y.x.base && Math.abs(y.d!) >= 0.25)
      .sort((a, b) => Math.abs(b.d!) - Math.abs(a.d!)).slice(0, 2)
    for (const { x, d } of cambios) {
      const mejora = x.masEsMejor ? d! > 0 : d! < 0
      c.push({
        titulo: `${cu.cuenta}: ${x.t} ${d! > 0 ? 'subió' : 'bajó'} ${pct(Math.abs(d!))} frente a la semana anterior`,
        texto: mejora ? 'Lo de esta semana funcionó mejor: mira qué piezas lo movieron (tabla de resultados por intención) y repite su arranque y su cierre.' : 'Empeoró: revisa qué cambió en lo publicado (formato, arranque, horario) antes de producir más igual.',
        fuente: `Esta semana ${num(cu.semana[x.k] as number)} contra ${num(cu.anterior[x.k] as number)} la anterior (últimos 7 días de Quito; cifras de Instagram y del CRM)`,
        tono: mejora ? 'oportunidad' : 'alerta', para: 'Marketing',
      })
    }
    // Cuenta que alcanza gente pero no la lleva a escribir: el cuello está después del alcance
    if ((cu.semana.noSeguidores ?? 0) >= 1000 && cu.semana.conversaciones === 0) c.push({
      titulo: `${cu.cuenta}: llegó a ${num(cu.semana.noSeguidores!)} personas nuevas y ninguna escribió desde una pieza`,
      texto: 'El alcance no es el problema: falta el paso de la acción. Que cada pieza pida una sola cosa (palabra clave, guardar, enviar) y que su enlace lleve el código.',
      fuente: `Alcance a no seguidores de la semana: ${num(cu.semana.noSeguidores!)}; conversaciones iniciadas desde una pieza: 0`, tono: 'alerta', para: 'Marketing',
      cruzar: { texto: 'Ver el embudo de conversaciones', href: '/panel' },
    })
  }
  // Qué línea de negocio da conversaciones (la que da gana espacio; la que publica y no da, cambia de regalo o de cierre)
  const ls = (t.lineas || []).filter((f) => f.linea !== SIN_LINEA)
  const total = ls.reduce((x, f) => x + f.semana.conversaciones, 0)
  if (ls.length && total >= 5) {
    const orden = [...ls].sort((a, b) => b.semana.conversaciones - a.semana.conversaciones), m = orden[0]
    c.push({
      titulo: `La línea que más conversaciones da esta semana: ${m.linea} (${m.cuenta}), ${m.semana.conversaciones} de ${total}`,
      texto: 'Dale más espacio en la cartera de esa cuenta, sin pasar del 40 % del día, y revisa que sus ventas y citas lleguen: una línea que conversa pero no cierra necesita otro regalo.',
      fuente: orden.slice(0, 4).map((f) => `${f.linea} (${f.cuenta}): ${f.semana.conversaciones}`).join(' · ') + `; piezas con línea de la semana: ${ls.reduce((x, f) => x + f.semana.piezas, 0)}`,
      tono: 'oportunidad', para: 'Marketing y dirección',
    })
  } else if (ls.length) c.push({
    titulo: 'Aún no hay base para decir qué línea de negocio da conversaciones',
    texto: 'Hace falta que las piezas traigan su línea y que entre al menos 5 conversaciones en la semana entre todas las líneas; con menos, el orden sería azar.',
    fuente: `Conversaciones de la semana en piezas con línea: ${total}`, tono: 'dato', para: 'Marketing',
  })
  // Qué oferta (palabra) da conversaciones
  const os = (t.ofertas || []).filter((f) => f.oferta !== SIN_OFERTA)
  const totalO = os.reduce((x, f) => x + f.semana.conversaciones, 0)
  if (os.length && totalO >= 5) {
    const orden = [...os].sort((a, b) => b.semana.conversaciones - a.semana.conversaciones), m = orden[0]
    c.push({
      titulo: `La oferta que más conversaciones da esta semana: ${m.oferta} (${m.cuenta}), ${m.semana.conversaciones} de ${totalO}`,
      texto: 'Una palabra = un regalo: si esta oferta conversa, dale más piezas de esa línea; si además cierra citas y ventas, es la que hay que repetir.',
      fuente: orden.slice(0, 4).map((f) => `${f.oferta} (${f.cuenta}): ${f.semana.conversaciones} conversaciones, ${f.semana.comentarios} comentarios con palabra`).join(' · '),
      tono: 'oportunidad', para: 'Marketing y dirección',
    })
  }
  const ofMudas = os.filter((f) => f.semana.piezas >= 3 && f.semana.conversaciones === 0)
  if (ofMudas.length) c.push({
    titulo: `${ofMudas.length === 1 ? 'Una oferta tuvo' : ofMudas.length + ' ofertas tuvieron'} 3 o más piezas esta semana y ninguna conversación`,
    texto: 'Revisa su regalo, su mensaje privado y su cierre antes de seguir publicándola: la palabra no está moviendo a nadie.',
    fuente: ofMudas.map((f) => `${f.oferta} (${f.cuenta}): ${f.semana.piezas} piezas`).join(' · '), tono: 'alerta', para: 'Marketing',
  })
  const mudas = ls.filter((f) => f.semana.piezas >= 3 && f.semana.conversaciones === 0)
  if (mudas.length) c.push({
    titulo: `${mudas.length === 1 ? 'Una línea publicó' : mudas.length + ' líneas publicaron'} 3 o más piezas esta semana y no trajo ninguna conversación`,
    texto: 'Cambia el regalo, la palabra o el cierre de esa línea antes de producir más de lo mismo.',
    fuente: mudas.map((f) => `${f.linea} (${f.cuenta}): ${f.semana.piezas} piezas`).join(' · '), tono: 'alerta', para: 'Marketing',
  })
  if (t.sinDato.length) c.push({
    titulo: `Hay ${t.sinDato.length === 1 ? 'un indicador' : t.sinDato.length + ' indicadores'} sin dato`,
    texto: 'No se rellenan ni se estiman: donde dice «sin dato», Instagram no lo entrega por la API o falta activar algo en el CRM.',
    fuente: t.sinDato.join(' · '), tono: 'dato', para: 'Dirección',
  })
  return c
}
