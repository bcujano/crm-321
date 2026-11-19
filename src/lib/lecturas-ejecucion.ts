// Lecturas del tablero de ejecución (Panel de Control → Ejecución). Regla R1 y C: cuentas sobre el tablero y la foto de hace 7 días;
// si falta el dato, la lectura no aparece. Ninguna la escribe un modelo de lenguaje.
import type { Lectura } from './hoy-lectura'
import type { Tablero } from './copiloto'

export function lecturasEjecucion(t: Tablero, previa: { fecha: string; datos: Partial<Tablero> } | null): Lectura[] {
  const out: Lectura[] = []
  const { nuevos_7d: n, nuevos_7d_anterior: a } = t.leads
  if (a >= 5 && n <= a / 2) out.push({
    titulo: 'Entran la mitad de leads que la semana pasada o menos',
    texto: 'Mira si se apagó un anuncio o si bajó la publicación de alguna marca: casi siempre la caída viene de ahí.',
    fuente: 'Leads nuevos de los últimos 7 días frente a los 7 anteriores.', tono: 'alerta', para: 'Dirección',
    cruzar: { texto: 'Anuncios', href: '/ads-manager' },
  })
  if (!t.atribucion.trazados_suficientes && t.atribucion.nuevos_30d >= 10) out.push({
    titulo: 'Todavía no se sabe qué contenido trae clientes',
    texto: 'Menos de 10 leads del mes dicen de qué publicación vinieron. Cada pieza debe cerrar con su palabra clave para poder medirla.',
    fuente: 'Leads de 30 días con código de pieza.', tono: 'alerta', para: 'Marketing',
    cruzar: { texto: 'Resultados de marketing', href: '/marketing/resultados' },
  })
  const p = previa?.datos?.leads
  if (p && typeof p.vencidos === 'number' && t.leads.vencidos > p.vencidos + 5) out.push({
    titulo: 'Los seguimientos vencidos crecen',
    texto: `Hace una semana eran ${p.vencidos}. Si siguen subiendo, el seguimiento no da abasto: revisa si hay leads que conviene pausar o cerrar.`,
    fuente: `Foto del ${previa!.fecha} frente a hoy.`, tono: 'alerta', para: 'Seguimiento', cruzar: { texto: 'Seguimientos', href: '/follow-ups' },
  })
  if (t.dinero.cobrado_30d > 0) out.push({
    titulo: 'Entró dinero este mes',
    texto: 'Cruza cada cobro con la pieza o el anuncio que trajo a ese cliente: es lo que hay que repetir.',
    fuente: 'Cobros pagados de los últimos 30 días.', tono: 'oportunidad', para: 'Dirección', cruzar: { texto: 'Leads', href: '/leads' },
  })
  return out
}
