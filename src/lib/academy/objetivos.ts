// Objetivo de NEGOCIO de cada curso (distinto del objetivo académico): qué busca AiUDA o el speaker con dictarlo.
// Cambia lo que el agente ofrece, qué mensaje se manda después del curso y cómo se lee la economía del curso.
import type { Curso } from './tipos'

export type ObjetivoNegocio = 'consultorias' | 'fondos' | 'ventas' | 'marca' | 'comunidad' | 'utilidad' | 'otro'

export interface DefObjetivo {
  id: ObjetivoNegocio
  nombre: string
  descripcion: string
  /** Frase que se manda después del curso si no se escribe una propia. */
  siguiente_paso: string
  /** Instrucción para el agente de WhatsApp sobre qué ofrecer. */
  agente: string
  /** Unidad de la meta (para mostrarla). */
  meta_unidad: string
  /** Pregunta que define la «conversión» de este objetivo en la economía. */
  conversion_texto: string
  /** Valor en USD de lograr una unidad de la meta (se pide al administrador). */
  ticket_texto: string
}

export const OBJETIVOS: DefObjetivo[] = [
  { id: 'consultorias', nombre: 'Captar consultorías', descripcion: 'El curso es la puerta de entrada: de los asistentes salen clientes de consultoría o de sistemas a la medida.',
    siguiente_paso: 'Si quieres aplicar lo aprendido a tu negocio, podemos agendar una consultoría ajustada a tu caso.',
    agente: 'Después del curso, quien asiste puede contratar una consultoría ajustada a su negocio; si pregunta por eso, ofrece una llamada y avisa que una persona del equipo lo contacta.',
    meta_unidad: 'consultorías', conversion_texto: '% de asistentes que contratan una consultoría', ticket_texto: 'Valor promedio de una consultoría (USD)' },
  { id: 'fondos', nombre: 'Levantar fondos', descripcion: 'El curso o capacitación busca recaudar dinero: aportes, donaciones, auspicios o patrocinios para una causa o proyecto.',
    siguiente_paso: 'Si quieres sumarte con un aporte o auspicio, te cuento cómo participar.',
    agente: 'El propósito del evento es recaudar fondos: puedes explicar cómo aportar o auspiciar usando solo lo que diga el contexto; si piden montos o formas de aporte que no estén, pasa a una persona.',
    meta_unidad: 'USD recaudados', conversion_texto: '% de asistentes que hacen un aporte', ticket_texto: 'Aporte promedio (USD)' },
  { id: 'ventas', nombre: 'Vender un producto o servicio', descripcion: 'El curso presenta o abre la venta de otro producto, programa o servicio.',
    siguiente_paso: 'Si te interesó, te cuento sobre nuestro siguiente programa.',
    agente: 'Después del curso puedes presentar el siguiente producto o programa que indique el contexto, sin inventar precios ni condiciones.',
    meta_unidad: 'ventas', conversion_texto: '% de asistentes que compran', ticket_texto: 'Valor promedio de la venta (USD)' },
  { id: 'marca', nombre: 'Posicionar la marca', descripcion: 'Autoridad y presencia: lo importante es llenar la sala, generar contenido y que hablen de la marca.',
    siguiente_paso: 'Gracias por ser parte. Te avisaremos de las próximas actividades.',
    agente: 'No presiones con ventas adicionales: el objetivo es una buena experiencia y que la persona recomiende la marca.',
    meta_unidad: 'asistentes', conversion_texto: '% de asistentes que se convierten en cliente o contacto valioso', ticket_texto: 'Valor estimado de cada uno (USD)' },
  { id: 'comunidad', nombre: 'Hacer crecer la comunidad', descripcion: 'Captar contactos y formar una base de gente interesada para futuras ofertas.',
    siguiente_paso: 'Te invitamos a quedarte en contacto para seguir aprendiendo.',
    agente: 'El objetivo es sumar a la persona a la comunidad y mantener el contacto; no ofrezcas nada que no esté en el contexto.',
    meta_unidad: 'contactos', conversion_texto: '% de asistentes que compran algo después', ticket_texto: 'Valor promedio de esa compra (USD)' },
  { id: 'utilidad', nombre: 'Ganar con el curso', descripcion: 'El curso es el negocio: lo que importa es la ganancia de las entradas.',
    siguiente_paso: 'Pronto abriremos nuevas fechas; te avisamos primero.',
    agente: 'El objetivo es vender el cupo del curso y dar buena logística; no ofrezcas otros servicios.',
    meta_unidad: 'USD de ganancia', conversion_texto: '% de asistentes que vuelven a comprar', ticket_texto: 'Valor de una próxima compra (USD)' },
  { id: 'otro', nombre: 'Otro objetivo', descripcion: 'Defínelo tú con tus propias palabras.',
    siguiente_paso: '', agente: 'Sigue las indicaciones del siguiente paso del contexto, si las hay.',
    meta_unidad: 'unidades', conversion_texto: '% de asistentes que cumplen el objetivo', ticket_texto: 'Valor de cada uno (USD)' },
]

export const objetivoDe = (id?: string | null): DefObjetivo => OBJETIVOS.find((o) => o.id === id) || OBJETIVOS[0]

export interface MetaNegocio {
  siguiente_paso?: string
  meta_valor?: number
  conversion_pct?: number
  ticket_usd?: number
  nota?: string
}

/** Frase para después del curso: la del curso si la escribieron, o la del objetivo. */
export function siguientePaso(c: Pick<Curso, 'objetivo_negocio' | 'meta_negocio'>): string {
  const meta = (c.meta_negocio || {}) as MetaNegocio
  return (meta.siguiente_paso || '').trim() || objetivoDe(c.objetivo_negocio).siguiente_paso
}
