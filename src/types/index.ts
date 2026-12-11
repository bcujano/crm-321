export type LeadStage =
  | 'nuevo'
  | 'contactado'
  | 'calificado'
  | 'cotizado'
  | 'videollamada'
  | 'negociacion'
  | 'cerrado_ganado'
  | 'cerrado_perdido'

export type LeadTemperature = 'frio' | 'tibio' | 'caliente'

export type LeadSource =
  | 'facebook'
  | 'instagram'
  | 'whatsapp'
  | 'plusvalia'
  | 'portal_inmobiliario'
  | 'letrero'
  | 'referido'
  | 'google_maps'
  | 'sitio_web'
  | 'otro'

export type ServiceType =
  | 'construccion_convencional'
  | 'cargotectura'
  | 'remodelacion'
  | 'diseno_arquitectonico'
  | 'corretaje_venta'
  | 'corretaje_arriendo'
  | 'administracion_inmueble'
  | 'avaluo'
  | 'inspeccion'
  | 'consultoria'
  | 'agente_ia'
  | 'crm_ia'
  | 'capacitacion'
  | 'compra'
  | 'renta'
  | 'otro'

export interface Agent {
  id: string
  auth_user_id: string | null
  nombre: string
  email: string
  role: 'superadmin' | 'admin' | 'agent'
  active: boolean
  created_at: string
  telefono: string | null
  avatar_url: string | null
  bio: string | null
  acceso_inmo?: boolean
  acceso_academy?: boolean
  academy_rol?: 'admin' | 'asesor' | 'facilitador' | null
}

export interface Lead {
  id: string
  /** Empresa dueña del lead (migración 060 (multiempresa)). */
  empresa_id?: string | null
  created_at: string
  updated_at: string
  nombre: string
  telefono: string | null
  email: string | null
  cedula_ruc: string | null
  stage: LeadStage
  temperature: LeadTemperature
  source: LeadSource
  service_type: ServiceType
  servicio_detalle: string | null
  necesidad_score: number
  urgencia_score: number
  presupuesto_estimado: number | null
  tiene_terreno: boolean
  tiene_financiamiento: boolean
  /** Cuándo quiere empezar, con sus palabras (sql/107). */
  plazo_inicio?: string | null
  /** Fecha estimada de inicio que sale de esas palabras, AAAA-MM-DD (sql/107). */
  inicio_estimado?: string | null
  plazo_inicio_at?: string | null
  agente_asignado: string
  agent_id: string | null
  ultimo_contacto: string | null
  ultimo_inbound_at?: string | null
  proximo_seguimiento: string | null
  seguimientos_enviados: number
  secuencia_activa: string | null
  ubicacion_proyecto: string | null
  metros_cuadrados: number | null
  tipo_proyecto: string | null
  cotizacion_numero: string | null
  cotizacion_monto: number | null
  cotizacion_fecha: string | null
  motivo_perdida: string | null
  fecha_cierre: string | null
  monto_cerrado: number | null
  notas: string | null
  whatsapp_conversation_id: string | null
  tags: string[] | null
}

export interface LeadActivity {
  id: string
  lead_id: string
  created_at: string
  type: string
  description: string | null
  metadata: Record<string, unknown>
}

export interface ScheduledFollowUp {
  id: string
  lead_id: string
  sequence_id: string | null
  scheduled_at: string
  message_template: string
  message_type: string
  status: 'pending' | 'sent' | 'failed' | 'cancelled'
  sent_at: string | null
  created_at: string
}

export interface LeadInterest {
  id: string
  lead_id: string
  property_id: string | null
  catalogo_id: string | null // UUID referencia catalogo_321
  interest_type: 'comprar' | 'rentar' | null
  notes: string | null
  created_at: string
  // Hidratado al consultar con join
  property?: Property | null
  catalogo_item?: { id: string; nombre: string | null; categoria: string | null; precio: number | null } | null
}

export interface Property {
  id: string
  ref: string | null
  tipo: string | null
  ubicacion: string | null
  direccion: string | null
  metros_construidos: number | null
  metros_terreno: number | null
  dormitorios: number | null
  banos: number | null
  parqueaderos: number | null
  precio_venta: number | null
  precio_alquiler: number | null
  estado: string
  propietario: string | null
  link_fotos: string | null
  link_video: string | null
}

export interface Project {
  id: string
  nombre: string
  tipo: string | null
  ubicacion: string | null
  metros: number | null
  precio_m2: number | null
  duracion: string | null
  estado: string
  descripcion: string | null
  link_fotos: string | null
}

