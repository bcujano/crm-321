'use client'

// Pestaña «Ebooks» del curso: elige el nivel (4) y el estilo, ve el costo de IA ANTES de generar y descarga el PDF.
// Un ebook sirve como material gratuito (al inicio o al final del curso) o como producto final para Hotmart o Amazon.
import { useCallback, useEffect, useState } from 'react'
import { BookOpen, Check, Copy, Download, Loader2, Lock, Sparkles } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import type { Lectura } from '@/lib/hoy-lectura'
import type { InfoNivel } from '@/lib/ebook/tipos'
import { EbookControles, EbookMarcaAutor, EbookVistaPrevia, type ConfigEbook, type OrigenMarca } from './EbookPasos'

interface Datos {
  niveles: InfoNivel[]; capitulos: number; estilo_curso: string
  estilos: { id: string; nombre: string; concepto: string; fondo: string; acento: string; panel: string }[]
  costos: Record<string, { costo_tipico_usd: number; costo_maximo_usd: number; modelo: string | null; capitulos: number } | null>
  ebooks: { id: string; nombre: string; url: string; bytes: number | null; etiquetas: string[]; created_at: string }[]
  ficha: { titulo: string; subtitulo: string; descripcion: string; palabras_clave: string[]; categorias: string[]; autor: string; idioma: string; generada_at: string } | null
  costo_ficha: { costo_tipico_usd: number; costo_maximo_usd: number }; checklist: string[]
  es_super: boolean; origen: OrigenMarca; config: ConfigEbook | null; redacciones: Record<string, { generado_at: string; costo_usd: number } | null>
}
const usd = (n: number) => (n === 0 ? '$0' : n < 0.01 ? `$${n.toFixed(4).replace('.', ',')}` : `$${n.toFixed(3).replace('.', ',')}`)
const etq = (e: string[], p: string) => e.find((x) => x.startsWith(p))?.slice(p.length)
const FORMATO: Record<string, string> = { pdf: 'PDF', 'pdf-kdp': 'PDF Amazon KDP 6×9', 'pdf-cubierta': 'Cubierta KDP tapa blanda', epub: 'EPUB', 'png-portada': 'Portada 2:3', 'png-anuncio': 'Mockup anuncio' }

