'use client'

// Piezas de la pestaña «Ebooks»: autor y logo del ebook, y la vista previa (se ve el ebook tal como va quedando ANTES de generar el definitivo).
import { useEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, Eye, Loader2, Lock, RefreshCw, Sparkles } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import SubirImagen from './SubirImagen'

export interface OrigenMarca {
  efectivo: { autor: { nombre: string; titulo: string; bio: string; foto?: string }; autorOrigen: 'facilitador' | 'marca' | 'personalizado'; logos: { claro?: string; oscuro?: string; origen: 'sistema' | 'personalizado' } } | null
  sistema: { nombre: string; logo_claro: string | null; logo_oscuro: string | null }
  facilitador: { nombre: string; titulo: string; foto_url: string | null } | null
}
export interface ConfigEbook {
  autor?: { modo: 'facilitador' | 'marca' | 'personalizado'; nombre?: string; titulo?: string; bio?: string; foto_url?: string }
  logo?: { modo: 'sistema' | 'personalizado'; logo_fondo_claro?: string; logo_fondo_oscuro?: string }
}
const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
const ORIGEN: Record<string, string> = { facilitador: 'el facilitador del curso', marca: 'la marca de la academia', personalizado: 'un autor personalizado (asignado por el superadmin)' }

/** Autor y logo del ebook. El superadmin puede personalizar ambos; el resto solo elige entre el facilitador y la marca, y el logo es el del sistema. */
export function EbookMarcaAutor({ cursoId, origen, config, esSuper, alGuardar }: { cursoId: string; origen: OrigenMarca; config: ConfigEbook | null; esSuper: boolean; alGuardar: () => void }) {
  const [autor, setAutor] = useState<NonNullable<ConfigEbook['autor']>>(config?.autor || { modo: 'facilitador' })
  const [logo, setLogo] = useState<NonNullable<ConfigEbook['logo']>>(config?.logo || { modo: 'sistema' })
  const [guardando, setGuardando] = useState(false)
  const ef = origen.efectivo
  async function guardar() {
    setGuardando(true)
    try {
      await acaFetch(`/api/academy/cursos/${cursoId}/ebook`, { body: { accion: 'config', autor, ...(esSuper ? { logo } : {}) } })
      toast.success('Guardado: la vista previa se actualiza')
      alGuardar()
    } catch (e) { toast.error((e as Error).message) }
    setGuardando(false)
  }
  const opcion = (modo: 'facilitador' | 'marca' | 'personalizado', nombre: string, detalle: string) => (
    <label className={`flex cursor-pointer gap-2 rounded-lg border p-3 text-sm ${autor.modo === modo ? 'border-accent bg-accent/5' : 'border-border'}`}>
      <input type="radio" name={`autor-${cursoId}`} checked={autor.modo === modo} onChange={() => setAutor({ ...autor, modo })} className="mt-1" />
      <span><b className="block">{nombre}</b><span className="text-xs text-text-muted">{detalle}</span></span>
    </label>
  )
  return (
    <div className="bg-white rounded-xl border border-border p-5 grid gap-4">
      <div>
        <h3 className="font-semibold text-sm">Autor y logo del ebook</h3>
        <p className="text-xs text-text-muted mt-1">Hoy el ebook sale firmado por <b>{ef ? ef.autor.nombre : '—'}</b> ({ORIGEN[ef?.autorOrigen || 'facilitador']}) y con el logo {ef?.logos.origen === 'personalizado' ? 'que asignó el superadmin' : 'del sistema'}.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {opcion('facilitador', origen.facilitador?.nombre || 'Facilitador del curso', origen.facilitador?.titulo || 'El autor es quien dicta el curso (su nombre, cargo y biografía de Facilitadores).')}
        {opcion('marca', origen.sistema.nombre, 'El ebook lo firma la academia, sin persona. Útil para material institucional.')}
        {esSuper ? opcion('personalizado', 'Otro autor', 'Un nombre, cargo, biografía y foto distintos, solo para este ebook.') : <div className="flex items-start gap-2 rounded-lg border border-dashed border-border p-3 text-xs text-text-muted"><Lock size={13} className="mt-0.5 shrink-0" /> Un autor personalizado solo lo asigna el superadmin.</div>}
      </div>
      {esSuper && autor.modo === 'personalizado' && (
        <div className="grid gap-3 sm:grid-cols-2 rounded-xl bg-surface-alt/60 p-4">
          <label className="text-xs text-text-muted">Nombre<input className={`${campo} mt-1`} value={autor.nombre || ''} onChange={(e) => setAutor({ ...autor, nombre: e.target.value })} maxLength={80} /></label>
          <label className="text-xs text-text-muted">Cargo o título<input className={`${campo} mt-1`} value={autor.titulo || ''} onChange={(e) => setAutor({ ...autor, titulo: e.target.value })} maxLength={160} /></label>
          <label className="text-xs text-text-muted sm:col-span-2">Biografía (corta)<textarea className={`${campo} mt-1`} rows={3} value={autor.bio || ''} onChange={(e) => setAutor({ ...autor, bio: e.target.value })} maxLength={700} /></label>
          <div className="sm:col-span-2"><SubirImagen etiqueta="Foto del autor (se ve en el nivel Premium)" valor={autor.foto_url} onChange={(u) => setAutor({ ...autor, foto_url: u })} /></div>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-text-muted mb-1.5">Logo en uso</p>
          <div className="flex gap-2">
            {([['Fondo claro', ef?.logos.claro, '#f8fafc'], ['Fondo oscuro', ef?.logos.oscuro, '#0f172a']] as const).map(([n, u, bg]) => (
              <span key={n} className="flex h-14 w-28 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-lg border border-border text-[9px] text-text-muted" style={{ background: bg }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {u ? <img src={u} alt="" className="max-h-9 max-w-[96px] object-contain" /> : <span>sin logo</span>}{n}
              </span>
            ))}
          </div>
        </div>
        {esSuper ? (
          <div className="grid gap-2">
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={logo.modo === 'personalizado'} onChange={(e) => setLogo({ ...logo, modo: e.target.checked ? 'personalizado' : 'sistema' })} /> Usar un logo distinto al del sistema en este ebook</label>
            {logo.modo === 'personalizado' && (
              <>
                <SubirImagen etiqueta="Logo para fondos claros" valor={logo.logo_fondo_claro} fondo="claro" onChange={(u) => setLogo({ ...logo, logo_fondo_claro: u })} />
                <SubirImagen etiqueta="Logo para fondos oscuros" valor={logo.logo_fondo_oscuro} fondo="oscuro" onChange={(u) => setLogo({ ...logo, logo_fondo_oscuro: u })} />
              </>
            )}
          </div>
        ) : <p className="flex items-start gap-2 text-xs text-text-muted"><Lock size={13} className="mt-0.5 shrink-0" /> El logo del ebook lo asigna el superadmin: tú no puedes cambiarlo; sale con el del sistema.</p>}
      </div>
      <div><button onClick={guardar} disabled={guardando} className="px-3 py-2 text-xs font-medium rounded-lg border border-border hover:border-accent disabled:opacity-50">{guardando ? 'Guardando…' : 'Guardar autor y logo'}</button></div>
    </div>
  )
}

interface Vista { pdf_base64: string; paginas: number; usa_ia: boolean; con_redaccion: boolean; avisos: string[] }
const usd = (n: number) => (n === 0 ? '$0' : n < 0.01 ? `$${n.toFixed(4).replace('.', ',')}` : `$${n.toFixed(3).replace('.', ',')}`)

/** Vista previa del ebook: MISMO espacio que la de la landing (panel fijo a la derecha, con «Abrir» y el marco grande). Se arma sin gastar IA
 *  (con la redacción guardada o con textos de ejemplo) y se actualiza sola al cambiar nivel, estilo, autor o logo. */
export function EbookVistaPrevia({ cursoId, nivel, estilo, version, redaccionAt }: { cursoId: string; nivel: number; estilo: string; version: number; redaccionAt: string | null }) {
  const [vista, setVista] = useState<Vista | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const turno = useRef(0)
  const pdfUrl = useMemo(() => {
    if (!vista) return ''
    const bin = atob(vista.pdf_base64), u8 = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)
    return URL.createObjectURL(new Blob([u8], { type: 'application/pdf' }))
  }, [vista])
  useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl) }, [pdfUrl])

  useEffect(() => {
    if (!estilo) return
    const mio = ++turno.current
    setCargando(true)
    const t = setTimeout(() => {
      acaFetch<Vista>(`/api/academy/cursos/${cursoId}/ebook`, { body: { accion: 'vista_previa', nivel, estilo } })
        .then((r) => { if (mio === turno.current) { setVista(r); setError('') } })
        .catch((e) => { if (mio === turno.current) setError(e.message) })
        .finally(() => { if (mio === turno.current) setCargando(false) })
    }, 700)
    return () => clearTimeout(t)
  }, [cursoId, nivel, estilo, version, redaccionAt])

  return (
    <div className="bg-white rounded-xl border border-border p-3 lg:sticky lg:top-4">
      <div className="flex items-center justify-between px-2 pb-3">
        <h2 className="font-semibold text-sm inline-flex items-center gap-2"><Eye size={15} /> Vista previa del ebook <Ayuda termino="vista_previa" /></h2>
        <span className="inline-flex items-center gap-3">
          {cargando && <Loader2 size={13} className="animate-spin text-text-muted" />}
          {pdfUrl && <a href={pdfUrl} target="_blank" rel="noopener" className="text-sm text-accent inline-flex items-center gap-1">Abrir <ExternalLink size={13} /></a>}
        </span>
      </div>
      <p className="px-2 pb-2 text-xs text-text-muted">Nivel {nivel} · {vista ? `${vista.paginas} páginas` : 'armando…'} · {vista?.usa_ia ? (vista.con_redaccion ? 'con el borrador de IA' : 'textos de la IA como ejemplo') : 'sin IA'}. El diseño, el autor y el logo se ven al instante; no gasta IA.</p>
      {error ? <p className="mx-2 mb-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{error}</p> : null}
      <iframe title="Vista previa del ebook" src={pdfUrl ? `${pdfUrl}#view=FitH` : undefined} className="w-full h-[680px] rounded-lg border border-border bg-white" />
      {vista?.avisos.map((a) => <p key={a} className="px-2 pt-2 text-[11px] text-amber-700">{a}</p>)}
    </div>
  )
}

