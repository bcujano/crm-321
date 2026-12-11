// =============================================
// Secuencias de seguimiento (C2, 2026-09-28)
// =============================================
// Viven en la tabla `follow_up_sequences` y se editan desde Seguimientos. `SECUENCIAS_BASE` son las
// tres de siempre y solo se usan si la tabla todavía no tiene filas (antes de aplicar el SQL 042), para
// que nada deje de funcionar. Una función, un lugar: la pantalla y el backend leen `secuencias()`.
import { getServiceClient } from './supabase'

export interface SequenceStep {
  day: number
  message: string
  /** Plantilla aprobada de Meta para cuando la ventana de 24 h está cerrada (vacío = la general de seguimiento). */
  plantilla?: string
  /** Imagen o video que acompaña al mensaje (dentro de las 24 h se envía tal cual; fuera de ellas requiere una plantilla con encabezado de imagen/video). */
  media_url?: string
  media_tipo?: 'imagen' | 'video'
}

export interface SequenceDefinition {
  id: string
  name: string
  triggerStage: string // The stage that triggers this sequence
  steps: SequenceStep[]
}

export const SECUENCIAS_BASE: SequenceDefinition[] = [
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

export type Secuencia = SequenceDefinition & { descripcion: string | null; color: string | null; activa: boolean; uuid: string | null }

/** Todas las secuencias (activas e inactivas). Solo servidor. */
/** `db`: el cliente de la empresa de la sesión (pantallas). Sin él se leen las de la plataforma (tareas y webhooks de 321). */
export async function secuencias(db: ReturnType<typeof getServiceClient> = getServiceClient()): Promise<Secuencia[]> {
  const { data, error } = await db.from('follow_up_sequences')
    .select('id,codigo,name,descripcion,color,trigger_stage,is_active,messages').not('codigo', 'is', null).order('name')
  if (error || !data?.length) {
    return SECUENCIAS_BASE.map((x) => ({ ...x, descripcion: null, color: null, activa: true, uuid: null }))
  }
  return data.map((x) => ({
    id: x.codigo, uuid: x.id, name: x.name, descripcion: x.descripcion, color: x.color,
    triggerStage: x.trigger_stage || '', activa: !!x.is_active,
    steps: (Array.isArray(x.messages) ? x.messages : []).map((m: any) => ({ day: Number(m.day) || 0, message: String(m.message || ''), ...(m.plantilla ? { plantilla: String(m.plantilla) } : {}), ...(m.media_url ? { media_url: String(m.media_url), media_tipo: m.media_tipo === 'video' ? 'video' : 'imagen' } : {}) })),
  }))
}

/** Secuencias propias de un tipo de lead (etapa «nuevo»): proyectos turísticos, aportantes de terreno y dueños que quieren vender. */
export const SECUENCIA_POR_FAMILIA: Record<string, string> = { turistico: 'nuevo_turistico', aporte_terreno: 'nuevo_aporte', venta_terreno: 'nuevo_venta' }
const CODIGOS_POR_FAMILIA = new Set(Object.values(SECUENCIA_POR_FAMILIA))

/** La secuencia activa que dispara una etapa del pipeline (la propia del tipo de lead si la hay), o null. */
export async function getSequenceForStage(stage: string, familia?: string | null): Promise<SequenceDefinition | null> {
  const todas = (await secuencias()).filter((s) => s.activa && s.triggerStage === stage)
  const propia = stage === 'nuevo' && familia ? todas.find((s) => s.id === SECUENCIA_POR_FAMILIA[familia]) : null
  return propia || todas.find((s) => !CODIGOS_POR_FAMILIA.has(s.id)) || null
}

/** ¿Esta etapa dispara alguna secuencia activa? */
export async function esEtapaDisparadora(stage: string) {
  return (await secuencias()).some((s) => s.activa && s.triggerStage === stage && !CODIGOS_POR_FAMILIA.has(s.id))
}
