'use client'

// Laboratorio de motores: el mismo pedido a varios generadores de imagen, lado a lado, para quedarse con los mejores y descartar el resto.
// Los votos (👍/👎) quedan en este navegador; sirven para ir decidiendo. Las claves se cargan en Vercel (nunca se muestran aquí).
import { useEffect, useState } from 'react'
import { KeyRound, Loader2, ThumbsDown, ThumbsUp } from 'lucide-react'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'

interface Prov { id: string; nombre: string; gratis: string; costo: string; como: string; claves: string[]; configurada: boolean }
interface Res { ok: boolean; imagen?: string; error?: string; ms?: number; costo?: string }
const CLAVE_VOTOS = 'laboratorio_motores_votos'
const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'

function leerVotos(): Record<string, { si: number; no: number }> {
  try { return JSON.parse(localStorage.getItem(CLAVE_VOTOS) || '{}') } catch { return {} }
}

export function Laboratorio() {
  const [provs, setProvs] = useState<Prov[]>([])
  const [prompt, setPrompt] = useState('Fotografía realista vertical de una cabaña de contenedores marítimos naranja y grafito sobre un terreno verde en los valles de Quito, luz de atardecer, sin texto')
  const [elegidos, setElegidos] = useState<string[]>([])
  const [res, setRes] = useState<Record<string, Res | 'cargando'>>({})
  const [votos, setVotos] = useState<Record<string, { si: number; no: number }>>({})
  const [error, setError] = useState('')

  useEffect(() => {
    setVotos(leerVotos())
    acaFetch<{ proveedores: Prov[] }>('/api/marketing/laboratorio')
      .then((d) => { setProvs(d.proveedores); setElegidos(d.proveedores.filter((p) => p.configurada).map((p) => p.id)) })
      .catch((e) => setError((e as Error).message))
  }, [])

  async function probar() {
    if (prompt.trim().length < 4 || !elegidos.length) return
    setRes(Object.fromEntries(elegidos.map((id) => [id, 'cargando' as const])))
    await Promise.all(elegidos.map(async (id) => {
      try {
        const r = await acaFetch<Res>('/api/marketing/laboratorio', { body: { proveedor: id, prompt } })
        setRes((x) => ({ ...x, [id]: r }))
      } catch (e) { setRes((x) => ({ ...x, [id]: { ok: false, error: (e as Error).message } })) }
    }))
  }
  function votar(id: string, v: 'si' | 'no') {
    const n = { ...votos, [id]: { si: (votos[id]?.si || 0) + (v === 'si' ? 1 : 0), no: (votos[id]?.no || 0) + (v === 'no' ? 1 : 0) } }
    setVotos(n); try { localStorage.setItem(CLAVE_VOTOS, JSON.stringify(n)) } catch { /* sin almacenamiento: el voto solo vale para esta vista */ }
    toast.success('Voto anotado')
  }

  if (error) return <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{error}</p>
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 rounded-xl border border-border bg-white p-4">
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Pedido de imagen (el mismo para todos)</span>
          <textarea className={campo} rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={1500} /></label>
        <div className="grid gap-2 sm:grid-cols-2">
          {provs.map((p) => (
            <label key={p.id} className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${p.configurada ? 'border-border' : 'border-dashed border-border opacity-70'}`}>
              <input type="checkbox" className="mt-0.5" checked={elegidos.includes(p.id)} disabled={!p.configurada} onChange={() => setElegidos((e) => e.includes(p.id) ? e.filter((x) => x !== p.id) : [...e, p.id])} />
              <span className="min-w-0">
                <b className="block text-sm">{p.nombre}</b>
                <span className="text-text-muted">{p.gratis} · {p.costo}</span>
                {!p.configurada && <span className="mt-1 flex items-center gap-1 text-amber-700"><KeyRound size={12} /> Falta {p.claves.join(' y ')} en Vercel · se obtiene en {p.como}</span>}
                {votos[p.id] && <span className="mt-1 block text-text-muted">Votos: 👍 {votos[p.id].si} · 👎 {votos[p.id].no}</span>}
              </span>
            </label>
          ))}
        </div>
        <button onClick={probar} disabled={!elegidos.length || Object.values(res).includes('cargando')} className="inline-flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
          {Object.values(res).includes('cargando') && <Loader2 size={15} className="animate-spin" />} Probar con {elegidos.length} motor{elegidos.length === 1 ? '' : 'es'}
        </button>
        <p className="text-[11px] text-text-muted">Los motores de pago cobran centavos por imagen a tu cuenta. Solo el administrador puede usar este laboratorio.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(res).map(([id, r]) => {
          const p = provs.find((x) => x.id === id)
          return (
            <div key={id} className="overflow-hidden rounded-xl border border-border bg-white">
              <div className="flex aspect-[3/4] items-center justify-center bg-surface-alt">
                {r === 'cargando' ? <Loader2 className="animate-spin text-text-muted" /> : r.ok && r.imagen
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={r.imagen} alt={p?.nombre} className="h-full w-full object-contain" />
                  : <p className="p-4 text-center text-xs text-red-700">{r.error || 'Sin imagen'}</p>}
              </div>
              <div className="p-3 text-xs">
                <p className="font-medium">{p?.nombre}</p>
                {r !== 'cargando' && <p className="text-text-muted">{r.ms ? `${(r.ms / 1000).toFixed(1)} s` : ''}{r.costo ? ` · ${r.costo}` : ''}</p>}
                {r !== 'cargando' && r.ok && <div className="mt-2 flex gap-2"><button onClick={() => votar(id, 'si')} className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 hover:border-emerald-500"><ThumbsUp size={12} /> Sirve</button><button onClick={() => votar(id, 'no')} className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 hover:border-red-500"><ThumbsDown size={12} /> Descartar</button></div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
