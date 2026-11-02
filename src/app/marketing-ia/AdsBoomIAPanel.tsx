'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowLeft, Check, Coins, Film, Image as ImageIcon, Images, Loader2, Megaphone, RefreshCw, Rocket, Sparkles, Trash2, UserRound, Wand2 } from 'lucide-react'
import { accionAdsBoomIA, adsBoomAction, fetchAdsBoomPlan, fetchAdsBoomPlanes } from '@/lib/api'
import { useCuentaMeta } from '@/components/SelectorCuentaMeta'
import { toast } from '@/lib/toast'
import { esVideo } from './constantes'

// AdsBoom con IA: plan (0 créditos) → aprobación → creativos (Higgsfield primero) → vista previa → Meta en pausa.
const OBJETIVOS = [
  { id: 'mensajes_whatsapp', label: 'Mensajes a WhatsApp', meta: 'OUTCOME_ENGAGEMENT', destino: 'whatsapp' },
  { id: 'mensajes_instagram', label: 'Mensajes a Instagram', meta: 'OUTCOME_ENGAGEMENT', destino: 'instagram_dm' },
  { id: 'formulario', label: 'Formulario de contacto', meta: 'OUTCOME_LEADS', destino: 'form' },
  { id: 'trafico', label: 'Visitas a la web', meta: 'OUTCOME_TRAFFIC', destino: 'web' },
]
const ESTADO: Record<string, { label: string; chip: string }> = {
  generando_plan: { label: 'La IA está armando el plan', chip: 'bg-sky-50 text-sky-700 border-sky-200' },
  borrador: { label: 'Esperando tu aprobación', chip: 'bg-amber-50 text-amber-800 border-amber-300' },
  aprobado: { label: 'Aprobado · en cola', chip: 'bg-sky-50 text-sky-700 border-sky-200' },
  generando: { label: 'Generando creativos', chip: 'bg-sky-50 text-sky-700 border-sky-200' },
  listo: { label: 'Listo para revisar', chip: 'bg-violet-50 text-violet-700 border-violet-200' },
  publicando: { label: 'Creando en Meta', chip: 'bg-sky-50 text-sky-700 border-sky-200' },
  publicado: { label: 'En Meta (en pausa)', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  error: { label: 'Error', chip: 'bg-red-50 text-red-700 border-red-200' },
}
const FORMATO: Record<string, { label: string; icono: typeof ImageIcon }> = {
  foto_real: { label: 'Foto real', icono: ImageIcon }, carrusel_real: { label: 'Carrusel de fotos reales', icono: Images },
  imagen_ia: { label: 'Imagen IA', icono: Sparkles }, video_ia_5: { label: 'Video IA 5 s', icono: Film },
  video_ia_10: { label: 'Video IA 10 s', icono: Film }, ugc_byron_8: { label: 'Byron a cámara 8 s', icono: UserRound },
  ugc_byron_15: { label: 'Byron a cámara 15 s', icono: UserRound },
}
const MOTOR: Record<string, string> = {
  fotos_reales: 'Fotos reales de la ficha', higgsfield_nano_banana_pro: 'Higgsfield · Nano Banana Pro',
  higgsfield_kling: 'Higgsfield · video', higgsfield_marketing_studio: 'Higgsfield · Byron 2.0',
  gemini_nano_banana_pro: 'Google Gemini · Nano Banana Pro (pago)', openai_gpt_image_1: 'OpenAI · gpt-image-1 (pago)',
}
const EN_PROCESO = ['generando_plan', 'aprobado', 'generando', 'publicando']

const card = 'bg-white rounded-xl border border-border'
const usd = (v: number) => `$${Number(v || 0).toFixed(2)}`

export function AdsBoomIAPanel() {
  const { destino, actual: cuentaActual } = useCuentaMeta()
  const [planes, setPlanes] = useState<any[]>([])
  const [abierto, setAbierto] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [fuentes, setFuentes] = useState<any[]>([])
  const [nuevo, setNuevo] = useState({ fuente: '', objetivo: 'mensajes_whatsapp', comentarios: '' })
  const [comentarios, setComentarios] = useState('')
  const [log, setLog] = useState<string[]>([])

  const cargarLista = useCallback(async () => {
    try { setPlanes((await fetchAdsBoomPlanes()).planes || []) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [])
  const cargarPlan = useCallback(async (id: string) => {
    try { setAbierto((await fetchAdsBoomPlan(id)).plan) } catch (e: any) { toast.error(e.message) }
  }, [])

  useEffect(() => { cargarLista() }, [cargarLista])
  useEffect(() => { adsBoomAction('get_sources').then((r) => setFuentes(r.sources || [])).catch(() => {}) }, [])
  // Mientras la IA trabaja, se refresca solo.
  useEffect(() => {
    const trabajando = abierto ? EN_PROCESO.includes(abierto.estado) && abierto.estado !== 'publicando' : planes.some((p) => EN_PROCESO.includes(p.estado))
    if (!trabajando) return
    const t = setInterval(() => (abierto ? cargarPlan(abierto.id) : cargarLista()), 10000)
    return () => clearInterval(t)
  }, [abierto, planes, cargarPlan, cargarLista])

  async function accion(nombre: string, extra: Record<string, unknown>, mensaje: string) {
    setOcupado(nombre)
    try {
      await accionAdsBoomIA(nombre, extra)
      toast.success(mensaje)
      if (abierto) await cargarPlan(abierto.id)
      await cargarLista()
    } catch (e: any) { toast.error(e.message) }
    setOcupado(null)
  }

  async function crearPlan() {
    const f = fuentes.find((x) => `${x.source}:${x.id}` === nuevo.fuente)
    if (!f) return toast.error('Elige qué quieres anunciar')
    setOcupado('crear_plan')
    try {
      const r = await accionAdsBoomIA<{ plan: any }>('crear_plan', {
        fuente_tipo: f.source, fuente_id: f.id, fuente_nombre: f.display_name, objetivo: nuevo.objetivo, comentarios: nuevo.comentarios,
      })
      toast.success('La IA está armando el plan (tarda ~1 min, 0 créditos)')
      setNuevo({ ...nuevo, comentarios: '' })
      setAbierto(r.plan)
      await cargarLista()
    } catch (e: any) { toast.error(e.message) }
    setOcupado(null)
  }

  async function alternarAnuncio(a: any) {
    const anuncios = abierto.plan.anuncios.map((x: any) => (x.id === a.id ? { ...x, incluido: x.incluido === false } : x))
    setAbierto({ ...abierto, plan: { ...abierto.plan, anuncios } })
    try { await accionAdsBoomIA('guardar_anuncios', { id: abierto.id, anuncios: [{ id: a.id, incluido: a.incluido === false }] }); await cargarPlan(abierto.id) }
    catch (e: any) { toast.error(e.message); await cargarPlan(abierto.id) }
  }

  // Crea la campaña en Meta con las funciones de siempre (queda EN PAUSA: Byron la activa cuando quiera).
  async function crearEnMeta() {
    const plan = abierto.plan
    const obj = OBJETIVOS.find((o) => o.id === abierto.objetivo) || OBJETIVOS[0]
    const anuncios = plan.anuncios.filter((a: any) => a.incluido !== false && a.estado === 'listo' && a.media?.length)
    if (!anuncios.length) return toast.error('No hay anuncios listos e incluidos')
    if (!confirm(`Se creará la campaña "${plan.nombre_campana}" en la cuenta ${cuentaActual?.nombre || 'predeterminada'} de Meta con ${plan.conjuntos?.length || 1} conjunto(s) y ${anuncios.length} anuncio(s). Quedará EN PAUSA, sin gastar. ¿Continuar?`)) return
    setOcupado('meta'); setLog([])
    const escribir = (m: string) => setLog((l) => [...l, m])
    try {
      await accionAdsBoomIA('marcar_publicando', { id: abierto.id, error_mensaje: null })
      escribir('Creando la campaña…')
      const presupuesto = (plan.conjuntos || []).reduce((t: number, c: any) => t + (Number(c.presupuesto_diario) || 5), 0) || 5
      const { campaign } = await adsBoomAction('create_campaign', {
        nombre: plan.nombre_campana, objetivo: obj.meta, presupuesto_diario: presupuesto,
        fecha_inicio: new Date().toISOString().split('T')[0], budget_type: 'abo', ...destino,
      })
      if (campaign.estado === 'error') throw new Error(campaign.error_mensaje || 'Meta rechazó la campaña')
      escribir(`Campaña "${campaign.nombre}" creada`)

      for (const c of plan.conjuntos?.length ? plan.conjuntos : [{ nombre: 'Público principal', edad_min: 25, edad_max: 65 }]) {
        const ciudades: any[] = []
        for (const u of (c.ubicaciones || []).slice(0, 5)) {
          const r = await adsBoomAction('search_locations', { query: u }).catch(() => null)
          const l = r?.locations?.[0]
          if (l) ciudades.push({ key: l.key, name: l.name })
        }
        const intereses: any[] = []
        for (const i of (c.intereses_sugeridos || []).slice(0, 4)) {
          const r = await adsBoomAction('search_interests', { query: i }).catch(() => null)
          const x = r?.interests?.[0]
          if (x) intereses.push({ id: x.id, name: x.name })
        }
        escribir(`Creando el conjunto "${c.nombre}"…`)
        const { adset } = await adsBoomAction('create_adset', {
          campaign_id: campaign.id, nombre: c.nombre, presupuesto_diario: Number(c.presupuesto_diario) || 5,
          fecha_inicio: new Date().toISOString().split('T')[0], destino_mensajes: obj.destino,
          targeting: { age_min: c.edad_min, age_max: c.edad_max, gender: c.genero === 'hombres' ? 1 : c.genero === 'mujeres' ? 2 : 0,
            cities: ciudades, interests: intereses },
        })
        escribir(`Conjunto creado (${ciudades.length} ubicaciones, ${intereses.length} intereses)`)

        for (const a of anuncios) {
          const media: string[] = a.media
          const payload: any = {
            adset_id: adset.id, campaign_id: campaign.id, nombre: `${a.titular} · ${c.nombre}`,
            copy_text: a.texto_principal, headline: a.titular, link_description: a.descripcion, cta_type: a.cta,
            fuente_tipo: abierto.fuente_tipo, fuente_id: abierto.fuente_id, fuente_nombre: abierto.fuente_nombre,
            conversion_destination: obj.destino === 'whatsapp' ? 'whatsapp' : obj.destino === 'form' ? 'form' : 'web',
          }
          if (a.formato_final === 'carrusel_real') Object.assign(payload, { media_type: 'carousel', carousel_urls: media, image_url: media[0] })
          else if (esVideo(media[0])) Object.assign(payload, { media_type: 'video', video_url: media[0], image_url: media[1] || '' })
          else Object.assign(payload, { media_type: 'image', image_url: media[0] })
          escribir(`Subiendo el anuncio "${a.titular}"…`)
          await adsBoomAction('create_ad', payload)
        }
      }
      await accionAdsBoomIA('marcar_publicado', { id: abierto.id, meta_campaign_id: campaign.meta_campaign_id, campana_id: campaign.id })
      escribir('LISTO: campaña creada en Meta, EN PAUSA. Actívala desde el Administrador cuando quieras.')
      toast.success('Campaña creada en Meta (en pausa)')
      await cargarPlan(abierto.id)
    } catch (e: any) {
      escribir(`ERROR: ${e.message}`)
      toast.error(e.message)
      // Si Meta ya creó algo, queda EN PAUSA (no gasta). El plan vuelve a "listo" para reintentar.
      await accionAdsBoomIA('fallo_publicacion', { id: abierto.id, error_mensaje: e.message }).catch(() => {})
      await cargarPlan(abierto.id)
    }
    setOcupado(null)
  }

  const opciones = useMemo(() => fuentes.filter((f) => f.source !== 'catalogo_321' || f.categoria !== 'muebles'), [fuentes])

  if (cargando) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-text-muted" /></div>

  // ── Lista de planes + nuevo plan ──
  if (!abierto) {
    return (
      <div className="space-y-4">
        <div className={`${card} p-5`}>
          <div className="flex items-center gap-2 mb-1"><Wand2 size={18} className="text-accent" /><p className="font-semibold">Nuevo plan de anuncios con IA</p></div>
          <p className="text-sm text-text-muted mb-4">
            La IA propone la campaña completa usando la segmentación de la ficha y las skills del equipo. Proponer el plan cuesta 0 créditos;
            las imágenes y videos se generan solo después de que lo apruebes.
          </p>
          <div className="grid md:grid-cols-[2fr_1fr_auto] gap-3">
            <select value={nuevo.fuente} onChange={(e) => setNuevo({ ...nuevo, fuente: e.target.value })} className="rounded-lg border border-border px-3 py-2 text-sm">
              <option value="">¿Qué quieres anunciar?</option>
              {(['properties', 'admin_airbnb', 'catalogo_321'] as const).map((s) => (
                <optgroup key={s} label={{ properties: 'Propiedades', admin_airbnb: 'Airbnb', catalogo_321: 'Productos y servicios' }[s]}>
                  {opciones.filter((f) => f.source === s).map((f) => <option key={f.id} value={`${f.source}:${f.id}`}>{f.display_name}</option>)}
                </optgroup>
              ))}
            </select>
            <select value={nuevo.objetivo} onChange={(e) => setNuevo({ ...nuevo, objetivo: e.target.value })} className="rounded-lg border border-border px-3 py-2 text-sm">
              {OBJETIVOS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
            <button onClick={crearPlan} disabled={!!ocupado || !nuevo.fuente}
              className="flex items-center justify-center gap-2 rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
              {ocupado === 'crear_plan' ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} Proponer plan
            </button>
          </div>
          <input value={nuevo.comentarios} onChange={(e) => setNuevo({ ...nuevo, comentarios: e.target.value })}
            placeholder="Indicaciones opcionales (ej. enfocarse en inversionistas, incluir un video)" className="mt-3 w-full rounded-lg border border-border px-3 py-2 text-sm" />
        </div>

        {planes.length === 0 ? (
          <div className={`${card} p-10 text-center text-sm text-text-muted`}>Todavía no hay planes. Elige una propiedad o producto y pide el primero.</div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {planes.map((p) => {
              const est = ESTADO[p.estado] || ESTADO.borrador
              return (
                <button key={p.id} onClick={() => cargarPlan(p.id)} className={`${card} p-4 text-left hover:shadow-md transition`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] border rounded-full px-2 py-0.5 ${est.chip}`}>{est.label}</span>
                    <span className="text-xs text-text-muted">{new Date(p.created_at).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })}</span>
                  </div>
                  <p className="font-medium mt-2 truncate">{p.fuente_nombre || 'Ficha'}</p>
                  <p className="text-xs text-text-muted mt-0.5">{OBJETIVOS.find((o) => o.id === p.objetivo)?.label}</p>
                  <p className="text-xs mt-2 flex items-center gap-1"><Coins size={12} className="text-accent" />
                    {p.creditos_usados ?? p.creditos_estimados ?? 0} créditos{Number(p.costo_usd_estimado) > 0 ? ` + ${usd(p.costo_usd_estimado)}` : ''}
                    {p.creditos_usados !== null && p.creditos_usados !== undefined ? ' usados' : ' estimados'}
                  </p>
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  // ── Detalle de un plan ──
  const plan = abierto.plan || {}
  const est = ESTADO[abierto.estado] || ESTADO.borrador
  const anuncios: any[] = plan.anuncios || []
  const incluidos = anuncios.filter((a) => a.incluido !== false)
  const creditos = incluidos.reduce((t, a) => t + (Number(a.creditos) || 0), 0)
  const dolares = incluidos.reduce((t, a) => t + (Number(a.costo_usd) || 0), 0)
  const editable = ['borrador', 'listo'].includes(abierto.estado)
  const fotos: string[] = plan.fotos || []

  return (
    <div className="space-y-4">
      <div className={`${card} p-4 flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => { setAbierto(null); setLog([]); cargarLista() }} className="rounded-full border border-border p-2 hover:bg-surface-alt"><ArrowLeft size={16} /></button>
          <div className="min-w-0">
            <p className="font-semibold truncate">{plan.nombre_campana || abierto.fuente_nombre}</p>
            <p className="text-xs text-text-muted">{abierto.fuente_nombre} · {OBJETIVOS.find((o) => o.id === abierto.objetivo)?.label}</p>
          </div>
          <span className={`text-xs border rounded-full px-2 py-0.5 ${est.chip}`}>{est.label}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {['generando', 'error'].includes(abierto.estado) && abierto.aprobado_at && (
            <button onClick={() => accion('reintentar_generacion', { id: abierto.id }, 'Retomando la generación')} disabled={!!ocupado}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-alt"><RefreshCw size={14} /> Reintentar</button>
          )}
          {['borrador', 'listo', 'error'].includes(abierto.estado) && (
            <button onClick={() => confirm('¿Descartar este plan?') && accion('descartar', { id: abierto.id }, 'Plan descartado').then(() => setAbierto(null))} disabled={!!ocupado}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-red-600 hover:bg-red-50"><Trash2 size={14} /> Descartar</button>
          )}
        </div>
      </div>

      {abierto.estado === 'generando_plan' && (
        <div className={`${card} p-10 text-center text-sm text-text-muted flex flex-col items-center gap-3`}>
          <Loader2 className="animate-spin text-accent" size={28} />
          Analizando la ficha, su segmentación y las skills de anuncios… esta página se actualiza sola.
        </div>
      )}
      {abierto.error_mensaje && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex gap-2"><AlertTriangle size={16} className="shrink-0" /> {abierto.error_mensaje}</div>}

      {plan.estrategia && (
        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4">
          <div className={`${card} p-5`}>
            <p className="text-xs uppercase tracking-wide text-text-muted mb-1">Estrategia</p>
            <p className="text-sm whitespace-pre-line leading-relaxed">{plan.estrategia}</p>
            <div className="flex flex-wrap gap-4 mt-4 text-sm">
              <div><p className="text-xs text-text-muted">Presupuesto</p><p className="font-semibold">{usd(plan.presupuesto_diario_total)}/día</p></div>
              <div><p className="text-xs text-text-muted">Duración sugerida</p><p className="font-semibold">{plan.duracion_dias || 7} días</p></div>
              <div><p className="text-xs text-text-muted">Generación</p><p className="font-semibold text-accent">{creditos} créditos{dolares > 0 ? ` + ${usd(dolares)}` : ''}</p></div>
              <div><p className="text-xs text-text-muted">Créditos disponibles</p><p className="font-semibold">{Math.floor(plan.creditos_disponibles || 0)}</p></div>
            </div>
          </div>
          <div className={`${card} p-5`}>
            <p className="text-xs uppercase tracking-wide text-text-muted mb-2">Segmentación</p>
            <div className="space-y-3">
              {(plan.conjuntos || []).map((c: any, i: number) => (
                <div key={i} className="text-sm">
                  <p className="font-medium">{c.nombre} {c.sugerida && <span className="ml-1 text-[11px] rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-1.5">sugerida por IA</span>}</p>
                  <p className="text-xs text-text-muted">{c.edad_min}–{c.edad_max} años · {c.genero || 'todos'} · {(c.ubicaciones || []).join(', ')}{c.radio_km ? ` (${c.radio_km} km)` : ''} · {usd(c.presupuesto_diario)}/día</p>
                  {c.intereses_sugeridos?.length > 0 && <p className="text-xs text-text-muted">Intereses: {c.intereses_sugeridos.join(', ')}</p>}
                </div>
              ))}
              {plan.conjuntos?.some((c: any) => c.sugerida) && (
                <p className="text-xs text-text-muted border-t border-border pt-2">Consejo: llena la segmentación en la ficha para que AdsBoom la use tal cual.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {anuncios.length > 0 && (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {anuncios.map((a) => {
            const f = FORMATO[a.formato_final] || FORMATO.foto_real
            const media: string[] = a.media || []
            const vista = media[0] || fotos[a.fotos_indices?.[0] ?? 0]
            const fuera = a.incluido === false
            return (
              <div key={a.id} className={`${card} overflow-hidden flex flex-col ${fuera ? 'opacity-50' : ''}`}>
                <div className="relative aspect-[4/5] bg-surface-alt">
                  {vista && (esVideo(vista)
                    ? <video src={vista} controls muted className="w-full h-full object-contain bg-black" />
                    // eslint-disable-next-line @next/next/no-img-element
                    : <img src={vista} alt="" className="w-full h-full object-contain bg-black" />)}
                  <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-white/90 backdrop-blur px-2 py-0.5 text-[11px] font-medium">
                    <f.icono size={12} /> {f.label}{a.formato_final === 'carrusel_real' && media.length ? ` · ${media.length}` : ''}
                  </span>
                  {!media.length && ['imagen_ia', 'video_ia_5', 'video_ia_10', 'ugc_byron_8', 'ugc_byron_15'].includes(a.formato_final) && (
                    <span className="absolute bottom-2 left-2 right-2 rounded-lg bg-black/60 text-white text-[11px] px-2 py-1">
                      Referencia: la IA creará el creativo a partir de esta foto al aprobar
                    </span>
                  )}
                  {a.estado === 'error' && <span className="absolute bottom-2 left-2 right-2 rounded-lg bg-red-600 text-white text-[11px] px-2 py-1">{a.error}</span>}
                </div>
                <div className="p-4 space-y-2 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-[11px] text-text-muted">
                    <span>{a.angulo} · {a.framework}</span>
                    <span className="font-medium text-text">{a.creditos ? `${a.creditos} créditos` : a.costo_usd ? usd(a.costo_usd) : '0 créditos'}</span>
                  </div>
                  <p className="font-semibold leading-snug">{a.hook}</p>
                  <p className="text-sm text-text-muted line-clamp-4">{a.texto_principal}</p>
                  <p className="text-sm"><span className="font-medium">{a.titular}</span>{a.descripcion ? <span className="text-text-muted"> · {a.descripcion}</span> : null}</p>
                  <p className="text-[11px] text-text-muted">{MOTOR[a.motor] || a.motor}</p>
                  {a.nota_motor && <p className="text-[11px] text-amber-700">{a.nota_motor}</p>}
                  {a.por_que && <p className="text-[11px] text-text-muted italic">{a.por_que}</p>}
                  <div className="mt-auto pt-2">
                    {editable && (
                      <button onClick={() => alternarAnuncio(a)}
                        className={`w-full rounded-lg px-3 py-1.5 text-sm font-medium border ${fuera ? 'border-border hover:bg-surface-alt' : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>
                        {fuera ? 'Excluido · incluir' : <span className="flex items-center justify-center gap-1"><Check size={14} /> Incluido</span>}
                      </button>
                    )}
                    {['aprobado', 'generando'].includes(abierto.estado) && !fuera && (
                      <p className="text-xs text-text-muted flex items-center gap-1.5">
                        {a.estado === 'listo' ? <><Check size={14} className="text-emerald-600" /> Listo</> : a.estado === 'error' ? 'Falló' : <><Loader2 size={14} className="animate-spin" /> En cola</>}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {abierto.estado === 'borrador' && (
        <div className={`${card} p-4 space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              <span className="font-semibold">{incluidos.length} de {anuncios.length} anuncios</span> · generarlos cuesta
              <span className="font-semibold text-accent"> {creditos} créditos</span>{dolares > 0 && <span className="font-semibold text-amber-700"> + {usd(dolares)} en APIs de pago</span>}.
              Nada se genera hasta que apruebes.
            </p>
            <button onClick={() => accion('aprobar_plan', { id: abierto.id }, 'Plan aprobado: generando los creativos uno por uno')} disabled={!!ocupado || !incluidos.length}
              className="flex items-center gap-2 rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
              {ocupado === 'aprobar_plan' ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Aprobar y generar ({creditos} créditos)
            </button>
          </div>
          <div className="flex gap-2">
            <input value={comentarios} onChange={(e) => setComentarios(e.target.value)} placeholder="¿Algo que cambiar? (ej. menos texto, otro ángulo, sin UGC)"
              className="flex-1 rounded-lg border border-border px-3 py-2 text-sm" />
            <button onClick={() => accion('regenerar_plan', { id: abierto.id, comentarios }, 'Rehaciendo el plan con tus indicaciones').then(() => setComentarios(''))}
              disabled={!!ocupado || !comentarios.trim()} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-alt disabled:opacity-50">
              <RefreshCw size={14} /> Rehacer
            </button>
          </div>
        </div>
      )}

      {abierto.estado === 'listo' && (
        <div className={`${card} p-4 flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm">Revisa cada creativo; excluye el que no te guste. {abierto.creditos_usados !== null && <>Se usaron <b>{abierto.creditos_usados} créditos</b>.</>}</p>
          <button onClick={crearEnMeta} disabled={!!ocupado}
            className="flex items-center gap-2 rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
            {ocupado === 'meta' ? <Loader2 size={16} className="animate-spin" /> : <Rocket size={16} />} Crear en Meta (en pausa)
          </button>
        </div>
      )}

      {abierto.estado === 'publicado' && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 flex items-center gap-2">
          <Megaphone size={16} /> Campaña creada en Meta en pausa. Actívala y mide sus resultados en la pestaña Administrador.
        </div>
      )}

      {log.length > 0 && (
        <div className={`${card} p-4 font-mono text-xs space-y-1 max-h-60 overflow-y-auto`}>
          {log.map((l, i) => <p key={i} className={l.startsWith('ERROR') ? 'text-red-600' : l.startsWith('LISTO') ? 'text-emerald-700 font-semibold' : ''}>{l}</p>)}
        </div>
      )}
    </div>
  )
}
