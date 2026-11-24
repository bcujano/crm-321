// Estudio de ebooks: libros educativos creados desde cero (sin necesidad de un curso). Ver docs/20-estudio-ebooks.md.
// Regla de fondo (C y F): ninguna cifra la inventa un modelo. Un número solo entra al libro si viene de (a) un dato investigado con su enlace,
// (b) un dato propio que puso la persona o (c) una cuenta hecha por el código con supuestos declarados. Los casos son «reales» solo si la persona los aporta;
// el resto se rotula «caso ilustrativo» en la página.

export type NivelLibro = 2 | 3 | 4 // Estándar · Pro · Premium (el Básico es el ebook de curso)

export interface Brief {
  tema: string
  publico: string
  promesa: string                         // qué logra el lector al terminar
  tono: 'cercano' | 'profesional' | 'inspirador'
  nivel: NivelLibro
  capitulos: number                       // 4 a 12
  autor_nombre: string
  autor_titulo: string
  autor_bio: string
  curso_id?: string | null                // si el libro acompaña a un curso
  datos_propios: string                   // cifras, casos reales y experiencias que la persona quiere incluir (texto libre)
  estilo: string                          // id de estilo visual (los 10 de las landings)
  cta_texto: string                       // qué hacer al terminar (ej. contratar, comprar otro ebook)
  cta_url: string
  imagenes: boolean                       // ilustraciones con IA (cuesta; se muestra antes)
}

export interface CapituloPlan {
  titulo: string
  objetivo: string                        // qué entiende o puede hacer el lector al terminar el capítulo
  pregunta: string                        // la pregunta que el capítulo responde
  dato_a_buscar: string                   // qué cifra pública sustentaría el capítulo (vacío si no hace falta)
  caso: string                            // idea de caso de estudio
}
export interface Esquema { titulo: string; subtitulo: string; capitulos: CapituloPlan[] }

export interface Hecho { id: string; capitulo: number; dato: string; valor: string; unidad: string; anio: string; fuente: string; url: string; aprobado: boolean
  /** true = el sistema abrió la página y encontró la cifra; false = abrió la página y NO la encontró; null = no se pudo abrir (revisarlo a mano). */
  verificado: boolean | null }

export type Bloque =
  | { t: 'p'; texto: string }
  | { t: 'h'; texto: string }
  | { t: 'lista'; items: string[]; numerada?: boolean }
  | { t: 'destacado'; tipo: 'idea' | 'cuidado' | 'dato'; titulo?: string; texto: string }
  | { t: 'cita'; texto: string; autor?: string }                 // solo citas textuales que la persona aportó
  | { t: 'cifras'; items: { valor: string; etiqueta: string; fuente?: string }[] }
  | { t: 'grafico'; tipo: 'barras' | 'lineas' | 'dona'; titulo: string; unidad?: string; datos: { etiqueta: string; valor: number }[]; fuente: string; origen: 'investigado' | 'propio' | 'calculado' }
  | { t: 'tabla'; titulo?: string; columnas: string[]; filas: string[][]; fuente?: string }
  | { t: 'caso'; tipo: 'real' | 'ilustrativo'; titulo: string; contexto: string; accion: string; resultado: string; aprendizaje: string; fuente?: string }
  | { t: 'pasos'; titulo?: string; items: string[] }
  | { t: 'ejercicio'; consigna: string; lineas: number }
  | { t: 'checklist'; items: string[] }
  | { t: 'imagen'; url: string; pie?: string }
  | { t: 'boton'; texto: string; url: string }                  // botón con enlace (en el PDF es clicable)

export interface CapituloLibro { titulo: string; bajada: string; bloques: Bloque[]; imagen_url?: string; redactado: boolean; /** Nota del editor: no se publica. */ nota?: string
  /** Respuestas del autor a las 5 preguntas del capítulo (su material propio: la IA lo usa con prioridad). */ material?: string[]
  /** Párrafos tal como los dejó la IA (para medir cuánto del texto es tuyo). */ ia?: string[] }
export interface Fuente { texto: string; url: string }
export interface Libro { esquema: Esquema; capitulos: CapituloLibro[]; introduccion?: string; cierre?: string; glosario?: { termino: string; definicion: string }[]; contraportada?: string; fuentes: Fuente[] }

