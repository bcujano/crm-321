'use client'

// Ebooks de Academy: todo lo que tiene que ver con ebooks en una sola sección.
//   · Biblioteca: todos los ebooks (los de cada curso y los creados desde cero) en una lista de trabajo, con sus archivos y su estado de negocio.
//   · Crear libro: el Estudio (lista de libros y editor con siete pestañas). Usa el mismo motor de diseño que los ebooks de curso.
//   · Plataformas: preparar el lanzamiento en Hotmart, Amazon KDP, Gumroad… y conectar Hotmart para traer las ventas.
//   · Negocio: dónde se vende cada uno, precio, ventas, ganancia, proyección y reglas para vender contenido hecho con IA.
// La pestaña y el libro abierto viven en la dirección (?tab=crear&libro=…): se puede volver atrás y compartir el enlace.
import { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { PageHeader, Pills } from '@/components/ui'
import BibliotecaEbooks from '@/components/academy/ebooks/BibliotecaEbooks'
import EstudioEbooks from '@/components/academy/ebooks/EstudioEbooks'
import NegocioEbooks from '@/components/academy/ebooks/NegocioEbooks'
import BibliotecaRegalos from '@/components/academy/ebooks/BibliotecaRegalos'
import PlataformasEbooks from '@/components/academy/ebooks/PlataformasEbooks'

type Pestana = 'biblioteca' | 'crear' | 'regalos' | 'plataformas' | 'negocio'

function Contenido() {
  const router = useRouter()
  const sp = useSearchParams()
  const t = sp.get('tab')
  const tab: Pestana = t === 'crear' || t === 'regalos' || t === 'negocio' || t === 'plataformas' ? t : 'biblioteca'
  const libro = sp.get('libro')
  const ir = (nueva: Pestana, l?: string | null) => router.push(`/academy/ebooks${nueva === 'biblioteca' ? '' : `?tab=${nueva}${l ? `&libro=${l}` : ''}`}`)
  return (
    <div className="max-w-6xl grid gap-5">
      <PageHeader eyebrow="Academy" title="Ebooks" subtitle="Crea ebooks, tenlos todos en un solo lugar y mide si son un buen negocio. Los ebooks de cada curso y los que creas desde cero usan el mismo motor de diseño." />
      <Pills<Pestana> value={tab} onChange={(p) => ir(p)} items={[{ id: 'biblioteca', label: 'Biblioteca' }, { id: 'crear', label: 'Crear libro' }, { id: 'regalos', label: 'Regalos' }, { id: 'plataformas', label: 'Plataformas' }, { id: 'negocio', label: 'Negocio' }]} />
      {tab === 'biblioteca' && <BibliotecaEbooks irA={(p, l) => ir(p, l)} />}
      {tab === 'crear' && <EstudioEbooks libroId={libro} abrir={(id) => ir('crear', id)} irNegocio={() => ir('negocio')} />}
      {tab === 'regalos' && <BibliotecaRegalos />}
      {tab === 'plataformas' && <PlataformasEbooks irA={(p, l) => ir(p, l)} />}
      {tab === 'negocio' && <NegocioEbooks />}
    </div>
  )
}

export default function EbooksAcademy() {
  return <Suspense fallback={null}><Contenido /></Suspense>
}
