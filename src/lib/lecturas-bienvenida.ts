// Lecturas del bloque «Bienvenida de AiUDA» de la ficha del cliente. Solo cuentas sobre lo que el sistema ya tiene (regla C).
import type { Lectura } from '@/lib/hoy-lectura'
import type { Bienvenida } from '@/lib/aiuda/bienvenida-reglas'

export function lecturasBienvenida(b: Bienvenida | null, o: { automatico: boolean; plantilla: string | null; ahora?: number }): Lectura[] {
  const out: Lectura[] = []
  if (!b) return out
  const ahora = o.ahora ?? Date.now()
  if (b.estado === 'pendiente' && !b.componentes.length) out.push({
    titulo: 'Sin componentes no sale',
    texto: 'Escribe los componentes del sistema de este cliente, uno por línea. Son los que verá en el mensaje.',
    fuente: 'Componentes del paquete aceptado en CREATOR.', tono: 'alerta', para: 'Quien cerró la venta',
  })
  if (b.estado === 'pendiente' && b.componentes.length && !b.aprobada && !o.automatico) out.push({
    titulo: 'Espera tu aprobación',
    texto: 'Revisa el texto y apruébalo. Si prefieres que todas salgan solas, enciende «Bienvenida de AiUDA» en el Panel de Control.',
    fuente: 'Interruptor del Panel de Control y aprobación de esta ficha.', tono: 'alerta', para: 'Byron',
    cruzar: { texto: 'Panel de Control', href: '/panel' },
  })
  if (b.estado === 'pendiente' && new Date(b.enviar_en).getTime() < ahora - 3600e3) out.push({
    titulo: 'Ya pasó su hora y no ha salido',
    texto: `Lo normal es que la plantilla ${o.plantilla || ''} no esté aprobada todavía en Meta, o que falte tu aprobación. Sale en cuanto se cumplan las dos.`,
    fuente: 'Hora programada de esta bienvenida.', tono: 'alerta', para: 'Byron',
  })
  if (b.estado === 'fallida') out.push({
    titulo: 'Meta no la entregó',
    texto: `Motivo: ${b.error || 'sin detalle'}. Corrige y pulsa «Reactivar»: sale en la siguiente vuelta (cada 5 minutos).`,
    fuente: 'Respuesta de Meta al enviar.', tono: 'alerta', para: 'Byron',
  })
  if (b.estado === 'enviada') out.push({
    titulo: 'Bienvenida entregada',
    texto: 'Si responde, lo atiende el agente de AiUDA. Es buen momento para agendar el arranque del proyecto.',
    fuente: 'Envío registrado en la Actividad del cliente.', tono: 'dato', para: 'Quien entrega el proyecto',
  })
  return out
}