/** Ajustes de la portada (solo lo que la persona cambia; lo demás sale del estilo y de la marca). */
export interface PortadaAjustes { titulo?: string; subtitulo?: string; etiqueta?: string; autor?: string; fondo?: string; acento?: string }
/** Ficha de venta del libro (Amazon KDP, Hotmart, tu web): lo escribe la persona. */
export interface VentaLibro { titulo_venta?: string; descripcion?: string; palabras_clave?: string[]; categorias?: string[]; precio?: string; isbn?: string }
export interface VersionLibro { id: string; nombre: string; fecha: string; palabras: number; esquema: Esquema | null; capitulos: CapituloLibro[]; hechos: Hecho[] }
/** Todo lo «profesional» del libro vive dentro de `extras.pro` (no necesita migración). */
/** Regalos del libro: recursos que viven en NUESTRO sistema y a los que solo se llega desde el PDF (botón o QR). Cada uno pide nombre y WhatsApp la primera vez: cada lector que entra es un lead. */
export type TipoRegalo = 'prompts' | 'agente' | 'html' | 'descarga' | 'enlace' | 'texto'
export interface Regalo {
  id: string; tipo: TipoRegalo; titulo: string; descripcion: string
  /** Capítulo donde aparece el aviso con su QR (0 es el primero); null = solo en la «Zona de regalos» del final. */
  capitulo: number | null
  prompts?: { titulo: string; prompt: string }[]
  agente?: { nombre: string; instrucciones: string; saludo: string; sugerencias: string[] }
  url?: string; texto?: string
  /** Mini-app interactiva (HTML con su lógica, aislada): archivo en Storage. */
  html_url?: string
  /** De qué regalo de la biblioteca salió (si salió de ahí). */
  biblioteca_id?: string
  /** Palabra clave de la oferta que entrega este regalo (Marketing → Líneas y ofertas), p. ej. ASISTENTE: así se lee en la ficha del lead. */
  palabra?: string
}
/** Ajustes de tipografía del PDF (tamaño del texto, interlineado, alineación). */
export interface Tipografia { texto?: number; interlineado?: 'compacto' | 'normal' | 'amplio'; alinear?: 'izquierda' | 'justificado' }
export interface ProLibro { regalos?: Regalo[]; tipografia?: Tipografia; voz?: { muestras: string }; declaracion?: { texto?: string }; portada?: PortadaAjustes; venta?: VentaLibro; notas?: string; etiquetas?: string[]; versiones?: VersionLibro[] }

export type EstadoLibro = 'idea' | 'esquema' | 'datos' | 'redaccion' | 'listo'
export interface LibroFila {
  id: string; created_at: string; updated_at: string; estado: EstadoLibro; titulo: string
  brief: Brief; esquema: Esquema | null; hechos: Hecho[]; capitulos: CapituloLibro[]; extras: { introduccion?: string; cierre?: string; glosario?: Libro['glosario']; contraportada?: string; pro?: ProLibro }
  costo_ia_usd: number; archivos: { clave: string; nombre: string; url: string; bytes: number }[]; paginas: number | null
}

export const BRIEF_VACIO: Brief = {
  tema: '', publico: '', promesa: '', tono: 'cercano', nivel: 3, capitulos: 6, autor_nombre: '', autor_titulo: '', autor_bio: '', curso_id: null,
  datos_propios: '', estilo: 'editorial', cta_texto: '', cta_url: '', imagenes: false,
}

export const NIVELES_LIBRO: Record<NivelLibro, { nombre: string; palabras: number; resumen: string }> = {
  2: { nombre: 'Estándar', palabras: 700, resumen: 'Capítulos de lectura ágil con ideas clave, un caso, un ejercicio y lista de verificación.' },
  3: { nombre: 'Pro', palabras: 1100, resumen: 'Todo lo anterior más datos con fuente, gráficos, tablas, casos de estudio y plantillas.' },
  4: { nombre: 'Premium', palabras: 1500, resumen: 'Obra completa: capítulos profundos, ilustraciones, glosario, bonos, páginas de marca y archivos para Amazon KDP.' },
}
