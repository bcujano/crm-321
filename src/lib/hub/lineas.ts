// Portada de byroncujano.company: recorrido con scroll, una pantalla por línea de negocio. Texto base (es/en) como lib/pagina/base.ts:
// otra persona cambia estos datos, no el componente. Regla C: ninguna cifra; solo lo que ya dice la página personal.
import type { Idioma } from '@/lib/pagina/tipos'

export type Capitulo = 'inmo' | 'ia' | 'conmigo'
export interface LineaHub {
  id: string
  capitulo: Capitulo
  foto: string
  /** Encuadre de la foto (dónde está Byron). */
  posicion: string
  url: string
  es: { nombre: string; frase: string; corto: string }
  en: { nombre: string; frase: string; corto: string }
}

const F = '/pagina/byroncujano/'

export const HUB = {
  nombre: 'Byron Cujano',
  dominio: (process.env.NEXT_PUBLIC_HUB_DOMINIO || 'byroncujano.company').toLowerCase(),
  portada: F + 'retrato-calle.webp',
  portadaPosicion: 'center 25%',
  compartir: F + 'compartir.jpg',
  es: {
    kicker: 'Empresario inmobiliario',
    chip: 'Empresario inmobiliario', lema: 'Inmobiliario · IA · Formación', bio: 'Construí mi propio sistema de inteligencia artificial para vender y construir. Hoy lo uso, lo llevo a otras empresas y enseño a armarlo.', trabaja: 'Trabaja conmigo', historia: 'Mi historia', destacado: 'Destacado', enlaces: 'Mis redes',
    titulo: 'Inmobiliario + IA',
    sub: 'Construí mi propio sistema de inteligencia artificial para vender y construir. Hoy lo uso, lo llevo a otras empresas y enseño a armarlo.',
    seguir: 'Sigue bajando',
    capitulos: { inmo: 'Inmobiliario', ia: 'Inteligencia artificial', conmigo: 'Conmigo' } as Record<Capitulo, string>,
    titulo_seo: 'Byron Cujano · Inmobiliario + inteligencia artificial',
    descripcion: 'Byron Cujano, empresario inmobiliario en Quito: desarrolla y construye con 321 Soluciones Inmobiliarias, creó su propio sistema de IA (AiUDA) y enseña a armarlo en iAcademy.',
    persona: 'Conoce a Byron', idioma: 'Idioma',
  },
  en: {
    kicker: 'Real estate entrepreneur',
    chip: 'Real estate entrepreneur', lema: 'Real estate · AI · Training', bio: 'I built my own artificial intelligence system to sell and build. I use it every day, bring it to other companies and teach how to build it.', trabaja: 'Work with me', historia: 'My story', destacado: 'Featured', enlaces: 'My links',
    titulo: 'Real estate + AI',
    sub: 'I built my own artificial intelligence system to sell and build. I use it every day, bring it to other companies and teach how to build it.',
    seguir: 'Keep scrolling',
    capitulos: { inmo: 'Real estate', ia: 'Artificial intelligence', conmigo: 'Work with me' } as Record<Capitulo, string>,
    titulo_seo: 'Byron Cujano · Real estate + artificial intelligence',
    descripcion: 'Byron Cujano, real estate entrepreneur in Quito: develops and builds with 321 Soluciones Inmobiliarias, created his own AI system (AiUDA) and teaches how to build it at iAcademy.',
    persona: 'Meet Byron', idioma: 'Language',
  },
}

export const LINEAS_BASE: LineaHub[] = [
  { id: '321', capitulo: 'inmo', foto: F + 'obra-con-el-maestro.webp', posicion: 'center 40%', url: 'https://www.321archlab.com',
    es: { nombre: '321 Soluciones Inmobiliarias', frase: 'Desarrollo y construyo con mi propio equipo, del predio a la entrega de llaves. Primero vendemos, después construimos.', corto: 'Del predio a la llave' },
    en: { nombre: '321 Soluciones Inmobiliarias', frase: 'I develop and build with my own crew, from the land to handing over the keys. We sell first, then we build.', corto: 'From land to keys' } },
  { id: 'cargotectura', capitulo: 'inmo', foto: F + 'obra-losa-montanas.webp', posicion: 'center 55%', url: 'https://crm.321archlab.com/cargotectura',
    es: { nombre: 'Cargotectura', frase: 'Contenedores habitables reforzados: viviendas modulares y proyectos turísticos en la sierra.', corto: 'Contenedores habitables' },
    en: { nombre: 'Cargotectura', frase: 'Reinforced habitable containers: modular homes and tourism projects in the Andes.', corto: 'Habitable containers' } },
  { id: 'negocios', capitulo: 'inmo', foto: F + 'reunion-cliente.webp', posicion: 'center 35%', url: 'https://www.instagram.com/tresdosuno.inmo/',
    es: { nombre: '321 Negocios Inmobiliario', frase: 'Corretaje con licencia profesional: compraventas, tasaciones, promesas y fideicomisos.', corto: 'Corretaje con licencia' },
    en: { nombre: '321 Negocios Inmobiliario', frase: 'Licensed brokerage: sales, appraisals, purchase promises and trusts.', corto: 'Licensed brokerage' } },
  { id: 'aiuda', capitulo: 'ia', foto: F + 'sistemas-cenital.webp', posicion: 'center 50%', url: 'https://crm.321archlab.com/byron#sistema',
    es: { nombre: 'AiUDA', frase: 'Agentes de WhatsApp y de voz, CRM y seguimiento que trabajan solos. Los mismos que atienden a 321, ahora en tu empresa.', corto: 'Sistemas de IA para tu empresa' },
    en: { nombre: 'AiUDA', frase: 'WhatsApp and voice agents, CRM and follow-up that run on their own. The ones that serve 321, now in your company.', corto: 'AI systems for your company' } },
  { id: 'iacademy', capitulo: 'ia', foto: F + 'taller-pizarra.webp', posicion: 'center 30%', url: 'https://academy.321archlab.com',
    es: { nombre: 'iAcademy', frase: 'Empresarios y equipos aprenden a trabajar con inteligencia artificial: cursos, libros y reels.', corto: 'Cursos, libros y reels' },
    en: { nombre: 'iAcademy', frase: 'Business owners and teams learn to work with artificial intelligence: courses, books and reels.', corto: 'Courses, books and reels' } },
  { id: 'mentoria', capitulo: 'conmigo', foto: F + 'retrato-silla.webp', posicion: 'center 30%', url: 'https://crm.321archlab.com/byron#consultoria',
    es: { nombre: 'Mentoría y consultoría', frase: 'Diseñemos el sistema de IA de tu empresa, paso a paso, sobre tu operación real.', corto: 'Diseñemos tu sistema de IA' },
    en: { nombre: 'Mentoring and consulting', frase: 'Let us design your company’s AI system, step by step, on your real operation.', corto: 'Let us design your AI system' } },
  { id: 'instagram', capitulo: 'conmigo', foto: F + 'speaker-escenario.webp', posicion: 'center 30%', url: 'https://www.instagram.com/soybyroncujano/',
    es: { nombre: '@soybyroncujano', frase: 'Lo que construyo y lo que aprendo, mientras pasa.', corto: 'Lo que construyo, mientras pasa' },
    en: { nombre: '@soybyroncujano', frase: 'What I build and what I learn, as it happens.', corto: 'What I build, as it happens' } },
]
