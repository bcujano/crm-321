'use client'

// Academy, a la vista de todos pero bloqueada: es del plan Empresas (cursos, materiales, ebooks y su propia línea de WhatsApp). Aquí se cuenta qué es y cómo se activa;
// la academia real vive en la instalación propia de cada empresa. Sale del catálogo de ítems (una sola fuente).
import Link from 'next/link'
import { GraduationCap, Lock } from 'lucide-react'
import { ITEMS } from '@/lib/suscripciones/catalogo-items'

export default function VitrinaAcademy() {
  const items = ITEMS.filter((i) => i.area === 'Academy y cursos')
  return (
    <div className="mx-auto mt-6 max-w-3xl rounded-3xl border border-border bg-surface p-6 sm:p-8">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent"><Lock size={14} />Plan Empresas</p>
      <h1 className="mt-2 flex items-center gap-3 font-display text-3xl text-text"><GraduationCap className="text-accent" size={30} />Academy: tu propia academia</h1>
      <p className="mt-2 text-sm text-text-muted">Vende capacitación y forma a tu equipo con cursos, materiales y ebooks hechos con IA, y una línea de WhatsApp propia para tus alumnos, todo dentro del mismo sistema.</p>
      <ul className="mt-5 space-y-3">
        {items.map((i) => (
          <li key={i.id} className="rounded-2xl border border-border bg-surface-alt p-4">
            <b className="text-sm text-text">{i.nombre}</b>
            <p className="mt-1 text-xs text-text-muted">{i.que}</p>
            <p className="mt-1 text-xs text-text-muted/80"><b>Para qué:</b> {i.para}</p>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/suscripcion#planes" className="btn btn-primario">Ver el plan Empresas</Link>
        <Link href="/" className="btn btn-borde">Volver</Link>
      </div>
    </div>
  )
}
