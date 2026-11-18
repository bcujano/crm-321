// Lecturas de «Métricas de cada pieza» (regla B). Cuentas sobre las métricas guardadas de Instagram (SQL 108); ninguna la escribe un modelo.
// Sin datos suficientes, la lectura no sale.
import type { Lectura } from './hoy-lectura'

export interface PiezaMedida { media_id: string; tipo: string; publicado_at: string | null; enlace: string | null; texto: string | null; alcance: number | null; vistas: number | null
  guardados: number | null; compartidos: number | null; seg_promedio: number | null; salto_pct: number | null; respuestas: number | null; salidas: number | null
  toques_adelante: number | null; datos: { aviso?: string } | null; medido_at: string }

export const mediana = (xs: (number | null)[]) => { const s = xs.filter((x): x is number => x != null).sort((a, b) => a - b); if (!s.length) return null; const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2) }
const n = (x: number) => x.toLocaleString('es-EC', { maximumFractionDigits: 1 })
/** Una pieza se mide de forma justa a partir de las 48 h (antes, el número todavía crece). */
export const madura = (p: PiezaMedida) => !!p.publicado_at && Date.now() - Date.parse(p.publicado_at) > 48 * 3600e3

export function lecturasMetricasPiezas(piezas: PiezaMedida[], tipo: string): Lectura[] {
  const c: Lectura[] = []
  const ps = piezas.filter((p) => p.tipo === tipo)
  if (tipo === 'historia') {
    const sin = ps.filter((p) => p.alcance == null && p.datos?.aviso)
    if (sin.length) c.push({ titulo: `${sin.length} ${sin.length === 1 ? 'historia sin cifras' : 'historias sin cifras'}: la vieron menos de 5 personas`,
      texto: 'Instagram no entrega números de una historia con tan poco público. Publica historias en las horas en que tu cuenta tiene más gente o enlázalas desde un reel que esté funcionando.',
      fuente: `${sin.length} de ${ps.length} historias de este período (Instagram).`, tono: 'alerta', para: 'Marketing' })
    const con = ps.filter((p) => p.alcance && p.salidas != null)
    if (con.length >= 3) {
      const salida = Math.round((100 * con.reduce((a, p) => a + (p.salidas || 0), 0)) / con.reduce((a, p) => a + (p.alcance || 0), 0))
      c.push({ titulo: `De cada 100 personas que ven tus historias, ${salida} se salen`, texto: 'Si sube, la primera imagen o el ritmo de las historias no engancha: abre con lo más fuerte y no repitas la misma pantalla.',
        fuente: `Salidas ÷ alcance de ${con.length} historias con cifras (Instagram).`, tono: salida > 15 ? 'alerta' : 'dato', para: 'Marketing' })
    }
    return c
  }
  const medidas = ps.filter((p) => madura(p) && p.alcance != null)
  if (medidas.length < 5) return c
  const med = mediana(medidas.map((p) => p.alcance))!
  const sobre = medidas.filter((p) => (p.alcance || 0) >= 2 * med)
  if (sobre.length) c.push({ titulo: `${sobre.length} de ${medidas.length} pasan el doble de lo normal: repite lo que hicieron`,
    texto: 'Mira su tema, su gancho y su estilo. Son los candidatos a volverse anuncio y la mejor guía para las próximas piezas.',
    fuente: `Alcance ≥ ${n(2 * med)} (2 × la mediana de ${n(med)}) en piezas con más de 48 h (Instagram).`, tono: 'oportunidad', para: 'Marketing',
    cruzar: { texto: 'Ver la Publicidad', href: '/marketing/publicidad' } })
  const bajo = medidas.filter((p) => (p.alcance || 0) < med / 2)
  if (bajo.length >= 3) c.push({ titulo: `${bajo.length} quedaron por debajo de la mitad de lo normal`,
    texto: 'Revisa qué tienen en común (estilo, hora, gancho). Si se repite un estilo, es candidato a optimizar en su prueba.',
    fuente: `Alcance < ${n(med / 2)} en piezas con más de 48 h (Instagram).`, tono: 'alerta', para: 'Marketing', cruzar: { texto: 'Ver Animaciones', href: '/marketing/animaciones' } })
  if (tipo === 'reel') {
    const conSeg = medidas.filter((p) => p.seg_promedio != null)
    const segMed = mediana(conSeg.map((p) => p.seg_promedio))
    const guardMil = medidas.reduce((a, p) => a + (p.guardados || 0), 0) / Math.max(1, medidas.reduce((a, p) => a + (p.alcance || 0), 0)) * 1000
    if (segMed != null) c.push({ titulo: `Tus reels se miran ${n(segMed)} s en promedio y se guardan ${n(guardMil)} veces por cada 1000 personas`,
      texto: 'Los segundos vistos dicen si el gancho y el ritmo retienen; los guardados, si el contenido vale. Si uno baja, el problema está ahí.',
      fuente: `Mediana de segundos vistos de ${conSeg.length} reels y guardados ÷ alcance de ${medidas.length} reels (Instagram).`, tono: 'dato', para: 'Marketing' })
  }
  return c
}
