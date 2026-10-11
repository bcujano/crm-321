'use client'

// Estudio de ebooks PRO · Calidad: la revisión antes de publicar. Todo son cuentas sobre el libro (nada lo opina un modelo) y cada punto lleva a donde se corrige.
import { AlertTriangle, CheckCircle2, ExternalLink, XCircle } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { NIVELES_LIBRO } from '@/lib/ebook/estudio/tipos'
import { numerosDe, puntajeCalidad, revisarCalidad, type ItemCalidad } from '@/lib/ebook/estudio/calidad'
import { analizarLibro, tuMano } from '@/lib/ebook/estudio/humanidad'
import { botonSec, miles, tarjeta, type Ctx } from './ctx'

const ICONO = { ok: <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />, aviso: <AlertTriangle size={15} className="shrink-0 text-amber-600" />, falta: <XCircle size={15} className="shrink-0 text-red-600" /> }
/** Fuentes de los datos aprobados, una vez por enlace (misma regla que usa el PDF). */
const fuentesDe = (hs: { aprobado: boolean; fuente: string; url: string; anio: string; dato: string }[]) => {
  const vistos = new Set<string>()
  return hs.filter((h) => h.aprobado && !vistos.has(h.url) && !!vistos.add(h.url)).map((h) => ({ texto: `${h.fuente}${h.anio ? ` (${h.anio})` : ''} — ${h.dato}`, url: h.url }))
}
const ORDEN: ItemCalidad['nivel'][] = ['falta', 'aviso', 'ok']
const TITULO = { falta: 'Por resolver antes de publicar', aviso: 'Conviene revisar', ok: 'Todo bien aquí' }