export default function TabEbooks({ cursoId, entrega, cambiarEntrega }: { cursoId: string; entrega?: { medio_id: string; momento: 'inicio' | 'fin' } | null; cambiarEntrega: (v: { medio_id: string; momento: 'inicio' | 'fin' } | null) => void }) {
  const [d, setD] = useState<Datos | null>(null)
  const [nivel, setNivel] = useState(2)
  const [estilo, setEstilo] = useState('')
  const [generando, setGenerando] = useState(false)
  const [haciendoFicha, setHaciendoFicha] = useState(false)
  const [version, setVersion] = useState(0) // sube al guardar autor/logo: la vista previa se vuelve a armar

  const cargar = useCallback(() => acaFetch<Datos>(`/api/academy/cursos/${cursoId}/ebook`).then((r) => { setD(r); setEstilo((e) => e || r.estilo_curso) }).catch((e) => toast.error(e.message)), [cursoId])
  useEffect(() => { void cargar() }, [cargar])

  if (!d) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-text-muted" /></div>
  const info = d.niveles.find((n) => n.nivel === nivel)!
  const costo = d.costos[String(nivel)]

  async function generar(rehacer = false) {
    setGenerando(true)
    try {
      const r = await acaFetch<{ url: string; paginas: number; costo_usd: number }>(`/api/academy/cursos/${cursoId}/ebook`, { body: { accion: 'generar', nivel, estilo, max_usd: costo?.costo_maximo_usd, rehacer } })
      toast.success(`Ebook listo: ${r.paginas} páginas${r.costo_usd ? ` · costó ${usd(r.costo_usd)}` : ''}`)
      await cargar()
    } catch (e) { toast.error((e as Error).message) }
    setGenerando(false)
  }
  async function hacerFicha() {
    setHaciendoFicha(true)
    try { await acaFetch(`/api/academy/cursos/${cursoId}/ebook`, { body: { accion: 'ficha', max_usd: d!.costo_ficha.costo_maximo_usd } }); toast.success('Ficha de venta lista'); await cargar() } catch (e) { toast.error((e as Error).message) }
    setHaciendoFicha(false)
  }
  const copiar = async (u: string) => { try { await navigator.clipboard.writeText(u); toast.success('Enlace copiado') } catch { toast.error('No se pudo copiar') } }

  const lecturas: Lectura[] = []
  if (!d.capitulos) lecturas.push({ titulo: 'Este curso todavía no tiene módulos', texto: 'El ebook se arma con la malla del curso: un capítulo por módulo. Complétala en «Malla y contenido» y vuelve.', fuente: 'Malla del curso.', tono: 'alerta', para: 'Administrador' })
  else if (!d.ebooks.length) lecturas.push({ titulo: 'Un ebook gratuito es el imán más barato del curso', texto: 'Entregarlo al inicio (o al final) da a la persona algo útil de inmediato y deja tu marca en su celular. Empieza con el nivel Estándar: lleva portada con foto y listas de verificación.', fuente: 'Este curso no tiene ebooks generados todavía.', tono: 'oportunidad', para: 'Administrador y marketing', cruzar: { texto: 'Crea el anuncio del ebook', href: `/marketing/vectorial?fuente=curso&id=${cursoId}` } })

  return (
    <div className="grid gap-5">
      <Lecturas items={lecturas} titulo="¿Para qué sirve un ebook del curso?" />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr] items-start">
      <div className="grid gap-5 min-w-0">
      <div className="bg-white rounded-xl border border-border p-5 grid gap-4">
        <div>
          <h2 className="font-semibold inline-flex items-center gap-2"><BookOpen size={18} /> Crear un ebook de este curso <Ayuda termino="ebook_nivel" /></h2>
          <p className="text-xs text-text-muted mt-1">Un capítulo por módulo del curso ({d.capitulos}). Elige hasta dónde quieres llegar: el costo de IA se ve antes de generar y nunca se gasta sin que lo aceptes.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {d.niveles.map((n) => (
            <button key={n.nivel} type="button" disabled={!n.disponible} onClick={() => setNivel(n.nivel)} className={`text-left rounded-xl border p-4 transition ${nivel === n.nivel ? 'border-accent ring-2 ring-accent/20 bg-white' : 'border-border bg-white'} ${n.disponible ? 'hover:border-accent/50' : 'opacity-60 cursor-not-allowed'}`}>
              <span className="flex items-center justify-between"><b className="text-sm">Nivel {n.nivel} · {n.nombre}</b>{!n.disponible && <span className="inline-flex items-center gap-1 text-[11px] text-text-muted"><Lock size={11} /> Próximamente</span>}</span>
              <span className="block text-xs text-text-muted mt-1">{n.resumen}</span>
              <ul className="mt-2 grid gap-0.5 text-xs">{n.incluye.map((x) => <li key={x} className="flex gap-1.5"><Check size={12} className="shrink-0 mt-0.5 text-accent" />{x}</li>)}</ul>
            </button>
          ))}
        </div>
        <div>
          <p className="text-xs font-medium text-text-muted mb-1.5">Estilo <span className="font-normal opacity-70">· los mismos 10 diseños de las landings</span></p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {d.estilos.map((e) => (
              <button key={e.id} type="button" onClick={() => setEstilo(e.id)} title={e.concepto} className={`text-left rounded-lg border p-2 ${estilo === e.id ? 'border-accent ring-1 ring-accent' : 'border-border hover:border-accent/50'}`}>
                <span className="flex h-6 rounded overflow-hidden border border-black/10"><span className="flex-1" style={{ background: e.fondo }} /><span className="w-1/4" style={{ background: e.panel }} /><span className="w-1/4" style={{ background: e.acento }} /></span>
                <span className="block text-[11px] font-medium mt-1">{e.nombre}{e.id === d.estilo_curso ? ' · de la landing' : ''}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <EbookMarcaAutor key={`m-${JSON.stringify(d.config)}`} cursoId={cursoId} origen={d.origen} config={d.config} esSuper={d.es_super} alGuardar={() => { void cargar(); setVersion((v) => v + 1) }} />
      <EbookControles cursoId={cursoId} nivel={nivel} nombreNivel={info.nombre} usaIA={info.usaIA} costo={costo} redaccion={d.redacciones[String(nivel)] || null}
        alCambiarRedaccion={() => void cargar()} generar={(rehacer) => void generar(rehacer)} generando={generando} />

      <div className="bg-white rounded-xl border border-border p-5 grid gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-sm">Ficha de venta · Amazon KDP y Hotmart</h3>
            <p className="text-xs text-text-muted mt-1">Título, descripción, 7 palabras clave y categorías, redactadas solo con lo que dice el curso (sin cifras ni promesas). El precio lo decides tú. Costo de IA ≈ {usd(d.costo_ficha.costo_tipico_usd)} (máximo {usd(d.costo_ficha.costo_maximo_usd)}).</p>
          </div>
          <button onClick={hacerFicha} disabled={haciendoFicha || !d.capitulos} className="px-3 py-2 text-xs font-medium rounded-lg border border-border hover:border-accent disabled:opacity-50 inline-flex items-center gap-2">{haciendoFicha ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} {d.ficha ? 'Rehacer ficha' : 'Crear ficha de venta'}</button>
        </div>
        {d.ficha && (
          <div className="grid gap-2 text-sm">
            {([['Título', d.ficha.titulo], ['Subtítulo', d.ficha.subtitulo], ['Descripción', d.ficha.descripcion], ['Palabras clave (7)', d.ficha.palabras_clave.join('\n')], ['Categorías sugeridas', d.ficha.categorias.join('\n')]] as [string, string][]).map(([k, v]) => (
              <div key={k} className="rounded-lg bg-surface-alt/60 p-3">
                <div className="flex items-center justify-between"><b className="text-xs">{k}</b><button onClick={() => copiar(v)} className="text-[11px] text-accent inline-flex items-center gap-1"><Copy size={11} /> Copiar</button></div>
                <p className="mt-1 whitespace-pre-line text-text-muted">{v || '—'}</p>
              </div>
            ))}
            <p className="text-[11px] text-text-muted">Autor: {d.ficha.autor} · Idioma: {d.ficha.idioma}</p>
          </div>
        )}
        <details className="text-sm"><summary className="cursor-pointer text-xs font-medium">Lista para publicar ({d.checklist.length} pasos)</summary>
          <ul className="mt-2 grid gap-1.5">{d.checklist.map((x) => <li key={x} className="flex gap-2 text-xs"><Check size={12} className="mt-0.5 shrink-0 text-accent" />{x}</li>)}</ul>
        </details>
      </div>

      <div className="bg-white rounded-xl border border-border p-5">
        <h3 className="font-semibold text-sm inline-flex items-center gap-2">Ebooks generados <Ayuda termino="ebook_entrega" /></h3>
        <p className="mt-1 text-xs text-text-muted">Este ebook también aparece en <a href="/academy/ebooks" className="text-accent underline">Ebooks</a>, donde ves todos juntos, creas libros desde cero (con el contenido de este curso si quieres) y mides cuánto dejan como negocio.</p>
        {!d.ebooks.length ? <p className="text-sm text-text-muted mt-2">Todavía no hay ebooks de este curso.</p> : (
          <ul className="mt-3 divide-y divide-border">
            {d.ebooks.map((e) => {
              const activo = entrega?.medio_id === e.id
              const material = ['pdf', 'pdf-kdp', 'epub'].includes(etq(e.etiquetas, 'formato-') || 'pdf')
              return (
                <li key={e.id} className="py-3 flex flex-wrap items-center gap-3 justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{e.nombre}</p>
                    <p className="text-[11px] text-text-muted">Nivel {etq(e.etiquetas, 'nivel-')} · estilo {etq(e.etiquetas, 'estilo-')} · {FORMATO[etq(e.etiquetas, 'formato-') || 'pdf'] || 'PDF'} · {etq(e.etiquetas, 'paginas-')} páginas · {e.bytes ? `${Math.round(e.bytes / 1024)} KB` : ''} · {new Date(e.created_at).toLocaleDateString('es-EC')}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a href={e.url} target="_blank" rel="noopener" className="px-3 py-1.5 text-xs rounded-lg border border-border hover:border-accent inline-flex items-center gap-1.5"><Download size={13} /> Abrir {etq(e.etiquetas, 'formato-')?.startsWith('png') ? 'imagen' : etq(e.etiquetas, 'formato-') === 'epub' ? 'EPUB' : 'PDF'}</a>
                    <button onClick={() => copiar(e.url)} className="px-3 py-1.5 text-xs rounded-lg border border-border hover:border-accent inline-flex items-center gap-1.5"><Copy size={13} /> Copiar enlace</button>
                    {material && <select value={activo ? entrega!.momento : ''} onChange={(ev) => cambiarEntrega(ev.target.value ? { medio_id: e.id, momento: ev.target.value as 'inicio' | 'fin' } : null)} className="rounded-lg border border-border px-2 py-1.5 text-xs bg-white">
                      <option value="">No entregar como material</option><option value="inicio">Material gratis al inicio</option><option value="fin">Material gratis al final</option>
                    </select>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <p className="text-[11px] text-text-muted mt-3">Lo elegido en «material gratis» se guarda con el curso (botón Guardar de arriba). Por la regla de WhatsApp primero, el enlace se entrega dentro de la conversación que abre la persona, nunca como mensaje inicial.</p>
      </div>
      </div>
      <EbookVistaPrevia cursoId={cursoId} nivel={nivel} estilo={estilo} version={version} redaccionAt={d.redacciones[String(nivel)]?.generado_at || null} />
      </div>
    </div>
  )
}
