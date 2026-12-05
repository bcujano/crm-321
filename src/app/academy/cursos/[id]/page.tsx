'use client'

// Editor de un curso: datos, precios por etapa, malla y contenido con ayuda de IA, diseño de landing y publicación.
import TitularesResultado from '@/components/academy/TitularesResultado'
import TabEbooks from '@/components/academy/TabEbooks'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Loader2, Plus, Trash2, Sparkles, Save, ExternalLink, CheckCircle2, AlertTriangle, Copy, X } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { acaFetch, aLocal, deLocal } from '@/lib/academy/cliente'
import { ESTILOS_LANDING, NOMBRE_ESTADO_CURSO, NOMBRE_MATERIAL, type Auspiciante, type Curso, type Fecha, type LandingCurso, type Medio, type Modulo, type Organizacion, type Precio } from '@/lib/academy/tipos'
import { OBJETIVOS, objetivoDe, type MetaNegocio } from '@/lib/academy/objetivos'
import type { EstiloSugerido } from '@/lib/academy/ia'
import GenerarIA from '@/components/academy/GenerarIA'
import BibliotecaMedios, { type Dueno } from '@/components/academy/BibliotecaMedios'
import { dinero, totalTarjeta } from '@/lib/academy/precios'
import { NIVELES_ADMITIDOS, madurezMaximaDe, madurezMinimaDe, descripcionNivel } from '@/lib/academy/diagnostico'
import TabEconomia from '@/components/academy/TabEconomia'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'

interface Respuesta { curso: Curso; precios: Precio[]; fechas: Fecha[]; vendidos: number; porEtapa: Record<string, number>; verificacion: { ok: boolean; faltan: string[] }; payphone_auto: boolean }
interface FacMin { id: string; nombre: string; titulo?: string | null; foto_url?: string | null; activo?: boolean }
interface ContenidoIA { contenido: { guion_sesiones?: { sesion: number; titulo: string; actividades: string[] }[]; ejercicios?: string[]; materiales?: string[] }; landing: LandingCurso; anuncio: { titulares: string[]; textos: string[]; ctas: string[] }; wa_mensaje: string }

const TABS = ['Datos', 'Precios y fechas', 'Economía', 'Malla y contenido', 'Landing', 'Biblioteca', 'Ebooks', 'Anuncios', 'Publicar'] as const
type Tab = typeof TABS[number]
const entrada = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20'
const lineas = (v: string) => v.split('\n').map((x) => x.trim()).filter(Boolean)

function Campo({ label, children, ayuda }: { label: string; children: React.ReactNode; ayuda?: string }) {
  return <label className="block"><span className="block text-xs font-medium text-text-muted mb-1">{label} {ayuda && <Ayuda termino={ayuda} />}</span>{children}</label>
}

export default function EditorCurso() {
  const { id } = useParams<{ id: string }>()
  const { agent } = useAuth()
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'
  const [tab, setTab] = useState<Tab>('Datos')
  const [c, setC] = useState<Curso | null>(null)
  const [precios, setPrecios] = useState<Precio[]>([])
  const [fechas, setFechas] = useState<Fecha[]>([])
  const [info, setInfo] = useState<{ verificacion: Respuesta['verificacion']; payphone_auto: boolean; vendidos: number; porEtapa: Record<string, number> } | null>(null)
  const [facilitadores, setFacilitadores] = useState<FacMin[]>([])
  const [organizaciones, setOrganizaciones] = useState<Organizacion[]>([])
  const [sucio, setSucio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    try {
      const r = await acaFetch<Respuesta>(`/api/academy/cursos/${id}`)
      setC(r.curso); setPrecios(r.precios); setFechas(r.fechas); setInfo({ verificacion: r.verificacion, payphone_auto: r.payphone_auto, vendidos: r.vendidos, porEtapa: r.porEtapa || {} }); setSucio(false)
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }, [id])
  useEffect(() => { cargar(); acaFetch<{ facilitadores: FacMin[] }>('/api/academy/facilitadores').then((r) => setFacilitadores(r.facilitadores)).catch(() => undefined); acaFetch<{ organizaciones: Organizacion[] }>('/api/academy/organizaciones').then((r) => setOrganizaciones(r.organizaciones)).catch(() => undefined) }, [cargar])

  const cambiar = (p: Partial<Curso>) => { setC((x) => (x ? { ...x, ...p } : x)); setSucio(true) }
  const cambiarLanding = (p: Partial<LandingCurso>) => { if (c) cambiar({ landing: { ...c.landing, ...p } }) }

  const guardar = async () => {
    if (!c) return
    setGuardando(true)
    try {
      const r = await acaFetch<Respuesta>(`/api/academy/cursos/${id}`, { method: 'PATCH', body: { ...c, precios, fechas } })
      setC(r.curso); setPrecios(r.precios); setFechas(r.fechas); setInfo({ verificacion: r.verificacion, payphone_auto: r.payphone_auto, vendidos: r.vendidos, porEtapa: r.porEtapa || {} }); setSucio(false)
      toast.success('Guardado')
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar') } finally { setGuardando(false) }
  }

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!c || !info) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const soloLectura = !admin

  return (
    <div>
      <PageHeader eyebrow={<Link href="/academy/cursos" className="hover:text-accent">← Cursos</Link>} title={c.titulo}
        subtitle={<>Estado: <b>{NOMBRE_ESTADO_CURSO[c.estado]}</b> · {info.vendidos} lugares vendidos{c.cupo ? ` de ${c.cupo}` : ''}</>}
        actions={admin && <button onClick={guardar} disabled={!sucio || guardando} className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium disabled:opacity-40">{guardando ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}{sucio ? 'Guardar cambios' : 'Guardado'}</button>} />

      <div className="flex gap-1 flex-wrap mb-5 border-b border-border">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={`px-3.5 py-2 text-sm -mb-px border-b-2 ${tab === t ? 'border-accent text-accent font-medium' : 'border-transparent text-text-muted hover:text-text'}`}>{t}</button>)}
      </div>

      <fieldset disabled={soloLectura} className="min-w-0">
        {tab === 'Datos' && <TabDatos c={c} cambiar={cambiar} facilitadores={facilitadores} organizaciones={organizaciones} />}
        {tab === 'Precios y fechas' && <TabPrecios precios={precios} setPrecios={(p) => { setPrecios(p); setSucio(true) }} fechas={fechas} setFechas={(f) => { setFechas(f); setSucio(true) }} auto={info.payphone_auto} cursoLugar={c.lugar} cursoId={c.id} costoPct={Number(c.recargo_tarjeta_pct) || 0} />}
        {tab === 'Economía' && admin && <TabEconomia c={c} precios={precios} porEtapa={info.porEtapa} cambiar={cambiar} />}
        {tab === 'Malla y contenido' && <TabMalla c={c} id={id} cambiar={cambiar} cambiarLanding={cambiarLanding} />}
        {tab === 'Landing' && <TabLanding c={c} cambiar={cambiar} cambiarLanding={cambiarLanding} sucio={sucio} facilitadores={facilitadores} />}
        {tab === 'Biblioteca' && <TabBiblioteca c={c} admin={admin} facilitadores={facilitadores} />}
        {tab === 'Ebooks' && <TabEbooks cursoId={c.id} entrega={(c.contenido as { ebook_entrega?: { medio_id: string; momento: 'inicio' | 'fin' } })?.ebook_entrega || null} cambiarEntrega={(v) => cambiar({ contenido: { ...c.contenido, ebook_entrega: v } })} />}
        {tab === 'Anuncios' && <TabAnuncios c={c} />}
      </fieldset>
      {tab === 'Publicar' && <TabPublicar c={c} info={info} sucio={sucio} recargar={cargar} admin={admin} />}
    </div>
  )
}

