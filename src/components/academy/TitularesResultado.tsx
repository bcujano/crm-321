'use client'

// Resultado de la prueba de titulares en la pestaña Landing: inscritos por titular.
import { useEffect, useState } from 'react'
import { acaFetch } from '@/lib/academy/cliente'

export default function TitularesResultado({ cursoId, titulares }: { cursoId: string; titulares: string[] }) {
  const [n, setN] = useState<Record<string, number> | null>(null)
  useEffect(() => { acaFetch<{ inscritos: Record<string, number> }>(`/api/academy/cursos/${cursoId}/titulares`).then((r) => setN(r.inscritos)).catch(() => setN({})) }, [cursoId])
  const total = Object.values(n || {}).reduce((t, x) => t + x, 0)
  return (
    <div className="rounded-xl bg-surface-alt/60 p-3 text-xs">
      <p className="font-medium">Resultado de la prueba <span className="font-normal text-text-muted">· inscritos que vieron cada titular (guarda los cambios para activarla)</span></p>
      <ul className="mt-2 grid gap-1.5">
        {titulares.filter(Boolean).map((t, i) => (
          <li key={i} className="flex items-start justify-between gap-3"><span className="min-w-0">{i === 0 ? 'Principal' : `Alternativa ${i}`}: <span className="text-text-muted">{t}</span></span><b className="shrink-0 tabular-nums">{n ? n[i] || 0 : '…'}</b></li>
        ))}
      </ul>
      <p className="mt-2 text-text-muted">{total < 100 ? `Faltan datos: con ${total} inscritos todavía no se puede decir cuál gana (hacen falta cerca de 100 a 200).` : 'Ya hay una base razonable para comparar.'} Las visitas por titular se ven en Meta (Administrador de eventos → parámetro titular_variante).</p>
    </div>
  )
}
