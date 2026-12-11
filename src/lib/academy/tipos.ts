// Tipos y constantes de Academy (iAcademy, la línea de educación; AiUDA es la de sistemas IA). Todo lo de esta línea de negocio vive en tablas `academy_*`
// y nunca se mezcla con `leads` de 321 INMO.

export type EtapaAcademy = 'nuevo' | 'inscrito' | 'contactado' | 'pagado' | 'asistio' | 'consultoria' | 'sistema_ia' | 'otro_nivel' | 'perdido'

export const ETAPAS: { id: EtapaAcademy; nombre: string; color: string; ayuda: string }[] = [
  { id: 'nuevo', nombre: 'Nuevo', color: '#94a3b8', ayuda: 'Dejó sus datos por un regalo de un ebook (botón o QR). No se ha inscrito en ningún curso: es el momento de escribirle.' },
  { id: 'inscrito', nombre: 'Inscrito', color: '#ff6a1a', ayuda: 'Dejó sus datos en la landing o escribió por WhatsApp. Todavía no ha pagado.' },
  { id: 'contactado', nombre: 'Contactado', color: '#8b5cf6', ayuda: 'Ya hubo una conversación real con la persona.' },
  { id: 'pagado', nombre: 'Pagó', color: '#0ea5e9', ayuda: 'Pagó el curso: su lugar está confirmado.' },
  { id: 'asistio', nombre: 'Asistió', color: '#f59e0b', ayuda: 'Vino al curso. Es el mejor momento para ofrecer la consultoría.' },
  { id: 'consultoria', nombre: 'Consultoría', color: '#f97316', ayuda: 'Está en conversación o contratando la consultoría ajustada a su negocio.' },
  { id: 'sistema_ia', nombre: 'Sistema IA', color: '#22c55e', ayuda: 'Compró el sistema operativo con IA para su negocio. Es la meta del embudo.' },
  { id: 'otro_nivel', nombre: 'Otro nivel', color: '#a855f7', ayuda: 'Completó el diagnóstico pero su nivel de IA es otro (intermedio o avanzado): no entra a este curso, pero es candidato a otros cursos y a la consultoría.' },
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
  /** Pregunta condicional: solo se hace si la respuesta a `id` es `valor` (p. ej. «¿cómo y en qué?» solo si dijo que sabe usar IA). */
  si?: { id: string; valor: string }
}

export interface LandingCurso {
  hero_titulo?: string
  /** Titulares alternativos para probar (máx. 3 además del principal): cada visitante ve siempre el mismo y se anota cuál vio. */
  hero_titulos?: string[]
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
  /** Portada: una imagen o un video de la biblioteca (en vez de la foto del speaker) y una galería de fotos. */
  hero_imagen?: string
  /** Imagen de fondo del cierre de la landing (distinta a la de la portada y a la del speaker). */
  cierre_imagen?: string
  hero_video?: string
  galeria?: string[]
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
  /** Qué busca AiUDA con este curso (ver lib/academy/objetivos.ts) y su meta. */
  objetivo_negocio: string; meta_negocio: Record<string, unknown>
  /** % que se suma al pagar con tarjeta por el link de pago (público). */
  recargo_tarjeta_pct: number
  organizacion_id: string | null
}

export interface Organizacion { id: string; nombre: string; descripcion: string | null; logo_url: string | null; sitio_web: string | null; es_propia: boolean }

export interface Facilitador {
  id: string; agent_id: string | null; organizacion_id: string | null; nombre: string; titulo: string | null; bio: string | null
  foto_url: string | null; credenciales: string[]; stats: { valor: string; etiqueta: string }[]; contacto: string | null
  honorario_tipo: string | null; honorario_valor: number | null; activo: boolean
}

export type TipoMaterial = 'presentacion' | 'manual_instructor' | 'manual_alumno' | 'tarjetas'
export const NOMBRE_MATERIAL: Record<TipoMaterial, string> = {
  presentacion: 'Presentación', manual_instructor: 'Manual del instructor', manual_alumno: 'Manual del alumno', tarjetas: 'Tarjetas del speaker',
}

export interface Diapositiva {
  tipo: 'portada' | 'agenda' | 'contenido' | 'ejercicio' | 'pausa' | 'cierre'
  titulo: string; subtitulo?: string; puntos: string[]; notas?: string; imagen_url?: string
}
export interface Tarjeta { id: string; modulo: string; titulo: string; minutos: number; puntos: string[]; frase?: string; transicion?: string; pregunta?: string; alerta?: string }

