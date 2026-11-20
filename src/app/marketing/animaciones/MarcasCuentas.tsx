'use client'

// Marcas y cuentas (Byron, 2026-11-19: «Trading sí se incluye porque vamos a vincular mi marca de trading, y se vienen más. Preparémonos para
// ir agregando cuentas fácilmente sin necesitar pedírtelo por aquí»).
// Crear una marca nueva o editar la de siempre: su identidad (qué vende, qué no puede nombrar, su WhatsApp, su línea), su voz, sus cuentas
// (Instagram y Facebook con lo que el CRM ya sabe conectar; TikTok y YouTube como enlaces), su marca de agua y su producción (pilares y turnos).
// Todo queda en la ficha de la marca; los controles de marca de la fábrica, la revisión de la PC y el publicador leen de ahí.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Loader2, Pencil, Plus, RefreshCw, Save, Trash2, Upload, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { supabase } from '@/lib/supabase'
import { toast } from '@/lib/toast'
import { lecturasMarcas } from '@/lib/lecturas-marcas'
import { claveLinea } from '@/lib/marketing/alta-marca'

interface Turno { hora: string; tipo: 'reel' | 'carrusel' | 'historia'; estilos: string[]; lineas?: string[] }
interface MarcaApi {
  id: string; nombre: string; publica: boolean; cuenta: string; logo_url: string
  identidad: { rol: string; corto: string; lineas: string[]; lineas_desc: Record<string, string>; whatsapp: string; nombra: string[]; no_nombra: string[]; no_ofrece: string[] }
  redes: { ig_id: string; ig_usuario: string; pagina_id: string; pagina_nombre: string; que_hace: string; quien_habla: string; tono: string; cierre: string; tiktok: string; youtube: string; facebook: string; respuestas: boolean }
  produccion: { activa: boolean; pilares: string; publico: string; turnos: Turno[] }
}
interface EstiloApi { id: string; nombre: string; kit: 'reel' | 'carrusel'; cuentas: string[] }
interface CuentaIg { ig_id: string; usuario: string; nombre: string; seguidores: number | null; pagina_id: string; pagina_nombre: string }
interface Form {
  nombre: string; corto: string; rol: string; que_hace: string; quien_habla: string; tono: string; cierre: string
  lineas: string[]; lineas_desc: Record<string, string>; whatsapp: string; nombra: string; no_nombra: string; no_ofrece: string[]
  marca_agua: string; logo_url: string; ig_id: string; tiktok: string; youtube: string; facebook: string
  pilares: string; publico: string; turnos: Turno[]; activa: boolean
}
const VACIO: Form = { nombre: '', corto: '', rol: '', que_hace: '', quien_habla: '', tono: '', cierre: '', lineas: [], lineas_desc: {}, whatsapp: '', nombra: '', no_nombra: '', no_ofrece: [],
  marca_agua: '', logo_url: '', ig_id: '', tiktok: '', youtube: '', facebook: '', pilares: '', publico: '', turnos: [], activa: false }
const OFRECE = [['curso', 'Cursos'], ['ebook', 'Ebooks'], ['regalos', 'Regalos'], ['landing', 'Páginas de venta'], ['archivo', 'Archivos']]
const NOMBRE_LINEA: Record<string, string> = { inmobiliaria: 'Inmobiliaria', ia: 'Inteligencia artificial' }
const campo = 'w-full rounded-lg border border-border bg-white px-2 py-1.5 text-xs'

const aForm = (m: MarcaApi): Form => ({
  nombre: m.nombre, corto: m.identidad.corto, rol: m.identidad.rol, que_hace: m.redes.que_hace, quien_habla: m.redes.quien_habla, tono: m.redes.tono, cierre: m.redes.cierre,
  lineas: m.identidad.lineas, lineas_desc: m.identidad.lineas_desc, whatsapp: m.identidad.whatsapp, nombra: m.identidad.nombra.join(', '), no_nombra: m.identidad.no_nombra.join(', '),
  no_ofrece: m.identidad.no_ofrece, marca_agua: m.cuenta, logo_url: m.logo_url, ig_id: m.redes.ig_id, tiktok: m.redes.tiktok, youtube: m.redes.youtube, facebook: m.redes.facebook,
  pilares: m.produccion.pilares, publico: m.produccion.publico, turnos: m.produccion.turnos.map((t) => ({ ...t, estilos: [...t.estilos] })), activa: m.produccion.activa,
})