/** Borrador de IA y botón del definitivo (la vista previa vive aparte, en el panel de la derecha). */
export function EbookControles({ cursoId, nivel, nombreNivel, usaIA, costo, redaccion, alCambiarRedaccion, generar, generando }: {
  cursoId: string; nivel: number; nombreNivel: string; usaIA: boolean; costo: { costo_tipico_usd: number; costo_maximo_usd: number } | null
  redaccion: { generado_at: string; costo_usd: number } | null; alCambiarRedaccion: () => void; generar: (rehacer: boolean) => void; generando: boolean
}) {
  const [redactando, setRedactando] = useState(false)
  async function redactar() {
    setRedactando(true)
    try {
      const r = await acaFetch<{ costo_usd: number }>(`/api/academy/cursos/${cursoId}/ebook`, { body: { accion: 'redactar', nivel, max_usd: costo?.costo_maximo_usd } })
      toast.success(`Borrador redactado · costó ${usd(r.costo_usd)}`)
      alCambiarRedaccion()
    } catch (e) { toast.error((e as Error).message) }
    setRedactando(false)
  }
  return (
    <div className="bg-white rounded-xl border border-border p-5 grid gap-4">
      <div>
        <h3 className="font-semibold text-sm">Del borrador al definitivo · Nivel {nivel} {nombreNivel}</h3>
        <p className="text-xs text-text-muted mt-1">Mira la vista previa a la derecha, ajusta lo que quieras y, cuando te guste, genera el definitivo.</p>
      </div>
      {usaIA && (
        <div className={`rounded-xl border p-3 text-sm ${redaccion ? 'border-emerald-200 bg-emerald-50/60' : 'border-amber-200 bg-amber-50/70'}`}>
          {redaccion ? (
            <p className="text-xs">✓ Con el <b>borrador de IA</b> del {new Date(redaccion.generado_at).toLocaleDateString('es-EC')} (costó {usd(redaccion.costo_usd)}). El definitivo lo reutiliza: no vuelve a gastar.</p>
          ) : (
            <p className="text-xs">Los textos que escribe la IA (bienvenida, ideas clave, listas…) aparecen en la vista previa como <b>ejemplos</b>. Cuando el diseño te guste, pídele el borrador a la IA para ver el ebook con su texto real antes de generarlo.</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button onClick={redactar} disabled={redactando} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium hover:border-accent disabled:opacity-50">
              {redactando ? <Loader2 size={13} className="animate-spin" /> : redaccion ? <RefreshCw size={13} /> : <Sparkles size={13} />} {redaccion ? 'Rehacer el borrador' : 'Redactar el borrador con IA'}
            </button>
            {costo && <span className="text-[11px] text-text-muted">≈ {usd(costo.costo_tipico_usd)} (máximo {usd(costo.costo_maximo_usd)}) con el modelo económico</span>}
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => generar(false)} disabled={generando} className="px-4 py-2 text-sm font-medium rounded-lg bg-accent text-white hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-2">
          {generando ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} Generar el definitivo
        </button>
        <span className="text-xs text-text-muted">{!usaIA ? 'Sin costo de IA.' : redaccion ? 'Sin costo extra: usa el borrador.' : costo ? `Si no hay borrador, la IA lo redacta ahora (≈ ${usd(costo.costo_tipico_usd)}).` : ''} Sube los archivos y los deja en la lista de abajo.</span>
      </div>
    </div>
  )
}
