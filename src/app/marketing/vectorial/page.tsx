'use client'

// MARKETING → DISEÑO VECTORIAL. Arma piezas de anuncio (SVG editable + PNG para Meta) de TODO lo que se publicita: cursos de Academy,
// propiedades, administración Airbnb, productos y servicios del Catálogo. Datos y precios salen de la base; los 10 estilos son los de las
// landings. La IA solo propone textos. Academy la abre con ?fuente=curso&id=<id> desde la ficha del curso.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Download, Loader2, Sparkles, Wand2 } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { lecturasPieza } from '@/lib/lecturas-vectorial'
import { toast } from '@/lib/toast'
import { ESTILOS } from '@/lib/vectorial/estilos'
import type { PiezaGuardada } from '@/lib/marketing/piezas'
import { FORMATOS, PLANTILLAS, type BaseAnuncio, type DatosAnuncio, type FormatoId, type FuenteAnuncio, type MarcaVec, type PlantillaId } from '@/lib/vectorial/tipos'

interface Propuesta { titular: string; subtitulo?: string; etiqueta?: string; cta?: string; puntos?: string[] }

const MARCA_INICIAL: MarcaVec = { nombre: '', fondo: '#0f172a', texto: '#ffffff', acento: '#e8501c', tipografia: 'inter' }
const TIPOGRAFIAS: Record<string, string> = { inter: 'Moderna (Inter)', fraunces: 'Editorial (Fraunces)', grotesk: 'Tecnológica (Space Grotesk)' }
const usd = (n: number) => (n < 0.01 ? `$${n.toFixed(4).replace('.', ',')}` : `$${n.toFixed(3).replace('.', ',')}`)

const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
const etiqueta = 'block text-xs font-medium text-text-muted mb-1'

function Campo({ nombre, valor, onChange, max, ayuda, area }: { nombre: string; valor?: string; onChange: (v: string) => void; max?: number; ayuda?: string; area?: boolean }) {
  return (
    <label className="block">
      <span className={etiqueta}>{nombre} {ayuda && <Ayuda termino={ayuda} />}{max ? <span className="font-normal opacity-60"> · {(valor || '').length}/{max}</span> : null}</span>
      {area
        ? <textarea className={campo} rows={2} value={valor || ''} maxLength={max} onChange={(e) => onChange(e.target.value)} />
        : <input className={campo} value={valor || ''} maxLength={max} onChange={(e) => onChange(e.target.value)} />}
    </label>
  )
}

