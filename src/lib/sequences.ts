// =============================================
// Sequence definitions (shared between frontend and backend)
// =============================================

export interface SequenceStep {
  day: number
  message: string
}

export interface SequenceDefinition {
  id: string
  name: string
  triggerStage: string // The stage that triggers this sequence
  steps: SequenceStep[]
}

export const SEQUENCES: SequenceDefinition[] = [
  {
    id: 'post_contacto',
    name: 'Post Primer Contacto',
    triggerStage: 'contactado',
    steps: [
      { day: 1, message: 'Proyecto similar + foto/render relevante' },
      { day: 3, message: 'Contenido educativo: "5 errores al construir"' },
      { day: 7, message: 'Check-in sin compromiso + resolver dudas' },
      { day: 14, message: 'Caso de éxito / testimonio' },
      { day: 30, message: 'Último check-in + oferta de valor' },
    ],
  },
  {
    id: 'post_cotizacion',
    name: 'Post Cotización',
    triggerStage: 'cotizado',
    steps: [
      { day: 1, message: '¿Pudiste revisar la propuesta?' },
      { day: 3, message: 'Video/audio de Byron explicando punto clave' },
      { day: 5, message: 'Comparativa de valor vs competencia' },
      { day: 10, message: 'Invitación a videollamada de 20min' },
      { day: 15, message: 'Testimonio o foto de obra similar terminada' },
    ],
  },
  {
    id: 'post_videollamada',
    name: 'Post Videollamada',
    triggerStage: 'videollamada',
    steps: [
      { day: 0, message: 'Resumen escrito de la videollamada + próximos pasos. No mencionar cuándo fue la videollamada, ni día ni hora.' },
      { day: 2, message: 'Idea de valor personalizada para su proyecto' },
      { day: 5, message: 'Contenido que ataque objeción específica' },
      { day: 8, message: 'Fotos de avance de obra actual' },
      { day: 12, message: '¿Has avanzado con la decisión?' },
      { day: 18, message: 'Caso similar: cliente con misma duda' },
      { day: 25, message: 'Contacto directo Byron (llamada/audio)' },
      { day: 35, message: 'Seguimos disponibles, proyecto guardado' },
      { day: 50, message: 'Reactivación con novedad' },
    ],
  },
]

// Map stage → sequence
export function getSequenceForStage(stage: string): SequenceDefinition | null {
  return SEQUENCES.find((s) => s.triggerStage === stage) || null
}

// Stages that trigger auto-sequence activation
export const SEQUENCE_TRIGGER_STAGES = SEQUENCES.map((s) => s.triggerStage)
