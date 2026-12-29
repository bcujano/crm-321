// Página personal del fundador (docs/35-pagina-byron-cujano.md): tipos compartidos por la página pública, el registro y el panel.
import type { HorarioAgenda } from './agenda'
import type { AjustesAviso } from './aviso-banco'
import type { AjustesDiagnostico } from './diagnostico'

export type Idioma = 'es' | 'en'
export type Perfil = 'constructor' | 'agente' | 'empresario' | 'inversionista' | 'otro'
export const PERFILES: Perfil[] = ['constructor', 'agente', 'empresario', 'inversionista', 'otro']

/** Los temas que se pueden elegir en el panel. Se suman a medida que Byron aprueba referencias (criterios A–G del doc 35). */
export const TEMAS = [
  { id: 'cinematico', nombre: 'Del lote al sistema', descripcion: 'Recorrido con scroll en 3D: un lote se dibuja con luz, el edificio crece y se enciende desde adentro; tu historia en collage y cada piso es un sistema.' },
  { id: 'superhuman', nombre: 'Superhuman', descripcion: 'Foto cinematográfica, lienzo crema, tarjetas del sistema flotando y un solo botón vino tinto.' },
] as const
export type Tema = (typeof TEMAS)[number]['id']

/** Un capítulo de «Lo que hago»: quién soy en ese frente, con qué lo respaldo y qué ofrezco ahí.
 *  destino: «#lote», «#sistema», «#academy» (salta a esa parte), «whatsapp» (abre el chat con el botón como mensaje) o un enlace. */
export interface Pilar { titulo: string; texto: string; enlace?: string; credencial?: string; boton?: string; destino?: string }
export interface Regalo { titulo: string; texto?: string; url: string; portada?: string }
export interface Testimonio { nombre: string; cargo?: string; texto: string; foto?: string; autorizado: boolean }
/** Una cifra solo se publica con su respaldo (regla C): sin `fuente`, no aparece. */
export interface Cifra { valor: string; etiqueta: string; fuente: string }
export interface Pregunta { p: string; r: string }
/** Logo de una empresa propia, cliente o alianza (solo los que se pueden mostrar). */
export interface Logo { nombre: string; imagen: string }
/** Foto del collage de la historia (tema «Del lote al sistema»): obra, evento, equipo, escenario. */
export interface FotoGaleria { url: string; pie?: string; /** Encuadre al recortarla («center 70%»): dónde está la persona. */ posicion?: string }
/** Hito de la trayectoria (línea de tiempo del giro). El año es opcional: solo se muestra si Byron lo escribe. */
export interface Hito { titulo: string; texto: string; anio?: string }
/** Una obra del salón de obras (proyecto real). La foto es opcional. */
/** Una fase del método de Byron (desarrollo inmobiliario, de la idea a la venta) y los productos del catálogo que sirven en ella. */
export interface Fase { titulo: string; texto: string; /** Códigos del catálogo separados por coma («INFORME_LOTE, LISTA_LOTES»). */ productos: string }
export interface Obra { titulo: string; lugar?: string; anio?: string; texto?: string; foto?: string }
/** Red social o enlace del pie de página. */
export interface Red { nombre: string; url: string }
/** Un botón del link tree (la página que va en la bio de las redes). */
export interface Enlace { titulo: string; url: string; nota?: string; /** Anillo del círculo: '1' afuera, '2' al medio, '3' adentro; vacío = automático. */ anillo?: string }

