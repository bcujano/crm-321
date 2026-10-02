// Preguntas del wizard de diagnóstico (basado en el embudo de Alquimia Digital, ajustado a talleres de IA).
// Son las de la marca; un curso puede traer las suyas en `academy_cursos.wizard`.
import type { PreguntaWizard } from './tipos'

export const WIZARD_BASE: PreguntaWizard[] = [
  { id: 'perfil', texto: '¿Cuál de estas opciones te describe mejor?', tipo: 'opcion', obligatoria: true, opciones: [
    { valor: 'empresa', etiqueta: 'Tengo una empresa o negocio', puntos: 3 },
    { valor: 'emprendedor', etiqueta: 'Estoy emprendiendo o arrancando', puntos: 2 },
    { valor: 'profesional', etiqueta: 'Soy profesional o creador independiente', puntos: 2 },
    { valor: 'empleado', etiqueta: 'Trabajo en una empresa y quiero mejorar', puntos: 1 },
  ] },
  { id: 'giro', texto: '¿A qué se dedica tu negocio o a qué te dedicas?', tipo: 'texto', obligatoria: true, ayuda: 'Ejemplo: clínica dental, tienda de ropa, estudio contable…' },
  { id: 'equipo', texto: '¿Cuántas personas trabajan contigo?', tipo: 'opcion', obligatoria: true, opciones: [
    { valor: 'solo', etiqueta: 'Solo yo', puntos: 0 },
    { valor: '2-5', etiqueta: '2 a 5 personas', puntos: 1 },
    { valor: '6-20', etiqueta: '6 a 20 personas', puntos: 2 },
    { valor: '20+', etiqueta: 'Más de 20', puntos: 3 },
  ] },
  { id: 'nivel_ia', texto: '¿Cómo usas la inteligencia artificial hoy?', tipo: 'opcion', obligatoria: true, opciones: [
    { valor: 'nunca', etiqueta: 'Todavía no la uso', puntos: 0 },
    { valor: 'ocasional', etiqueta: 'La uso de vez en cuando (ChatGPT, etc.)', puntos: 1 },
    { valor: 'diario', etiqueta: 'La uso todos los días pero sin método', puntos: 2 },
    { valor: 'automatiza', etiqueta: 'Ya automatizo tareas con ella', puntos: 3 },
  ] },
  { id: 'dolor', texto: '¿Cuál de estas frases te describe mejor?', tipo: 'opcion', obligatoria: true, opciones: [
    { valor: 'tiempo', etiqueta: 'Pierdo horas en tareas repetitivas' },
    { valor: 'prompts', etiqueta: 'Le pido cosas a la IA y los resultados no me sirven' },
    { valor: 'clientes', etiqueta: 'Atiendo tarde o mal a mis clientes' },
    { valor: 'contenido', etiqueta: 'Me cuesta crear contenido y publicidad constante' },
    { valor: 'inicio', etiqueta: 'No sé por dónde empezar con la IA' },
  ] },
  { id: 'facturacion', texto: '¿Cuánto factura tu negocio en un mes normal?', tipo: 'opcion', obligatoria: false, opciones: [
    { valor: 'ninguna', etiqueta: 'Todavía no factura', puntos: 0 },
    { valor: 'hasta_2k', etiqueta: 'Hasta $2.000', puntos: 1 },
    { valor: '2k_10k', etiqueta: '$2.000 a $10.000', puntos: 2 },
    { valor: '10k_mas', etiqueta: 'Más de $10.000', puntos: 3 },
  ] },
  { id: 'cierre_venta', texto: '¿Cómo se cierra una venta hoy en tu negocio?', tipo: 'texto', obligatoria: false, ayuda: 'Ejemplo: por WhatsApp, en el local, por cotización…' },
  { id: 'intentos', texto: '¿Qué has intentado antes para ordenar tu negocio con tecnología o IA?', tipo: 'texto_largo', obligatoria: false },
  { id: 'descripcion', texto: 'Cuéntanos en pocas palabras tu negocio y qué quieres lograr.', tipo: 'texto_largo', obligatoria: false },
]
