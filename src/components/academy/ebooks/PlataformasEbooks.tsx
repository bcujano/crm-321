'use client'

// Ebooks · Plataformas: preparar el lanzamiento de un libro en cada tienda (lista de lo que falta, campos listos para copiar y pasos) y conectar Hotmart para traer las ventas solas.
// Hotmart y Amazon KDP no permiten crear productos por API: el libro se sube una vez (con todo listo aquí) y desde ahí lo demás es automático. Nada de claves pasa por esta pantalla.
import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, ExternalLink, Loader2, RefreshCw, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { NIVELES_LIBRO, type LibroFila } from '@/lib/ebook/estudio/tipos'
import { analizarLibro } from '@/lib/ebook/estudio/humanidad'
import { boton, botonSec, campo, tarjeta } from './estudio/ctx'

interface Item { id: string; titulo: string; estado: string; nivel: number }
interface Estado { hotmart: { configurado: boolean; sandbox: boolean; hottok: boolean; webhook_url: string }; publicaciones: { id: string; producto_id: string; url: string | null; precio_usd: number; ebook: string }[]; vinculos: Record<string, { product_id: number; nombre?: string }> }
interface Cand { tipo: 'producto' | 'libro'; id: string; titulo: string; puntaje: number }
interface Deteccion { emparejados: { hotmart: string; ebook: string; creado_producto: boolean; creada_publicacion: boolean }[]; por_confirmar: { product_id: number; nombre: string; candidatos: Cand[] }[]; sin_candidato: { product_id: number; nombre: string }[]; ya_vinculados: number; meses_sincronizados?: number }
interface PHotmart { id: number; name: string; status: string; format: string }

const Copiar = ({ texto, etiqueta }: { texto: string; etiqueta: string }) => {
  const [ok, setOk] = useState(false)
  return <button type="button" disabled={!texto} onClick={async () => { try { await navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 1500) } catch { /* sin portapapeles */ } }} className="inline-flex items-center gap-1 text-[11px] text-accent disabled:opacity-40">{ok ? <Check size={11} /> : <Copy size={11} />}{ok ? 'Copiado' : etiqueta}</button>
}

export default function PlataformasEbooks({ irA }: { irA: (tab: 'crear' | 'negocio', libro?: string) => void }) {
  const [libros, setLibros] = useState<Item[] | null>(null)
  const [id, setId] = useState('')
  const [libro, setLibro] = useState<LibroFila | null>(null)
  const [estado, setEstado] = useState<Estado | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    acaFetch<{ libros?: Item[] }>('/api/academy/ebooks-estudio').then((r) => { setLibros(r.libros || []); if (r.libros?.length) setId(r.libros[0].id) }).catch((e) => setError(e.message))
    acaFetch<Estado>('/api/academy/ebooks-plataformas').then(setEstado).catch((e) => setError(e.message))
  }, [])
  useEffect(() => { if (id) acaFetch<{ libro: LibroFila }>(`/api/academy/ebooks-estudio/${id}`).then((r) => setLibro(r.libro)).catch((e) => setError(e.message)) }, [id])

  return (
    <div className="grid gap-5">
      <p className="max-w-3xl text-sm text-text-muted">Aquí dejas un libro listo para lanzar en cada tienda y conectas Hotmart para que las ventas lleguen solas a Negocio. Amazon KDP y Hotmart no permiten crear productos desde otros sistemas, así que el libro se sube una sola vez con todo ya preparado.</p>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-semibold">1 · Preparar el lanzamiento</h2>
          {libros && libros.length > 0 && <select className={`${campo} !w-auto max-w-sm`} value={id} onChange={(e) => { setLibro(null); setId(e.target.value) }} aria-label="Libro">{libros.map((l) => <option key={l.id} value={l.id}>{l.titulo || 'Libro sin título'} · {NIVELES_LIBRO[l.nivel as 2]?.nombre}</option>)}</select>}</div>
        {!libros ? <Loader2 className="animate-spin text-accent" /> : libros.length === 0 ? <p className="rounded-xl border border-dashed border-border bg-white p-6 text-center text-sm text-text-muted">Todavía no hay libros en el Estudio. <button className="text-accent underline" onClick={() => irA('crear')}>Crear el primero</button></p> : !libro ? <Loader2 className="animate-spin text-accent" /> : <Lanzamiento libro={libro} irA={irA} webhook={estado?.hotmart.webhook_url || ''} />}
      </section>
      <section className="grid gap-3">
        <h2 className="text-base font-semibold">2 · Hotmart conectado</h2>
        {!estado ? <Loader2 className="animate-spin text-accent" /> : <HotmartPanel estado={estado} recargar={() => acaFetch<Estado>('/api/academy/ebooks-plataformas').then(setEstado)} irA={irA} />}
      </section>
    </div>
  )
}