/** Textos de un idioma. Lo que esté vacío usa el texto base (lib/pagina/base.ts). */
export interface Textos {
  nombre: string
  cargo: string
  titular: string
  subtitulo: string
  boton: string
  boton_secundario: string
  pilares: Pilar[]
  sistema_titulo: string
  sistema_texto: string
  sueltos_titulo: string
  sueltos_texto: string
  regalos_titulo: string
  regalos_texto: string
  academy_titulo: string
  academy_texto: string
  prueba_titulo: string
  consultoria_titulo: string
  consultoria_texto: string
  consultoria_boton: string
  preguntas: Pregunta[]
  lote_titulo: string
  lote_texto: string
  aviso: string                 // banda de arriba de la portada (vacío = sin banda)
  aviso_enlace: string
  logos_titulo: string
  cierre_titulo: string
  cierre_boton: string
  pie: string
  /** Capítulo de la persona: palabras que se escriben a mano y se van cambiando (Construyo · Vendo · Enseño…). */
  palabras: string[]
  /** Las reglas del método («Primero vendemos, después construimos»…): encabezan Mi método y corren en la cinta del recorrido. */
  principios: string[]
  historia: string
  /** Frase del giro hacia la IA (entre la obra y los sistemas). */
  giro: string
  /** Las tres frases del viaje 3D: el terreno, la obra y la venta. */
  viaje: string[]
  /** Cierre inmobiliario (antes del cierre de IA). */
  proyecto_titulo: string
  proyecto_texto: string
  /** Línea de tiempo de la trayectoria (capítulo del giro). */
  trayectoria: Hito[]
  /** Manifiesto grande después de la portada. Las palabras entre *asteriscos* van en lima y cursiva. */
  manifiesto: string
  /** Manifiesto de la versión nueva del recorrido (?borrador=1): lo que gana quien llega, no un resumen de lo de arriba. */
  promesa: string
  /** «Quién soy», entre la portada y el capítulo 01: «golpe|resto», con *palabras* en lima. Debajo van los pilares (palabras). */
  quien_soy: string
  /** Frase grande del pie de página (con la firma encima). */
  pie_frase: string
  /** Salón de obras: proyectos reales. */
  obras: Obra[]
  /** El método, fase por fase (versión nueva del recorrido). Cada producto del catálogo se ofrece en la fase donde sirve. */
  metodo: Fase[]
}

export interface Contenido {
  es: Partial<Textos>
  en: Partial<Textos>
  fotos: { retrato?: string; retrato_movil?: string; compartir?: string; posicion?: string }
  regalos: Regalo[]
  testimonios: Testimonio[]
  cifras: Cifra[]
  logos: Logo[]
  galeria: FotoGaleria[]
  redes: Red[]
  enlaces: Enlace[]
  /** Fotos y logos que solo ve la versión nueva (?borrador=1) mientras se compara con la actual. Lo que falte usa lo de siempre. */
  borrador?: {
    fotos?: Contenido['fotos']; galeria?: FotoGaleria[]; logos?: Logo[]
    /** Otros retratos (collage y final), para que ninguna foto se repita en el recorrido. */
    retratos?: FotoGaleria[]
    /** Propiedades del corredor. */
    propiedades?: FotoGaleria[]
    /** Una foto por panel de «Lo que hago», en orden y acorde a lo que dice (Byron: «todas conmigo, coherentes con su lugar»). */
    hago?: FotoGaleria[]
  }
}

export type Seccion = 'logos' | 'lote' | 'pilares' | 'cifras' | 'sistema' | 'sueltos' | 'regalos' | 'academy' | 'prueba' | 'consultoria' | 'preguntas'
export const SECCIONES: { id: Seccion; nombre: string }[] = [
  { id: 'logos', nombre: 'Logos (empresas, clientes, alianzas)' },
  { id: 'lote', nombre: 'Consulta tu predio (Municipio)' },
  { id: 'pilares', nombre: 'Los tres pilares' },
  { id: 'cifras', nombre: 'Cifras (solo las que tienen respaldo)' },
  { id: 'sistema', nombre: 'Sistemas IA y precios' },
  { id: 'sueltos', nombre: 'Herramientas sueltas' },
  { id: 'regalos', nombre: 'Regalos' },
  { id: 'academy', nombre: 'Academy' },
  { id: 'prueba', nombre: 'Testimonios' },
  { id: 'consultoria', nombre: 'Consultoría' },
  { id: 'preguntas', nombre: 'Preguntas frecuentes' },
]