function Vectorial() {
  const params = useSearchParams()
  const [fuentes, setFuentes] = useState<{ grupos: Record<string, string>; fuentes: FuenteAnuncio[] } | null>(null)
  const inicial = params.get('fuente') && params.get('id') ? `${params.get('fuente')}:${params.get('id')}` : params.get('curso') ? `curso:${params.get('curso')}` : ''
  const [sel, setSel] = useState(inicial)
  const [base, setBase] = useState<BaseAnuncio | null>(null)
  const [plantilla, setPlantilla] = useState<PlantillaId>('oferta')
  const [formato, setFormato] = useState<FormatoId>('cuadrado')
  const [estilo, setEstilo] = useState<string>('conversion')
  const [acentoMarca, setAcentoMarca] = useState(false)
  const [marca, setMarca] = useState<MarcaVec>(MARCA_INICIAL)
  const [datos, setDatos] = useState<DatosAnuncio>({ titular: '', cta: 'Escríbenos por WhatsApp' })
  const [vista, setVista] = useState<{ svg: string; avisos: string[] } | null>(null)
  const [dibujando, setDibujando] = useState(false)
  const [error, setError] = useState('')
  const [propuestas, setPropuestas] = useState<Propuesta[]>([])
  const [idea, setIdea] = useState('')
  const [pensando, setPensando] = useState(false)
  const [costo, setCosto] = useState(0.001)
  const [bajando, setBajando] = useState(false)
  const turno = useRef(0)

  const set = (p: Partial<DatosAnuncio>) => setDatos((d) => ({ ...d, ...p }))
  const [fuenteTipo, fuenteId] = sel.split(':')

  useEffect(() => {
    acaFetch<{ costo_propuesta_usd: { tipico: number } }>('/api/marketing/vectorial?info=1').then((r) => setCosto(r.costo_propuesta_usd.tipico)).catch(() => undefined)
    acaFetch<{ grupos: Record<string, string>; fuentes: FuenteAnuncio[] }>('/api/marketing/vectorial?fuentes=1').then(setFuentes).catch(() => undefined)
  }, [])

  // Al elegir qué anunciar se cargan marca, datos y fotos desde la base.
  useEffect(() => {
    if (!fuenteTipo || !fuenteId) { setBase(null); return }
    acaFetch<BaseAnuncio>(`/api/marketing/vectorial?fuente=${fuenteTipo}&id=${fuenteId}`).then((b) => {
      setBase(b); setMarca(b.marca); setDatos(b.datos); setPropuestas([])
      // Academy → el estilo de su landing es el de la marca; el resto (INMO, catálogo) parte de «Corporativo».
      setEstilo((e) => (b.origen.fuente === 'curso' ? e : e === 'conversion' ? 'corporativo' : e))
    }).catch((e) => toast.error(e.message))
  }, [fuenteTipo, fuenteId])

  const pedido = useMemo(() => ({ accion: 'componer', plantilla, formato, marca, datos, estilo: estilo || undefined, acento_marca: acentoMarca }), [plantilla, formato, marca, datos, estilo, acentoMarca])
  useEffect(() => {
    const mio = ++turno.current
    if (plantilla !== 'cifra' && !datos.titular.trim()) { setVista(null); setError('Escribe el titular para ver la pieza'); setDibujando(false); return }
    setDibujando(true)
    const t = setTimeout(() => {
      acaFetch<{ svg: string; avisos: string[] }>('/api/marketing/vectorial', { body: pedido })
        .then((r) => { if (mio === turno.current) { setVista(r); setError('') } })
        .catch((e) => { if (mio === turno.current) { setError(e.message); setVista(null) } })
        .finally(() => { if (mio === turno.current) setDibujando(false) })
    }, 500)
    return () => clearTimeout(t)
  }, [pedido]) // eslint-disable-line react-hooks/exhaustive-deps

  // Las lecturas miran los colores que de verdad se dibujan (los del estilo, si hay uno).
  const efectiva = useMemo<MarcaVec>(() => { const e = estilo ? ESTILOS[estilo] : null; return e ? { ...marca, fondo: e.fondo, texto: e.texto, acento: acentoMarca ? marca.acento : e.acento } : marca }, [marca, estilo, acentoMarca])
  const lecturas = useMemo(() => lecturasPieza({ plantilla, formato, marca: efectiva, datos, avisos: vista?.avisos || [] }), [plantilla, formato, efectiva, datos, vista])

  const bajar = (nombre: string, blob: Blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) }
  const archivo = (f: FormatoId, ext: string) => `${(base?.origen.nombre || marca.nombre || 'pieza').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-${plantilla}-${estilo || 'marca'}-${f}.${ext}`
  const bajarPng = useCallback(async (f: FormatoId) => {
    const r = await acaFetch<{ png_base64: string }>('/api/marketing/vectorial', { body: { ...pedido, formato: f, png: true } })
    const bin = atob(r.png_base64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)
    bajar(archivo(f, 'png'), new Blob([u8], { type: 'image/png' }))
  }, [pedido, base, marca, plantilla, estilo]) // eslint-disable-line react-hooks/exhaustive-deps
  const bajarTodos = async () => { setBajando(true); try { for (const f of (plantilla === 'portada' ? ['ebook'] : ['cuadrado', 'vertical', 'historia']) as FormatoId[]) { await bajarPng(f); await new Promise((r) => setTimeout(r, 300)) } } catch (e) { toast.error((e as Error).message) } setBajando(false) }

  const [piezas, setPiezas] = useState<PiezaGuardada[]>([])
  const [guardando, setGuardando] = useState(false)
  const [textoLaminas, setTextoLaminas] = useState('')
  const [haciendoCarrusel, setHaciendoCarrusel] = useState(false)
  const [guardandoMarca, setGuardandoMarca] = useState(false)
  const cargarPiezas = useCallback(() => acaFetch<{ piezas: PiezaGuardada[] }>('/api/marketing/vectorial?piezas=1').then((r) => setPiezas(r.piezas)).catch(() => undefined), [])
  useEffect(() => { void cargarPiezas() }, [cargarPiezas])
  // Sin nada elegido, la marca es la de la empresa (guardada en la base); al elegir un curso o una propiedad llega la suya.
  useEffect(() => { if (!sel) acaFetch<MarcaVec>('/api/marketing/vectorial?marca=1').then((m) => setMarca(m)).catch(() => undefined) }, [sel])
  async function guardarPieza() {
    setGuardando(true)
    try { await acaFetch('/api/marketing/vectorial', { body: { ...pedido, accion: 'guardar', nombre: base?.origen.nombre || datos.titular } }); toast.success('Pieza guardada en tu biblioteca'); await cargarPiezas() } catch (e) { toast.error((e as Error).message) }
    setGuardando(false)
  }
  async function guardarMarcaEmpresa() {
    setGuardandoMarca(true)
    try { await acaFetch('/api/marketing/vectorial', { body: { accion: 'marca', marca } }); toast.success('Esta es ahora la marca de la empresa') } catch (e) { toast.error((e as Error).message) }
    setGuardandoMarca(false)
  }
  // Carrusel: una lámina por línea (la primera es la portada); el botón va solo en la última.
  const laminasDe = () => textoLaminas.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const [titular, ...r] = l.split('|'); return { titular: titular.trim(), subtitulo: r.join('|').trim() || undefined } })
  const armarDesdeLista = () => setTextoLaminas([datos.titular, ...(datos.puntos || []).filter(Boolean), datos.cta || 'Escríbenos por WhatsApp'].filter(Boolean).join('\n'))
  async function carrusel(accionGuardar: boolean) {
    const laminas = laminasDe()
    setHaciendoCarrusel(true)
    try {
      const fmt = formato === 'vertical' ? 'vertical' : 'cuadrado'
      const r = await acaFetch<{ laminas?: { png_base64: string }[]; piezas?: PiezaGuardada[] }>('/api/marketing/vectorial', { body: { accion: 'carrusel', laminas, formato: fmt, marca, datos, estilo: estilo || undefined, acento_marca: acentoMarca, cta: datos.cta, guardar: accionGuardar, nombre: base?.origen.nombre || laminas[0]?.titular } })
      if (accionGuardar) { toast.success(`Carrusel de ${r.piezas?.length} láminas guardado`); await cargarPiezas() }
      else for (const [i, l] of (r.laminas || []).entries()) {
        const bin = atob(l.png_base64); const u8 = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k)
        bajar(archivo(fmt as FormatoId, 'png').replace('.png', `-lamina-${i + 1}.png`), new Blob([u8], { type: 'image/png' })); await new Promise((res) => setTimeout(res, 300))
      }
    } catch (e) { toast.error((e as Error).message) }
    setHaciendoCarrusel(false)
  }

  async function proponer() {
    setPensando(true)
    try {
      const r = await acaFetch<{ propuestas: Propuesta[]; avisos: string[]; costo_usd: number }>('/api/marketing/vectorial', { body: { accion: 'proponer', plantilla, fuente: fuenteTipo || undefined, fuente_id: fuenteId || undefined, contexto: [datos.titular, datos.subtitulo, idea].filter(Boolean).join('. '), marca_nombre: marca.nombre, idea } })
      setPropuestas(r.propuestas); r.avisos.forEach((a) => toast.error(a))
      toast.success(`Propuestas listas · costó ${usd(r.costo_usd)}`)
    } catch (e) { toast.error((e as Error).message) }
    setPensando(false)
  }
  const aplicar = (p: Propuesta) => set({ titular: p.titular, subtitulo: p.subtitulo ?? datos.subtitulo, etiqueta: p.etiqueta ?? datos.etiqueta, cta: p.cta ?? datos.cta, puntos: p.puntos?.length ? p.puntos : datos.puntos })
  const usarCuenta = () => { if (base?.cuenta) { setPlantilla('cifra'); set({ cifra: base.cuenta.cifra, cifra_texto: base.cuenta.texto, fuente_dato: base.cuenta.fuente }) } }

  const f = FORMATOS[formato]
  const imgSrc = vista ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(vista.svg)}` : ''
  const porGrupo = useMemo(() => {
    const g: Record<string, FuenteAnuncio[]> = {}
    for (const x of fuentes?.fuentes || []) (g[x.fuente] ||= []).push(x)
    return g
  }, [fuentes])

  return (
    <div className="p-4 sm:p-6 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Marketing"
        title={<>Diseño vectorial <Ayuda termino="pieza_vectorial" /></>}
        subtitle="Piezas de anuncio listas para Meta de cualquier cosa que vendas: cursos, propiedades, alojamientos, productos y servicios. Eliges qué anunciar y un estilo (los mismos de las landings), y descargas el PNG para subir y el SVG para editar."
      />
      <Lecturas items={lecturas} titulo="¿Qué mejorar en esta pieza?" />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] gap-6 items-start">
        <div className="space-y-4">
          <section className="bg-white rounded-xl border border-border p-4 space-y-3">
            <label className="block">
              <span className={etiqueta}>¿Qué quieres anunciar? <span className="font-normal opacity-60">· trae precio, fotos y datos reales desde la base</span></span>
              <select className={campo} value={sel} onChange={(e) => setSel(e.target.value)}>
                <option value="">Nada en especial: lo escribo yo</option>
                {Object.entries(porGrupo).map(([g, items]) => (
                  <optgroup key={g} label={fuentes?.grupos[g] || g}>
                    {items.map((x) => <option key={`${x.fuente}:${x.id}`} value={`${x.fuente}:${x.id}`}>{x.nombre}{x.detalle ? ` · ${x.detalle}` : ''}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            {base?.cuenta && (
              <button onClick={usarCuenta} className="text-xs rounded-lg border border-border px-3 py-1.5 hover:border-accent">
                Hacer una pieza de cuenta regresiva: «{base.cuenta.cifra} {base.cuenta.texto}»
              </button>
            )}
          </section>

          <section className="bg-white rounded-xl border border-border p-4">
            <p className={etiqueta}>Estilo <span className="font-normal opacity-60">· los mismos 10 diseños de las landings</span></p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Object.values(ESTILOS).map((e) => (
                <button key={e.id} onClick={() => setEstilo(e.id)} title={e.concepto} className={`text-left rounded-lg border p-2 transition ${estilo === e.id ? 'border-accent ring-1 ring-accent' : 'border-border hover:border-accent/50'}`}>
                  <span className="flex h-7 rounded overflow-hidden border border-black/10">
                    <span className="flex-1" style={{ background: e.fondo }} /><span className="w-1/4" style={{ background: e.panel }} /><span className="w-1/4" style={{ background: e.acento }} />
                  </span>
                  <span className="block text-xs font-medium mt-1.5">{e.nombre}</span>
                </button>
              ))}
              <button onClick={() => setEstilo('')} className={`text-left rounded-lg border p-2 transition ${!estilo ? 'border-accent ring-1 ring-accent' : 'border-border hover:border-accent/50'}`}>
                <span className="flex h-7 rounded overflow-hidden border border-black/10"><span className="flex-1" style={{ background: marca.fondo }} /><span className="w-1/4" style={{ background: marca.acento }} /></span>
                <span className="block text-xs font-medium mt-1.5">Colores de mi marca</span>
              </button>
            </div>
            {estilo && <label className="mt-3 inline-flex items-center gap-2 text-xs text-text-muted"><input type="checkbox" checked={acentoMarca} onChange={(e) => setAcentoMarca(e.target.checked)} /> Usar el color de acento de mi marca en vez del del estilo</label>}
          </section>

          <section className="bg-white rounded-xl border border-border p-4">
            <p className={etiqueta}>Plantilla</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {(Object.keys(PLANTILLAS) as PlantillaId[]).map((id) => (
                <button key={id} onClick={() => { setPlantilla(id); setFormato((f) => (id === 'portada' ? 'ebook' : f === 'ebook' ? 'cuadrado' : f)) }} className={`text-left rounded-lg border p-3 transition ${plantilla === id ? 'border-accent bg-accent/5' : 'border-border hover:border-accent/50'}`}>
                  <span className="text-sm font-medium">{PLANTILLAS[id].nombre}</span>
                  <span className="block text-xs text-text-muted mt-0.5">{PLANTILLAS[id].para}</span>
                </button>
              ))}
            </div>
            <p className={`${etiqueta} mt-4`}>Formato <Ayuda termino="zona_segura" /></p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(FORMATOS) as FormatoId[]).filter((id) => (plantilla === 'portada') === (id === 'ebook')).map((id) => (
                <button key={id} onClick={() => setFormato(id)} className={`rounded-lg border px-3 py-1.5 text-xs ${formato === id ? 'border-accent bg-accent/5 font-medium' : 'border-border hover:border-accent/50'}`} title={FORMATOS[id].uso}>{FORMATOS[id].nombre}</button>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-border p-4 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="text-sm font-medium">Textos y datos</p>
              <span className="inline-flex items-center gap-1.5">
                <button onClick={proponer} disabled={pensando} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-accent text-white hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5">
                  {pensando ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />} Proponer textos con IA · ≈ {usd(costo)}
                </button>
                <Ayuda termino="propuesta_ia" lado="izquierda" />
              </span>
            </div>
            {!sel && <Campo nombre="Idea para la IA (opcional)" valor={idea} onChange={setIdea} max={300} area />}
            {propuestas.length > 0 && (
              <div className="grid gap-2">
                {propuestas.map((p, i) => (
                  <button key={i} onClick={() => aplicar(p)} className="text-left rounded-lg border border-border p-3 hover:border-accent">
                    <span className="text-sm font-medium">{p.titular}</span>
                    {p.subtitulo && <span className="block text-xs text-text-muted mt-0.5">{p.subtitulo}</span>}
                    <span className="block text-[11px] text-accent mt-1">Usar esta propuesta</span>
                  </button>
                ))}
              </div>
            )}
            {(base?.fotos?.length || 0) > 1 && plantilla === 'oferta' && (
              <div>
                <span className={etiqueta}>Foto de la pieza <span className="font-normal opacity-60">· elige una sin letras</span></span>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {base!.fotos.slice(0, 12).map((u) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <button key={u} onClick={() => set({ foto_url: u })} className={`shrink-0 rounded-lg overflow-hidden border-2 ${datos.foto_url === u ? 'border-accent' : 'border-transparent'}`}><img src={u} alt="" loading="lazy" className="h-16 w-24 object-cover" /></button>
                  ))}
                </div>
              </div>
            )}
            <Campo nombre="Titular" valor={datos.titular} onChange={(v) => set({ titular: v })} max={120} />
            {(plantilla === 'oferta' || plantilla === 'titular') && <Campo nombre="Subtítulo" valor={datos.subtitulo} onChange={(v) => set({ subtitulo: v })} max={160} />}
            <div className="grid sm:grid-cols-2 gap-3">
              <Campo nombre="Etiqueta (ej. Preventa, En venta)" valor={datos.etiqueta} onChange={(v) => set({ etiqueta: v })} max={28} />
              <Campo nombre="Texto del botón" valor={datos.cta} onChange={(v) => set({ cta: v })} max={40} />
            </div>
            {plantilla !== 'cifra' && (
              <div className="grid sm:grid-cols-3 gap-3">
                <Campo nombre="Precio" valor={datos.precio} onChange={(v) => set({ precio: v })} max={16} />
                <Campo nombre="Precio anterior" valor={datos.precio_antes} onChange={(v) => set({ precio_antes: v })} max={16} />
                <Campo nombre="Nota del precio" valor={datos.nota_precio} onChange={(v) => set({ nota_precio: v })} max={80} />
              </div>
            )}
            {plantilla === 'oferta' && (
              <>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Campo nombre="Fecha y hora" valor={datos.fecha} onChange={(v) => set({ fecha: v })} max={60} />
                  <Campo nombre="Lugar" valor={datos.lugar} onChange={(v) => set({ lugar: v })} max={40} />
                </div>
                <Campo nombre="Enlace de la foto (https, sin letras encima)" valor={datos.foto_url} onChange={(v) => set({ foto_url: v })} max={800} />
                <label className="block"><span className={etiqueta}>Foco de la foto <span className="font-normal opacity-60">· arriba para personas, centro para edificios y productos</span></span>
                  <select className={campo} value={datos.foco || 'arriba'} onChange={(e) => set({ foco: e.target.value as 'arriba' | 'centro' })}><option value="arriba">Arriba</option><option value="centro">Centro</option></select>
                </label>
              </>
            )}
            {plantilla === 'cifra' && (
              <>
                <div className="grid sm:grid-cols-[140px_1fr] gap-3">
                  <Campo nombre="Cifra" valor={datos.cifra} onChange={(v) => set({ cifra: v })} max={14} />
                  <Campo nombre="Qué significa" valor={datos.cifra_texto} onChange={(v) => set({ cifra_texto: v })} max={170} />
                </div>
                <Campo nombre="Fuente de la cifra" ayuda="fuente_cifra" valor={datos.fuente_dato} onChange={(v) => set({ fuente_dato: v })} max={140} />
              </>
            )}
            {plantilla === 'lista' && (
              <Campo nombre="Puntos (uno por línea, máximo 4)" valor={(datos.puntos || []).join('\n')} onChange={(v) => set({ puntos: v.split('\n').slice(0, 4) })} area />
            )}
          </section>

          <section className="bg-white rounded-xl border border-border p-4 space-y-3">
            <div>
              <p className="text-sm font-medium">Carrusel <Ayuda termino="carrusel_vectorial" /></p>
              <p className="text-xs text-text-muted mt-0.5">Varias láminas con la misma marca y estilo (cuadrado o vertical). Una lámina por línea; la primera es la portada y el botón va solo en la última. Opcional: «titular | subtítulo».</p>
              <p className="mt-1 rounded-lg bg-violet-50 px-2 py-1.5 text-[11px] text-violet-800">¿Es para publicar en redes? <a href="/marketing/carruseles" className="font-medium underline">Encárgalo a la Fábrica de carruseles</a>: usa tus estilos aprobados, pasa la revisión y queda con su ficha, su historial y sus métricas. Este carrusel rápido sirve para piezas internas y de Academy.</p>
            </div>
            <textarea className={campo} rows={5} value={textoLaminas} onChange={(e) => setTextoLaminas(e.target.value)} placeholder={'Cómo ordenar tus clientes\nPaso 1 | Reúne todos en un solo lugar\nPaso 2 | Ponles una etapa\nEscríbenos por WhatsApp'} />
            <div className="flex flex-wrap gap-2">
              <button onClick={armarDesdeLista} className="px-3 py-1.5 text-xs rounded-lg border border-border hover:border-accent">Armar con el titular y los puntos de arriba</button>
              <button disabled={haciendoCarrusel || laminasDe().length < 2} onClick={() => carrusel(false)} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-accent text-white hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5">{haciendoCarrusel ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} Descargar láminas (PNG)</button>
              <button disabled={haciendoCarrusel || laminasDe().length < 2} onClick={() => carrusel(true)} className="px-3 py-1.5 text-xs rounded-lg border border-border hover:border-accent disabled:opacity-50">Guardar en mi biblioteca</button>
            </div>
          </section>

          <section className="bg-white rounded-xl border border-border p-4 space-y-3">
            <p className="text-sm font-medium">Piezas guardadas <span className="text-xs font-normal text-text-muted">· las últimas {piezas.length}</span></p>
            {!piezas.length ? <p className="text-xs text-text-muted">Todavía no guardaste ninguna. Usa «Guardar en mi biblioteca» junto a la vista previa.</p> : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {piezas.slice(0, 24).map((p) => (
                  <a key={p.id} href={p.png} target="_blank" rel="noopener" title={`${p.nombre} · ${p.formato}`} className="block rounded-lg overflow-hidden border border-border hover:border-accent">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.png} alt={p.nombre} loading="lazy" className="w-full aspect-square object-cover bg-gray-100" />
                    <span className="block px-1.5 py-1 text-[10px] truncate">{p.nombre}{p.grupo ? ` · ${p.orden}` : ''}</span>
                  </a>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-xl border border-border p-4 space-y-3">
            <p className="text-sm font-medium">Marca {base && <span className="text-xs font-normal text-text-muted">· tomada de la base</span>}</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <Campo nombre="Nombre" valor={marca.nombre} onChange={(v) => setMarca({ ...marca, nombre: v })} max={60} />
              <label className="block"><span className={etiqueta}>Tipografía {estilo && <span className="font-normal opacity-60">· la fija el estilo</span>}</span>
                <select className={campo} disabled={!!estilo} value={marca.tipografia} onChange={(e) => setMarca({ ...marca, tipografia: e.target.value as MarcaVec['tipografia'] })}>
                  {Object.entries(TIPOGRAFIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {([['fondo', 'Fondo'], ['texto', 'Texto'], ['acento', 'Acento']] as const).map(([k, n]) => (
                <label key={k} className="block"><span className={etiqueta}>{n} {k === 'texto' && <Ayuda termino="contraste_texto" />}</span>
                  <input type="color" disabled={!!estilo && !(k === 'acento' && acentoMarca)} value={marca[k]} onChange={(e) => setMarca({ ...marca, [k]: e.target.value })} className="w-full h-10 rounded-lg border border-border bg-white disabled:opacity-40" />
                </label>
              ))}
            </div>
            <Campo nombre="Enlace del logo para fondos oscuros (opcional)" valor={marca.logo_url} onChange={(v) => setMarca({ ...marca, logo_url: v || undefined })} max={500} />
            <Campo nombre="Enlace del logo para fondos claros (opcional)" valor={marca.logo_oscuro_url} onChange={(v) => setMarca({ ...marca, logo_oscuro_url: v || undefined })} max={500} />
            {(!base || base.origen.fuente !== 'curso') && <button disabled={guardandoMarca} onClick={guardarMarcaEmpresa} className="px-3 py-1.5 text-xs rounded-lg border border-border hover:border-accent disabled:opacity-50">{guardandoMarca ? 'Guardando…' : 'Guardar como marca de la empresa'}</button>}
          </section>
        </div>

        <aside className="lg:sticky lg:top-4 space-y-3">
          <div className="bg-white rounded-xl border border-border p-3">
            <div className="relative rounded-lg overflow-hidden bg-gray-100 mx-auto" style={{ aspectRatio: `${f.w} / ${f.h}`, maxHeight: '72vh' }}>
              {imgSrc && /* eslint-disable-next-line @next/next/no-img-element */ <img src={imgSrc} alt="Vista previa de la pieza" className="w-full h-full object-contain" />}
              {dibujando && <div className="absolute top-2 right-2 bg-white/90 rounded-full p-1.5"><Loader2 size={14} className="animate-spin text-accent" /></div>}
              {error && !vista && <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-amber-800 bg-amber-50">{error}</div>}
            </div>
            <p className="text-[11px] text-text-muted text-center mt-2">{f.nombre} · {f.uso}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button disabled={!vista || bajando} onClick={() => bajarPng(formato).catch((e) => toast.error(e.message))} className="px-3 py-2 text-xs font-medium rounded-lg bg-accent text-white hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5"><Download size={14} /> PNG para Meta</button>
            <button disabled={!vista} onClick={() => vista && bajar(archivo(formato, 'svg'), new Blob([vista.svg], { type: 'image/svg+xml' }))} className="px-3 py-2 text-xs font-medium rounded-lg border border-border hover:border-accent disabled:opacity-50 inline-flex items-center gap-1.5"><Download size={14} /> SVG editable</button>
            <button disabled={!vista || bajando} onClick={bajarTodos} className="px-3 py-2 text-xs font-medium rounded-lg border border-border hover:border-accent disabled:opacity-50 inline-flex items-center gap-1.5">{bajando ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} Descargar los 3 formatos</button>
            <button disabled={!vista || guardando} onClick={guardarPieza} className="px-3 py-2 text-xs font-medium rounded-lg border border-border hover:border-accent disabled:opacity-50 inline-flex items-center gap-1.5">{guardando ? <Loader2 size={14} className="animate-spin" /> : null} Guardar en mi biblioteca</button>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default function VectorialPage() {
  return <Suspense fallback={<div className="flex justify-center py-20"><Loader2 className="animate-spin text-text-muted" /></div>}><Vectorial /></Suspense>
}
