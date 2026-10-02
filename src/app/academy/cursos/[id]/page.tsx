'use client'

// Editor de un curso: datos, precios por etapa, malla y contenido con ayuda de IA, diseño de landing y publicación.
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Loader2, Plus, Trash2, Sparkles, Save, ExternalLink, CheckCircle2, AlertTriangle, Copy } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { acaFetch, aLocal, deLocal } from '@/lib/academy/cliente'
import { ESTILOS_LANDING, NOMBRE_ESTADO_CURSO, type Auspiciante, type Curso, type Fecha, type LandingCurso, type Modulo, type Precio } from '@/lib/academy/tipos'
import TabEconomia from '@/components/academy/TabEconomia'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'

interface Respuesta { curso: Curso; precios: Precio[]; fechas: Fecha[]; vendidos: number; porEtapa: Record<string, number>; verificacion: { ok: boolean; faltan: string[] }; payphone_auto: boolean }
interface Usuario { id: string; nombre: string; academy_rol?: string }
interface ContenidoIA { contenido: { guion_sesiones?: { sesion: number; titulo: string; actividades: string[] }[]; ejercicios?: string[]; materiales?: string[] }; landing: LandingCurso; anuncio: { titulares: string[]; textos: string[]; ctas: string[] }; wa_mensaje: string }

const TABS = ['Datos', 'Precios y fechas', 'Economía', 'Malla y contenido', 'Landing', 'Anuncios', 'Publicar'] as const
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
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [sucio, setSucio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    try {
      const r = await acaFetch<Respuesta>(`/api/academy/cursos/${id}`)
      setC(r.curso); setPrecios(r.precios); setFechas(r.fechas); setInfo({ verificacion: r.verificacion, payphone_auto: r.payphone_auto, vendidos: r.vendidos, porEtapa: r.porEtapa || {} }); setSucio(false)
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }, [id])
  useEffect(() => { cargar(); acaFetch<{ usuarios: Usuario[] }>('/api/academy/usuarios').then((r) => setUsuarios(r.usuarios)).catch(() => undefined) }, [cargar])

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
        {tab === 'Datos' && <TabDatos c={c} cambiar={cambiar} usuarios={usuarios} />}
        {tab === 'Precios y fechas' && <TabPrecios precios={precios} setPrecios={(p) => { setPrecios(p); setSucio(true) }} fechas={fechas} setFechas={(f) => { setFechas(f); setSucio(true) }} auto={info.payphone_auto} cursoLugar={c.lugar} />}
        {tab === 'Economía' && admin && <TabEconomia c={c} precios={precios} porEtapa={info.porEtapa} cambiar={cambiar} />}
        {tab === 'Malla y contenido' && <TabMalla c={c} id={id} cambiar={cambiar} cambiarLanding={cambiarLanding} />}
        {tab === 'Landing' && <TabLanding c={c} cambiar={cambiar} cambiarLanding={cambiarLanding} sucio={sucio} />}
        {tab === 'Anuncios' && <TabAnuncios c={c} />}
      </fieldset>
      {tab === 'Publicar' && <TabPublicar c={c} info={info} sucio={sucio} recargar={cargar} admin={admin} />}
    </div>
  )
}

