'use client'

import { useEffect, useState } from 'react'
import { PageHeader } from '@/components/ui'
import BibliotecaMedios from '@/components/academy/BibliotecaMedios'
import { acaFetch } from '@/lib/academy/cliente'
import { useAuth } from '@/lib/auth-context'

export default function BibliotecaGeneral() {
  const { agent } = useAuth()
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'
  const [cursos, setCursos] = useState<{ id: string; titulo: string }[]>([])
  useEffect(() => { acaFetch<{ cursos: { id: string; titulo: string }[] }>('/api/academy/cursos').then((r) => setCursos(r.cursos)).catch(() => undefined) }, [])
  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="Academy" title="Biblioteca multimedia"
        subtitle="Aquí viven los flyers, anuncios, fotos y videos de todos los cursos. De aquí salen las imágenes de la landing (hero, galería, speaker) y las referencias de diseño. Cada curso también tiene su propia pestaña «Biblioteca»." />
      <BibliotecaMedios cursoId={null} cursos={cursos} admin={admin} />
    </div>
  )
}
