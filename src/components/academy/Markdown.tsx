// Vista simple de Markdown para los manuales (títulos, listas, negrita, cursiva). Sin dependencias.
import type { ReactNode } from 'react'

function enLinea(t: string): ReactNode[] {
  return t.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean).map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) return <b key={i}>{p.slice(2, -2)}</b>
    if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return <i key={i}>{p.slice(1, -1)}</i>
    return p
  })
}

export default function Markdown({ texto }: { texto: string }) {
  const out: ReactNode[] = []
  let lista: { tipo: 'ul' | 'ol'; items: ReactNode[] } | null = null
  const cierra = () => {
    if (!lista) return
    const items = lista.items
    out.push(lista.tipo === 'ul' ? <ul key={out.length} className="list-disc pl-6 my-2 grid gap-1">{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <ol key={out.length} className="list-decimal pl-6 my-2 grid gap-1">{items.map((x, i) => <li key={i}>{x}</li>)}</ol>)
    lista = null
  }
  for (const cruda of texto.replace(/\r/g, '').split('\n')) {
    const l = cruda.trimEnd()
    if (!l.trim()) { cierra(); continue }
    const h = l.match(/^(#{1,3})\s+(.*)$/)
    if (h) {
      cierra()
      const n = h[1].length
      out.push(n === 1 ? <h1 key={out.length} className="text-2xl font-bold mt-6 mb-2">{enLinea(h[2])}</h1> : n === 2 ? <h2 key={out.length} className="text-xl font-semibold mt-5 mb-2">{enLinea(h[2])}</h2> : <h3 key={out.length} className="text-base font-semibold mt-4 mb-1">{enLinea(h[2])}</h3>)
      continue
    }
    const vi = l.match(/^\s*[-*•]\s+(.*)$/)
    if (vi) { if (!lista || lista.tipo !== 'ul') { cierra(); lista = { tipo: 'ul', items: [] } } lista.items.push(enLinea(vi[1])); continue }
    const nu = l.match(/^\s*\d+[.)]\s+(.*)$/)
    if (nu) { if (!lista || lista.tipo !== 'ol') { cierra(); lista = { tipo: 'ol', items: [] } } lista.items.push(enLinea(nu[1])); continue }
    cierra()
    if (/^---+$/.test(l.trim())) { out.push(<hr key={out.length} className="my-4 border-border" />); continue }
    out.push(<p key={out.length} className="my-2 leading-relaxed">{enLinea(l)}</p>)
  }
  cierra()
  return <div className="text-sm">{out}</div>
}