export const STAGE_CONFIG: Record<LeadStage, { label: string; color: string; bgColor: string }> = {
  nuevo: { label: 'Nuevo', color: '#ff6a1a', bgColor: '#fff4ec' },
  contactado: { label: 'Contactado', color: '#8b5cf6', bgColor: '#f5f3ff' },
  calificado: { label: 'Calificado', color: '#0ea5e9', bgColor: '#f0f9ff' },
  cotizado: { label: 'Cotizado', color: '#f59e0b', bgColor: '#fffbeb' },
  videollamada: { label: 'Videollamada', color: '#f97316', bgColor: '#fff7ed' },
  negociacion: { label: 'Negociación', color: '#ef4444', bgColor: '#fef2f2' },
  cerrado_ganado: { label: 'Cerrado ✓', color: '#22c55e', bgColor: '#f0fdf4' },
  cerrado_perdido: { label: 'Perdido', color: '#6b7280', bgColor: '#f9fafb' },
}

export const STAGE_ORDER: LeadStage[] = [
  'nuevo',
  'contactado',
  'calificado',
  'cotizado',
  'videollamada',
  'negociacion',
  'cerrado_ganado',
  'cerrado_perdido',
]

export const SOURCE_LABELS: Record<LeadSource, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  plusvalia: 'Plusvalía',
  portal_inmobiliario: 'Portal Inmobiliario',
  letrero: 'Letrero',
  referido: 'Referido',
  google_maps: 'Google Maps',
  sitio_web: 'Sitio Web',
  otro: 'Otro',
}

export const SERVICE_LABELS: Record<ServiceType, string> = {
  construccion_convencional: 'Construcción Convencional',
  cargotectura: 'Cargotectura / Containers',
  remodelacion: 'Remodelación',
  diseno_arquitectonico: 'Diseño Arquitectónico',
  corretaje_venta: 'Corretaje - Venta',
  corretaje_arriendo: 'Corretaje - Arriendo',
  administracion_inmueble: 'Administración de Inmueble',
  avaluo: 'Avalúo',
  inspeccion: 'Inspección',
  consultoria: 'Consultoría',
  agente_ia: 'Agente iA',
  crm_ia: 'CRM iA',
  capacitacion: 'Capacitación',
  compra: 'Compra',
  renta: 'Renta',
  otro: 'Otro',
}

// ── Contenido IA ───────────────────────────────────────────────
export type LineaContenido = 'inmobiliario' | 'cargotectura' | 'marca_personal'
export type TipoContenido = 'post' | 'carrusel' | 'reel' | 'story'
export type OrigenContenido = 'crm' | 'creativo_ia' | 'marca_personal' | 'ugc_ia' | 'manual' | 'tema' | 'largo' | 'clip' | 'yapping'   // largo: pedido de clips de un video largo · clip: cada clip que sale de él (docs/50)
export type EstadoPieza =
  | 'propuesta' | 'por_generar' | 'generando' | 'por_aprobar' | 'pendiente'
  | 'publicando' | 'publicado' | 'error' | 'error_generacion' | 'cancelado'

export interface PiezaContenido {
  id: string
  origen: 'manual' | 'ia'
  estado: EstadoPieza
  linea: LineaContenido | null
  tipo: TipoContenido
  propiedad_source: string
  propiedad_id: string
  propiedad_nombre: string
  caption: string | null
  media_urls: string[]
  plataformas: string[]
  fecha_programada: string
  parametros: { origen?: OrigenContenido; visual?: string; duracion?: number; instrucciones?: string; lanzamiento?: boolean; creditos_estimados?: number; tema?: string; temas?: string[]; formato_estudio?: string; ahora?: boolean; motor?: string; duracion_s?: number; nivel?: string; voz?: string; voz_unica?: boolean; cuenta_ig?: string; pagina_id?: string; orden_cola?: number; en_pausa?: boolean }
  generacion: { modelos?: string[]; creditos?: number; render_ia?: boolean; generado_at?: string } | null
  requiere_aprobacion: boolean
  error_mensaje: string | null
  intentos: number
  regla_id: string | null
  created_at: string
}

export interface ReglaContenido {
  id: string
  nombre: string
  activa: boolean
  linea: LineaContenido
  tipo: TipoContenido
  fuente_source: string | null
  fuente_id: string | null
  fuente_nombre: string | null
  dias_semana: number[]
  hora: string
  plataformas: string[]
  instrucciones: string | null
  parametros: { origen?: OrigenContenido; visual?: string; duracion?: number }
  requiere_aprobacion: boolean
  fecha_inicio: string
  fecha_fin: string | null
}
