'use client'

// Enlaces a las herramientas que viven dentro de esta pantalla y ya no ocupan un puesto
// en la barra lateral. Así la barra entra sin scroll y nada queda escondido.
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

export default function Atajos({ items }: { items: { href: string; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2 mb-5">
      {items.map((i) => (
        <Link key={i.href} href={i.href}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs text-text-muted hover:border-accent hover:text-text transition-colors">
          {i.label} <ArrowUpRight size={12} />
        </Link>
      ))}
    </div>
  )
}
