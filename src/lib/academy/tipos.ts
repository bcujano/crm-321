// Tipos y constantes de Academy (AiUDA Academy). Todo lo de esta línea de negocio vive en tablas `academy_*`
// y nunca se mezcla con `leads` de 321 INMO.

export type EtapaAcademy = 'inscrito' | 'contactado' | 'pagado' | 'asistio' | 'consultoria' | 'sistema_ia' | 'perdido'

export const ETAPAS: { id: EtapaAcademy; nombre: string; color: string; ayuda: string }[] = [
  { id: 'inscrito', nombre: 'Inscrito', color: '#6366f1', ayuda: 'Dejó sus datos en la landing o escribió por WhatsApp. Todavía no ha pagado.' },
  { id: 'contactado', nombre: 'Contactado', color: '#8b5cf6', ayuda: 'Ya hubo una conversación real con la persona.' },
  { id: 'pagado', nombre: 'Pagó', color: '#0ea5e9', ayuda: 'Pagó el curso: su lugar está confirmado.' },
  { id: 'asistio', nombre: 'Asistió', color: '#f59e0b', ayuda: 'Vino al curso. Es el mejor momento para ofrecer la consultoría.' },
  { id: 'consultoria', nombre: 'Consultoría', color: '#f97316', ayuda: 'Está en conversación o contratando la consultoría ajustada a su negocio.' },
  { id: 'sistema_ia', nombre: 'Sistema IA', color: '#22c55e', ayuda: 'Compró el sistema operativo con IA para su negocio. Es la meta del embudo.' },
  { id: 'perdido', nombre: 'Perdido', color: '#6b7280', ayuda: 'Dijo que no o dejó de responder.' },
]

export const ESTADOS_CURSO = ['borrador', 'revision', 'publicado', 'cerrado', 'archivado'] as const
export type EstadoCurso = typeof ESTADOS_CURSO[number]
export const NOMBRE_ESTADO_CURSO: Record<EstadoCurso, string> = {
  borrador: 'Borrador', revision: 'En revisión', publicado: 'Publicado', cerrado: 'Cerrado', archivado: 'Archivado',
}

export type RolAcademy = 'admin' | 'asesor' | 'facilitador'
export const NOMBRE_ROL_ACADEMY: Record<RolAcademy, string> = { admin: 'Administrador', asesor: 'Asesor', facilitador: 'Facilitador' }

export interface Modulo { titulo: string; horas: number; objetivos: string[]; temas: string[]; practica: string }
export interface PreguntaFaq { q: string; a: string }
export interface Testimonio { nombre: string; cargo?: string; texto: string }
export interface Auspiciante { nombre: string; logo_url?: string }

export type TipoPregunta = 'opcion' | 'texto' | 'texto_largo'
export interface PreguntaWizard {
  id: string
  texto: string
  tipo: TipoPregunta
  opciones?: { valor: string; etiqueta: string; puntos?: number }[]
  obligatoria?: boolean
  ayuda?: string
}

export interface LandingCurso {
  hero_titulo?: string
  hero_subtitulo?: string
  promesa?: string
  para_quien?: string[]
  aprenderas?: string[]
  incluye?: string[]
  faq?: PreguntaFaq[]
  testimonios?: Testimonio[]
  video_url?: string
  imagen_portada?: string
  color_primario?: string
  color_acento?: string
  cta_texto?: string
  /** Speaker en la landing: foto (ruta), cargo, credenciales y cifras. La foto se toma del perfil si no se indica. */
  speaker_foto?: string
  speaker_titulo?: string
  speaker_credenciales?: string[]
  speaker_stats?: { valor: string; etiqueta: string }[]
  /** Frases cortas tipo nota adhesiva (estilo Kraft). */
  notas?: string[]
}

export interface Curso {
  id: string; slug: string; titulo: string; tema: string | null; estado: EstadoCurso; estilo: string
  duracion_horas: number | null; sesiones: number | null; modalidad: string; lugar: string | null; cupo: number | null
  nivel: string | null; perfil_asistente: string | null; objetivo: string | null
  dicta_marca: 'aiuda' | '321' | 'otro'; dicta_nombre: string | null; facilitador_ids: string[]
  auspiciantes: Auspiciante[]; malla: Modulo[]; contenido: Record<string, unknown>; landing: LandingCurso
  wizard: PreguntaWizard[] | null; anuncio: Record<string, unknown>; wa_mensaje: string | null
  token_vista_previa: string; publicado_at: string | null; created_at: string; updated_at: string
}

export interface Precio {
  id: string; curso_id: string; nombre: string; orden: number; precio: number; precio_lista: number | null
  iva_pct: number; desde: string | null; hasta: string | null; cupo_etapa: number | null
  link_pago: string | null; activo: boolean
}

export interface Fecha { id: string; curso_id: string; inicio: string; fin: string | null; lugar: string | null; cupo: number | null }

export interface LeadAcademy {
  id: string; nombre: string; telefono: string; email: string | null; empresa: string | null; curso_id: string | null
  etapa: EtapaAcademy; temperatura: 'frio' | 'tibio' | 'caliente'; lista_espera: boolean
  fuente: string | null; utm: Record<string, string>; anuncio_id: string | null
  consentimiento: boolean; agent_id: string | null; notas: string | null; motivo_perdida: string | null
  ultimo_contacto: string | null; ultimo_inbound_at: string | null; created_at: string; updated_at: string
}

export const ESTILOS_LANDING: { id: string; nombre: string; descripcion: string }[] = [
  { id: 'kraft', nombre: 'Kraft (como el flyer)', descripcion: 'Papel kraft, tipografía gruesa, notas adhesivas y trazos rojos: se ve igual que tu flyer, así el anuncio y la landing son la misma pieza.' },
  { id: 'tecnologico', nombre: 'Tecnológico oscuro', descripcion: 'Fondo oscuro, acentos brillantes. Ideal para IA y tecnología.' },
  { id: 'editorial', nombre: 'Editorial claro', descripcion: 'Fondo claro, tipografía con serif. Transmite seriedad y autoridad.' },
  { id: 'minimalista', nombre: 'Minimalista', descripcion: 'Mucho espacio en blanco y un solo color. Directo y limpio.' },
  { id: 'conversion', nombre: 'Alta conversión', descripcion: 'Contraste fuerte, botones grandes y urgencia visible. Para pauta.' },
]

export const MARCA_BASE = {
  nombre: 'AiUDA Academy', whatsapp: '593963970078', color_primario: '#0f172a', color_acento: '#e8501c',
  logo_url: '/academy/marca/logo-oscuro.png', logo_blanco_url: '/academy/marca/logo-blanco.png', correo: '', privacidad_url: '', terminos_url: '',
}
export type Marca = typeof MARCA_BASE
