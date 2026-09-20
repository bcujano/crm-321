'use client'

// Noticias inmobiliarias de Ecuador: lo que mueve el mercado, resumido cada mañana.
import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, Loader2, Newspaper } from 'lucide-react'
import { fetchNoticias, marcarNoticiaUsada } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { PageHeader } from '@/components/ui'

const CATS: Record<string, string> = {
  mercado: 'Mercado', credito_biess: 'Crédito y BIESS', construccion: 'Construcción',
  turismo_airbnb: 'Turismo y Airbnb', normativa: 'Normativa', macro: 'Economía', cargotectura: 'Cargotectura', inversion_diaspora: 'Inversión y diáspora',
}
const fecha = (f: string) => new Date(f + 'T12:00:00').toLocaleDateString('es-EC', { day: 'numeric', month: 'long' })

export default function NoticiasPage() {
  const { isAdmin } = useAuth()
  const [lista, setLista] = useState<any[]>([])
  const [cat, setCat] = useState<string>('')
  const [cargando, setCargando] = useState(true)

  const cargar = useCallback(async () => {
    setCargando(true)
    try { setLista((await fetchNoticias(cat)).noticias || []) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [cat])
  useEffect(() => { cargar() }, [cargar])

  const porFecha = lista.reduce((m: Record<string, any[]>, n) => ({ ...m, [n.fecha]: [...(m[n.fecha] || []), n] }), {})

  return (
    <div>
      <PageHeader eyebrow="Inteligencia de mercado" title="Noticias inmobiliarias"
        subtitle="Lo que pasa en Ecuador y afecta a tus ventas, tus costos y tu contenido. Se actualiza cada mañana." />

      <div className="flex gap-6 border-b border-border mb-5 overflow-x-auto">
        {[{ id: '', label: 'Todas' }, ...Object.entries(CATS).map(([id, label]) => ({ id, label }))].map((t) => (
          <button key={t.id} onClick={() => setCat(t.id)}
            className={`pb-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition ${cat === t.id ? 'border-accent text-text' : 'border-transparent text-text-muted hover:text-text'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {cargando && <div className="flex items-center gap-2 text-sm text-text-muted p-8"><Loader2 size={16} className="animate-spin" /> Cargando…</div>}
      {!cargando && lista.length === 0 && (
        <div className="bg-white rounded-xl border border-border p-10 text-center">
          <Newspaper size={22} className="mx-auto text-text-muted mb-3" />
          <p className="text-sm text-text-muted">Todavía no hay noticias. La primera búsqueda corre mañana a las 6:00.</p>
        </div>
      )}

      {Object.entries(porFecha).map(([f, items]: any) => (
        <div key={f} className="mb-6">
          <p className="eyebrow mb-3">{fecha(f)}</p>
          <div className="space-y-3">
            {items.map((n: any) => (
              <div key={n.id} className="bg-white rounded-xl border border-border p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className="text-xs rounded-full border border-border px-2 py-0.5 text-text-muted">{CATS[n.categoria] || n.categoria}</span>
                      <span className="text-xs text-text-muted">{'★'.repeat(n.relevancia)}</span>
                      <span className="text-xs text-text-muted">· {n.fuente}</span>
                    </div>
                    <p className="font-medium text-sm leading-snug">{n.titulo}</p>
                    <p className="text-sm text-text-muted mt-1.5 whitespace-pre-line">{n.resumen}</p>
                  </div>
                  <a href={n.url} target="_blank" rel="noreferrer" className="shrink-0 text-text-muted hover:text-accent" title="Abrir noticia"><ExternalLink size={16} /></a>
                </div>
                {isAdmin && (
                  <button onClick={async () => { await marcarNoticiaUsada(n.id, !n.usada_en_contenido).catch((e) => toast.error(e.message)); cargar() }}
                    className={`mt-3 text-xs rounded-full border px-2.5 py-1 transition ${n.usada_en_contenido ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'border-border text-text-muted hover:text-text'}`}>
                    {n.usada_en_contenido ? 'Usada en contenido' : 'Marcar para contenido'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
