'use client'

import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUp, CheckCircle2, Loader2 } from 'lucide-react'
import { fetchAgente, preguntarAgente } from '@/lib/api'

export type Mensaje = { rol: 'user' | 'assistant'; contenido: string; acciones?: { tipo: string; detalle: string }[] | null }

// Markdown mínimo (negritas, viñetas, numeración y títulos): suficiente para las respuestas de los gerentes.
function enLinea(texto: string): ReactNode[] {
  return texto.split(/(\*\*[^*]+\*\*)/g).map((t, i) =>
    t.startsWith('**') && t.endsWith('**') ? <strong key={i} className="font-semibold text-text">{t.slice(2, -2)}</strong> : <Fragment key={i}>{t}</Fragment>)
}
export function Markdown({ texto }: { texto: string }) {
  const bloques: ReactNode[] = []
  let lista: { tipo: 'ul' | 'ol'; items: string[] } | null = null
  const cerrar = () => {
    if (!lista) return
    const L = lista
    bloques.push(L.tipo === 'ul'
      ? <ul key={bloques.length} className="list-disc pl-5 space-y-1">{L.items.map((x, i) => <li key={i}>{enLinea(x)}</li>)}</ul>
      : <ol key={bloques.length} className="list-decimal pl-5 space-y-1">{L.items.map((x, i) => <li key={i}>{enLinea(x)}</li>)}</ol>)
    lista = null
  }
  for (const linea of texto.split('\n')) {
    const ul = linea.match(/^\s*[-•*]\s+(.*)/), ol = linea.match(/^\s*\d+[.)]\s+(.*)/), h = linea.match(/^#{1,4}\s+(.*)/)
    if (ul || ol) {
      const tipo = ul ? 'ul' : 'ol'
      if (lista && lista.tipo !== tipo) cerrar()
      lista = lista || { tipo, items: [] }
      lista.items.push((ul || ol)![1])
      continue
    }
    cerrar()
    if (h) bloques.push(<p key={bloques.length} className="font-semibold text-text mt-1">{enLinea(h[1])}</p>)
    else if (linea.trim()) bloques.push(<p key={bloques.length}>{enLinea(linea)}</p>)
  }
  cerrar()
  return <div className="space-y-2">{bloques}</div>
}

export function ChatAgente({ conversacionId, onConversacion, pantalla, departamento, sugerencias, preguntaInicial, compacto }: {
  conversacionId: string | null
  onConversacion: (id: string) => void
  pantalla: string
  departamento?: string
  sugerencias: string[]
  preguntaInicial?: { texto: string; id: number } | null
  compacto?: boolean
}) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [texto, setTexto] = useState('')
  const [pensando, setPensando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fin = useRef<HTMLDivElement>(null)
  const enviada = useRef<number | null>(null)
  const idActual = useRef<string | null>(conversacionId)

  // Cargar el historial cuando se abre una conversación existente.
  useEffect(() => {
    if (conversacionId === idActual.current && mensajes.length) return
    idActual.current = conversacionId
    if (!conversacionId) { setMensajes([]); return }
    fetchAgente(conversacionId).then((r) => setMensajes(r.mensajes || [])).catch(() => setMensajes([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversacionId])

  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [mensajes, pensando])

  async function enviar(pregunta: string) {
    const q = pregunta.trim()
    if (!q || pensando) return
    setTexto(''); setError(null); setPensando(true)
    setMensajes((m) => [...m, { rol: 'user', contenido: q }])
    try {
      const r = await preguntarAgente({ mensaje: q, pantalla, conversacion_id: idActual.current, departamento })
      if (r.conversacion_id !== idActual.current) { idActual.current = r.conversacion_id; onConversacion(r.conversacion_id) }
      setMensajes((m) => [...m, { rol: 'assistant', contenido: r.respuesta, acciones: r.acciones }])
    } catch (e: any) {
      setError(e.message)
    }
    setPensando(false)
  }

  // Pregunta que viene de la barra superior.
  useEffect(() => {
    if (preguntaInicial && preguntaInicial.id !== enviada.current) { enviada.current = preguntaInicial.id; enviar(preguntaInicial.texto) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preguntaInicial])

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className={`flex-1 overflow-y-auto ${compacto ? 'px-5 py-4' : 'px-6 py-6'} space-y-5`}>
        {mensajes.length === 0 && !pensando && (
          <div className="space-y-2 pt-2">
            <p className="eyebrow">Sugerencias</p>
            {sugerencias.map((s) => (
              <button key={s} onClick={() => enviar(s)}
                className="block w-full text-left text-sm rounded-lg border border-border px-3 py-2 hover:border-accent/40 hover:bg-surface-alt transition">
                {s}
              </button>
            ))}
          </div>
        )}
        {mensajes.map((m, i) => m.rol === 'user' ? (
          <div key={i} className="flex justify-end">
            <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary text-white px-4 py-2.5 text-sm whitespace-pre-wrap">{m.contenido}</p>
          </div>
        ) : (
          <div key={i} className="text-sm leading-relaxed text-text/90">
            <Markdown texto={m.contenido} />
            {!!m.acciones?.length && (
              <div className="mt-3 space-y-1">
                {m.acciones.map((a, j) => (
                  <p key={j} className="flex items-center gap-1.5 text-xs text-emerald-700"><CheckCircle2 size={13} /> {a.detalle}</p>
                ))}
              </div>
            )}
          </div>
        ))}
        {pensando && <p className="flex items-center gap-2 text-sm text-text-muted"><Loader2 size={14} className="animate-spin" /> Revisando los datos del CRM…</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div ref={fin} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); enviar(texto) }} className={`border-t border-border ${compacto ? 'p-3' : 'p-4'}`}>
        <div className="flex items-end gap-2 rounded-xl border border-border bg-white px-3 py-2 focus-within:border-accent/50 focus-within:ring-2 focus-within:ring-accent/10">
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={1} placeholder="Escribe tu pregunta…"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(texto) } }}
            className="flex-1 resize-none bg-transparent text-sm outline-none max-h-32 py-1" />
          <button type="submit" disabled={!texto.trim() || pensando} aria-label="Enviar"
            className="rounded-lg bg-accent text-white p-1.5 disabled:opacity-30 transition"><ArrowUp size={16} /></button>
        </div>
      </form>
    </div>
  )
}
