'use client'

// Ebooks de Academy: todo lo que tiene que ver con ebooks en una sola sección.
//   · Biblioteca: todos los ebooks (los de cada curso y los creados desde cero) con sus archivos y su estado de negocio.
//   · Crear libro: el Estudio (desde cero o a partir de un curso). Usa el mismo motor de diseño que los ebooks de curso.
//   · Negocio: dónde se vende cada uno, precio, ventas, ganancia, proyección y reglas para vender contenido hecho con IA.
import { useEffect, useState } from 'react'
import { PageHeader, Pills } from '@/components/ui'
import BibliotecaEbooks from '@/components/academy/ebooks/BibliotecaEbooks'
import EstudioEbooks from '@/components/academy/ebooks/EstudioEbooks'
import NegocioEbooks from '@/components/academy/ebooks/NegocioEbooks'

type Pestana = 'biblioteca' | 'crear' | 'negocio'

export default function EbooksAcademy() {
  const [tab, setTab] = useState<Pestana>('biblioteca')
  const [libro, setLibro] = useState<string | null>(null)
  useEffect(() => { const t = new URLSearchParams(window.location.search).get('tab'); if (t === 'crear' || t === 'negocio') setTab(t) }, [])
  const ir = (t: 'crear' | 'negocio', l?: string) => { setLibro(l || null); setTab(t) }
  return (
    <div className="max-w-6xl grid gap-5">
      <PageHeader eyebrow="Academy" title="Ebooks" subtitle="Crea ebooks, tenlos todos en un solo lugar y mide si son un buen negocio. Los ebooks de cada curso y los que creas desde cero usan el mismo motor de diseño." />
      <Pills<Pestana> value={tab} onChange={(t) => { setLibro(null); setTab(t) }} items={[{ id: 'biblioteca', label: 'Biblioteca' }, { id: 'crear', label: 'Crear libro' }, { id: 'negocio', label: 'Negocio' }]} />
      {tab === 'biblioteca' && <BibliotecaEbooks irA={ir} />}
      {tab === 'crear' && <EstudioEbooks key={libro || 'nuevo'} abrirLibro={libro} />}
      {tab === 'negocio' && <NegocioEbooks />}
    </div>
  )
}
