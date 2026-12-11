'use client'

// Planes de la landing /sistema: se leen en vivo de los planes publicados en Dirección → Planes. Nada escrito aquí.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { EMPRESA } from '@/lib/empresa'

interface Plan { codigo: string; nombre: string; descripcion: string; caracteristicas: string[]; precio_mensual: number; precio_anual: number | null; ahorro_anual: number; cuota_inicial: number; usuarios_max: number | null }
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })

export default function PlanesLanding() {
  const [planes, setPlanes] = useState<Plan[] | null>(null)
  const [periodo, setPeriodo] = useState<'mensual' | 'anual'>('mensual')

  useEffect(() => {
    fetch('/api/publico/saas/planes').then((r) => r.json()).then((j) => setPlanes(j.planes || [])).catch(() => setPlanes([]))
  }, [])

  if (planes === null) return <div className="h-64 animate-pulse rounded-2xl bg-white/5" aria-hidden />
  if (!planes.length) return (
    <div className="mx-auto max-w-lg rounded-2xl bg-white/5 p-8 text-center">
      <p className="text-lg font-semibold text-white">Estamos abriendo las suscripciones</p>
      <p className="mt-2 text-sm text-white/70">Escríbenos por WhatsApp y te avisamos el día que abrimos.</p>
      <a href={`https://wa.me/${EMPRESA.whatsapp}`} className="mt-5 inline-flex min-h-12 items-center rounded-lg bg-accent px-6 text-sm font-semibold text-white">Escribir por WhatsApp</a>
    </div>
  )

  const hayAnual = planes.some((p) => p.precio_anual)
  return (
    <div>
      {hayAnual && (
        <div className="mb-8 flex justify-center">
          <div className="inline-flex rounded-full border border-white/20 p-1 text-sm" role="group" aria-label="Período de pago">
            {(['mensual', 'anual'] as const).map((x) => (
              <button key={x} type="button" onClick={() => setPeriodo(x)} className={`min-h-10 rounded-full px-5 ${periodo === x ? 'bg-white text-primary font-semibold' : 'text-white/80'}`}>
                {x === 'mensual' ? 'Mensual' : 'Anual · ahorras'}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={`mx-auto grid max-w-4xl gap-6 ${planes.length > 1 ? 'md:grid-cols-2' : 'max-w-md'}`}>
        {planes.map((p, i) => {
          const anual = periodo === 'anual' && p.precio_anual
          const valor = anual ? p.precio_anual! : p.precio_mensual
          return (
            <div key={p.codigo} className={`flex flex-col rounded-2xl p-7 ${i === 0 ? 'bg-white text-text shadow-2xl ring-2 ring-accent' : 'bg-white/95 text-text'}`}>
              <h3 className="font-display text-xl">{p.nombre}</h3>
              <p className="mt-1 text-sm text-text-muted">{p.descripcion}</p>
              <p className="mt-5 text-4xl font-bold">{usd(valor)}<span className="text-base font-normal text-text-muted"> / {anual ? 'año' : 'mes'}</span></p>
              {anual && p.ahorro_anual > 0 && <p className="mt-1 text-sm font-medium text-emerald-700">Ahorras {usd(p.ahorro_anual)} frente a pagar cada mes</p>}
              {!anual && p.precio_anual && <p className="mt-1 text-sm text-text-muted">o {usd(p.precio_anual)} al año</p>}
              {p.cuota_inicial > 0 && <p className="mt-1 text-xs text-text-muted">+ {usd(p.cuota_inicial)} de instalación solo en el primer pago</p>}
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {p.caracteristicas.map((c) => <li key={c} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-accent" />{c}</li>)}
              </ul>
              {p.usuarios_max && <p className="mt-4 text-xs text-text-muted">Hasta {p.usuarios_max} usuarios</p>}
              <Link href={`/registro?plan=${encodeURIComponent(p.codigo)}&periodo=${anual ? 'anual' : 'mensual'}`}
                className="mt-5 inline-flex min-h-12 items-center justify-center rounded-lg bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-light">
                Crear mi cuenta
              </Link>
            </div>
          )
        })}
      </div>
    </div>
  )
}