function Lanzamiento({ libro, irA, webhook }: { libro: LibroFila; irA: (t: 'crear' | 'negocio', l?: string) => void; webhook: string }) {
  const esq = libro.esquema, v = libro.extras?.pro?.venta || {}, b = libro.brief
  const arch = (k: string) => libro.archivos.find((a) => a.clave === k)
  const titulo = v.titulo_venta || (esq ? `${esq.titulo}${esq.subtitulo ? `: ${esq.subtitulo}` : ''}` : libro.titulo)
  const hum = useMemo(() => analizarLibro(libro.capitulos).global, [libro.capitulos])
  const req: { ok: boolean; texto: string; ir?: boolean }[] = [
    { ok: libro.capitulos.length > 0 && libro.capitulos.every((c) => c.redactado), texto: 'Todos los capítulos redactados', ir: true },
    { ok: hum >= 75, texto: `Texto con voz propia (Humanidad ${hum}/100; conviene 75 o más)`, ir: true },
    { ok: libro.archivos.length > 0, texto: 'Archivos definitivos generados (PDF, EPUB…)', ir: true },
    { ok: (v.descripcion || '').length >= 300, texto: 'Descripción de venta (300 caracteres o más)', ir: true },
    { ok: (v.palabras_clave || []).length >= 5, texto: 'Palabras clave (5 a 7)', ir: true },
    { ok: (v.categorias || []).length >= 1, texto: 'Categoría de la tienda', ir: true },
    { ok: !!v.precio, texto: 'Precio pensado', ir: true },
    { ok: !!(libro.extras?.pro?.declaracion?.texto), texto: 'Declaración de uso de IA escrita', ir: true },
  ]
  const listos = req.filter((r) => r.ok).length
  const filaCopia = (t: string, valor: string) => <div className="grid gap-0.5"><span className="flex items-center justify-between text-[11px] text-text-muted">{t}<Copiar texto={valor} etiqueta="Copiar" /></span><div className="max-h-20 overflow-y-auto rounded-lg border border-border bg-surface-alt px-2.5 py-1.5 text-xs">{valor || <span className="text-text-muted">Falta (se completa en Publicar)</span>}</div></div>
  const campos = <div className="grid gap-2">{filaCopia('Título', titulo)}{filaCopia('Descripción', v.descripcion || '')}{filaCopia('Palabras clave', (v.palabras_clave || []).join(', '))}{filaCopia('Categorías', (v.categorias || []).join(' | '))}{filaCopia('Declaración de IA', libro.extras?.pro?.declaracion?.texto || '')}</div>
  const archivos = (claves: string[]) => <ul className="grid gap-1 text-xs">{claves.map((k) => { const a = arch(k); return <li key={k} className="flex items-center gap-1.5">{a ? <Check size={12} className="text-emerald-600" /> : <X size={12} className="text-red-500" />}{a ? <a href={a.url} target="_blank" rel="noreferrer" className="text-accent underline">{a.nombre.replace(/ · .*/, '')}</a> : <span className="text-text-muted">{{ pdf: 'PDF de lectura', epub: 'EPUB (desde nivel Pro)', kdp: 'PDF 6×9 para KDP (nivel Premium)', cubierta: 'Cubierta de tapa blanda (Premium)', portada: 'Portada 2:3 (Premium)', markdown: 'Texto en Markdown' }[k]}: sin generar</span>}</li> })}</ul>
  const tiendas: { id: string; nombre: string; url: string; archivos: string[]; pasos: string[]; nota?: string }[] = [
    { id: 'hotmart', nombre: 'Hotmart', url: 'https://app.hotmart.com/products/new', archivos: ['pdf', 'epub'], pasos: ['Crea el producto: «Producto digital» → «Ebook».', 'Pega el título y la descripción; sube la portada y el PDF (o el EPUB).', 'Define el precio y la oferta.', `En Herramientas → Webhook agrega esta dirección: ${webhook || '(la verás en el bloque 2)'}`, 'Vuelve aquí, registra la publicación en Negocio y vincúlala en el bloque 2.'] },
    { id: 'kdp', nombre: 'Amazon Kindle (KDP)', url: 'https://kdp.amazon.com/bookshelf', archivos: ['epub', 'portada'], pasos: ['«Crear» → «Libro Kindle».', 'Pega título, descripción, 7 palabras clave y categorías.', 'En «Contenido»: declara que fue creado con IA («generado con IA» o «asistido con IA»; usa tu declaración) y sube el EPUB y la portada.', 'Fija el precio (la franja de 70 % es de $2,99 a $9,99) y publica.', 'Registra la publicación en Negocio; las ventas de KDP se cargan a mano cada mes (no tiene API).'], nota: 'KDP no tiene API pública: no se puede subir desde otro sistema.' },
    { id: 'kdp2', nombre: 'Amazon tapa blanda (KDP)', url: 'https://kdp.amazon.com/bookshelf', archivos: ['kdp', 'cubierta'], pasos: ['«Crear» → «Tapa blanda».', 'Tamaño 6×9 in; sube el PDF interior y la cubierta (ya tiene el lomo calculado).', 'Declara el uso de IA y fija el precio (regalía de 60 % desde $9,99).'] },
    { id: 'gumroad', nombre: 'Gumroad', url: 'https://gumroad.com/products/new', archivos: ['pdf', 'epub'], pasos: ['«Nuevo producto» → «Digital».', 'Pega título y descripción; sube portada y archivos.', 'Define el precio y publica; registra la publicación en Negocio.'] },
  ]
  return (
    <div className="grid gap-4">
      <div className={`${tarjeta} grid gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">¿Está listo «{esq?.titulo || libro.titulo}»? <span className="font-normal text-text-muted">{listos} de {req.length}</span></p><div className="flex gap-2"><button className={botonSec} onClick={() => irA('crear', libro.id)}>Abrir el libro</button></div></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-alt"><div className={`h-full ${listos === req.length ? 'bg-emerald-500' : 'bg-accent'}`} style={{ width: `${(listos / req.length) * 100}%` }} /></div>
        <ul className="grid gap-1 sm:grid-cols-2">{req.map((r) => <li key={r.texto} className="flex items-start gap-1.5 text-xs">{r.ok ? <Check size={13} className="mt-px shrink-0 text-emerald-600" /> : <X size={13} className="mt-px shrink-0 text-red-500" />}<span className={r.ok ? '' : 'text-text-muted'}>{r.texto}</span></li>)}</ul>
        {b.nivel < 4 && <p className="text-[11px] text-text-muted">El nivel {NIVELES_LIBRO[b.nivel].nombre} no genera los archivos para tapa blanda (eso es Premium).</p>}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {tiendas.map((t) => (
          <div key={t.id} className={`${tarjeta} grid content-start gap-3`}>
            <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{t.nombre}</h3><a href={t.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-accent underline">Abrir <ExternalLink size={11} /></a></div>
            {t.nota && <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">{t.nota}</p>}
            <div><p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">Archivos que subes</p>{archivos(t.archivos)}</div>
            <ol className="grid list-decimal gap-1 pl-4 text-xs text-text-muted">{t.pasos.map((p) => <li key={p}>{p}</li>)}</ol>
          </div>
        ))}
      </div>
      <div className={`${tarjeta} grid gap-2`}><h3 className="text-sm font-semibold">Campos listos para copiar</h3><p className="text-[11px] text-text-muted">Son los mismos para todas las tiendas. Se editan en la pestaña Publicar del libro.</p>{campos}</div>
    </div>
  )
}

function HotmartPanel({ estado, recargar, irA }: { estado: Estado; recargar: () => Promise<unknown>; irA: (t: 'crear' | 'negocio') => void }) {
  const h = estado.hotmart
  const [productos, setProductos] = useState<PHotmart[] | null>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [ocupado, setOcupado] = useState('')
  const correr = async (nombre: string, f: () => Promise<void>) => { setOcupado(nombre); setErr(''); setMsg(''); try { await f() } catch (e) { setErr((e as Error).message) } finally { setOcupado('') } }
  const probar = () => correr('probar', async () => { const r = await acaFetch<{ productos: PHotmart[] }>('/api/academy/ebooks-plataformas', { body: { accion: 'hotmart_productos' } }); setProductos(r.productos); setMsg(`Conexión correcta: ${r.productos.length} producto(s) en tu cuenta de Hotmart${h.sandbox ? ' (modo de prueba)' : ''}.`) })
  const vincular = (pubId: string, pid: string) => correr('vincular', async () => { const p = productos?.find((x) => String(x.id) === pid); await acaFetch('/api/academy/ebooks-plataformas', { body: { accion: 'hotmart_vincular', publicacion_id: pubId, product_id: pid ? Number(pid) : null, nombre: p?.name } }); await recargar() })
  const sync = () => correr('sync', async () => { const r = await acaFetch<{ resultado: Record<string, { mes: string; unidades: number; estado: string }[]> }>('/api/academy/ebooks-plataformas', { body: { accion: 'hotmart_sincronizar', meses: 3 } }); const t = Object.values(r.resultado).flat(); setMsg(`Sincronizado: ${t.filter((x) => x.estado === 'guardado').length} mes(es) guardados, ${t.reduce((a, x) => a + x.unidades, 0)} venta(s) contadas. Míralo en la pestaña Negocio.`) })
  const vinculados = Object.keys(estado.vinculos).length
  const [det, setDet] = useState<Deteccion | null>(null)
  const detectar = (silencioso = false) => correr('detectar', async () => {
    const r = await acaFetch<Deteccion>('/api/academy/ebooks-plataformas', { body: { accion: 'hotmart_detectar' } })
    setDet(r); await recargar()
    if (r.emparejados.length) setMsg(`Se emparejaron ${r.emparejados.length} producto(s) de Hotmart con tus ebooks${r.meses_sincronizados ? ` y se trajeron sus ventas (${r.meses_sincronizados} mes/es)` : ''}.`)
    else if (!silencioso) setMsg(r.por_confirmar.length ? 'Hay productos que necesitan tu confirmación.' : 'Todo está al día: no hay productos nuevos en Hotmart.')
  })
  const confirmar = (pid: number, c: Cand) => correr('confirmar', async () => { await acaFetch('/api/academy/ebooks-plataformas', { body: { accion: 'hotmart_confirmar', product_id: pid, candidato_tipo: c.tipo, candidato_id: c.id, titulo: c.titulo } }); setDet((d) => (d ? { ...d, por_confirmar: d.por_confirmar.filter((x) => x.product_id !== pid) } : d)); await recargar(); setMsg('Emparejado. Las ventas se cuentan desde ahora.') })
  // Al abrir la pantalla con Hotmart conectado se buscan productos nuevos (también se hace cada día y con la primera venta).
  useEffect(() => { if (h.configurado) detectar(true) // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!h.configurado) return (
    <div className={`${tarjeta} grid gap-3`}>
      <p className="text-sm">Hotmart todavía no está conectado. Es un paso único (unos 10 minutos):</p>
      <ol className="grid list-decimal gap-2 pl-5 text-sm text-text-muted">
        <li>En Hotmart: <b>Herramientas → Credenciales de desarrollador → Crear credencial</b>. Para probar sin tocar ventas reales, elige el entorno de pruebas (sandbox).</li>
        <li>En Hotmart: <b>Herramientas → Webhook</b>. Agrega esta dirección y copia el «hottok» que te muestra: <code className="rounded bg-surface-alt px-1.5 py-0.5 text-xs">{h.webhook_url}</code> <Copiar texto={h.webhook_url} etiqueta="Copiar" /></li>
        <li>En Vercel (proyecto crm-321 → Settings → Environment Variables) agrega estas variables, sin pegarlas en ningún chat: <code className="rounded bg-surface-alt px-1.5 py-0.5 text-xs">HOTMART_CLIENT_ID</code> · <code className="rounded bg-surface-alt px-1.5 py-0.5 text-xs">HOTMART_CLIENT_SECRET</code> · <code className="rounded bg-surface-alt px-1.5 py-0.5 text-xs">HOTMART_HOTTOK</code> · y <code className="rounded bg-surface-alt px-1.5 py-0.5 text-xs">HOTMART_SANDBOX=1</code> solo si usas el entorno de pruebas.</li>
        <li>Vuelve a desplegar y recarga esta pantalla: aquí aparecerá «Conectado».</li>
      </ol>
      <p className="text-[11px] text-text-muted">Con la conexión, el sistema trae tus productos y cuenta las ventas de cada mes (con reembolsos) hacia Negocio; el webhook las actualiza en cuanto ocurre cada compra. Hotmart no permite crear productos por API: el producto se crea una vez en su plataforma.</p>
    </div>
  )
  return (
    <div className={`${tarjeta} grid gap-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2 text-sm"><span className="h-2 w-2 rounded-full bg-emerald-500" />Conectado{h.sandbox ? ' · modo de prueba' : ''} <span className={`rounded-full px-2 py-0.5 text-[11px] ${h.hottok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{h.hottok ? 'webhook listo' : 'falta HOTMART_HOTTOK (el webhook no funcionará)'}</span></p>
        <div className="flex gap-2"><button className={botonSec} disabled={!!ocupado} onClick={() => detectar()}>{ocupado === 'detectar' ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}Buscar productos nuevos</button><button className={botonSec} disabled={!!ocupado} onClick={probar}>{ocupado === 'probar' ? <Loader2 size={13} className="animate-spin" /> : null}Probar y ver mis productos</button><button className={boton} disabled={!!ocupado || !vinculados} onClick={sync}>{ocupado === 'sync' ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}Sincronizar ventas (3 meses)</button></div>
      </div>
      <p className="rounded-lg bg-surface-alt px-3 py-2 text-xs text-text-muted">Sube tu libro a Hotmart como siempre. El sistema lo detecta solo (al abrir esta pantalla, cada día a las 10:30 y con la primera venta) y lo empareja con tu ebook por el título, así no se duplica en Negocio. Si no está seguro, te pregunta.</p>
      {ocupado === 'detectar' && <p className="inline-flex items-center gap-2 text-xs text-text-muted"><Loader2 size={12} className="animate-spin" />Buscando productos nuevos en Hotmart…</p>}
      {det && det.emparejados.length > 0 && <ul className="grid gap-1 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">{det.emparejados.map((x) => <li key={x.hotmart}><Check size={11} className="mr-1 inline" /><b>{x.hotmart}</b> ↔ {x.ebook}{x.creado_producto ? ' (se creó en Negocio)' : ''}</li>)}</ul>}
      {det && det.por_confirmar.length > 0 && (
        <div className="grid gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs font-semibold text-amber-900">Necesitan tu confirmación</p>
          {det.por_confirmar.map((x) => (
            <div key={x.product_id} className="grid gap-1.5 text-xs"><p>En Hotmart: <b>{x.nombre}</b>. ¿Es alguno de estos ebooks?</p>
              <div className="flex flex-wrap gap-2">{x.candidatos.map((c) => <button key={c.id} className={botonSec} disabled={!!ocupado} onClick={() => confirmar(x.product_id, c)}>{c.titulo.slice(0, 60)} <span className="text-text-muted">· {Math.round(c.puntaje * 100)} %</span></button>)}</div></div>
          ))}
        </div>
      )}
      {det && det.sin_candidato.length > 0 && <p className="text-xs text-text-muted">Sin ebook parecido en el sistema: {det.sin_candidato.map((x) => `«${x.nombre}»`).join(', ')}. Si es un libro nuevo, créalo en el Estudio o regístralo en Negocio y se emparejará solo.</p>}
      {msg && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>}
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <div>
        <p className="mb-1.5 inline-flex items-center gap-1 text-xs font-semibold">Publicaciones en Hotmart y su producto <Ayuda termino="ebook_conversion" /></p>
        {estado.publicaciones.length === 0 ? <p className="text-xs text-text-muted">Todavía no registraste ningún ebook en Hotmart. <button className="text-accent underline" onClick={() => irA('negocio')}>Registrar una publicación en Negocio</button> (plataforma Hotmart) y vuelve aquí a vincularla.</p> : (
          <ul className="grid gap-2">{estado.publicaciones.map((p) => (
            <li key={p.id} className="grid gap-1.5 rounded-lg border border-border p-2.5 sm:grid-cols-[1fr_minmax(0,260px)] sm:items-center">
              <span className="text-sm"><b>{p.ebook}</b> <span className="text-xs text-text-muted">· ${p.precio_usd}</span></span>
              <select className={campo} value={estado.vinculos[p.id]?.product_id ? String(estado.vinculos[p.id].product_id) : ''} onChange={(e) => vincular(p.id, e.target.value)} disabled={!productos && !estado.vinculos[p.id]} aria-label="Producto de Hotmart">
                <option value="">{productos ? 'Elige el producto de Hotmart…' : 'Primero pulsa «Probar y ver mis productos»'}</option>
                {estado.vinculos[p.id] && !productos?.some((x) => x.id === estado.vinculos[p.id].product_id) && <option value={String(estado.vinculos[p.id].product_id)}>{estado.vinculos[p.id].nombre || `Producto ${estado.vinculos[p.id].product_id}`}</option>}
                {(productos || []).map((x) => <option key={x.id} value={String(x.id)}>{x.name} ({x.status.toLowerCase()})</option>)}
              </select>
            </li>))}</ul>
        )}
      </div>
    </div>
  )
}
