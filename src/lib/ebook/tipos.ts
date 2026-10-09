// Ebooks de Academy: cada curso puede generar su ebook en 4 niveles (aprobados por Byron el 2026-10-06). Ver docs/18-ebooks.md.
import type { Modulo } from '@/lib/academy/tipos'

export type NivelEbook = 1 | 2 | 3 | 4

export interface InfoNivel { nivel: NivelEbook; nombre: string; resumen: string; incluye: string[]; usaIA: boolean; disponible: boolean }
export const NIVELES_EBOOK: InfoNivel[] = [
  { nivel: 1, nombre: 'Básico', usaIA: false, disponible: true, resumen: 'Guía limpia con lo que ya tiene el curso. Sin costo de IA.',
    incluye: ['Portada tipográfica vectorial', 'Índice con páginas', 'Un capítulo por módulo: objetivos, temas y práctica', 'Sobre el autor y siguiente paso'] },
  { nivel: 2, nombre: 'Estándar', usaIA: true, disponible: true, resumen: 'El básico más una introducción, ideas clave y listas de verificación redactadas por IA.',
    incluye: ['Portada con foto (sin letras encima) en el estilo de la landing', 'Bienvenida y cierre', 'Por capítulo: idea clave, resumen, lista de verificación y pregunta de reflexión', 'Recuadros y encabezados con el estilo elegido'] },
  { nivel: 3, nombre: 'Pro', usaIA: true, disponible: true, resumen: 'El estándar más gráficos vectoriales (procesos, cifras, comparaciones) y ejercicios para completar.',
    incluye: ['Infografías vectoriales por capítulo', 'Ejercicios con espacio para escribir y plantillas imprimibles', 'Glosario'] },
  { nivel: 4, nombre: 'Premium', usaIA: true, disponible: true, resumen: 'Maquetación editorial completa y archivos listos para vender en Hotmart o Amazon.',
    incluye: ['Portadilla, página legal, apertura de cada capítulo, portada y contraportada', 'Página de autor con foto, bonos y glosario', 'PDF de lectura, PDF 6×9 in para Amazon KDP y EPUB', 'Portada 2:3 para Kindle y mockup para anuncios'] },
]

/** Autor y logo de un ebook (`contenido.ebook_marca` del curso). Por defecto: el facilitador del curso y el logo del sistema.
 *  Solo el superadmin puede poner un autor personalizado o un logo propio; el resto elige entre el facilitador y la marca de la academia. */
export interface EbookMarcaCfg {
  autor?: { modo: 'facilitador' | 'marca' | 'personalizado'; nombre?: string; titulo?: string; bio?: string; foto_url?: string }
  logo?: { modo: 'sistema' | 'personalizado'; logo_fondo_claro?: string; logo_fondo_oscuro?: string }
}

export interface CursoBaseEbook {
  id: string; slug: string; titulo: string; subtitulo: string; tema: string; perfil: string
  autor: { nombre: string; titulo: string; bio: string; foto?: string }
  organizacion: string; url: string; whatsapp: string
  /** Logos que usa la portada: el del sistema o el que asignó el superadmin. `claro` va sobre fondos claros, `oscuro` sobre fondos oscuros. */
  logos: { claro?: string; oscuro?: string; origen: 'sistema' | 'personalizado' }
  /** De dónde sale el autor, para mostrarlo en la pantalla. */
  autorOrigen: 'facilitador' | 'marca' | 'personalizado'
  modulos: Modulo[]; aprenderas: string[]; foto?: string
}

export interface CapituloEbook {
  titulo: string; horas: number; objetivos: string[]; temas: string[]; practica: string
  idea_clave?: string; resumen?: string; checklist?: string[]; reflexion?: string
  // Nivel 3 (Pro): gráficos y ejercicios
  proceso?: string[]                                  // 3 a 5 pasos cortos
  comparacion?: { antes: string[]; despues: string[] } // sin el método / con el método
  ejercicio?: { consigna: string; lineas: number }
  plantilla?: { titulo: string; campos: string[] }     // hoja imprimible con campos para completar
}
export interface TerminoGlosario { termino: string; definicion: string }
export interface ContenidoEbook {
  base: CursoBaseEbook; introduccion?: string; capitulos: CapituloEbook[]; cierre?: string
  glosario?: TerminoGlosario[]   // nivel 3
  contraportada?: string         // nivel 4
}

/** Archivo que produce un ebook (el PDF de lectura es siempre el primero). */
export interface ArchivoEbook { clave: string; nombre: string; formato: 'pdf' | 'pdf-kdp' | 'pdf-cubierta' | 'epub' | 'png-portada' | 'png-anuncio'; url: string; bytes: number; medio_id: string }
