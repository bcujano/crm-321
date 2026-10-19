'use client'

// Estudio de ebooks PRO · Diseño: estilo visual del libro, portada editable con vista previa al instante y vista previa de las páginas.
import { useEffect, useRef, useState } from 'react'
import { Loader2, RotateCcw } from 'lucide-react'
import { ESTILOS_LANDING } from '@/lib/academy/tipos'
import type { PortadaAjustes } from '@/lib/ebook/estudio/tipos'
import { acaFetch } from '@/lib/academy/cliente'
import { boton, botonSec, campo, tarjeta, type Ctx } from './ctx'

export default function Diseno({ ctx }: { ctx: Ctx }) {
  const { libro } = ctx
  const aj: PortadaAjustes = libro.extras?.pro?.portada || {}
  const esq = libro.esquema!
  const [png, setPng] = useState('')
  const [cargando, setCargando] = useState(false)
  const [pdf, setPdf] = useState('')
  const [paginas, setPaginas] = useState(0)
  const seq = useRef(0)
  const set = (c: Partial<PortadaAjustes>) => ctx.editar({ pro: { portada: { ...aj, ...c } } })
  const tipo = libro.extras?.pro?.tipografia || {}
  const setTipo = (c: Partial<NonNullable<typeof tipo>>) => ctx.editar({ pro: { tipografia: { ...tipo, ...c } } })

  // La vista previa de la portada se rehace sola medio segundo después del último cambio (no gasta IA).
  useEffect(() => {
    const mi = ++seq.current
    const t = setTimeout(async () => {
      setCargando(true)
      try { const r = await acaFetch<{ png_base64: string }>(`/api/academy/ebooks-estudio/${libro.id}`, { body: { accion: 'portada_vista', portada: aj } }); if (mi === seq.current) setPng(`data:image/png;base64,${r.png_base64}`) } catch (e) { ctx.fallar((e as Error).message) } finally { if (mi === seq.current) setCargando(false) }
    }, 500)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libro.id, libro.brief.estilo, esq.titulo, esq.subtitulo, libro.brief.autor_nombre, aj.titulo, aj.subtitulo, aj.etiqueta, aj.autor, aj.fondo, aj.acento])

  const verPaginas = async () => {
    const r = await ctx.post({ accion: 'vista_previa' }, 'Armando la vista previa')
    const b64 = r && (r as { pdf_base64?: string }).pdf_base64
    if (!b64) return
    const bin = atob(b64), arr = new Uint8Array(bin.length)
    for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k)
    setPdf(URL.createObjectURL(new Blob([arr], { type: 'application/pdf' }))); setPaginas((r as { paginas?: number }).paginas || 0)
  }
  const vacio = !aj.titulo && !aj.subtitulo && !aj.etiqueta && !aj.autor && !aj.fondo && !aj.acento

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
      <div className="grid gap-4">
        <div className={tarjeta}>
          <h3 className="text-sm font-semibold">Estilo visual del libro</h3>
          <p className="mb-3 mt-1 text-xs text-text-muted">Define la portada, las tipografías y los colores de las páginas. Es el mismo motor de diseño de las landings y de los ebooks de curso.</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {ESTILOS_LANDING.map((e) => <button key={e.id} type="button" onClick={() => ctx.editar({ brief: { ...libro.brief, estilo: e.id } })} className={`rounded-lg border p-3 text-left ${libro.brief.estilo === e.id ? 'border-accent ring-2 ring-accent/20' : 'border-border'}`}><b className="text-sm">{e.nombre}</b><p className="mt-1 text-xs text-text-muted">{e.descripcion}</p></button>)}
          </div>
        </div>
        <div className={`${tarjeta} grid gap-3`}>
          <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Texto del libro</h3>{(tipo.texto || tipo.interlineado || tipo.alinear) && <button className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text" onClick={() => ctx.editar({ pro: { tipografia: {} } })}><RotateCcw size={12} />Volver a lo automático</button>}</div>
          <label className="grid gap-1 text-xs text-text-muted">Tamaño del texto: <b className="text-text">{(tipo.texto || 10.2).toString().replace('.', ',')} pt</b> <span>(el normal es 10,2; mayor tamaño = más páginas)</span><input type="range" min={8.5} max={12.5} step={0.1} value={tipo.texto || 10.2} onChange={(e) => setTipo({ texto: Number(e.target.value) })} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs text-text-muted">Espacio entre líneas<select className={campo} value={tipo.interlineado || 'normal'} onChange={(e) => setTipo({ interlineado: e.target.value as 'normal' })}><option value="compacto">Compacto</option><option value="normal">Normal</option><option value="amplio">Amplio</option></select></label>
            <label className="grid gap-1 text-xs text-text-muted">Alineación<select className={campo} value={tipo.alinear || 'izquierda'} onChange={(e) => setTipo({ alinear: e.target.value as 'izquierda' })}><option value="izquierda">A la izquierda</option><option value="justificado">Justificado</option></select></label>
          </div>
          <p className="text-[11px] text-text-muted">Las tipografías (la fuente) las define el estilo visual de arriba. Se aplica al generar el PDF.</p>
        </div>
        <div className={`${tarjeta} grid gap-3`}>
          <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Portada</h3>{!vacio && <button className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text" onClick={() => ctx.editar({ pro: { portada: {} } })}><RotateCcw size={12} />Volver a lo automático</button>}</div>
          <p className="text-xs text-text-muted">Lo que dejes vacío se toma del título del libro, de la marca y del estilo elegido.</p>
          <label className="grid gap-1 text-xs text-text-muted">Título en la portada<input className={campo} placeholder={esq.titulo} value={aj.titulo || ''} onChange={(e) => set({ titulo: e.target.value })} /></label>
          <label className="grid gap-1 text-xs text-text-muted">Subtítulo<input className={campo} placeholder={esq.subtitulo} value={aj.subtitulo || ''} onChange={(e) => set({ subtitulo: e.target.value })} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs text-text-muted">Etiqueta superior<input className={campo} placeholder="Guía práctica" value={aj.etiqueta || ''} onChange={(e) => set({ etiqueta: e.target.value })} /></label>
            <label className="grid gap-1 text-xs text-text-muted">Autor o marca al pie<input className={campo} placeholder={libro.brief.autor_nombre || 'Marca'} value={aj.autor || ''} onChange={(e) => set({ autor: e.target.value })} /></label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-xs text-text-muted">Color de fondo<input type="color" className="h-10 w-full rounded-lg border border-border" value={aj.fondo || '#111827'} onChange={(e) => set({ fondo: e.target.value })} /></label>
            <label className="grid gap-1 text-xs text-text-muted">Color de acento<input type="color" className="h-10 w-full rounded-lg border border-border" value={aj.acento || '#e8501c'} onChange={(e) => set({ acento: e.target.value })} /></label>
          </div>
          <p className="text-[11px] text-text-muted">Algunos estilos tienen su paleta propia y usan estos colores solo en detalles. El logo de la marca lo pone un administrador desde Configuración.</p>
        </div>
        <div className={tarjeta}>
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-semibold">Páginas del libro</h3><p className="text-xs text-text-muted">Maqueta el libro con tu texto actual para ver cómo queda. No gasta IA.</p></div>
            <button className={botonSec} disabled={!!ctx.ocupado || libro.capitulos.every((c) => !c.redactado)} onClick={verPaginas}>Ver las páginas</button></div>
          {libro.capitulos.every((c) => !c.redactado) && <p className="mt-2 text-xs text-amber-700">Redacta al menos un capítulo para verlo maquetado.</p>}
          {pdf && <><p className="mt-3 text-xs text-text-muted">Vista previa de {paginas} páginas.</p><iframe src={pdf} className="mt-2 h-[640px] w-full rounded-lg border border-border" title="Vista previa del libro" /></>}
        </div>
      </div>
      <div className="grid gap-3 lg:sticky lg:top-4">
        <div className={tarjeta}>
          <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Vista previa de la portada</h3>{cargando && <Loader2 size={14} className="animate-spin text-accent" />}</div>
          {png ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={png} alt="Portada del libro" className="mx-auto w-full max-w-[300px] rounded-md shadow-lg ring-1 ring-black/10" /> : <div className="mx-auto flex aspect-[2/3] w-full max-w-[300px] items-center justify-center rounded-md bg-surface-alt text-xs text-text-muted">Armando la portada…</div>}
          <p className="mt-3 text-center text-[11px] text-text-muted">Relación 2:3 (Kindle). En nivel Premium también salen la cubierta de tapa blanda y el mockup para anuncios.</p>
        </div>
        <button className={boton} onClick={() => ctx.ir('publicar')}>Seguir a Publicar</button>
      </div>
    </div>
  )
}
