// Tipos del generador de piezas vectoriales (Marketing). Todo lo de la empresa (nombre, colores, logo, precios, fechas) llega como
// DATOS: este módulo no sabe de ninguna marca. Los números (precios, días) los calcula quien llama a partir de la base; la IA nunca
// los escribe (regla C).

export type FormatoId = 'cuadrado' | 'vertical' | 'historia' | 'ebook'
export interface Formato { id: FormatoId; nombre: string; uso: string; w: number; h: number; seguroSup: number; seguroInf: number; margen: number }

/** Medidas de Meta. `seguro*` = franjas donde Stories/Reels pone sus botones (~14 % arriba y abajo): ahí no va texto. */
export const FORMATOS: Record<FormatoId, Formato> = {
  cuadrado: { id: 'cuadrado', nombre: 'Cuadrado 1080×1080', uso: 'Publicación de feed', w: 1080, h: 1080, seguroSup: 64, seguroInf: 64, margen: 76 },
  vertical: { id: 'vertical', nombre: 'Vertical 1080×1350', uso: 'Feed 4:5 (el que más espacio ocupa)', w: 1080, h: 1350, seguroSup: 72, seguroInf: 72, margen: 76 },
  ebook: { id: 'ebook', nombre: 'Portada de ebook 1080×1620', uso: 'Portada vertical 2:3 (ebook, Hotmart, Amazon)', w: 1080, h: 1620, seguroSup: 80, seguroInf: 90, margen: 96 },
  historia: { id: 'historia', nombre: 'Historia 1080×1920', uso: 'Stories y Reels (9:16)', w: 1080, h: 1920, seguroSup: 270, seguroInf: 270, margen: 76 },
}

export type TipografiaMarca = 'inter' | 'fraunces' | 'grotesk'
export interface MarcaVec {
  nombre: string
  fondo: string   // color de fondo (#rrggbb)
  texto: string   // color del texto sobre el fondo
  acento: string  // color de énfasis (precio, botón, etiqueta)
  tipografia: TipografiaMarca
  logo_url?: string        // logo para fondos oscuros (normalmente el blanco)
  logo_oscuro_url?: string // logo para fondos claros
}

export type PlantillaId = 'oferta' | 'titular' | 'cifra' | 'lista' | 'portada'
export const PLANTILLAS: Record<PlantillaId, { nombre: string; para: string; usaFoto: boolean }> = {
  oferta: { nombre: 'Oferta con foto', para: 'Anunciar un curso o producto con precio, fecha y botón. La foto va arriba, sin letras encima.', usaFoto: true },
  titular: { nombre: 'Titular grande', para: 'Una promesa fuerte con tipografía enorme. Sirve para captar atención en el feed.', usaFoto: false },
  cifra: { nombre: 'Cifra que impacta', para: 'Un número grande con su explicación y su fuente. Exige fuente: sin ella no se genera.', usaFoto: false },
  lista: { nombre: 'Lista de beneficios', para: 'Hasta 4 puntos numerados: qué se lleva la persona.', usaFoto: false },
  portada: { nombre: 'Portada de ebook', para: 'Portada vertical de un ebook o guía: foto arriba (sin letras), título, subtítulo y autor. Usa el formato «Portada de ebook».', usaFoto: true },
}

export interface DatosAnuncio {
  titular: string
  subtitulo?: string
  etiqueta?: string          // «Preventa», «Últimos cupos»…
  precio?: string            // ya formateado por el sistema: «$79,60»
  precio_antes?: string      // tachado
  nota_precio?: string       // «pago con tarjeta · efectivo $75»
  fecha?: string
  lugar?: string
  cta?: string               // texto del botón
  foto_url?: string
  foco?: 'arriba' | 'centro' // dónde se ancla la foto al recortarla: arriba para personas, centro para edificios y productos
  cifra?: string             // «14 h»
  cifra_texto?: string
  fuente_dato?: string       // de dónde sale la cifra (obligatoria en la plantilla «cifra»)
  puntos?: string[]
}

/** `estilo`: uno de los 10 de las landings (lib/vectorial/estilos.ts); sin estilo se usan los colores de la marca. `acento_marca`: conserva el acento de la marca en vez del del estilo. */
export interface PedidoVectorial { plantilla: PlantillaId; formato: FormatoId; marca: MarcaVec; datos: DatosAnuncio; estilo?: string; acento_marca?: boolean }

/** Lo que una fuente (curso, propiedad, producto…) entrega para armar una pieza. Todo sale de la base de datos. */
export interface BaseAnuncio {
  origen: { fuente: string; id: string; nombre: string }
  marca: MarcaVec
  datos: DatosAnuncio
  fotos: string[]                // fotos disponibles de la fuente (sin letras): la primera se usa por defecto
  contexto: string               // resumen para la IA (sin cifras que pueda inventar)
  cuenta: { cifra: string; texto: string; fuente: string } | null
}
export interface FuenteAnuncio { fuente: string; id: string; nombre: string; detalle?: string }
