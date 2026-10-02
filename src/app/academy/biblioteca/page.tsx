'use client'

import { useEffect, useState } from 'react'
import { PageHeader } from '@/components/ui'
import BibliotecaMedios from '@/components/academy/BibliotecaMedios'
import { Lecturas } from '@/components/Lecturas'
import { lecturasBiblioteca } from '@/lib/lecturas-academy'
import type { Medio } from '@/lib/academy/tipos'
import { acaFetch } from '@/lib/academy/cliente'
import { useAuth } from '@/lib/auth-context'

export default function BibliotecaGeneral() {
  const { agent } = useAuth()
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'
  const [cursos, setCursos] = useState<{ id: string; titulo: string; estado: string }[]>([])
  const [medios, setMedios] = useState<Medio[]>([])
  useEffect(() => {
    acaFetch<{ cursos: { id: string; titulo: string; estado: string }[] }>('/api/academy/cursos').then((r) => setCursos(r.cursos)).catch(() => undefined)
    acaFetch<{ medios: Medio[] }>('/api/academy/medios').then((r) => setMedios(r.medios)).catch(() => undefined)
  }, [])
  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="Academy" title="Biblioteca multimedia"
        subtitle="Aquí viven los flyers, anuncios, fotos y videos de todos los cursos. De aquí salen las imágenes de la landing (hero, galería, speaker) y las referencias de diseño. Cada curso también tiene su propia pestaña «Biblioteca»." />
      <Lecturas items={lecturasBiblioteca(medios, cursos)} />
      <BibliotecaMedios cursoId={null} cursos={cursos} admin={admin} />
    </div>
  )
}
