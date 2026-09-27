'use client'

// El bloque «Para qué te sirve esto» que va en cada pantalla del CRM (regla R1 de Byron).
//
// Tres reglas que salieron de su revisión del 2026-09-27, y que hay que respetar al escribir cualquier
// lectura nueva:
//   1. **Plegado por defecto.** La pantalla es para trabajar; la guía se abre cuando hace falta.
//   2. **No repetir lo que ya está en pantalla.** Si el número se ve arriba, la lectura no lo relata:
//      dice qué decisión sale de él, qué ventaja o qué alerta es, y con qué cruzarlo para saber más.
//   3. **Escrito para el usuario, no para el desarrollador.** Nada de nombres de campos ni de tablas:
//      «los leads que no tienen teléfono», no «el campo telefono de los leads abiertos».
//
// La regla de fondo sigue siendo la misma y no se negocia: cada conclusión es una cuenta sobre datos
// que el sistema ya tiene y lleva su origen; ninguna la inventa un modelo de lenguaje. Eso se cumple en
// el código (`lib/lecturas.ts` y compañía), pero **ya no se le explica al usuario en pantalla**: Byron
// leyó ese aviso y no entendió qué le estaba diciendo, y tenía razón.
import { useState } from 'react'
import { ChevronDown, Lightbulb } from 'lucide-react'
import Link from 'next/link'
import type { Lectura } from '@/lib/hoy-lectura'

export function Lecturas({
  items,
  titulo = '¿Para qué te sirve lo que ves aquí?',
  className = 'bg-white rounded-xl border border-border mb-4',
  abiertoPorDefecto = false,
}: {
  items: Lectura[]
  titulo?: string
  className?: string
  abiertoPorDefecto?: boolean
}) {
  const [abierto, setAbierto] = useState(abiertoPorDefecto)
  if (!items.length) return null

  const alertas = items.filter((l) => l.tono === 'alerta').length
  const oportunidades = items.filter((l) => l.tono === 'oportunidad').length

  return (
    <div className={className}>
      <button
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        className="w-full flex items-center gap-2 px-4 py-3 text-left"
      >
        <Lightbulb size={15} className="text-accent shrink-0" />
        <span className="text-sm font-medium">{titulo}</span>

        {/* Los avisos se ven con el bloque cerrado: si hay algo urgente, no debería hacer falta abrirlo
            para enterarse. */}
        {alertas > 0 && (
          <span className="text-[11px] font-semibold rounded-full px-2 py-0.5 bg-amber-100 text-amber-800 whitespace-nowrap">
            {alertas} {alertas === 1 ? 'aviso' : 'avisos'}
          </span>
        )}
        {oportunidades > 0 && (
          <span className="text-[11px] font-semibold rounded-full px-2 py-0.5 bg-emerald-100 text-emerald-800 whitespace-nowrap">
            {oportunidades} a favor
          </span>
        )}

        <span className="flex-1" />
        <span className="text-xs text-text-muted hidden sm:inline whitespace-nowrap">
          {abierto ? 'Ocultar' : `Ver ${items.length}`}
        </span>
        <ChevronDown size={16} className={`text-text-muted shrink-0 transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>

      {abierto && (
        <div className="px-4 pb-4">
          <p className="text-xs text-text-muted mb-3">
            Esto no repite los números de arriba: te dice <b className="text-text">qué decisión sale</b> de
            ellos y <b className="text-text">con qué cruzarlos</b> para sacar más.
          </p>
          <div className="grid md:grid-cols-2 gap-3">
            {items.map((l) => (
              <div
                key={l.titulo}
                className={`rounded-lg border p-3 ${
                  l.tono === 'alerta'
                    ? 'border-amber-200 bg-amber-50'
                    : l.tono === 'oportunidad'
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-border'
                }`}
              >
                <p className="text-sm font-medium">{l.titulo}</p>
                <p className="text-xs text-text-muted mt-1 leading-relaxed">{l.texto}</p>

                {l.cruzar && (
                  <p className="text-xs mt-2 leading-relaxed">
                    <span className="text-text-muted">Crúzalo con: </span>
                    {l.cruzar.href ? (
                      <Link href={l.cruzar.href} className="text-accent hover:underline">
                        {l.cruzar.texto} →
                      </Link>
                    ) : (
                      <span className="text-text">{l.cruzar.texto}</span>
                    )}
                  </p>
                )}

                <p className="text-[11px] text-text-muted mt-2" title={l.fuente}>
                  Le sirve a: <b>{l.para}</b>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