export interface Medio {
  id: string; curso_id: string | null; facilitador_id?: string | null; organizacion_id?: string | null; tipo: 'imagen' | 'video' | 'documento' | 'audio'; uso: string; nombre: string; url: string
  storage_path: string | null; mime: string | null; bytes: number | null; etiquetas: string[]; created_at: string
}
export const USOS_MEDIO: { id: string; nombre: string; ayuda: string }[] = [
  { id: 'hero', nombre: 'Portada de la landing (hero)', ayuda: 'Foto o video grande de la parte de arriba de la landing.' },
  { id: 'speaker', nombre: 'Foto del speaker', ayuda: 'Fotos para la sección del speaker y los certificados.' },
  { id: 'cierre', nombre: 'Imagen del cierre', ayuda: 'Imagen de fondo de la última sección de la landing.' },
  { id: 'galeria', nombre: 'Galería', ayuda: 'Fotos de ediciones anteriores o del lugar.' },
  { id: 'referencia_diseno', nombre: 'Referencia de diseño', ayuda: 'Un flyer o pieza cuyo estilo quieres copiar: el sistema puede sugerir el estilo de landing.' },
  { id: 'flyer', nombre: 'Flyer', ayuda: 'El flyer oficial del curso.' },
  { id: 'anuncio', nombre: 'Anuncio', ayuda: 'Creativos de Meta para este curso.' },
  { id: 'logo', nombre: 'Logo', ayuda: 'Logos de aliados o auspiciantes.' },
  { id: 'otro', nombre: 'Otro', ayuda: 'Cualquier otro archivo.' },
]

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

/** De dónde vino la persona, en una línea: el curso o, si llegó por un regalo de un ebook, «Ebook GUIA → regalo ASISTENTE». */
export function origenLead(l: Pick<LeadAcademy, 'fuente' | 'utm'> & { academy_cursos?: { titulo: string } | null }): string | null {
  if (l.academy_cursos?.titulo) return l.academy_cursos.titulo
  if (l.fuente === 'ebook-regalo') {
    const libro = l.utm?.utm_campaign || 'sin nombre', regalo = l.utm?.utm_content
    return `Ebook ${libro}${regalo ? ` → regalo ${regalo}` : ''}`
  }
  return null
}

export const ESTILOS_LANDING: { id: string; nombre: string; descripcion: string }[] = [
  { id: 'kraft', nombre: 'Kraft', descripcion: 'Papel kraft, tipografía gruesa, notas adhesivas y trazos rojos. Cálido, artesanal y cercano.' },
  { id: 'tecnologico', nombre: 'Tecnológico oscuro', descripcion: 'Fondo oscuro, acentos brillantes. Ideal para IA y tecnología.' },
  { id: 'editorial', nombre: 'Editorial claro', descripcion: 'Fondo claro, tipografía con serif. Transmite seriedad y autoridad.' },
  { id: 'minimalista', nombre: 'Minimalista', descripcion: 'Mucho espacio en blanco y un solo color. Directo y limpio.' },
  { id: 'conversion', nombre: 'Alta conversión', descripcion: 'Contraste fuerte, botones grandes y urgencia visible. Para pauta.' },
  { id: 'aurora', nombre: 'Aurora', descripcion: 'Fondo oscuro con resplandores violeta y tarjetas de cristal. Moderno y tecnológico, más cálido que el Tecnológico.' },
  { id: 'corporativo', nombre: 'Corporativo', descripcion: 'Azul marino y blanco, serio y limpio. Para equipos, empresas y cursos de formación formal.' },
  { id: 'vibrante', nombre: 'Vibrante', descripcion: 'Colores cálidos y tipografía grande y juguetona. Para públicos jóvenes y cursos creativos.' },
  { id: 'sereno', nombre: 'Sereno', descripcion: 'Verdes suaves y mucho aire, con serif. Para bienestar, educación y cursos pausados.' },
  { id: 'lujo', nombre: 'Lujo', descripcion: 'Negro profundo con detalles dorados y serif. Para mentorías y programas de alto valor.' },
]

export const MARCA_BASE = {
  nombre: 'iAcademy', whatsapp: '593963970078', color_primario: '#0f172a', color_acento: '#e8501c',
  logo_url: '/academy/marca/logo-oscuro.png', logo_blanco_url: '/academy/marca/logo-blanco.png', correo: '', privacidad_url: '', terminos_url: '',
}
export type Marca = typeof MARCA_BASE
