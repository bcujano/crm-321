// Diagnóstico de la persona: DOS preguntas (la versión larga de 8 preguntas tenía mucho abandono; Byron la acortó el 2026-10-06).
//   1) ¿Tienes empresa o negocio?  Sí / No
//   2) ¿Sabes usar IA para tu empresa?  Sí / No  → si Sí: «¿cómo y en qué?» (texto libre)
// Con eso el sistema calcula, sin IA, un nivel de uso de IA (0–100, el que filtra a los asistentes) y un encaje con el curso (0–100).
// Son las de la marca; un curso puede traer las suyas en `academy_cursos.wizard` (se calculan con las reglas anteriores).
import type { PreguntaWizard } from './tipos'

export const WIZARD_BASE: PreguntaWizard[] = [
  { id: 'tiene_negocio', texto: '¿Tienes empresa o negocio?', tipo: 'opcion', obligatoria: true, opciones: [
    { valor: 'si', etiqueta: 'Sí' },
    { valor: 'no', etiqueta: 'No' },
  ] },
  { id: 'usa_ia', texto: '¿Sabes usar la inteligencia artificial para tu empresa?', tipo: 'opcion', obligatoria: true, opciones: [
    { valor: 'si', etiqueta: 'Sí' },
    { valor: 'no', etiqueta: 'No' },
  ] },
  { id: 'como_ia', texto: '¿Cómo y en qué la usas?', tipo: 'texto_largo', obligatoria: true, si: { id: 'usa_ia', valor: 'si' }, ayuda: 'Ejemplo: uso ChatGPT para responder clientes y redactar publicaciones.' },
]

/** Las preguntas que de verdad se le hacen a esta persona: las condicionales solo aparecen si su respuesta lo pide. */
export const visibles = (preguntas: PreguntaWizard[], respuestas: Record<string, string>) =>
  preguntas.filter((p) => !p.si || respuestas[p.si.id] === p.si.valor)

/** Frases de dolor que se muestran en las landings («¿Te pasa esto?»). Antes salían de una pregunta del diagnóstico. */
export const DOLORES_BASE = [
  'Pierdo horas en tareas repetitivas',
  'Le pido cosas a la IA y los resultados no me sirven',
  'Atiendo tarde o mal a mis clientes',
  'Me cuesta crear contenido y publicidad constante',
]
