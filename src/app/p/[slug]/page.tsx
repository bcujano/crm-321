// Página personal del fundador: crm.321archlab.com/<slug> (se reescribe a /p/<slug> en next.config.ts). Doc 34.
// Sin publicar solo se ve con ?vp=<token> (vista previa privada que no guarda nada). ?lang=en abre en inglés.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { datosPublicos } from '@/lib/pagina/servidor'
import PaginaPublica from '@/components/pagina/PaginaPublica'
import { appUrl } from '@/lib/empresa'
import type { DatosPublicos, Idioma } from '@/lib/pagina/tipos'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ [k: string]: string | string[] | undefined }> }
const texto = (v: unknown) => (typeof v === 'string' ? v : null)

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const sp = await searchParams
  const d = await datosPublicos(slug.toLowerCase(), texto(sp.vp), sp.anterior !== '1')
  if (!d) return { title: 'No disponible', robots: { index: false, follow: false } }
  const t = d.textos[sp.lang === 'en' ? 'en' : 'es']
  const imagen = d.fotos.compartir || d.fotos.retrato
  // Título para buscadores (~60 caracteres): el nombre y la primera frase del titular, que es la promesa. Todo sale de los textos.
  const titulo = `${t.nombre} · ${t.titular.split(/[.:]/)[0].trim()}`
  const descripcion = recortar(t.subtitulo, 158)
  const en = sp.lang === 'en'
  return {
    title: { absolute: titulo },
    description: descripcion,
    robots: d.vistaPrevia || sp.borrador || sp.anterior ? { index: false, follow: false } : { index: true, follow: true, 'max-image-preview': 'large' },
    alternates: { canonical: en ? `/${d.slug}?lang=en` : `/${d.slug}`, languages: { es: `/${d.slug}`, en: `/${d.slug}?lang=en`, 'x-default': `/${d.slug}` } },
    openGraph: { title: titulo, description: descripcion, url: en ? `/${d.slug}?lang=en` : `/${d.slug}`, siteName: t.nombre, locale: en ? 'en_US' : 'es_EC', images: imagen ? [{ url: imagen, width: 1200, height: 630, alt: t.nombre }] : undefined, type: 'profile' },
    twitter: { card: 'summary_large_image', title: titulo, description: descripcion, images: imagen ? [imagen] : undefined },
  }
}

export default async function Pagina({ params, searchParams }: Props) {
  const { slug } = await params
  const sp = await searchParams
  const vp = texto(sp.vp)
  const d = await datosPublicos(slug.toLowerCase(), vp, sp.anterior !== '1')
  if (!d) notFound()
  // La versión nueva del recorrido ya es la publicada (Byron, 2026-10-30: «ponlo en producción, ya no borrador»). La anterior
  // queda en ?anterior=1 (sin indexar) por si hay que compararla; ?borrador=1 sigue abriendo la nueva (enlaces viejos).
  const idioma: Idioma = sp.lang === 'en' ? 'en' : 'es'
  return <>
    {!d.vistaPrevia && !sp.borrador && sp.anterior !== '1' && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datosEstructurados(d, idioma) }} />}
    <PaginaPublica d={d} vp={d.vistaPrevia ? vp : null} idiomaInicial={sp.lang === 'en' ? 'en' : 'es'} borrador={sp.anterior !== '1'} />
  </>
}

const recortar = (x: string, n: number) => (x.length <= n ? x : `${x.slice(0, n - 1).replace(/\s+\S*$/, '')}…`)

// Datos estructurados (schema.org) para que Google entienda quién es y qué hace: la persona, su empresa y sus redes. Todo sale de
// los textos y datos de la página (producto replicable: otra empresa cambia datos, no código). Sin cifras ni reseñas inventadas.
function datosEstructurados(d: DatosPublicos, idioma: Idioma): string {
  const t = d.textos[idioma]
  const url = `${appUrl()}/${d.slug}`
  const [cargo, ...marcas] = t.cargo.split('·').map((x) => x.trim()).filter(Boolean)
  const imagen = d.fotos.retrato || d.fotos.compartir
  const persona = {
    '@type': 'Person', '@id': `${url}#persona`, name: t.nombre, url, jobTitle: cargo, description: t.subtitulo,
    ...(imagen ? { image: imagen } : {}),
    knowsAbout: t.pilares.map((p) => p.titulo).filter(Boolean),
    ...(marcas.length ? { worksFor: marcas.map((m) => ({ '@type': 'Organization', name: m })) } : {}),
    ...(d.redes.length ? { sameAs: d.redes.map((r) => r.url) } : {}),
    ...(t.pie ? { homeLocation: { '@type': 'Place', name: t.pie } } : {}),
  }
  const pagina = { '@type': 'ProfilePage', '@id': `${url}#pagina`, url, name: `${t.nombre} · ${t.titular}`, inLanguage: idioma, mainEntity: { '@id': `${url}#persona` } }
  // «<» escapado: el JSON va dentro de una etiqueta <script>.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [persona, pagina] }).replace(/</g, '\\u003c')
}
