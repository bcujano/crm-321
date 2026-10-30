// Lecturas de la ficha de una pieza (regla B). Cada una es una cuenta sobre los datos de esa pieza: su historial, su etiqueta y las métricas
// que da Instagram (semaforo-viral.ts). Ninguna la escribe un modelo; si falta el dato, la lectura no sale.
import type { Lectura } from './hoy-lectura'
import type { Semaforo } from './semaforo-viral'

interface EventoFicha { tipo: string; detalle?: { indicaciones?: string | null } | null; created_at: string }
interface PiezaFicha { estado: string; tipo: string; parametros?: { etiquetas?: string[] } | null }

const HORA = 3600e3

export function lecturasFicha(pz: PiezaFicha, eventos: EventoFicha[] | null, ig: Semaforo | { error: string } | null, ahora = Date.now()): Lectura[] {
  const c: Lectura[] = []
  const etiquetas = pz.parametros?.etiquetas || []
  const sem = ig && !('error' in ig) ? ig : null
  const publicada = eventos?.find((e) => e.tipo === 'publicada')
  const horas = sem?.metricas.fecha ? (ahora - new Date(sem.metricas.fecha).getTime()) / HORA : publicada ? (ahora - new Date(publicada.created_at).getTime()) / HORA : null

  // «Ads»: a las 72 h se decide si pasa a pauta, contra la mediana de la propia cuenta
  if (etiquetas.includes('ads') && sem && horas != null && horas >= 72) {
    if (sem.color === 'verde') c.push({ titulo: 'Esta pieza ganó: pásala a anuncio', texto: 'Rindió mejor que tus publicaciones anteriores. Úsala tal cual como anuncio, con la misma publicación, para no perder sus guardados y comentarios.',
      fuente: `${sem.motivo} · ${Math.round(horas)} h publicada, comparada con ${sem.comparado_con} publicaciones de la cuenta (Instagram).`, tono: 'oportunidad', para: 'Marketing', cruzar: { texto: 'Ir a Publicidad', href: '/marketing/publicidad' } })
    else if (sem.color === 'rojo') c.push({ titulo: 'Esta pieza no ganó: no la pautes', texto: 'Quedó por debajo de tus publicaciones anteriores. Reescribe el concepto (otro gancho, otra historia) en vez de pagar por esta.',
      fuente: `${sem.motivo} · ${Math.round(horas)} h publicada (Instagram).`, tono: 'alerta', para: 'Marketing' })
  } else if (etiquetas.includes('ads') && (publicada || sem) && horas != null && horas < 72) {
    c.push({ titulo: `Faltan ${Math.ceil(72 - horas)} h para decidir si va a pauta`, texto: 'Las primeras horas engañan. A las 72 h se compara con la mediana de tu cuenta y se decide.',
      fuente: `Publicada hace ${Math.round(horas)} h; la regla de los «ads» es esperar 72 h.`, tono: 'dato', para: 'Marketing' })
  }
  // Publicada sin etiqueta: no entra en las comparaciones de ads contra orgánico
  if (pz.estado === 'publicado' && !etiquetas.length) c.push({ titulo: 'Ponle etiqueta para poder compararla', texto: 'Sin «Ads» u «Orgánico» esta pieza no entra cuando se compara lo que se prueba para pauta contra el contenido de la cuenta.',
    fuente: 'La pieza está publicada y no tiene etiqueta.', tono: 'dato', para: 'Marketing' })
  // Muchos «Rehacer»: el pedido no era claro o el estilo no calza con el tema
  const rehechos = (eventos || []).filter((e) => e.tipo === 'rehacer')
  if (rehechos.length >= 2) c.push({ titulo: `Se rehízo ${rehechos.length} veces`, texto: 'Cuando una pieza necesita varias vueltas, el pedido inicial o el estilo no calzaban con el tema. Para la próxima de este tipo, pon esas correcciones en el pedido desde el principio.',
    fuente: rehechos.map((e) => e.detalle?.indicaciones).filter(Boolean).map((t) => `«${String(t).slice(0, 60)}»`).join(' · ').slice(0, 300) || `${rehechos.length} pedidos de rehacer en el historial.`, tono: 'alerta', para: 'Marketing' })
  return c
}
