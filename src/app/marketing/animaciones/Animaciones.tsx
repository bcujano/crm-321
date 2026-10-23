'use client'

// MARKETING → ANIMACIONES. La IA escribe la animación como código (HTML + CSS + SVG, sin scripts) con las reglas de movimiento de un estudio profesional.
// Se ve al instante en una ventana aislada, se afina con una instrucción ("hazlo más lento", "el botón más grande"), se guarda y se descarga.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, Loader2, RotateCcw, Save, Sparkles, Trash2, Wand2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { exportarMp4, puedeExportarMp4 } from '@/lib/animacion/exportar-mp4'

type Formato = 'cuadrado' | 'vertical' | 'horizontal' | 'banner'
const FORMATOS: Record<Formato, { nombre: string; w: number; h: number }> = {
  cuadrado: { nombre: 'Cuadrado 1:1 (feed)', w: 1080, h: 1080 }, vertical: { nombre: 'Vertical 9:16 (reel, historia)', w: 1080, h: 1920 },
  horizontal: { nombre: 'Horizontal 16:9 (video, portada)', w: 1920, h: 1080 }, banner: { nombre: 'Banner 1.91:1 (anuncio, enlace)', w: 1200, h: 628 },
}
interface Guardada { id: string; created_at: string; nombre: string; formato: Formato; brief: string; html: string; costo_usd: number }
const usd = (n: number) => `$${n.toFixed(n < 0.01 ? 4 : 3).replace('.', ',')}`
const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
const etiqueta = 'block text-xs font-medium text-text-muted mb-1'
const IDEAS = [
  { n: 'Anuncio de curso', b: 'Anuncio animado de un curso: entra el titular, aparece la fecha y el precio, y cierra con un botón que pulsa suavemente.' },
  { n: 'Lanzamiento de proyecto', b: 'Presentación de un proyecto inmobiliario: línea de edificio que se dibuja, el nombre aparece letra a letra y una insignia con la ubicación.' },
  { n: 'Cuenta regresiva', b: 'Cuenta regresiva elegante de días, horas y minutos para un evento, con números que se voltean y un destello suave en el acento.' },
  { n: 'Dato destacado', b: 'Un dato grande que cuenta de cero a su valor, con una barra de progreso que se llena y una frase de apoyo debajo.' },
]

