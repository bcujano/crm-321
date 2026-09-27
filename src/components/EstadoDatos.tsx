'use client'

// "Qué le falta a esta herramienta para servirte."
//
// Byron, 2026-09-26, sobre la categoría Operación: quiere esas herramientas a la altura del resto
// del CRM. Al revisarlas, el problema no era el código: **estaban vacías y no lo decían**. Los
// paneles de Obras calculan avance, cobros y nómina sobre tablas con cero filas, así que mostraban
// ceros sin explicar por qué, y una pantalla en cero parece rota aunque funcione perfecto.
//
// Este bloque dice tres cosas: qué hay cargado, qué falta, y **qué se desbloquea** al cargarlo.
// Es la misma regla de las lecturas del Index y de Hoy: un número sin interpretación no ayuda a
// decidir, y un cero sin explicación hace perder la confianza en el sistema entero.

import Link from 'next/link'

export type Requisito = {
  /** Qué dato hace falta, en palabras del negocio. */
  que: string
  /** Cuántos hay hoy. */
  hay: number
  /** Qué deja de funcionar mientras esté en cero. */
  desbloquea: string
  /** Dónde se carga. */
  donde?: string
  href?: string
}

export default function EstadoDatos({ titulo, requisitos, nota }: {
  titulo?: string
  requisitos: Requisito[]
  nota?: string
}) {
  const faltan = requisitos.filter((r) => !r.hay)
  if (!faltan.length) return null

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 mb-5">
      <p className="text-sm font-medium text-amber-900">
        {titulo || 'Esta pantalla está en ceros porque le faltan datos, no porque esté rota'}
      </p>
      <p className="text-xs text-amber-900/80 mt-1">
        Los cálculos de abajo son correctos; lo que no hay es con qué calcularlos. Esto es lo que falta:
      </p>
      <ul className="mt-2 space-y-1.5">
        {faltan.map((r) => (
          <li key={r.que} className="text-xs text-amber-900">
            <b>{r.que}:</b> ninguno cargado todavía. Mientras siga así, {r.desbloquea}.
            {r.href
              ? <> <Link href={r.href} className="underline">{r.donde || 'Cargar aquí'}</Link>.</>
              : r.donde ? <> {r.donde}.</> : null}
          </li>
        ))}
      </ul>
      {nota && <p className="text-xs text-amber-900/80 mt-2">{nota}</p>}
    </div>
  )
}
