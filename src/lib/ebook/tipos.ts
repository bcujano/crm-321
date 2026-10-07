// Ebooks de Academy: cada curso puede generar su ebook en 4 niveles (aprobados por Byron el 2026-10-06). Ver docs/18-ebooks.md.
import type { Modulo } from '@/lib/academy/tipos'

export type NivelEbook = 1 | 2 | 3 | 4

export interface InfoNivel { nivel: NivelEbook; nombre: string; resumen: string; incluye: string[]; usaIA: boolean; disponible: boolean }
export const NIVELES_EBOOK: InfoNivel[] = [
  { nivel: 1, nombre: 'Básico', usaIA: false, disponible: true, resumen: 'Guía limpia con lo que ya tiene el curso. Sin costo de IA.',
    incluye: ['Portada tipográfica vectorial', 'Índice con páginas', 'Un capítulo por módulo: objetivos, temas y práctica', 'Sobre el autor y siguiente paso'] },
  { nivel: 2, nombre: 'Estándar', usaIA: true, disponible: true, resumen: 'El básico más una introducción, ideas clave y listas de verificación redactadas por IA.',
    incluye: ['Portada con foto (sin letras encima) en el estilo de la landing', 'Bienvenida y cierre', 'Por capítulo: idea clave, resumen, lista de verificación y pregunta de reflexión', 'Recuadros y encabezados con el estilo elegido'] },
  { nivel: 3, nombre: 'Pro', usaIA: true, disponible: false, resumen: 'El estándar más gráficos vectoriales (procesos, cifras, comparaciones) y ejercicios para completar.',
    incluye: ['Infografías vectoriales por capítulo', 'Ejercicios con espacio para escribir y plantillas imprimibles', 'Glosario'] },
  { nivel: 4, nombre: 'Premium', usaIA: true, disponible: false, resumen: 'Maquetación editorial completa y archivos listos para vender en Hotmart o Amazon.',
    incluye: ['Maquetación editorial por estilo, portada y contraportada', 'Página de autor, bonos y glosario', 'EPUB y PDF con las medidas de Amazon KDP', 'Imagen de portada lista para anuncios'] },
]

export interface CursoBaseEbook {
  id: string; slug: string; titulo: string; subtitulo: string; tema: string; perfil: string
  autor: { nombre: string; titulo: string; bio: string }
  organizacion: string; url: string; whatsapp: string
  modulos: Modulo[]; aprenderas: string[]; foto?: string
}

export interface CapituloEbook {
  titulo: string; horas: number; objetivos: string[]; temas: string[]; practica: string
  idea_clave?: string; resumen?: string; checklist?: string[]; reflexion?: string
}
export interface ContenidoEbook { base: CursoBaseEbook; introduccion?: string; capitulos: CapituloEbook[]; cierre?: string }