export function AnimacionesCuerpo({ briefInicial = '', disparo = 0 }: { briefInicial?: string; disparo?: number }) {
  const [formato, setFormato] = useState<Formato>('cuadrado')
  const [brief, setBrief] = useState(briefInicial)
  const [textos, setTextos] = useState('')
  const [marca, setMarca] = useState({ nombre: '', fondo: '#0f172a', texto: '#ffffff', acento: '#e8501c', tipografia: 'moderna' })
  const [html, setHtml] = useState('')
  const [meta, setMeta] = useState<{ costo: number; modelo: string } | null>(null)
  const [ajuste, setAjuste] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [proveedor, setProveedor] = useState<string | null>(null)
  const [sinTabla, setSinTabla] = useState(false)
  const [guardadas, setGuardadas] = useState<Guardada[]>([])
  const [nombre, setNombre] = useState('')
  const [rep, setRep] = useState(0)
  const [progreso, setProgreso] = useState<number | null>(null)
  const caja = useRef<HTMLDivElement>(null)
  const [ancho, setAncho] = useState(520)

  const cargar = useCallback(async () => {
    try { const d = await acaFetch<{ proveedor: string | null; sin_tabla: boolean; animaciones: Guardada[] }>('/api/marketing/animaciones'); setProveedor(d.proveedor); setSinTabla(d.sin_tabla); setGuardadas(d.animaciones) } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])
  useEffect(() => {
    const ro = new ResizeObserver(() => { if (caja.current) setAncho(caja.current.clientWidth) })
    if (caja.current) { ro.observe(caja.current); setAncho(caja.current.clientWidth) }
    return () => ro.disconnect()
  }, [])

  const f = FORMATOS[formato]
  const escala = Math.min(1, ancho / f.w)
  const altoVista = Math.min(560, f.h * escala)
  const escalaFinal = Math.min(escala, altoVista / f.h)

  async function generar(conAjuste: boolean) {
    setOcupado('generar')
    try {
      const r = await acaFetch<{ html: string; costo_usd: number; modelo: string; aviso?: string }>('/api/marketing/animaciones', { body: { accion: 'generar', brief, textos, formato, marca, ...(conAjuste ? { previo: html, ajuste } : {}) } })
      setHtml(r.html); setMeta((m) => ({ costo: (conAjuste && m ? m.costo : 0) + r.costo_usd, modelo: r.modelo })); setRep((x) => x + 1); if (conAjuste) setAjuste('')
      toast.success(r.aviso || 'Animación lista')
    } catch (e) { toast.error((e as Error).message) } finally { setOcupado('') }
  }
  async function guardar() {
    setOcupado('guardar')
    try { await acaFetch('/api/marketing/animaciones', { body: { accion: 'guardar', html, formato, brief, marca, nombre: nombre || marca.nombre || brief.slice(0, 40), modelo: meta?.modelo, costo_usd: meta?.costo } }); toast.success('Guardada'); setNombre(''); cargar() } catch (e) { toast.error((e as Error).message) } finally { setOcupado('') }
  }
  const descargar = (h: string, n: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([h], { type: 'text/html;charset=utf-8' })); a.download = `${n.replace(/[^\w-]+/g, '-').toLowerCase() || 'animacion'}.html`; a.click() }
  async function aMp4() {
    setProgreso(0)
    try {
      const blob = await exportarMp4(html, f.w, f.h, { alProgreso: setProgreso })
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${(nombre || marca.nombre || 'animacion').replace(/[^\w-]+/g, '-').toLowerCase()}.mp4`; a.click()
      toast.success('MP4 listo')
    } catch (e) { toast.error((e as Error).message) } finally { setProgreso(null) }
  }
  useEffect(() => { if (briefInicial) setBrief(briefInicial) }, [briefInicial])
  // «Crear animación» desde el encabezado compartido: genera en cuanto cambia el contador.
  useEffect(() => { if (disparo > 0 && briefInicial.trim().length >= 8 && proveedor) generar(false) }, [disparo]) // eslint-disable-line react-hooks/exhaustive-deps
  const srcDoc = useMemo(() => html, [html, rep])

  return (
    <div>
      {!proveedor && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Falta la clave de la IA en el servidor. Pide al administrador agregar <b>ANTHROPIC_API_KEY</b> en Vercel.</p>}
      {proveedor === 'openai' && <p className="mb-4 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900">Funcionando con el modelo de respaldo. Con la clave de Anthropic (Claude) las animaciones salen con mejor criterio de diseño.</p>}
      {sinTabla && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Para guardar animaciones falta activar una tabla (migración 053).</p>}

      <div className="grid items-start gap-5 lg:grid-cols-[380px_1fr]">
        <div className="grid gap-3 rounded-xl border border-border bg-white p-4">
          <div className="flex flex-wrap gap-1.5">{IDEAS.map((i) => <button key={i.n} onClick={() => setBrief(i.b)} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-text-muted hover:border-accent hover:text-text">{i.n}</button>)}</div>
          <label className="block"><span className={etiqueta}>¿Qué quieres animar? <Ayuda termino="animacion_codigo" /></span>
            <textarea className={campo} rows={4} value={brief} onChange={(e) => setBrief(e.target.value)} maxLength={1200} placeholder="Ej.: anuncio del taller de prompting, con el titular, la fecha y un botón de inscripción" /></label>
          <label className="block"><span className={etiqueta}>Textos exactos que deben aparecer (uno por línea)</span>
            <textarea className={campo} rows={3} value={textos} onChange={(e) => setTextos(e.target.value)} maxLength={800} placeholder={'Taller de Prompting\n11, 12 y 13 de noviembre\nInscríbete'} /></label>
          <label className="block"><span className={etiqueta}>Formato</span>
            <select className={campo} value={formato} onChange={(e) => setFormato(e.target.value as Formato)}>{(Object.keys(FORMATOS) as Formato[]).map((k) => <option key={k} value={k}>{FORMATOS[k].nombre} · {FORMATOS[k].w}×{FORMATOS[k].h}</option>)}</select></label>
          <div className="grid grid-cols-3 gap-2">
            {([['fondo', 'Fondo'], ['texto', 'Texto'], ['acento', 'Acento']] as const).map(([k, n]) => <label key={k} className="block"><span className={etiqueta}>{n}</span><input type="color" className="h-9 w-full rounded-lg border border-border" value={marca[k]} onChange={(e) => setMarca({ ...marca, [k]: e.target.value })} /></label>)}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block"><span className={etiqueta}>Marca</span><input className={campo} value={marca.nombre} onChange={(e) => setMarca({ ...marca, nombre: e.target.value })} maxLength={60} /></label>
            <label className="block"><span className={etiqueta}>Tipografía</span><select className={campo} value={marca.tipografia} onChange={(e) => setMarca({ ...marca, tipografia: e.target.value })}><option value="moderna">Moderna</option><option value="editorial">Editorial</option><option value="tecnologica">Tecnológica</option></select></label>
          </div>
          <button onClick={() => generar(false)} disabled={!!ocupado || !proveedor || brief.trim().length < 8} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
            {ocupado === 'generar' && !html ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} {html ? 'Crear otra desde cero' : 'Crear animación'}
          </button>
          <p className="text-[11px] text-text-muted">Cada versión cuesta centavos (se muestra el costo real). La IA no inventa cifras: solo mueve los textos que le das.</p>
        </div>

        <div className="grid gap-3">
          <div ref={caja} className="rounded-xl border border-border bg-surface-alt/50 p-3">
            {html ? (
              <div className="mx-auto overflow-hidden rounded-lg shadow-lg ring-1 ring-black/10" style={{ width: f.w * escalaFinal, height: f.h * escalaFinal }}>
                <iframe key={rep} title="Vista previa de la animación" sandbox="" srcDoc={srcDoc} style={{ width: f.w, height: f.h, border: 0, transform: `scale(${escalaFinal})`, transformOrigin: 'top left' }} />
              </div>
            ) : <div className="flex h-72 items-center justify-center text-sm text-text-muted">La vista previa aparece aquí.</div>}
          </div>
          {html && (
            <div className="grid gap-3 rounded-xl border border-border bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={() => setRep((x) => x + 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><RotateCcw size={13} /> Repetir</button>
                <button onClick={() => descargar(html, nombre || marca.nombre || 'animacion')} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent"><Download size={13} /> Descargar HTML</button>
                <button onClick={aMp4} disabled={progreso !== null || !puedeExportarMp4()} title={puedeExportarMp4() ? 'Crea un video MP4 en tu navegador (30 fps)' : 'Usa Chrome o Edge para exportar a MP4'} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent disabled:opacity-50">{progreso !== null ? <><Loader2 size={13} className="animate-spin" /> Creando MP4 {Math.round(progreso * 100)} %</> : <><Download size={13} /> Descargar MP4</>}</button>
                {meta && <span className="text-[11px] text-text-muted">Costo acumulado de esta pieza: {usd(meta.costo)} · {meta.modelo}</span>}
              </div>
              <div className="flex gap-2">
                <input className={campo} value={ajuste} onChange={(e) => setAjuste(e.target.value)} placeholder="Afínala: «más lenta», «el botón más grande», «agrega un destello al precio»…" maxLength={600} />
                <button onClick={() => generar(true)} disabled={!!ocupado || !ajuste.trim()} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-white disabled:opacity-50">{ocupado === 'generar' ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />} Aplicar</button>
              </div>
              <div className="flex gap-2">
                <input className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre para guardarla" maxLength={80} />
                <button onClick={guardar} disabled={!!ocupado} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs hover:border-accent disabled:opacity-50"><Save size={13} /> Guardar</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {!!guardadas.length && (
        <div className="mt-6">
          <h3 className="mb-2 text-sm font-semibold">Guardadas ({guardadas.length})</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {guardadas.map((g) => {
              const gf = FORMATOS[g.formato] || FORMATOS.cuadrado, w = 220, e = w / gf.w
              return (
                <div key={g.id} className="rounded-xl border border-border bg-white p-3">
                  <div className="mx-auto overflow-hidden rounded-md ring-1 ring-black/10" style={{ width: w, height: Math.min(260, gf.h * e) }}>
                    <iframe title={g.nombre} sandbox="" srcDoc={g.html} style={{ width: gf.w, height: gf.h, border: 0, transform: `scale(${e})`, transformOrigin: 'top left' }} />
                  </div>
                  <p className="mt-2 truncate text-sm font-medium">{g.nombre}</p>
                  <p className="text-[11px] text-text-muted">{gf.nombre} · {usd(g.costo_usd)}</p>
                  <div className="mt-2 flex gap-2 text-xs">
                    <button onClick={() => { setHtml(g.html); setFormato(g.formato); setBrief(g.brief || ''); setRep((x) => x + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }} className="text-accent underline">Abrir</button>
                    <button onClick={() => descargar(g.html, g.nombre)} className="text-text-muted underline">Descargar</button>
                    <button onClick={async () => { if (confirm('¿Borrar esta animación?')) { await acaFetch('/api/marketing/animaciones', { body: { accion: 'borrar', id: g.id } }); cargar() } }} className="ml-auto text-red-600" aria-label="Borrar"><Trash2 size={13} /></button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