function TabDatos({ c, cambiar, facilitadores, organizaciones }: { c: Curso; cambiar: (p: Partial<Curso>) => void; facilitadores: FacMin[]; organizaciones: Organizacion[] }) {
  const aus = c.auspiciantes
  const [logoPara, setLogoPara] = useState<number | null>(null)
  const meta = (c.meta_negocio || {}) as MetaNegocio
  const obj = objetivoDe(c.objetivo_negocio)
  const setMeta = (p: Partial<MetaNegocio>) => cambiar({ meta_negocio: { ...meta, ...p } })
  const elegirOrg = (id: string) => {
    const o = organizaciones.find((x) => x.id === id)
    // El nombre que sale en la landing y el certificado se completa solo con el de la organización.
    cambiar(o ? { organizacion_id: o.id, dicta_nombre: o.nombre, dicta_marca: /321/.test(o.nombre) ? '321' : o.es_propia ? 'aiuda' : 'otro' } : { organizacion_id: null })
  }
  return (
    <div className="grid gap-5 max-w-3xl">
      <div className="bg-white rounded-xl border border-border p-5 grid gap-4 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">El curso</h2>
        <div className="sm:col-span-2"><Campo label="Título del curso"><input className={entrada} value={c.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} /></Campo></div>
        <div className="sm:col-span-2"><Campo label="Tema (lo que usa la IA para diseñar la malla)"><input className={entrada} value={c.tema || ''} onChange={(e) => cambiar({ tema: e.target.value })} placeholder="Ej. Cómo comunicarte con la IA: prompting para negocios" /></Campo></div>
        <Campo label="Duración total (horas)"><input type="number" step="0.5" className={entrada} value={c.duracion_horas ?? ''} onChange={(e) => cambiar({ duracion_horas: e.target.value ? Number(e.target.value) : null })} /></Campo>
        <Campo label="Número de sesiones"><input type="number" className={entrada} value={c.sesiones ?? ''} onChange={(e) => cambiar({ sesiones: e.target.value ? Number(e.target.value) : null })} /></Campo>
        <Campo label="Modalidad"><select className={entrada} value={c.modalidad} onChange={(e) => cambiar({ modalidad: e.target.value })}><option value="presencial">Presencial</option><option value="en_vivo">En vivo en línea</option><option value="hibrido">Híbrido</option></select></Campo>
        <Campo label="Lugar"><input className={entrada} value={c.lugar || ''} onChange={(e) => cambiar({ lugar: e.target.value })} placeholder="Dirección o sala" /></Campo>
        <Campo label="Acceso del curso gratuito (Zoom, YouTube, Drive…)"><input className={entrada} placeholder="https://… (solo si el curso es gratis, precio $0)" value={(c.contenido as { acceso_url?: string })?.acceso_url || ''} onChange={(e) => cambiar({ contenido: { ...c.contenido, acceso_url: e.target.value.trim() || undefined } })} /></Campo>
        <Campo label="Aforo (cupo máximo)" ayuda="aforo"><input type="number" className={entrada} value={c.cupo ?? ''} onChange={(e) => cambiar({ cupo: e.target.value ? Number(e.target.value) : null })} /></Campo>
        <Campo label="Nivel"><select className={entrada} value={c.nivel || ''} onChange={(e) => cambiar({ nivel: e.target.value || null })}><option value="">Sin definir</option><option>Principiante</option><option>Intermedio</option><option>Avanzado</option></select></Campo>
        <label className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-border bg-surface-alt/60 p-4 text-sm">
          <input type="checkbox" className="mt-0.5" checked={(c.contenido as { cierre_por_fecha?: boolean })?.cierre_por_fecha === true} onChange={(e) => cambiar({ contenido: { ...c.contenido, cierre_por_fecha: e.target.checked } })} />
          <span><b>Cierre por fecha</b> <Ayuda termino="cierre_por_fecha" /><span className="mt-1 block text-xs text-text-muted">Cuando pase la última fecha del curso, pasa solo a «cerrado» y deja de vender. No cierra cursos sin fechas.</span></span>
        </label>
        <div className="sm:col-span-2 rounded-xl border border-border bg-surface-alt/60 p-4 grid gap-3">
          <div><p className="text-sm font-semibold">Nivel de IA que admite el curso <Ayuda termino="nivel_admitido" /></p><p className="mt-1 text-xs text-text-muted">El diagnóstico de la landing mide qué tanto usa la IA cada persona (0 a 100). Solo quienes están dentro del rango (desde — hasta) tienen habilitados el pago y la inscripción; a los demás se les avisa que el curso no es para ellos todavía y quedan en el pipeline como «Otro nivel». Ningún curso es para todos.</p></div>
          <div className="flex flex-wrap gap-2">
            {NIVELES_ADMITIDOS.map((n) => <button type="button" key={`${n.min}-${n.max}`} onClick={() => cambiar({ contenido: { ...c.contenido, madurez_maxima: n.max, madurez_minima: n.min } })} className={`rounded-lg border px-3 py-2 text-left text-sm ${madurezMaximaDe(c.contenido) === n.max && madurezMinimaDe(c.contenido) === n.min ? 'border-accent bg-white ring-2 ring-accent/20' : 'border-border bg-white hover:border-accent/40'}`}>{n.nombre}</button>)}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label className="inline-flex items-center gap-2">Desde <input type="number" min={0} max={100} className={`${entrada} w-20`} value={madurezMinimaDe(c.contenido)} onChange={(e) => cambiar({ contenido: { ...c.contenido, madurez_minima: Math.min(100, Math.max(0, Number(e.target.value) || 0)) } })} /></label>
            <label className="inline-flex items-center gap-2">hasta <input type="number" min={0} max={100} className={`${entrada} w-20`} value={madurezMaximaDe(c.contenido)} onChange={(e) => cambiar({ contenido: { ...c.contenido, madurez_maxima: Math.min(100, Math.max(0, Number(e.target.value) || 0)) } })} /> / 100</label>
            <span className="text-xs text-text-muted">Admite a {descripcionNivel(madurezMaximaDe(c.contenido), madurezMinimaDe(c.contenido))}. Escala: no la usa = 0 · básico (conversar, redactar, imágenes) = 25 · intermedio (páginas web, apps) = 60 · avanzado (automatiza, n8n, Vercel, Supabase) = 100.</span>
          </div>
        </div>
        <div className="sm:col-span-2"><Campo label="Perfil del asistente"><input className={entrada} value={c.perfil_asistente || ''} onChange={(e) => cambiar({ perfil_asistente: e.target.value })} placeholder="Ej. dueños de pymes y emprendedores sin experiencia técnica" /></Campo></div>
        <div className="sm:col-span-2"><Campo label="Objetivo académico (lo que logra el alumno)"><textarea rows={2} className={entrada} value={c.objetivo || ''} onChange={(e) => cambiar({ objetivo: e.target.value })} /></Campo></div>
      </div>

      <div className="bg-white rounded-xl border border-border p-5 grid gap-4">
        <div><h2 className="font-semibold">Lo que buscas tú con este curso <Ayuda termino="objetivo_negocio" /></h2><p className="text-xs text-text-muted mt-1">Es distinto del objetivo académico. Cambia lo que ofrece el agente, el mensaje de después del curso y cómo se mide el curso en Economía.</p></div>
        <div className="grid gap-2 sm:grid-cols-2">
          {OBJETIVOS.map((o) => (
            <button type="button" key={o.id} onClick={() => cambiar({ objetivo_negocio: o.id })} className={`text-left rounded-lg border p-3 ${c.objetivo_negocio === o.id ? 'border-accent ring-2 ring-accent/20' : 'border-border'}`}>
              <b className="text-sm">{o.nombre}</b><p className="text-xs text-text-muted mt-0.5">{o.descripcion}</p>
            </button>
          ))}
        </div>
        <Campo label="¿Qué ofreces a los asistentes después del curso? (se manda por WhatsApp al terminar y lo usa el agente)">
          <textarea rows={2} className={entrada} value={meta.siguiente_paso || ''} onChange={(e) => setMeta({ siguiente_paso: e.target.value })} placeholder={obj.siguiente_paso || 'Escríbelo con tus palabras'} />
        </Campo>
        <p className="text-xs text-text-muted">Si lo dejas vacío se usa: «{obj.siguiente_paso || '—'}». Los números de este objetivo (cuánto esperas lograr y a cuánto vale) van en la pestaña Economía.</p>
      </div>

      <div className="bg-white rounded-xl border border-border p-5 grid gap-4">
        <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">Quién lo dicta</h2><p className="text-xs text-text-muted mt-1">La organización y las personas salen de Academy → Facilitadores, donde viven sus perfiles, fotos y logos.</p></div>
          <Link href="/academy/facilitadores" className="text-sm text-accent whitespace-nowrap">Administrar →</Link></div>
        <Campo label="Organización que dicta o respalda" ayuda="organizacion_dicta">
          <select className={entrada} value={c.organizacion_id || ''} onChange={(e) => elegirOrg(e.target.value)}>
            <option value="">Elige una organización</option>
            {organizaciones.map((o) => <option key={o.id} value={o.id}>{o.nombre}{o.es_propia ? ' (marca propia)' : ' (aliado)'}</option>)}
          </select>
        </Campo>
        <Campo label="Nombre que aparece en la landing y el certificado"><input className={entrada} value={c.dicta_nombre || ''} onChange={(e) => cambiar({ dicta_nombre: e.target.value })} placeholder="Ej. AiUDA × Cámara de Comercio" /></Campo>
        <div>
          <p className="text-xs font-medium text-text-muted mb-2">Facilitadores del curso (el primero es el speaker principal) <Ayuda termino="facilitador_perfil" /></p>
          <div className="grid gap-2 sm:grid-cols-2">
            {facilitadores.filter((f) => f.activo !== false || c.facilitador_ids.includes(f.id)).map((f) => {
              const on = c.facilitador_ids.includes(f.id)
              const orden = c.facilitador_ids.indexOf(f.id)
              return (
                <button type="button" key={f.id} onClick={() => cambiar({ facilitador_ids: on ? c.facilitador_ids.filter((x) => x !== f.id) : [...c.facilitador_ids, f.id] })}
                  className={`flex items-center gap-3 rounded-lg border p-2.5 text-left ${on ? 'border-accent ring-2 ring-accent/20 bg-accent/5' : 'border-border'}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {f.foto_url ? <img src={f.foto_url} alt="" className="w-11 h-11 rounded-lg object-cover" style={{ objectPosition: '50% 20%' }} /> : <span className="w-11 h-11 rounded-lg bg-accent text-white flex items-center justify-center font-semibold">{f.nombre[0]}</span>}
                  <span className="min-w-0 flex-1"><b className="block text-sm truncate">{f.nombre}</b><span className="block text-xs text-text-muted truncate">{f.titulo || 'Sin cargo'}</span></span>
                  {on && <span className="text-xs bg-accent text-white rounded-full px-2 py-0.5">{orden === 0 ? 'Speaker' : `#${orden + 1}`}</span>}
                </button>
              )
            })}
            {!facilitadores.length && <p className="text-sm text-text-muted sm:col-span-2">Todavía no hay facilitadores. Créalos en Academy → Facilitadores y vuelve aquí a elegirlos.</p>}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border p-5">
        <p className="font-semibold mb-1">Auspiciantes</p>
        <p className="text-xs text-text-muted mb-3">Salen en la landing y en el certificado.</p>
        <div className="grid gap-2">
          {aus.map((a, i) => (
            <div key={i} className="flex gap-2 items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {a.logo_url && <img src={a.logo_url} alt="" className="w-10 h-10 rounded-md object-cover" />}
              <input className={entrada} placeholder="Nombre" value={a.nombre} onChange={(e) => cambiar({ auspiciantes: aus.map((x, j) => (j === i ? { ...x, nombre: e.target.value } : x)) })} />
              <input className={entrada} placeholder="Logo: ruta o enlace" value={a.logo_url || ''} onChange={(e) => cambiar({ auspiciantes: aus.map((x, j) => (j === i ? { ...x, logo_url: e.target.value } : x)) })} />
              <button type="button" onClick={() => setLogoPara(i)} className="px-2.5 py-2 border border-border rounded-lg text-xs whitespace-nowrap">Biblioteca</button>
              <button type="button" onClick={() => cambiar({ auspiciantes: aus.filter((_, j) => j !== i) })} className="p-2 text-red-500" aria-label="Quitar"><Trash2 size={16} /></button>
            </div>
          ))}
          <button type="button" onClick={() => cambiar({ auspiciantes: [...aus, { nombre: '', logo_url: '' } as Auspiciante] })} className="text-sm text-accent inline-flex items-center gap-1 w-fit"><Plus size={14} /> Agregar auspiciante</button>
        </div>
      </div>
      {logoPara != null && (
        <SelectorBiblioteca titulo="Elige el logo del auspiciante (sube el archivo al curso)" duenos={[{ tipo: 'curso', id: c.id, etiqueta: 'Este curso' }]} soloTipos={['imagen']} onCerrar={() => setLogoPara(null)} onElegir={(m) => { cambiar({ auspiciantes: aus.map((x, j) => (j === logoPara ? { ...x, logo_url: m.url } : x)) }); setLogoPara(null) }} />
      )}
    </div>
  )
}

function TabPrecios({ precios, setPrecios, fechas, setFechas, auto, cursoLugar, cursoId, costoPct }: { cursoId: string; costoPct: number; precios: Precio[]; setPrecios: (p: Precio[]) => void; fechas: Fecha[]; setFechas: (f: Fecha[]) => void; auto: boolean; cursoLugar: string | null }) {
  const nuevoPrecio = (): Precio => ({ id: '', curso_id: '', nombre: ['Preventa', 'Lanzamiento', 'Precio normal'][precios.length] || 'Etapa', orden: precios.length, precio: 0, precio_lista: null, iva_pct: 0, desde: null, hasta: null, cupo_etapa: null, link_pago: null, activo: true })
  const set = (i: number, p: Partial<Precio>) => setPrecios(precios.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const [verif, setVerif] = useState<{ nombre: string; publicado: number; link: number | null; tiene_link: boolean }[] | null>(null)
  const verificar = () => acaFetch<{ filas: { nombre: string; publicado: number; link: number | null; tiene_link: boolean }[] }>(`/api/academy/cursos/${cursoId}/links`).then((r) => setVerif(r.filas)).catch((e) => toast.error(e.message))
  return (
    <div className="grid gap-5 max-w-4xl">
      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold mb-1 flex items-center gap-1.5">Etapas de precio <Ayuda termino="etapa_precio" /></h2>
        <div className="mb-3 flex flex-wrap items-center gap-3">{precios.some((x) => Number(x.precio) > 0) && <button type="button" onClick={verificar} className="rounded-lg border border-border px-3 py-1.5 text-sm">Verificar que los links de pago cobren lo publicado</button>}{verif && verif.map((v) => <span key={v.nombre} className={`rounded-full px-2.5 py-1 text-xs font-medium ${!v.tiene_link ? 'bg-gray-100 text-gray-600' : v.link === v.publicado ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{v.nombre}: {!v.tiene_link ? 'sin link' : v.link == null ? 'no se pudo leer' : v.link === v.publicado ? `✓ cobra $${v.link}` : `el link cobra $${v.link} y se publica $${v.publicado}`}</span>)}</div>
        <p className="text-xs text-text-muted mb-4">Se cobra la primera etapa que esté dentro de su fecha. {auto ? 'El cobro automático de PayPhone está activo: el link de pago es opcional (respaldo).' : 'El cobro automático no está configurado: cada etapa necesita su link de pago de PayPhone y el pago se marca a mano.'} <Ayuda termino="payphone_auto" /></p>
        <div className="grid gap-4">
          {precios.map((p, i) => (
            <div key={p.id || i} className="rounded-lg border border-border p-4 grid gap-3 sm:grid-cols-4">
              <Campo label="Nombre"><input className={entrada} value={p.nombre} onChange={(e) => set(i, { nombre: e.target.value })} /></Campo>
              <Campo label="Precio (USD)"><input type="number" step="0.01" className={entrada} value={p.precio} onChange={(e) => set(i, { precio: Number(e.target.value) })} /></Campo>
              <Campo label="Precio normal (tachado)"><input type="number" step="0.01" className={entrada} value={p.precio_lista ?? ''} onChange={(e) => set(i, { precio_lista: e.target.value ? Number(e.target.value) : null })} /></Campo>
              <Campo label="IVA % aparte (0 = ya incluido)"><input type="number" className={entrada} value={p.iva_pct} onChange={(e) => set(i, { iva_pct: Number(e.target.value) })} /></Campo>
              <Campo label="Desde"><input type="datetime-local" className={entrada} value={aLocal(p.desde)} onChange={(e) => set(i, { desde: deLocal(e.target.value) })} /></Campo>
              <Campo label="Hasta"><input type="datetime-local" className={entrada} value={aLocal(p.hasta)} onChange={(e) => set(i, { hasta: deLocal(e.target.value) })} /></Campo>
              <Campo label="Tope de cupos de la etapa"><input type="number" className={entrada} value={p.cupo_etapa ?? ''} onChange={(e) => set(i, { cupo_etapa: e.target.value ? Number(e.target.value) : null })} placeholder="Opcional" /></Campo>
              <div className="flex items-end gap-3"><label className="text-sm flex items-center gap-2"><input type="checkbox" checked={p.activo} onChange={(e) => set(i, { activo: e.target.checked })} />Activa</label><button type="button" onClick={() => setPrecios(precios.filter((_, j) => j !== i))} className="ml-auto p-2 text-red-500"><Trash2 size={16} /></button></div>
              {Number(p.precio) === 0 ? <div className="sm:col-span-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">Etapa gratuita: no cobra, no lleva IVA ni link de pago. La persona confirma su lugar al terminar el diagnóstico y recibe el acceso por WhatsApp.</div> : <>
              <div className="sm:col-span-4 text-xs text-text-muted">Precio publicado con tarjeta: <b className="text-text">{dinero(totalTarjeta(Number(p.precio) || 0, costoPct))}</b> · se calcula solo (entrada + {costoPct} %) y es lo que cobra PayPhone. Quien paga en efectivo o por transferencia paga {dinero(Number(p.precio) || 0)}: se presenta como descuento.</div>
              <div className="sm:col-span-4"><Campo label={`Link de pago de PayPhone de esta etapa${auto ? ' (opcional)' : ''}`}><input className={entrada} value={p.link_pago || ''} onChange={(e) => set(i, { link_pago: e.target.value })} placeholder="https://ppls.me/…" /></Campo></div>
              </>}
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setPrecios([...precios, nuevoPrecio()])} className="mt-4 text-sm text-accent inline-flex items-center gap-1"><Plus size={14} /> Agregar etapa</button>
      </div>

      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold mb-4">Fechas del curso</h2>
        <div className="grid gap-3">
          {fechas.map((f, i) => (
            <div key={f.id || i} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] items-end">
              <Campo label="Inicio"><input type="datetime-local" className={entrada} value={aLocal(f.inicio)} onChange={(e) => setFechas(fechas.map((x, j) => (j === i ? { ...x, inicio: deLocal(e.target.value) || '' } : x)))} /></Campo>
              <Campo label="Fin"><input type="datetime-local" className={entrada} value={aLocal(f.fin)} onChange={(e) => setFechas(fechas.map((x, j) => (j === i ? { ...x, fin: deLocal(e.target.value) } : x)))} /></Campo>
              <Campo label="Lugar (si cambia)"><input className={entrada} value={f.lugar || ''} placeholder={cursoLugar || ''} onChange={(e) => setFechas(fechas.map((x, j) => (j === i ? { ...x, lugar: e.target.value } : x)))} /></Campo>
              <button type="button" onClick={() => setFechas(fechas.filter((_, j) => j !== i))} className="p-2 text-red-500"><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setFechas([...fechas, { id: '', curso_id: '', inicio: '', fin: null, lugar: null, cupo: null }])} className="mt-4 text-sm text-accent inline-flex items-center gap-1"><Plus size={14} /> Agregar fecha</button>
      </div>
    </div>
  )
}

function TabMalla({ c, id, cambiar, cambiarLanding }: { c: Curso; id: string; cambiar: (p: Partial<Curso>) => void; cambiarLanding: (p: Partial<LandingCurso>) => void }) {
  const [enfoque, setEnfoque] = useState('')
  const [propuesta, setPropuesta] = useState<ContenidoIA | null>(null)
  const total = c.malla.reduce((t, m) => t + Number(m.horas || 0), 0)
  const setMod = (i: number, p: Partial<Modulo>) => cambiar({ malla: c.malla.map((m, j) => (j === i ? { ...m, ...p } : m)) })
  return (
    <div className="grid gap-5 max-w-4xl">
      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold flex items-center gap-2"><Sparkles size={16} className="text-accent" /> Asistente de diseño del curso</h2>
        <p className="text-xs text-text-muted mt-1 mb-4">Usa la duración, sesiones, nivel y perfil que pusiste en «Datos». La IA propone y tú decides: nada se publica solo, y las horas las ajusta el sistema para que sumen exactamente {c.duracion_horas ?? '—'}.</p>
        <Campo label="Enfoque o indicaciones (opcional)"><textarea rows={2} className={entrada} value={enfoque} onChange={(e) => setEnfoque(e.target.value)} placeholder="Ej. mucha práctica, casos de pymes ecuatorianas, un entregable al final" /></Campo>
        <div className="flex gap-2 mt-3 flex-wrap">
          <GenerarIA<{ malla: Modulo[] }> cursoId={id} accion="malla" etiqueta={c.malla.length ? 'Proponer otra malla' : 'Proponer la malla'} deshabilitado={!c.duracion_horas}
            aviso={c.malla.length ? 'La nueva propuesta reemplaza la malla que tienes ahora (aún sin guardar).' : undefined}
            cuerpo={{ tema: c.tema || c.titulo, duracion_horas: c.duracion_horas, sesiones: c.sesiones, enfoque, nivel: c.nivel, perfil: c.perfil_asistente, objetivo: c.objetivo, asistentes: c.cupo }}
            onResultado={(r) => { cambiar({ malla: r.malla }); toast.success('Malla propuesta. Revísala y ajústala.') }} />
          <GenerarIA<ContenidoIA> cursoId={id} accion="contenido" etiqueta="Generar contenido, landing y anuncios" deshabilitado={!c.malla.length}
            clase="px-4 py-2 border border-accent text-accent rounded-lg text-sm font-medium disabled:opacity-40 inline-flex items-center gap-2"
            cuerpo={{ malla: c.malla, enfoque, duracion_horas: c.duracion_horas, sesiones: c.sesiones }}
            onResultado={(r) => setPropuesta(r)} />
        </div>
        {!c.duracion_horas && <p className="text-xs text-amber-700 mt-2">Define primero la duración en horas en la pestaña Datos.</p>}
      </div>

      {c.malla.length > 0 && (
        <div className="bg-white rounded-xl border border-border p-5">
          <h2 className="font-semibold mb-1">Materiales del curso</h2>
          <p className="text-xs text-text-muted mb-3">Con la malla lista, genera lo que necesitas para dictar. Cada uno te muestra el costo antes y se puede editar.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(['presentacion', 'manual_instructor', 'manual_alumno', 'tarjetas'] as const).map((t) => (
              <Link key={t} href={`/academy/cursos/${id}/materiales/${t}`} className="rounded-lg border border-border px-4 py-3 text-sm hover:border-accent/50">{NOMBRE_MATERIAL[t]} →</Link>
            ))}
          </div>
        </div>
      )}

      {c.malla.length > 0 && (
        <div className="bg-white rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-4"><h2 className="font-semibold">Malla</h2><span className={`text-sm ${c.duracion_horas && total !== c.duracion_horas ? 'text-amber-700' : 'text-text-muted'}`}>{total} h{c.duracion_horas ? ` de ${c.duracion_horas} h` : ''}</span></div>
          <div className="grid gap-4">
            {c.malla.map((m, i) => (
              <div key={i} className="rounded-lg border border-border p-4 grid gap-3">
                <div className="flex gap-2"><span className="w-7 h-7 rounded-full bg-accent text-white text-sm flex items-center justify-center shrink-0 mt-1">{i + 1}</span>
                  <input className={entrada} value={m.titulo} onChange={(e) => setMod(i, { titulo: e.target.value })} />
                  <input type="number" step="0.5" className={`${entrada} w-24`} value={m.horas} onChange={(e) => setMod(i, { horas: Number(e.target.value) })} title="Horas" />
                  <button onClick={() => cambiar({ malla: c.malla.filter((_, j) => j !== i) })} className="p-2 text-red-500"><Trash2 size={16} /></button></div>
                <div className="grid sm:grid-cols-2 gap-3 pl-9">
                  <Campo label="Objetivos (uno por línea)"><textarea rows={3} className={entrada} value={m.objetivos.join('\n')} onChange={(e) => setMod(i, { objetivos: lineas(e.target.value) })} /></Campo>
                  <Campo label="Temas (uno por línea)"><textarea rows={3} className={entrada} value={m.temas.join('\n')} onChange={(e) => setMod(i, { temas: lineas(e.target.value) })} /></Campo>
                  <div className="sm:col-span-2"><Campo label="Práctica"><input className={entrada} value={m.practica} onChange={(e) => setMod(i, { practica: e.target.value })} /></Campo></div>
                </div>
              </div>
            ))}
          </div>
          <button onClick={() => cambiar({ malla: [...c.malla, { titulo: 'Nuevo módulo', horas: 1, objetivos: [], temas: [], practica: '' }] })} className="mt-4 text-sm text-accent inline-flex items-center gap-1"><Plus size={14} /> Agregar módulo</button>
        </div>
      )}

      {propuesta && (
        <div className="bg-white rounded-xl border-2 border-accent/40 p-5">
          <h2 className="font-semibold mb-1">Propuesta de contenido, landing y anuncios</h2>
          <p className="text-xs text-text-muted mb-4">Revisa antes de aceptar. Al aceptar se copia al curso (landing, guion de sesiones, textos de anuncios y mensaje de WhatsApp); luego puedes editarlo en cada pestaña.</p>
          <div className="grid gap-3 text-sm">
            <div><b>Titular:</b> {propuesta.landing.hero_titulo}</div>
            <div><b>Subtítulo:</b> {propuesta.landing.hero_subtitulo}</div>
            <div><b>Promesa:</b> {propuesta.landing.promesa}</div>
            <div><b>Lo que lograrán:</b><ul className="list-disc pl-5">{(propuesta.landing.aprenderas || []).map((a, i) => <li key={i}>{a}</li>)}</ul></div>
            <div><b>Titulares de anuncio:</b> {propuesta.anuncio.titulares.join(' · ')}</div>
            <div><b>Guion:</b> {propuesta.contenido.guion_sesiones?.length || 0} sesión(es), {propuesta.contenido.ejercicios?.length || 0} ejercicios</div>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={() => { cambiar({ contenido: { ...c.contenido, ...propuesta.contenido }, anuncio: propuesta.anuncio as unknown as Record<string, unknown>, wa_mensaje: propuesta.wa_mensaje }); cambiarLanding(propuesta.landing); setPropuesta(null); toast.success('Aceptado. Guarda los cambios.') }} className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium">Aceptar propuesta</button>
            <button onClick={() => setPropuesta(null)} className="px-4 py-2 text-sm text-text-muted">Descartar</button>
          </div>
        </div>
      )}

      {Array.isArray((c.contenido as { guion_sesiones?: unknown[] })?.guion_sesiones) && (c.contenido as { guion_sesiones: { sesion: number; titulo: string; actividades: string[] }[] }).guion_sesiones.length > 0 && (
        <div className="bg-white rounded-xl border border-border p-5">
          <h2 className="font-semibold mb-3">Guion de sesiones</h2>
          {(c.contenido as { guion_sesiones: { sesion: number; titulo: string; actividades: string[] }[] }).guion_sesiones.map((s, i) => <div key={i} className="mb-3 text-sm"><b>Sesión {s.sesion}: {s.titulo}</b><ul className="list-disc pl-5 text-text-muted">{s.actividades.map((a, j) => <li key={j}>{a}</li>)}</ul></div>)}
        </div>
      )}
    </div>
  )
}

/** Una sección de la landing con su propia foto: miniatura, elegir y quitar. */
function SeccionFoto({ titulo, ayuda, valor, auto, esVideo, onElegir, onQuitar }: { titulo: string; ayuda: string; valor?: string; auto: string; esVideo?: boolean; onElegir: () => void; onQuitar: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border p-3">
      <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-surface-alt flex items-center justify-center text-[11px] text-text-muted text-center px-1">
        {valor ? (esVideo && !/\.(png|jpe?g|webp|gif)$/i.test(valor) ? <span>Video</span> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={valor} alt="" className="h-full w-full object-cover" />) : 'Automática'}
      </div>
      <div className="min-w-0 flex-1"><p className="text-sm font-medium">{titulo}</p><p className="text-xs text-text-muted">{valor ? ayuda : auto}</p></div>
      <div className="flex shrink-0 gap-2"><button type="button" onClick={onElegir} className="rounded-lg border border-border px-3 py-1.5 text-sm">{valor ? 'Cambiar' : 'Elegir'}</button>{valor && <button type="button" onClick={onQuitar} className="px-2 text-xs text-red-600">Quitar</button>}</div>
    </div>
  )
}

function TabLanding({ c, cambiar, cambiarLanding, sucio, facilitadores }: { c: Curso; cambiar: (p: Partial<Curso>) => void; cambiarLanding: (p: Partial<LandingCurso>) => void; sucio: boolean; facilitadores: FacMin[] }) {
  const l = c.landing
  const [selector, setSelector] = useState<null | 'hero' | 'galeria' | 'referencia' | 'speaker' | 'cierre'>(null)
  const duenos: Dueno[] = [{ tipo: 'curso', id: c.id, etiqueta: 'Este curso' }, ...facilitadores.filter((f) => c.facilitador_ids.includes(f.id)).map((f) => ({ tipo: 'facilitador' as const, id: f.id, etiqueta: `Fotos de ${f.nombre}` }))]
  const [referencia, setReferencia] = useState<Medio | null>(null)
  const [sugerencia, setSugerencia] = useState<EstiloSugerido | null>(null)
  // El estilo y los colores se ven al instante en la vista previa, sin guardar; los textos se ven al guardar.
  const urlVP = `/a/${c.slug}?vp=${c.token_vista_previa}&estilo=${c.estilo}${l.color_acento ? `&acento=${encodeURIComponent(l.color_acento)}` : ''}`
  const galeria = l.galeria || []
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr] items-start">
      <div className="grid gap-5">
        <div className="bg-white rounded-xl border border-border p-5">
          <h2 className="font-semibold mb-1">Estilo de la landing</h2>
          <p className="text-xs text-text-muted mb-3">Al elegir un estilo la vista previa cambia al instante (sin guardar). Recuerda guardar para dejarlo.</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {ESTILOS_LANDING.map((e) => <button key={e.id} type="button" onClick={() => cambiar({ estilo: e.id })} className={`text-left rounded-lg border p-3 ${c.estilo === e.id ? 'border-accent ring-2 ring-accent/20' : 'border-border'}`}><b className="text-sm">{e.nombre}</b><p className="text-xs text-text-muted mt-1">{e.descripcion}</p></button>)}
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <Campo label="Color de acento"><input type="color" className="h-10 w-full rounded-lg border border-border" value={l.color_acento || '#e8501c'} onChange={(e) => cambiarLanding({ color_acento: e.target.value })} /></Campo>
            <Campo label="Color principal"><input type="color" className="h-10 w-full rounded-lg border border-border" value={l.color_primario || '#0f172a'} onChange={(e) => cambiarLanding({ color_primario: e.target.value })} /></Campo>
          </div>
          <div className="mt-4 rounded-lg bg-surface-alt p-3 grid gap-2">
            <p className="text-sm font-medium">Copiar el estilo de una pieza (flyer o anuncio) <Ayuda termino="biblioteca" /></p>
            <p className="text-xs text-text-muted">Elige una imagen de la biblioteca y la IA mira su estilo y sus colores para sugerirte el diseño. Cuesta centavos y te lo mostramos antes.</p>
            <div className="flex flex-wrap gap-2 items-center">
              <button type="button" onClick={() => setSelector('referencia')} className="px-3 py-2 border border-border rounded-lg text-sm bg-white">{referencia ? `Referencia: ${referencia.nombre}` : 'Elegir referencia'}</button>
              {referencia && <GenerarIA<{ estilo: EstiloSugerido }> cursoId={c.id} accion="estilo" etiqueta="Analizar esta pieza" cuerpo={{ medio_id: referencia.id }} onResultado={(r) => setSugerencia(r.estilo)} />}
            </div>
            {sugerencia && (
              <div className="rounded-lg border border-accent/40 bg-white p-3 text-sm grid gap-2">
                <p>Sugerencia: estilo <b>{sugerencia.estilo}</b>. {sugerencia.razon}</p>
                <div className="flex gap-2 items-center"><span className="w-6 h-6 rounded" style={{ background: sugerencia.color_acento }} /><span className="w-6 h-6 rounded" style={{ background: sugerencia.color_primario }} /><span className="text-xs text-text-muted">acento y principal</span></div>
                <div className="flex gap-2"><button type="button" onClick={() => { cambiar({ estilo: sugerencia.estilo }); cambiarLanding({ color_acento: sugerencia.color_acento, color_primario: sugerencia.color_primario }); setSugerencia(null) }} className="px-3 py-1.5 bg-accent text-white rounded-lg text-sm">Aplicar</button><button type="button" onClick={() => setSugerencia(null)} className="px-3 py-1.5 text-sm text-text-muted">Descartar</button></div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-border p-5 grid gap-4">
          <div>
            <h2 className="font-semibold">Fotos de cada sección <Ayuda termino="biblioteca" /></h2>
            <p className="text-xs text-text-muted mt-1">Cada sección de la landing usa su propia foto, para que no se repita la misma imagen. Si dejas una vacía, el sistema le asigna automáticamente una foto distinta del speaker. Las fotos salen de este curso y de las del speaker.</p>
          </div>
          <SeccionFoto titulo="Portada" ayuda="Lo que se ve junto al titular (imagen o video)." auto="Automática: la primera foto del speaker." valor={l.hero_video || l.hero_imagen} esVideo onElegir={() => setSelector('hero')} onQuitar={() => cambiarLanding({ hero_imagen: '', hero_video: '' })} />
          <SeccionFoto titulo="Sección «Tu speaker»" ayuda="La foto de la sección que presenta al speaker." auto="Automática: otra foto del speaker, distinta a la portada." valor={l.speaker_foto} onElegir={() => setSelector('speaker')} onQuitar={() => cambiarLanding({ speaker_foto: '' })} />
          <SeccionFoto titulo="Cierre" ayuda="Fondo de la última sección, junto al botón final." auto="Automática: una tercera foto del speaker, si la hay." valor={l.cierre_imagen} esVideo onElegir={() => setSelector('cierre')} onQuitar={() => cambiarLanding({ cierre_imagen: '' })} />
          <div>
            <p className="text-sm font-medium mb-1">Galería</p>
            <p className="text-xs text-text-muted mb-2">Ediciones anteriores, el lugar, los asistentes…</p>
            <div className="flex flex-wrap gap-2">
              {galeria.map((u, i) => (
                <div key={i} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="w-20 h-20 rounded-lg object-cover" />
                  <button type="button" onClick={() => cambiarLanding({ galeria: galeria.filter((_, j) => j !== i) })} className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-xs leading-none" aria-label="Quitar">×</button>
                </div>
              ))}
              <button type="button" onClick={() => setSelector('galeria')} className="w-20 h-20 rounded-lg border border-dashed border-border text-text-muted text-xs">+ Agregar</button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-border p-5 grid gap-3">
          <h2 className="font-semibold">Textos</h2>
          <Campo label="Titular"><input className={entrada} value={l.hero_titulo || ''} onChange={(e) => cambiarLanding({ hero_titulo: e.target.value })} /></Campo>
          <Campo label="Titulares alternativos para probar (uno por línea, máximo 3; vacío = no se prueba)" ayuda="prueba_titulares"><textarea rows={3} className={entrada} value={(l.hero_titulos || []).join('\n')} onChange={(e) => cambiarLanding({ hero_titulos: lineas(e.target.value).slice(0, 3) })} placeholder={'Aprende a pedirle a la IA lo que tu negocio necesita\nMejores instrucciones, mejores resultados'} /></Campo>
          {(l.hero_titulos || []).length > 0 && <TitularesResultado cursoId={c.id} titulares={[l.hero_titulo || '', ...(l.hero_titulos || [])]} />}
          <Campo label="Subtítulo"><textarea rows={2} className={entrada} value={l.hero_subtitulo || ''} onChange={(e) => cambiarLanding({ hero_subtitulo: e.target.value })} /></Campo>
          <Campo label="Promesa (una frase concreta)"><input className={entrada} value={l.promesa || ''} onChange={(e) => cambiarLanding({ promesa: e.target.value })} /></Campo>
          <Campo label="Lo que vas a lograr (uno por línea)"><textarea rows={5} className={entrada} value={(l.aprenderas || []).join('\n')} onChange={(e) => cambiarLanding({ aprenderas: lineas(e.target.value) })} /></Campo>
          <Campo label="¿Es para ti? (uno por línea)"><textarea rows={4} className={entrada} value={(l.para_quien || []).join('\n')} onChange={(e) => cambiarLanding({ para_quien: lineas(e.target.value) })} /></Campo>
          <Campo label="Incluye (uno por línea)"><textarea rows={3} className={entrada} value={(l.incluye || []).join('\n')} onChange={(e) => cambiarLanding({ incluye: lineas(e.target.value) })} /></Campo>
          <Campo label="Preguntas frecuentes (formato: Pregunta | Respuesta, una por línea)"><textarea rows={5} className={entrada} value={(l.faq || []).map((f) => `${f.q} | ${f.a}`).join('\n')} onChange={(e) => cambiarLanding({ faq: lineas(e.target.value).map((x) => { const [q, ...a] = x.split('|'); return { q: q.trim(), a: a.join('|').trim() } }).filter((f) => f.q && f.a) })} /></Campo>
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted pt-2">Speaker (si quieres cambiar lo de su perfil solo en este curso)</p>
          <Campo label="Cargo o presentación corta"><input className={entrada} value={l.speaker_titulo || ''} onChange={(e) => cambiarLanding({ speaker_titulo: e.target.value })} placeholder="Vacío = el de su perfil" /></Campo>
          <Campo label="Credenciales (una por línea)"><textarea rows={4} className={entrada} value={(l.speaker_credenciales || []).join('\n')} onChange={(e) => cambiarLanding({ speaker_credenciales: lineas(e.target.value) })} placeholder="Vacío = las de su perfil" /></Campo>
          <Campo label="Cifras destacadas (formato: 4 | años de experiencia en IA, una por línea)"><textarea rows={2} className={entrada} value={(l.speaker_stats || []).map((s) => `${s.valor} | ${s.etiqueta}`).join('\n')} onChange={(e) => cambiarLanding({ speaker_stats: lineas(e.target.value).map((x) => { const [v, ...r] = x.split('|'); return { valor: v.trim(), etiqueta: r.join('|').trim() } }).filter((s) => s.valor && s.etiqueta) })} /></Campo>
          <Campo label="Notas adhesivas (una por línea; las dos primeras salen junto a la foto en el estilo Kraft)"><textarea rows={3} className={entrada} value={(l.notas || []).join('\n')} onChange={(e) => cambiarLanding({ notas: lineas(e.target.value) })} placeholder={'Pregunta. Explora. Crea.\nPersonas + buenas preguntas'} /></Campo>
          <Campo label="Texto del botón final"><input className={entrada} value={l.cta_texto || ''} onChange={(e) => cambiarLanding({ cta_texto: e.target.value })} /></Campo>
          <Campo label="Video de presentación (enlace para incrustar, opcional)"><input className={entrada} value={l.video_url || ''} onChange={(e) => cambiarLanding({ video_url: e.target.value })} placeholder="https://www.youtube.com/embed/…" /></Campo>
          <Campo label="Mensaje con el que se abre el WhatsApp"><input className={entrada} value={c.wa_mensaje || ''} onChange={(e) => cambiar({ wa_mensaje: e.target.value })} placeholder={`Hola, quiero inscribirme en ${c.titulo}`} /></Campo>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border p-3 lg:sticky lg:top-4">
        <div className="flex items-center justify-between px-2 pb-3"><h2 className="font-semibold text-sm">Vista previa <Ayuda termino="vista_previa" /></h2>
          <a href={urlVP} target="_blank" rel="noopener" className="text-sm text-accent inline-flex items-center gap-1">Abrir <ExternalLink size={13} /></a></div>
        {sucio && <p className="text-xs text-amber-700 px-2 pb-2">El estilo y los colores se ven al instante. Los textos, imágenes y galería se ven después de guardar.</p>}
        <iframe key={`${c.updated_at}-${c.estilo}-${l.color_acento || ''}`} src={urlVP} className="w-full h-[680px] rounded-lg border border-border bg-white" title="Vista previa de la landing" />
      </div>

      {selector && (
        <SelectorBiblioteca titulo={{ galeria: 'Agrega fotos a la galería', referencia: 'Elige la pieza de referencia', speaker: 'Elige la foto de la sección del speaker', cierre: 'Elige la imagen del cierre', hero: 'Elige la imagen o el video de la portada' }[selector]} duenos={duenos}
          soloTipos={['hero', 'cierre', 'galeria'].includes(selector) ? ['imagen', 'video'] : ['imagen']} onCerrar={() => setSelector(null)}
          onElegir={(m) => {
            if (selector === 'galeria') cambiarLanding({ galeria: [...galeria, m.url] })
            else if (selector === 'referencia') setReferencia(m)
            else if (selector === 'speaker') cambiarLanding({ speaker_foto: m.url })
            else if (selector === 'cierre') cambiarLanding({ cierre_imagen: m.url })
            else if (m.tipo === 'video') cambiarLanding({ hero_video: m.url, hero_imagen: '' })
            else cambiarLanding({ hero_imagen: m.url, hero_video: '' })
            if (selector !== 'galeria') setSelector(null)
          }} />
      )}
    </div>
  )
}

/** Ventana para elegir un archivo: del curso y de la biblioteca de cada speaker del curso. */
function SelectorBiblioteca({ titulo, duenos, soloTipos, onElegir, onCerrar }: { titulo: string; duenos: Dueno[]; soloTipos?: Medio['tipo'][]; onElegir: (m: Medio) => void; onCerrar: () => void }) {
  return (
    <div className="fixed inset-0 z-[80] bg-black/60 flex items-start justify-center p-4 overflow-y-auto" onClick={onCerrar}>
      <div className="bg-surface-alt rounded-2xl w-full max-w-4xl p-6 my-8 relative" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onCerrar} className="absolute right-4 top-4 text-text-muted" aria-label="Cerrar"><X size={18} /></button>
        <h3 className="font-semibold mb-1">{titulo}</h3>
        <p className="text-xs text-text-muted mb-4">Sube un archivo nuevo si no está: elige a quién pertenece (al curso o a un speaker). Los del curso y los de sus speakers aparecen juntos.</p>
        <BibliotecaMedios duenos={duenos} admin soloTipos={soloTipos} onElegir={onElegir} />
      </div>
    </div>
  )
}

function TabBiblioteca({ c, admin, facilitadores }: { c: Curso; admin: boolean; facilitadores: FacMin[] }) {
  return (
    <div className="grid gap-4 max-w-6xl">
      <p className="text-sm text-text-muted">Los archivos de este curso: flyers, anuncios, fotos del lugar, videos y piezas de referencia. De aquí (y de las fotos de cada speaker, que se administran en su perfil) eliges la imagen de cada sección de la landing. <Ayuda termino="biblioteca" /></p>
      <BibliotecaMedios duenos={[{ tipo: 'curso', id: c.id, etiqueta: 'Este curso' }]} admin={admin} usos={['hero', 'galeria', 'cierre', 'flyer', 'anuncio', 'referencia_diseno', 'otro']} />
      {facilitadores.some((f) => c.facilitador_ids.includes(f.id)) && <p className="text-xs text-text-muted">Las fotos del speaker se suben en <Link href="/academy/facilitadores" className="text-accent">Academy → Facilitadores</Link>, dentro de su perfil.</p>}
    </div>
  )
}

function TabAnuncios({ c }: { c: Curso }) {
  const [base, setBase] = useState('https://academy.321archlab.com')
  const a = c.anuncio as { titulares?: string[]; textos?: string[]; ctas?: string[] }
  const url = `${base}/${c.slug}`
  const urlUtm = `${url}?utm_source=facebook&utm_medium=paid&utm_campaign=${c.slug}`
  const copiar = (t: string) => { navigator.clipboard.writeText(t); toast.success('Copiado') }
  useEffect(() => { acaFetch<{ estado: { dominio: string } }>('/api/academy/config').then((r) => setBase(r.estado.dominio)).catch(() => undefined) }, [])
  return (
    <div className="grid gap-5 max-w-3xl">
      <div className="bg-white rounded-xl border border-border p-5 grid gap-3">
        <h2 className="font-semibold">Enlace para publicitar</h2>
        <p className="text-xs text-text-muted">El módulo de Publicidad toma este enlace como destino. Si el anuncio es de «mensaje a WhatsApp», el agente de Academy responde y sabe de qué curso se trata.</p>
        {[['Enlace directo', url], ['Enlace con etiquetas para Meta', urlUtm]].map(([t, v]) => (
          <div key={t}><p className="text-xs text-text-muted mb-1">{t}</p><div className="flex gap-2"><code className="flex-1 text-xs bg-surface-alt rounded-lg px-3 py-2 break-all">{v}</code><button onClick={() => copiar(v)} className="p-2 border border-border rounded-lg"><Copy size={14} /></button></div></div>
        ))}
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/marketing/publicidad" className="text-sm text-accent w-fit">Ir a Publicidad →</Link>
          <Link href={`/marketing/vectorial?fuente=curso&id=${c.id}`} className="text-sm text-accent w-fit">Crear anuncio con el precio y las fechas de hoy →</Link>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold mb-3">Textos sugeridos</h2>
        {!(a.titulares?.length || a.textos?.length) ? <p className="text-sm text-text-muted">Aún no hay textos. Genera el contenido en «Malla y contenido».</p> : (
          <div className="grid gap-4 text-sm">
            <div><b>Titulares</b>{a.titulares?.map((t, i) => <div key={i} className="flex justify-between gap-2 mt-1.5"><span>{t}</span><button onClick={() => copiar(t)}><Copy size={13} /></button></div>)}</div>
            <div><b>Textos</b>{a.textos?.map((t, i) => <div key={i} className="flex justify-between gap-2 mt-1.5"><span>{t}</span><button onClick={() => copiar(t)}><Copy size={13} /></button></div>)}</div>
          </div>
        )}
      </div>
    </div>
  )
}

function TabPublicar({ c, info, sucio, recargar, admin }: { c: Curso; info: { verificacion: { ok: boolean; faltan: string[] } }; sucio: boolean; recargar: () => void; admin: boolean }) {
  const [faltan, setFaltan] = useState<string[]>([])
  const [trabajando, setTrabajando] = useState(false)
  const base = typeof window !== 'undefined' ? window.location.origin : ''
  const mover = async (estado: string) => {
    if (estado === 'publicado' && !confirm('Vas a publicar este curso: la landing queda abierta al público y empieza a recibir inscripciones. ¿Continuar?')) return
    setTrabajando(true); setFaltan([])
    try { await acaFetch(`/api/academy/cursos/${c.id}/estado`, { body: { estado } }); toast.success(`Curso: ${NOMBRE_ESTADO_CURSO[estado as keyof typeof NOMBRE_ESTADO_CURSO]}`); recargar() }
    catch (e) { const er = e as Error & { faltan?: string[] }; setFaltan(er.faltan || []); toast.error(er.message) } finally { setTrabajando(false) }
  }
  const lista = faltan.length ? faltan : info.verificacion.faltan
  return (
    <div className="grid gap-5 max-w-3xl">
      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold mb-3">Lista de verificación <Ayuda termino="vista_previa" /></h2>
        {lista.length === 0 ? <p className="text-sm text-emerald-700 inline-flex items-center gap-2"><CheckCircle2 size={16} /> Todo listo para publicar.</p> : (
          <ul className="grid gap-2">{lista.map((f, i) => <li key={i} className="text-sm text-amber-800 inline-flex items-center gap-2"><AlertTriangle size={15} /> {f}</li>)}</ul>
        )}
        {sucio && <p className="text-xs text-amber-700 mt-3">Hay cambios sin guardar: guárdalos antes de publicar.</p>}
      </div>
      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold mb-3">Supervisión</h2>
        <p className="text-sm text-text-muted mb-3">Revisa la landing completa en este enlace privado antes de lanzar (no guarda inscripciones):</p>
        <div className="flex gap-2"><code className="flex-1 text-xs bg-surface-alt rounded-lg px-3 py-2 break-all">{`${base}/a/${c.slug}?vp=${c.token_vista_previa}`}</code>
          <a href={`/a/${c.slug}?vp=${c.token_vista_previa}`} target="_blank" rel="noopener" className="px-3 py-2 border border-border rounded-lg text-sm inline-flex items-center gap-1">Abrir <ExternalLink size={13} /></a></div>
        {c.estado === 'publicado' && <p className="text-sm mt-3">Enlace público: <a className="text-accent" href={`https://academy.321archlab.com/${c.slug}`} target="_blank" rel="noopener">academy.321archlab.com/{c.slug}</a></p>}
      </div>
      {admin && (
        <div className="bg-white rounded-xl border border-border p-5">
          <h2 className="font-semibold mb-3">Estado del curso: {NOMBRE_ESTADO_CURSO[c.estado]}</h2>
          <div className="flex flex-wrap gap-2">
            {c.estado !== 'publicado' && <button disabled={trabajando || sucio} onClick={() => mover('publicado')} className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium disabled:opacity-40">Publicar curso</button>}
            {c.estado === 'borrador' && <button disabled={trabajando} onClick={() => mover('revision')} className="px-4 py-2 border border-border rounded-lg text-sm">Marcar «en revisión»</button>}
            {c.estado === 'publicado' && <button disabled={trabajando} onClick={() => mover('cerrado')} className="px-4 py-2 border border-border rounded-lg text-sm">Cerrar inscripciones</button>}
            {c.estado === 'publicado' && <button disabled={trabajando} onClick={() => mover('borrador')} className="px-4 py-2 border border-border rounded-lg text-sm">Volver a borrador</button>}
            {c.estado !== 'archivado' && <button disabled={trabajando} onClick={() => mover('archivado')} className="px-4 py-2 text-sm text-text-muted">Archivar</button>}
          </div>
        </div>
      )}
    </div>
  )
}