export default function Calidad({ ctx }: { ctx: Ctx }) {
  const { libro } = ctx
  const items = revisarCalidad(libro), pts = puntajeCalidad(items), n = numerosDe(libro), nivel = NIVELES_LIBRO[libro.brief.nivel]
  const color = pts >= 85 ? 'text-emerald-600' : pts >= 60 ? 'text-amber-600' : 'text-red-600'
  const fuentes = fuentesDe(libro.hechos || [])
  return (
    <div className="grid gap-4">
      <div className={`${tarjeta} flex flex-wrap items-center gap-6`}>
        <div><p className="eyebrow inline-flex items-center gap-1">Calidad del libro <Ayuda termino="ebook_calidad" /></p><p className={`text-5xl font-semibold tabular-nums ${color}`}>{pts}<span className="text-xl text-text-muted"> / 100</span></p></div>
        <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
          <span><b>{n.redactados}/{n.capitulos}</b> <span className="text-text-muted">capítulos</span></span>
          <span><b>{miles(n.palabras)}</b> <span className="text-text-muted">palabras</span></span>
          <span><b>{n.minutos}</b> <span className="text-text-muted">min de lectura</span></span>
          <span><b>≈ {n.paginas_aprox}</b> <span className="text-text-muted">páginas</span></span>
        </div>
      </div>

      {ORDEN.map((nv) => {
        const lista = items.filter((i) => i.nivel === nv)
        if (!lista.length) return null
        return (
          <div key={nv} className={tarjeta}>
            <h3 className="mb-2 text-sm font-semibold">{TITULO[nv]} <span className="font-normal text-text-muted">({lista.length})</span></h3>
            <ul className="grid gap-1.5">{lista.map((i) => (
              <li key={i.id} className="flex items-start gap-2 text-sm">{ICONO[i.nivel]}<span className="flex-1">{i.texto}</span>
                {i.ir && i.nivel !== 'ok' && <button className="shrink-0 text-xs text-accent underline" onClick={() => ctx.ir(i.ir!, i.capitulo !== undefined && i.capitulo >= 0 ? i.capitulo : undefined)}>Corregir</button>}</li>))}</ul>
          </div>
        )
      })}

      {n.redactados > 0 && (() => {
        const h = analizarLibro(libro.capitulos), mano = tuMano(libro.capitulos)
        const col = (v: number) => (v >= 80 ? 'bg-emerald-500' : v >= 60 ? 'bg-amber-500' : 'bg-red-500')
        return (
          <div className={tarjeta}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h3 className="inline-flex items-center gap-1 text-sm font-semibold">Humanidad del texto <Ayuda termino="ebook_humanidad" /></h3><p className="mt-0.5 text-xs text-text-muted">Qué tanto suena a una persona y no a plantilla. Es una cuenta sobre el texto, no un detector de IA.</p></div>
              <p className={`text-3xl font-semibold tabular-nums ${h.global >= 80 ? 'text-emerald-600' : h.global >= 60 ? 'text-amber-600' : 'text-red-600'}`}>{h.global}<span className="text-base text-text-muted"> / 100</span></p>
            </div>
            <div className="mt-3 grid gap-1.5">
              {libro.capitulos.map((c, i) => { const a = h.porCapitulo[i]; return (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_140px_auto] items-center gap-3 text-xs">
                  <span className="truncate">{String(i + 1).padStart(2, '0')} {c.titulo}</span>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-alt"><div className={`h-full ${col(a.puntaje)}`} style={{ width: `${c.redactado ? a.puntaje : 0}%` }} /></div>
                  <button className="w-20 text-right tabular-nums text-accent underline" onClick={() => ctx.ir('escribir', i)}>{c.redactado ? a.puntaje : '—'}</button>
                </div>) })}
            </div>
            {h.muletillas.length > 0 && <p className="mt-3 text-xs text-text-muted">Muletillas más repetidas: {h.muletillas.slice(0, 6).map((m) => `${m.texto} ×${m.veces}`).join(' · ')}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-border pt-3 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold">Tu mano en el texto <Ayuda termino="ebook_tu_mano" /></span>
              {mano.sinBase ? <span className="text-text-muted">No se puede calcular: los capítulos se redactaron antes de que existiera esta medida. Los que redactes o rehagas desde ahora sí cuentan.</span> : <span><b className="text-base tabular-nums">{mano.pct} %</b> <span className="text-text-muted">de los párrafos los escribiste o corregiste tú ({miles(mano.palabras_tuyas)} de {miles(mano.palabras)} palabras)</span></span>}
            </div>
          </div>
        )
      })()}

      <div className={tarjeta}>
        <h3 className="mb-2 text-sm font-semibold">Mapa de capítulos</h3>
        <p className="mb-3 text-xs text-text-muted">El largo de cada capítulo frente a lo que apunta el nivel {nivel.nombre} (unas {miles(nivel.palabras)} palabras), y qué lleva cada uno.</p>
        <div className="overflow-x-auto"><table className="w-full text-xs">
          <thead><tr className="text-left text-[10px] uppercase tracking-wider text-text-muted"><th className="py-1 pr-3">Capítulo</th><th className="px-2">Largo</th><th className="px-2 text-center">Bloques</th><th className="px-2 text-center">Ejercicio</th><th className="px-2 text-center">Caso</th><th className="px-2 text-center">Imagen</th><th /></tr></thead>
          <tbody>{libro.capitulos.map((c, i) => { const p = n.por_capitulo[i]; return (
            <tr key={i} className="border-t border-border/70"><td className="py-1.5 pr-3 font-medium">{String(i + 1).padStart(2, '0')} {c.titulo}</td>
              <td className="px-2"><div className="flex items-center gap-2"><div className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-alt"><div className={`h-full ${p.palabras < nivel.palabras * 0.6 || p.palabras > nivel.palabras * 1.9 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, (p.palabras / (nivel.palabras * 1.5)) * 100)}%` }} /></div><span className="tabular-nums">{c.redactado ? miles(p.palabras) : '—'}</span></div></td>
              <td className="px-2 text-center tabular-nums">{p.bloques || '—'}</td><td className="px-2 text-center">{p.con_ejercicio ? '✓' : '—'}</td><td className="px-2 text-center">{p.con_caso ? '✓' : '—'}</td><td className="px-2 text-center">{p.con_imagen ? '✓' : '—'}</td>
              <td className="text-right"><button className="text-accent underline" onClick={() => ctx.ir('escribir', i)}>Abrir</button></td></tr>) })}</tbody>
        </table></div>
      </div>

      <div className={tarjeta}>
        <h3 className="mb-1 text-sm font-semibold">Fuentes del libro ({fuentes.length}) <Ayuda termino="ebook_dato_verificado" /></h3>
        <p className="mb-2 text-xs text-text-muted">Son los datos que aprobaste. Aparecen al final del libro con su enlace.</p>
        {fuentes.length === 0 ? <p className="text-xs text-text-muted">No hay datos con fuente. El libro no tiene estadísticas; si las quieres, búscalas en Investigación.</p> : <ul className="grid gap-1 text-xs">{fuentes.map((f) => <li key={f.url}>{f.texto} <a href={f.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-accent underline">ver<ExternalLink size={10} /></a></li>)}</ul>}
        <div className="mt-3"><button className={botonSec} onClick={() => ctx.ir('datos')}>Ir a Investigación</button></div>
      </div>
    </div>
  )
}