function Bloque({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: React.ReactNode }) {
  return <fieldset className="rounded-lg border border-border p-3"><legend className="px-1 text-xs font-semibold">{titulo} {ayuda && <Ayuda termino={ayuda} />}</legend><div className="grid gap-2">{children}</div></fieldset>
}
const Etiqueta = ({ t, children }: { t: string; children: React.ReactNode }) => <label className="grid gap-0.5 text-[11px] text-text-muted">{t}{children}</label>

export function MarcasCuentas({ items, alGuardar }: { items: { tipo: string; contenido?: Record<string, unknown> | null }[]; alGuardar: () => void }) {
  const [datos, setDatos] = useState<{ marcas: MarcaApi[]; lineas: string[]; estilos: EstiloApi[] } | null>(null)
  const [editando, setEditando] = useState<string | null>(null)   // id de la marca, 'nueva' o null
  const [f, setF] = useState<Form>(VACIO)
  const [lineaNueva, setLineaNueva] = useState('')
  const [ig, setIg] = useState<{ cuentas: CuentaIg[]; error?: string; cargando: boolean }>({ cuentas: [], cargando: false })
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try { setDatos(await acaFetch('/api/marketing/marcas')) } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { cargar() }, [cargar, items.length])
  const buscarIg = useCallback(async () => {
    setIg((x) => ({ ...x, cargando: true, error: undefined }))
    try { const r = await acaFetch<{ cuentas: CuentaIg[] }>('/api/marketing/cuentas-ig'); setIg({ cuentas: r.cuentas, cargando: false }) }
    catch (e) { setIg({ cuentas: [], cargando: false, error: (e as Error).message }) }
  }, [])

  function abrir(m?: MarcaApi) {
    setF(m ? aForm(m) : VACIO); setEditando(m ? m.id : 'nueva'); setLineaNueva('')
    if (!ig.cuentas.length) buscarIg()
  }
  const set = (c: Partial<Form>) => setF((x) => ({ ...x, ...c }))
  const turno = (i: number, c: Partial<Turno>) => set({ turnos: f.turnos.map((t, k) => (k === i ? { ...t, ...c } : t)) })
  const todasLineas = useMemo(() => [...new Set([...(datos?.lineas || []), ...f.lineas])], [datos, f.lineas])
  const usadaPor = (igId: string) => datos?.marcas.find((m) => m.redes.ig_id === igId && m.id !== editando)?.nombre
  const igElegida = ig.cuentas.find((c) => c.ig_id === f.ig_id)
  const lecturas = useMemo(() => lecturasMarcas((datos?.marcas || []).map((m) => ({ nombre: m.nombre, publica: m.publica, ig: !!m.redes.ig_id, whatsapp: !!m.identidad.whatsapp,
    produccion: m.produccion.activa, turnos: m.produccion.turnos.length, no_nombra: m.identidad.no_nombra.length, tiktok: !!m.redes.tiktok, youtube: !!m.redes.youtube }))), [datos])

  async function subirLogo(archivo: File | undefined) {
    if (!archivo) return
    setOcupado('logo')
    try {
      const firma = await acaFetch<{ path: string; token: string; bucket: string; url_publica: string }>('/api/marketing/estudio', { body: { accion: 'firmar', nombre: archivo.name, mime: archivo.type || 'image/png', bytes: archivo.size } })
      const { error } = await supabase.storage.from(firma.bucket).uploadToSignedUrl(firma.path, firma.token, archivo, { contentType: archivo.type || 'image/png' })
      if (error) throw new Error(error.message)
      set({ logo_url: firma.url_publica }); toast.success('Logo subido: se guarda al guardar la marca')
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  async function guardar() {
    setOcupado('guardar')
    try {
      await acaFetch('/api/marketing/marcas', { body: { accion: 'guardar', id: editando === 'nueva' ? undefined : editando,
        ficha: { ...f, nombra: f.nombra, no_nombra: f.no_nombra } } })
      toast.success(editando === 'nueva' ? `«${f.nombre}» creada. Ya aparece para elegir en referencias, estilos y la fábrica.` : 'Ficha guardada')
      setEditando(null); await cargar(); alGuardar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  if (!datos) return <p className="flex items-center gap-2 text-xs text-text-muted"><Loader2 size={13} className="animate-spin" /> Cargando tus marcas…</p>

  return (
    <div className="grid gap-3 rounded-xl border border-border bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold">Marcas y cuentas <Ayuda termino="alta_marca" /></p>
        <p className="text-[11px] text-text-muted">Cada marca con su identidad, sus cuentas y su producción. Una marca nueva queda lista para la fábrica sin pedir nada más.</p>
        <button type="button" onClick={() => abrir()} className="ml-auto inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs text-white"><Plus size={13} /> Nueva marca</button>
      </div>
      <Lecturas items={lecturas} titulo="¿Qué me dicen mis marcas?" className="rounded-xl border border-border bg-white" />

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {datos.marcas.map((m) => (
          <div key={m.id} className={`flex flex-col gap-1 rounded-lg border p-2 ${editando === m.id ? 'border-accent ring-2 ring-accent/30' : 'border-border'}`}>
            <div className="flex items-start gap-2">
              {m.logo_url ? <img src={m.logo_url} alt="" className="h-9 w-9 flex-none rounded object-contain" /> : <div className="flex h-9 w-9 flex-none items-center justify-center rounded bg-surface-alt text-xs font-semibold">{m.nombre.slice(0, 2)}</div>}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold leading-tight">{m.nombre}</p>
                <p className="text-[10px] text-text-muted">{m.cuenta || 'sin marca de agua'}{m.publica ? '' : ' · solo respuestas en redes'}</p>
              </div>
              <button type="button" onClick={() => abrir(m)} className="rounded border border-border p-1" aria-label={`Editar ${m.nombre}`}><Pencil size={12} /></button>
            </div>
            <div className="flex flex-wrap gap-1 text-[10px]">
              {m.identidad.lineas.map((l) => <span key={l} className="rounded-full bg-surface-alt px-1.5 py-0.5">{NOMBRE_LINEA[l] || l}</span>)}
              <span className={`rounded-full border px-1.5 py-0.5 ${m.redes.ig_id ? 'border-green-300 text-green-800' : 'border-amber-300 text-amber-800'}`}>Instagram {m.redes.ig_usuario ? `@${m.redes.ig_usuario}` : m.redes.ig_id ? '✓' : 'sin conectar'}</span>
              {m.redes.pagina_id && <span className="rounded-full border border-green-300 px-1.5 py-0.5 text-green-800">Facebook ✓</span>}
              {m.redes.tiktok && <span className="rounded-full border border-border px-1.5 py-0.5">TikTok</span>}
              {m.redes.youtube && <span className="rounded-full border border-border px-1.5 py-0.5">YouTube</span>}
              <span className={`rounded-full border px-1.5 py-0.5 ${m.identidad.whatsapp ? 'border-border' : 'border-amber-300 text-amber-800'}`}>{m.identidad.whatsapp ? `WhatsApp ${m.identidad.whatsapp}` : 'sin WhatsApp'}</span>
              {m.produccion.activa && <span className="rounded-full border border-green-300 px-1.5 py-0.5 text-green-800">Producción encendida · {m.produccion.turnos.length} turnos</span>}
            </div>
          </div>))}
      </div>

      {editando && (
        <div className="grid gap-3 rounded-xl border-2 border-accent/40 bg-surface-alt/30 p-3">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold">{editando === 'nueva' ? 'Nueva marca' : `Editar ${f.nombre}`}</p>
            <button type="button" onClick={() => setEditando(null)} className="ml-auto rounded-lg border border-border p-1" aria-label="Cerrar"><X size={13} /></button>
          </div>

          <Bloque titulo="1 · Quién es y qué vende" ayuda="identidad_marca">
            <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
              <Etiqueta t="Nombre de la marca"><input className={campo} value={f.nombre} onChange={(e) => set({ nombre: e.target.value })} placeholder="Por ejemplo: Byron Trading" maxLength={80} /></Etiqueta>
              <Etiqueta t="Nombre corto (para los botones)"><input className={campo} value={f.corto} onChange={(e) => set({ corto: e.target.value })} placeholder="Trading" maxLength={20} /></Etiqueta>
            </div>
            <Etiqueta t="Qué es (una línea: quién habla y desde dónde)"><input className={campo} value={f.rol} onChange={(e) => set({ rol: e.target.value })} placeholder="La marca de trading de Byron: formación y señales para operar con criterio" /></Etiqueta>
            <Etiqueta t="Qué vende (solo hechos: lo que no esté aquí, la marca no lo promete)"><textarea rows={3} className={campo} value={f.que_hace} onChange={(e) => set({ que_hace: e.target.value })} /></Etiqueta>
            <div>
              <p className="mb-1 text-[11px] text-text-muted">Línea de negocio <Ayuda termino="linea_marca" /></p>
              <div className="flex flex-wrap items-center gap-1">
                {todasLineas.map((l) => <button key={l} type="button" onClick={() => set({ lineas: f.lineas.includes(l) ? f.lineas.filter((x) => x !== l) : [...f.lineas, l] })}
                  className={`rounded-full border px-2.5 py-0.5 text-xs ${f.lineas.includes(l) ? 'border-accent bg-accent text-white' : 'border-border'}`}>{NOMBRE_LINEA[l] || l}</button>)}
                <input className="w-36 rounded-lg border border-border px-2 py-0.5 text-xs" placeholder="Línea nueva (ej.: trading)" value={lineaNueva} onChange={(e) => setLineaNueva(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && claveLinea(lineaNueva)) { set({ lineas: [...new Set([...f.lineas, claveLinea(lineaNueva)])] }); setLineaNueva('') } }} />
                <button type="button" disabled={!claveLinea(lineaNueva)} onClick={() => { set({ lineas: [...new Set([...f.lineas, claveLinea(lineaNueva)])] }); setLineaNueva('') }} className="rounded border border-border p-1" aria-label="Agregar línea"><Plus size={12} /></button>
              </div>
              {f.lineas.filter((l) => !NOMBRE_LINEA[l]).map((l) => (
                <Etiqueta key={l} t={`Qué abarca la línea «${l}» (lo lee la PC en cada pieza)`}>
                  <input className={campo} value={f.lineas_desc[l] || ''} onChange={(e) => set({ lineas_desc: { ...f.lineas_desc, [l]: e.target.value } })} placeholder="Trading: análisis de mercados, gestión de riesgo, psicología del trader" /></Etiqueta>))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Etiqueta t="WhatsApp donde cierra la venta (con código de país)"><input className={campo} inputMode="numeric" value={f.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} placeholder="593985663057" /></Etiqueta>
              <Etiqueta t="Palabras propias (su nombre, sus productos; separadas por coma)"><input className={campo} value={f.nombra} onChange={(e) => set({ nombra: e.target.value })} /></Etiqueta>
            </div>
            <Etiqueta t="No puede nombrar (otras marcas, productos ajenos, promesas prohibidas; separadas por coma)"><input className={campo} value={f.no_nombra} onChange={(e) => set({ no_nombra: e.target.value })} placeholder="321, aiuda, rentabilidad garantizada" /></Etiqueta>
            <div><p className="mb-1 text-[11px] text-text-muted">No ofrece <Ayuda termino="no_ofrece_marca" /></p>
              <div className="flex flex-wrap gap-1">{OFRECE.map(([v, t]) => <label key={v} className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px]">
                <input type="checkbox" checked={f.no_ofrece.includes(v)} onChange={(e) => set({ no_ofrece: e.target.checked ? [...f.no_ofrece, v] : f.no_ofrece.filter((x) => x !== v) })} /> {t}</label>)}</div></div>
          </Bloque>

          <Bloque titulo="2 · Cómo habla en redes" ayuda="voz_marca">
            <Etiqueta t="Quién responde (comentarios y mensajes)"><input className={campo} value={f.quien_habla} onChange={(e) => set({ quien_habla: e.target.value })} placeholder="Eres del equipo de … respondiendo en Instagram @…" /></Etiqueta>
            <div className="grid gap-2 sm:grid-cols-2">
              <Etiqueta t="Tono"><input className={campo} value={f.tono} onChange={(e) => set({ tono: e.target.value })} placeholder="Directo y prudente, sin prometer ganancias" /></Etiqueta>
              <Etiqueta t="Cómo cierra (a dónde lleva la conversación)"><input className={campo} value={f.cierre} onChange={(e) => set({ cierre: e.target.value })} placeholder="Que escriba al WhatsApp wa.me/…" /></Etiqueta>
            </div>
          </Bloque>

          <Bloque titulo="3 · Sus cuentas" ayuda="conectar_cuentas">
            <div className="grid gap-2 sm:grid-cols-[2fr_auto] sm:items-end">
              <Etiqueta t="Instagram (y su página de Facebook)">
                <select className={campo} value={f.ig_id} onChange={(e) => { const c = ig.cuentas.find((x) => x.ig_id === e.target.value); set({ ig_id: e.target.value, ...(c && !f.marca_agua ? { marca_agua: `@${c.usuario}` } : {}) }) }}>
                  <option value="">Sin conectar todavía</option>
                  {f.ig_id && !igElegida && <option value={f.ig_id}>La conectada ahora ({datos.marcas.find((m) => m.id === editando)?.redes.ig_usuario || f.ig_id})</option>}
                  {ig.cuentas.map((c) => <option key={c.ig_id} value={c.ig_id} disabled={!!usadaPor(c.ig_id)}>@{c.usuario} · página {c.pagina_nombre}{c.seguidores != null ? ` · ${c.seguidores.toLocaleString('es-EC')} seguidores` : ''}{usadaPor(c.ig_id) ? ` · ya es de ${usadaPor(c.ig_id)}` : ''}</option>)}
                </select></Etiqueta>
              <button type="button" onClick={buscarIg} disabled={ig.cargando} className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1.5 text-xs">{ig.cargando ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />} Buscar otra vez en Meta</button>
            </div>
            {ig.error && <p className="flex items-center gap-1 text-[11px] text-red-700"><AlertTriangle size={12} /> {ig.error}</p>}
            {igElegida && <p className="flex items-center gap-1 text-[11px] text-green-800"><CheckCircle2 size={12} /> Publica en Instagram @{igElegida.usuario} y en la página de Facebook «{igElegida.pagina_nombre}».</p>}
            <details className="rounded-lg bg-white p-2 text-[11px]">
              <summary className="cursor-pointer font-medium">¿No aparece tu cuenta? Cómo conectar Instagram y Facebook</summary>
              <ol className="mt-1 list-decimal space-y-1 pl-4 text-text-muted">
                <li>En Instagram, la cuenta tiene que ser <b>profesional</b> (empresa o creador): Configuración → Tipo de cuenta y herramientas.</li>
                <li>Vincúlala a una <b>página de Facebook</b>: en Meta Business Suite → Configuración → Cuentas de Instagram → Conectar. Si la marca no tiene página, créala primero en Facebook.</li>
                <li>En la <b>configuración del negocio</b> de Meta (el portafolio «321 Soluciones Inmobiliarias»): Cuentas → Páginas → Agregar la página nueva; y Cuentas → Cuentas de Instagram → Agregar la cuenta.</li>
                <li>En Usuarios → Personas y Usuarios del sistema: dale a la página y a la cuenta de Instagram <b>control total</b> a la persona con la que el CRM publica y al usuario del sistema «Respuestas redes».</li>
                <li>En Instagram → Configuración → Mensajes → Herramientas conectadas: enciende «Permitir acceso a los mensajes» (para que el CRM pueda responder).</li>
                <li>Vuelve aquí y pulsa «Buscar otra vez en Meta»: aparece en la lista.</li>
              </ol>
            </details>
            <div className="grid gap-2 sm:grid-cols-3">
              <Etiqueta t="Facebook (solo si no tiene Instagram)"><input className={campo} value={f.facebook} onChange={(e) => set({ facebook: e.target.value })} placeholder="https://www.facebook.com/…" /></Etiqueta>
              <Etiqueta t="TikTok"><input className={campo} value={f.tiktok} onChange={(e) => set({ tiktok: e.target.value })} placeholder="https://www.tiktok.com/@…" /></Etiqueta>
              <Etiqueta t="YouTube"><input className={campo} value={f.youtube} onChange={(e) => set({ youtube: e.target.value })} placeholder="https://www.youtube.com/@…" /></Etiqueta>
            </div>
            <p className="text-[10px] text-text-muted">TikTok y YouTube quedan en la ficha como enlaces de la marca: el agente de respuestas puede darlos y el canal de YouTube sirve como fuente de clips. Hoy el CRM no sube solo a TikTok ni a YouTube: descarga el reel desde su ficha y súbelo allí.</p>
          </Bloque>

          <Bloque titulo="4 · Marca de agua" ayuda="marca_agua_reel">
            <div className="grid gap-2 sm:grid-cols-[2fr_1fr] sm:items-end">
              <Etiqueta t="Texto de la marca de agua (normalmente la @cuenta)"><input className={campo} value={f.marca_agua} onChange={(e) => set({ marca_agua: e.target.value })} placeholder="@tucuenta" /></Etiqueta>
              <div className="flex items-center gap-2">
                {f.logo_url && <img src={f.logo_url} alt="Logo" className="h-9 w-9 rounded border border-border object-contain" />}
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border px-2 py-1.5 text-xs">{ocupado === 'logo' ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} {f.logo_url ? 'Cambiar logo' : 'Subir logo'}
                  <input type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" className="hidden" onChange={(e) => subirLogo(e.target.files?.[0])} /></label>
              </div>
            </div>
          </Bloque>

          <Bloque titulo="5 · Qué publica y cuándo" ayuda="pilares_cuenta">
            <Etiqueta t="Pilares (los temas de los que habla la cuenta)"><textarea rows={3} className={campo} value={f.pilares} onChange={(e) => set({ pilares: e.target.value })} /></Etiqueta>
            <Etiqueta t="Público (a quién le habla)"><input className={campo} value={f.publico} onChange={(e) => set({ publico: e.target.value })} /></Etiqueta>
            <div>
              <p className="mb-1 text-[11px] text-text-muted">Turnos (hora de Quito · reel, carrusel o historia · estilos que rotan) <Ayuda termino="turnos_produccion" /></p>
              {f.turnos.map((t, i) => {
                const estilos = (datos.estilos || []).filter((e) => e.kit === (t.tipo === 'historia' ? 'carrusel' : t.tipo) && (!e.cuentas.length || (editando !== 'nueva' && e.cuentas.includes(editando!))))
                return (
                  <div key={i} className="mb-1 grid gap-1 rounded-lg border border-border bg-white p-2 sm:grid-cols-[90px_110px_1fr_auto]">
                    <input type="time" className={campo} value={t.hora} onChange={(e) => turno(i, { hora: e.target.value })} />
                    <select className={campo} value={t.tipo} onChange={(e) => turno(i, { tipo: e.target.value as Turno['tipo'], estilos: [] })}><option value="reel">Reel</option><option value="carrusel">Carrusel</option><option value="historia">Historia (9:16, estilos de carrusel)</option></select>
                    <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto">{estilos.map((e) => <label key={e.id} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${t.estilos.includes(e.id) ? 'border-accent text-accent' : 'border-border'}`}>
                      <input type="checkbox" className="h-3 w-3" checked={t.estilos.includes(e.id)} onChange={(x) => turno(i, { estilos: x.target.checked ? [...t.estilos, e.id] : t.estilos.filter((y) => y !== e.id) })} /> {e.nombre}</label>)}
                      {!estilos.length && <span className="text-[10px] text-amber-700">No hay estilos de {t.tipo === 'historia' ? 'carrusel' : t.tipo} aprobados para esta cuenta.</span>}</div>
                    <button type="button" onClick={() => set({ turnos: f.turnos.filter((_, k) => k !== i) })} className="self-start text-red-600" aria-label="Quitar turno"><Trash2 size={13} /></button>
                  </div>)
              })}
              <button type="button" onClick={() => set({ turnos: [...f.turnos, { hora: '18:00', tipo: 'reel', estilos: [] }] })} className="inline-flex items-center gap-1 text-[11px] text-accent"><Plus size={11} /> Turno</button>
            </div>
            <label className="inline-flex items-center gap-2 text-xs"><input type="checkbox" checked={f.activa} onChange={(e) => set({ activa: e.target.checked })} /> Producción continua encendida (la fábrica le llena la semana con estos turnos)</label>
            {f.activa && (!f.ig_id || !f.turnos.length) && <p className="text-[10px] text-amber-700">Se enciende cuando tenga su Instagram conectado y al menos un turno.</p>}
          </Bloque>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button type="button" onClick={() => setEditando(null)} className="rounded-lg border border-border px-3 py-1.5 text-xs">Cancelar</button>
            <button type="button" disabled={!!ocupado} onClick={guardar} className="inline-flex items-center gap-1 rounded-lg bg-accent px-4 py-1.5 text-xs font-medium text-white">{ocupado === 'guardar' ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />} {editando === 'nueva' ? 'Crear la marca' : 'Guardar la ficha'}</button>
          </div>
        </div>
      )}
    </div>
  )
}