export interface Cortes {
  constructor_obras: number
  agente_ventas: number
  agente_ingresos: number
  empresario_empleados: number
  inversionista_monto: number
}

export interface Descuentos { autoservicio: number; anual: number; bienal: number; trienal: number; tope: number }

export interface Ajustes {
  secciones: Seccion[]                 // visibles y en este orden
  cortes: Cortes
  descuentos: Descuentos
  whatsapp: string                     // número del iAgente AiUDA (solo dígitos); vacío = el de Academy
  mensaje_whatsapp: string
  /** Píxel (conjunto de datos) de Meta de esta página: separa la medición de cada marca. Vacío = el de las landings. */
  pixel_id: string
  /** Compras sueltas: IVA incluido en el precio publicado y recargo por pagar con tarjeta (PayPhone/PayPal). */
  iva_pct: number
  recargo_tarjeta_pct: number
  demos_abiertas: boolean              // bloqueado hasta terminar el aislamiento entre empresas (doc 35 §5)
  /** Agenda automática: días, horas y enlace de la videollamada (doc 35 §19). */
  agenda: HorarioAgenda
  /** Transferencia confirmada sola con el aviso del banco (doc 35 §20). */
  aviso_banco: AjustesAviso
  /** Diagnóstico gratis con IA (CREATOR) y precio de la sesión para revisarlo según el perfil (doc 35 §21). */
  diagnostico: AjustesDiagnostico
}

export interface Pagina {
  id: string
  slug: string
  tema: Tema
  publicada: boolean
  contenido: Contenido
  ajustes: Ajustes
  token_vista_previa: string
  updated_at: string
}

export interface ItemCatalogo {
  id: string
  codigo: string
  tipo: 'paquete' | 'modulo' | 'servicio' | 'suelto'
  categoria: string
  nombre_es: string
  nombre_en: string
  descripcion_es: string
  descripcion_en: string
  caracteristicas_es: string[]
  caracteristicas_en: string[]
  precio_setup: number
  precio_mensual: number
  usuarios_incluidos: number
  volumen: { unidad_es: string; unidad_en: string; incluido: number; precio_excedente: number } | null
  estado: 'listo' | 'beta' | 'proximamente'
  precio_unitario: number | null
  precio_registrado: number | null
  /** Precio de promoción para todos (tacha el normal). Vacío = sin promoción. */
  precio_promo?: number | null
  /** Precio para Estados Unidos y Canadá (sin IVA). Vacío = el mismo de siempre. */
  precio_usa?: number | null
  unidad_es: string | null
  unidad_en: string | null
  visible_pagina: boolean
  activo: boolean
  orden: number
  /** Códigos de los módulos que trae un nivel (paquete). */
  incluye?: string[] | null
  /** Semanas de implementación. */
  semanas?: number | null
}

export interface CursoPublico { slug: string; titulo: string; subtitulo: string; detalle: string; url: string; imagen?: string }

/** Lo que recibe la página pública: nada de tokens, costos ni datos internos. */
export interface DatosPublicos {
  slug: string
  tema: Tema
  vistaPrevia: boolean
  textos: Record<Idioma, Textos>
  fotos: Contenido['fotos']
  regalos: Regalo[]
  testimonios: Testimonio[]
  cifras: Cifra[]
  logos: Logo[]
  galeria: FotoGaleria[]
  /** Solo la versión nueva (?borrador=1): otros retratos y propiedades del corredor. Vacíos en la publicada. */
  retratos: FotoGaleria[]
  propiedades: FotoGaleria[]
  hago: FotoGaleria[]
  redes: Red[]
  enlaces: Enlace[]
  secciones: Seccion[]
  sistemas: ItemCatalogo[]
  sueltos: ItemCatalogo[]
  cursos: CursoPublico[]
  whatsapp: string
  mensajeWhatsapp: string
  demosAbiertas: boolean
  pixelId: string | null
  /** Descuentos de instalación por contrato (política pública de precios). */
  descuentos: Descuentos
}