function TabDatos({ c, cambiar, usuarios }: { c: Curso; cambiar: (p: Partial<Curso>) => void; usuarios: Usuario[] }) {
  const facil = usuarios.filter((u) => u.academy_rol === 'facilitador' || u.academy_rol === 'admin' || c.facilitador_ids.includes(u.id))
  const aus = c.auspiciantes
  return (
    <div className="grid gap-5 max-w-3xl">
      <div className="bg-white rounded-xl border border-border p-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Campo label="Título del curso"><input className={entrada} value={c.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} /></Campo></div>
        <div className="sm:col-span-2"><Campo label="Tema (lo que usa la IA para diseñar la malla)"><input className={entrada} value={c.tema || ''} onChange={(e) => cambiar({ tema: e.target.value })} placeholder="Ej. Cómo comunicarte con la IA: prompting para negocios" /></Campo></div>
        <Campo label="Duración total (horas)"><input type="number" step="0.5" className={entrada} value={c.duracion_horas ?? ''} onChange={(e) => cambiar({ duracion_horas: e.target.value ? Number(e.target.value) : null })} /></Campo>
        <Campo label="Número de sesiones"><input type="number" className={entrada} value={c.sesiones ?? ''} onChange={(e) => cambiar({ sesiones: e.target.value ? Number(e.target.value) : null })} /></Campo>
        <Campo label="Modalidad"><select className={entrada} value={c.modalidad} onChange={(e) => cambiar({ modalidad: e.target.value })}><option value="presencial">Presencial</option><option value="en_vivo">En vivo en línea</option><option value="hibrido">Híbrido</option></select></Campo>
        <Campo label="Lugar"><input className={entrada} value={c.lugar || ''} onChange={(e) => cambiar({ lugar: e.target.value })} placeholder="Dirección o sala" /></Campo>
        <Campo label="Cupo máximo" ayuda="lista_espera"><input type="number" className={entrada} value={c.cupo ?? ''} onChange={(e) => cambiar({ cupo: e.target.value ? Number(e.target.value) : null })} /></Campo>
        <Campo label="Nivel"><select className={entrada} value={c.nivel || ''} onChange={(e) => cambiar({ nivel: e.target.value || null })}><option value="">Sin definir</option><option>Principiante</option><option>Intermedio</option><option>Avanzado</option></select></Campo>
        <div className="sm:col-span-2"><Campo label="Perfil del asistente"><input className={entrada} value={c.perfil_asistente || ''} onChange={(e) => cambiar({ perfil_asistente: e.target.value })} placeholder="Ej. dueños de pymes y emprendedores sin experiencia técnica" /></Campo></div>
        <div className="sm:col-span-2"><Campo label="Objetivo del curso"><textarea rows={2} className={entrada} value={c.objetivo || ''} onChange={(e) => cambiar({ objetivo: e.target.value })} /></Campo></div>
      </div>

      <div className="bg-white rounded-xl border border-border p-5 grid gap-4 sm:grid-cols-2">
        <Campo label="Lo dicta"><select className={entrada} value={c.dicta_marca} onChange={(e) => cambiar({ dicta_marca: e.target.value as Curso['dicta_marca'] })}><option value="aiuda">AiUDA</option><option value="321">321</option><option value="otro">Otro</option></select></Campo>
        <Campo label="Nombre que aparece (opcional)"><input className={entrada} value={c.dicta_nombre || ''} onChange={(e) => cambiar({ dicta_nombre: e.target.value })} placeholder="Ej. AiUDA × Cámara de Comercio" /></Campo>
        <div className="sm:col-span-2">
          <Campo label="Facilitadores (ven este curso y su lista de asistentes) " ayuda="rol_academy">
            <div className="flex flex-wrap gap-2">
              {facil.map((u) => { const on = c.facilitador_ids.includes(u.id); return <button type="button" key={u.id} onClick={() => cambiar({ facilitador_ids: on ? c.facilitador_ids.filter((x) => x !== u.id) : [...c.facilitador_ids, u.id] })} className={`px-3 py-1.5 rounded-full text-sm border ${on ? 'bg-accent text-white border-accent' : 'bg-white border-border'}`}>{u.nombre}</button> })}
              {!facil.length && <span className="text-sm text-text-muted">Crea facilitadores en Academy → Equipo.</span>}
            </div>
          </Campo>
        </div>
        <div className="sm:col-span-2">
          <p className="text-xs font-medium text-text-muted mb-1">Auspiciantes (salen en la landing y en el certificado)</p>
          <div className="grid gap-2">
            {aus.map((a, i) => (
              <div key={i} className="flex gap-2">
                <input className={entrada} placeholder="Nombre" value={a.nombre} onChange={(e) => cambiar({ auspiciantes: aus.map((x, j) => (j === i ? { ...x, nombre: e.target.value } : x)) })} />
                <input className={entrada} placeholder="Logo: /academy/auspiciantes/archivo.png" value={a.logo_url || ''} onChange={(e) => cambiar({ auspiciantes: aus.map((x, j) => (j === i ? { ...x, logo_url: e.target.value } : x)) })} />
                <button type="button" onClick={() => cambiar({ auspiciantes: aus.filter((_, j) => j !== i) })} className="p-2 text-red-500"><Trash2 size={16} /></button>
              </div>
            ))}
            <button type="button" onClick={() => cambiar({ auspiciantes: [...aus, { nombre: '', logo_url: '' } as Auspiciante] })} className="text-sm text-accent inline-flex items-center gap-1 w-fit"><Plus size={14} /> Agregar auspiciante</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function TabPrecios({ precios, setPrecios, fechas, setFechas, auto, cursoLugar }: { precios: Precio[]; setPrecios: (p: Precio[]) => void; fechas: Fecha[]; setFechas: (f: Fecha[]) => void; auto: boolean; cursoLugar: string | null }) {
  const nuevoPrecio = (): Precio => ({ id: '', curso_id: '', nombre: ['Preventa', 'Lanzamiento', 'Precio normal'][precios.length] || 'Etapa', orden: precios.length, precio: 0, precio_lista: null, iva_pct: 0, desde: null, hasta: null, cupo_etapa: null, link_pago: null, activo: true })
  const set = (i: number, p: Partial<Precio>) => setPrecios(precios.map((x, j) => (j === i ? { ...x, ...p } : x)))
  return (
    <div className="grid gap-5 max-w-4xl">
      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold mb-1 flex items-center gap-1.5">Etapas de precio <Ayuda termino="etapa_precio" /></h2>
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
              <div className="sm:col-span-4"><Campo label={`Link de pago de PayPhone de esta etapa${auto ? ' (opcional)' : ''}`}><input className={entrada} value={p.link_pago || ''} onChange={(e) => set(i, { link_pago: e.target.value })} placeholder="https://ppls.me/…" /></Campo></div>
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
  const [cargando, setCargando] = useState<'malla' | 'contenido' | null>(null)
  const [propuesta, setPropuesta] = useState<ContenidoIA | null>(null)
  const total = c.malla.reduce((t, m) => t + Number(m.horas || 0), 0)
  const generar = async (accion: 'malla' | 'contenido') => {
    setCargando(accion)
    try {
      if (accion === 'malla') {
        const r = await acaFetch<{ malla: Modulo[] }>(`/api/academy/cursos/${id}/ia`, { body: { accion, tema: c.tema || c.titulo, duracion_horas: c.duracion_horas, sesiones: c.sesiones, enfoque, nivel: c.nivel, perfil: c.perfil_asistente, objetivo: c.objetivo, asistentes: c.cupo } })
        cambiar({ malla: r.malla }); toast.success('Malla propuesta. Revísala y ajústala.')
      } else {
        setPropuesta(await acaFetch<ContenidoIA>(`/api/academy/cursos/${id}/ia`, { body: { accion, malla: c.malla, enfoque } }))
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo generar') } finally { setCargando(null) }
  }
  const setMod = (i: number, p: Partial<Modulo>) => cambiar({ malla: c.malla.map((m, j) => (j === i ? { ...m, ...p } : m)) })
  return (
    <div className="grid gap-5 max-w-4xl">
      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold flex items-center gap-2"><Sparkles size={16} className="text-accent" /> Asistente de diseño del curso</h2>
        <p className="text-xs text-text-muted mt-1 mb-4">Usa la duración, sesiones, nivel y perfil que pusiste en «Datos». La IA propone y tú decides: nada se publica solo, y las horas las ajusta el sistema para que sumen exactamente {c.duracion_horas ?? '—'}.</p>
        <Campo label="Enfoque o indicaciones (opcional)"><textarea rows={2} className={entrada} value={enfoque} onChange={(e) => setEnfoque(e.target.value)} placeholder="Ej. mucha práctica, casos de pymes ecuatorianas, un entregable al final" /></Campo>
        <div className="flex gap-2 mt-3 flex-wrap">
          <button onClick={() => generar('malla')} disabled={!!cargando || !c.duracion_horas} className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium disabled:opacity-40 inline-flex items-center gap-2">{cargando === 'malla' && <Loader2 size={14} className="animate-spin" />}{c.malla.length ? 'Proponer otra malla' : 'Proponer la malla'}</button>
          <button onClick={() => generar('contenido')} disabled={!!cargando || !c.malla.length} className="px-4 py-2 border border-accent text-accent rounded-lg text-sm font-medium disabled:opacity-40 inline-flex items-center gap-2">{cargando === 'contenido' && <Loader2 size={14} className="animate-spin" />}Generar contenido, landing y anuncios</button>
        </div>
        {!c.duracion_horas && <p className="text-xs text-amber-700 mt-2">Define primero la duración en horas en la pestaña Datos.</p>}
      </div>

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

function TabLanding({ c, cambiar, cambiarLanding, sucio }: { c: Curso; cambiar: (p: Partial<Curso>) => void; cambiarLanding: (p: Partial<LandingCurso>) => void; sucio: boolean }) {
  const l = c.landing
  const urlVP = `/a/${c.slug}?vp=${c.token_vista_previa}`
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr] items-start">
      <div className="grid gap-5">
        <div className="bg-white rounded-xl border border-border p-5">
          <h2 className="font-semibold mb-3">Estilo de la landing</h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {ESTILOS_LANDING.map((e) => <button key={e.id} type="button" onClick={() => cambiar({ estilo: e.id })} className={`text-left rounded-lg border p-3 ${c.estilo === e.id ? 'border-accent ring-2 ring-accent/20' : 'border-border'}`}><b className="text-sm">{e.nombre}</b><p className="text-xs text-text-muted mt-1">{e.descripcion}</p></button>)}
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <Campo label="Color de acento"><input type="color" className="h-10 w-full rounded-lg border border-border" value={l.color_acento || '#6366f1'} onChange={(e) => cambiarLanding({ color_acento: e.target.value })} /></Campo>
            <Campo label="Color principal"><input type="color" className="h-10 w-full rounded-lg border border-border" value={l.color_primario || '#0f172a'} onChange={(e) => cambiarLanding({ color_primario: e.target.value })} /></Campo>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-border p-5 grid gap-3">
          <h2 className="font-semibold">Textos</h2>
          <Campo label="Titular"><input className={entrada} value={l.hero_titulo || ''} onChange={(e) => cambiarLanding({ hero_titulo: e.target.value })} /></Campo>
          <Campo label="Subtítulo"><textarea rows={2} className={entrada} value={l.hero_subtitulo || ''} onChange={(e) => cambiarLanding({ hero_subtitulo: e.target.value })} /></Campo>
          <Campo label="Promesa (una frase concreta)"><input className={entrada} value={l.promesa || ''} onChange={(e) => cambiarLanding({ promesa: e.target.value })} /></Campo>
          <Campo label="Lo que vas a lograr (uno por línea)"><textarea rows={5} className={entrada} value={(l.aprenderas || []).join('\n')} onChange={(e) => cambiarLanding({ aprenderas: lineas(e.target.value) })} /></Campo>
          <Campo label="¿Es para ti? (uno por línea)"><textarea rows={4} className={entrada} value={(l.para_quien || []).join('\n')} onChange={(e) => cambiarLanding({ para_quien: lineas(e.target.value) })} /></Campo>
          <Campo label="Incluye (uno por línea)"><textarea rows={3} className={entrada} value={(l.incluye || []).join('\n')} onChange={(e) => cambiarLanding({ incluye: lineas(e.target.value) })} /></Campo>
          <Campo label="Preguntas frecuentes (formato: Pregunta | Respuesta, una por línea)"><textarea rows={5} className={entrada} value={(l.faq || []).map((f) => `${f.q} | ${f.a}`).join('\n')} onChange={(e) => cambiarLanding({ faq: lineas(e.target.value).map((x) => { const [q, ...a] = x.split('|'); return { q: q.trim(), a: a.join('|').trim() } }).filter((f) => f.q && f.a) })} /></Campo>
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted pt-2">Speaker</p>
          <Campo label="Foto del speaker (ruta; si queda vacía usa la de su perfil)"><input className={entrada} value={l.speaker_foto || ''} onChange={(e) => cambiarLanding({ speaker_foto: e.target.value })} placeholder="/academy/facilitadores/byron-cujano-hero.webp" /></Campo>
          <Campo label="Cargo o presentación corta"><input className={entrada} value={l.speaker_titulo || ''} onChange={(e) => cambiarLanding({ speaker_titulo: e.target.value })} placeholder="Fundador y CEO de AiUDA" /></Campo>
          <Campo label="Credenciales (una por línea)"><textarea rows={4} className={entrada} value={(l.speaker_credenciales || []).join('\n')} onChange={(e) => cambiarLanding({ speaker_credenciales: lineas(e.target.value) })} /></Campo>
          <Campo label="Cifras destacadas (formato: 4 | años de experiencia en IA, una por línea)"><textarea rows={2} className={entrada} value={(l.speaker_stats || []).map((s) => `${s.valor} | ${s.etiqueta}`).join('\n')} onChange={(e) => cambiarLanding({ speaker_stats: lineas(e.target.value).map((x) => { const [v, ...r] = x.split('|'); return { valor: v.trim(), etiqueta: r.join('|').trim() } }).filter((s) => s.valor && s.etiqueta) })} /></Campo>
          <Campo label="Notas adhesivas (una por línea; las dos primeras salen junto a la foto en el estilo Kraft)"><textarea rows={3} className={entrada} value={(l.notas || []).join('\n')} onChange={(e) => cambiarLanding({ notas: lineas(e.target.value) })} placeholder={'Pregunta. Explora. Crea.\nPersonas + buenas preguntas'} /></Campo>
          <Campo label="Texto del botón final"><input className={entrada} value={l.cta_texto || ''} onChange={(e) => cambiarLanding({ cta_texto: e.target.value })} /></Campo>
          <Campo label="Imagen de portada (ruta o URL)"><input className={entrada} value={l.imagen_portada || ''} onChange={(e) => cambiarLanding({ imagen_portada: e.target.value })} placeholder="/academy/marca/portada.jpg" /></Campo>
          <Campo label="Video (enlace para incrustar, opcional)"><input className={entrada} value={l.video_url || ''} onChange={(e) => cambiarLanding({ video_url: e.target.value })} placeholder="https://www.youtube.com/embed/…" /></Campo>
          <Campo label="Mensaje con el que se abre el WhatsApp"><input className={entrada} value={c.wa_mensaje || ''} onChange={(e) => cambiar({ wa_mensaje: e.target.value })} placeholder={`Hola, quiero inscribirme en ${c.titulo}`} /></Campo>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-border p-3 lg:sticky lg:top-4">
        <div className="flex items-center justify-between px-2 pb-3"><h2 className="font-semibold text-sm">Vista previa <Ayuda termino="vista_previa" /></h2>
          <a href={urlVP} target="_blank" rel="noopener" className="text-sm text-accent inline-flex items-center gap-1">Abrir <ExternalLink size={13} /></a></div>
        {sucio && <p className="text-xs text-amber-700 px-2 pb-2">Guarda los cambios para verlos en la vista previa.</p>}
        <iframe key={`${c.updated_at}-${c.estilo}`} src={urlVP} className="w-full h-[640px] rounded-lg border border-border bg-white" title="Vista previa de la landing" />
      </div>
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
        <Link href="/marketing/publicidad" className="text-sm text-accent w-fit">Ir a Publicidad →</Link>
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
