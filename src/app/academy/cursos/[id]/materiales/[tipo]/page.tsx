'use client'

// Editor de un material del curso: presentación (diapositivas), manuales (texto) o tarjetas del speaker.
// Se genera con IA (con el costo a la vista) y se edita a mano. Se descarga en PowerPoint, Word o PDF.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowDown, ArrowUp, Copy, Download, Loader2, Mic, Play, Plus, Save, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import GenerarIA from '@/components/academy/GenerarIA'
import Markdown from '@/components/academy/Markdown'
import { acaFetch, fechaHora } from '@/lib/academy/cliente'
import { NOMBRE_MATERIAL, type Curso, type Diapositiva, type Tarjeta, type TipoMaterial } from '@/lib/academy/tipos'
import type { AccionIA } from '@/lib/academy/ia-tipos'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'

const entrada = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20'
const lineas = (v: string) => v.split('\n').map((x) => x.trim()).filter(Boolean)
const TIPOS_SLIDE: Diapositiva['tipo'][] = ['portada', 'agenda', 'contenido', 'ejercicio', 'pausa', 'cierre']
const FORMATO: Record<TipoMaterial, string> = { presentacion: 'PowerPoint (.pptx)', manual_instructor: 'Word (.docx)', manual_alumno: 'Word (.docx)', tarjetas: 'PDF para imprimir' }

type Contenido = { diapositivas?: Diapositiva[]; markdown?: string; tarjetas?: Tarjeta[] }

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-xs font-medium text-text-muted mb-1">{label}</span>{children}</label>
}

export default function EditorMaterial() {
  const { id, tipo } = useParams<{ id: string; tipo: TipoMaterial }>()
  const { agent } = useAuth()
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'
  const [curso, setCurso] = useState<Curso | null>(null)
  const [c, setC] = useState<Contenido | null>(null)
  const [existe, setExiste] = useState(false)
  const [meta, setMeta] = useState<{ updated_at: string; generado_con_ia: boolean } | null>(null)
  const [sucio, setSucio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const puedeEditar = admin || tipo === 'tarjetas'

  const cargar = useCallback(async () => {
    try {
      const [cu, m] = await Promise.all([acaFetch<{ curso: Curso }>(`/api/academy/cursos/${id}`), acaFetch<{ material: { contenido: Contenido; updated_at: string; generado_con_ia: boolean } | null }>(`/api/academy/cursos/${id}/materiales/${tipo}`)])
      setCurso(cu.curso); setExiste(!!m.material); setC(m.material?.contenido || null); setMeta(m.material ? { updated_at: m.material.updated_at, generado_con_ia: m.material.generado_con_ia } : null); setSucio(false)
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }, [id, tipo])
  useEffect(() => { cargar() }, [cargar])

  const guardar = async () => {
    if (!c) return
    setGuardando(true)
    try { await acaFetch(`/api/academy/cursos/${id}/materiales/${tipo}`, { method: 'PUT', body: { contenido: c } }); setSucio(false); setExiste(true); toast.success('Guardado') }
    catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar') } finally { setGuardando(false) }
  }
  const descargar = async () => {
    if (sucio && !confirm('Tienes cambios sin guardar; la descarga saldrá SIN ellos. ¿Descargar igual?')) return
    const r = await fetch(`/api/academy/cursos/${id}/materiales/${tipo}/exportar`, { headers: await getAuthHeaders() })
    if (!r.ok) { toast.error((await r.json().catch(() => ({}))).error || 'No se pudo descargar'); return }
    const nombre = /filename="([^"]+)"/.exec(r.headers.get('content-disposition') || '')?.[1] || `${tipo}.bin`
    const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = nombre; a.click(); URL.revokeObjectURL(a.href)
  }
  const cambiar = (nuevo: Contenido) => { setC(nuevo); setSucio(true) }

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!curso) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>

  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow={<Link href="/academy/materiales" className="hover:text-accent">← Materiales</Link>} title={NOMBRE_MATERIAL[tipo]}
        subtitle={<>{curso.titulo}{meta ? ` · actualizado ${fechaHora(meta.updated_at)}${meta.generado_con_ia ? ' · generado con IA' : ''}` : ' · todavía sin generar'}</>}
        actions={<>
          {admin && <GenerarIA<{ contenido: Contenido }> cursoId={id} accion={tipo as AccionIA} etiqueta={existe ? 'Volver a generar' : 'Generar con IA'}
            aviso={existe ? 'Esto reemplaza lo que hay ahora, incluidas tus ediciones. Si quieres conservarlo, descárgalo antes.' : undefined}
            onResultado={(r) => { setC(r.contenido); setExiste(true); setSucio(false); cargar() }} />}
          {existe && <button onClick={descargar} className="px-4 py-2 border border-border rounded-lg text-sm inline-flex items-center gap-2"><Download size={15} /> {FORMATO[tipo]}</button>}
          {existe && tipo === 'presentacion' && <Link href={`/academy/cursos/${id}/presentar`} target="_blank" className="px-4 py-2 border border-accent text-accent rounded-lg text-sm inline-flex items-center gap-2"><Play size={15} /> Presentar</Link>}
          {existe && tipo === 'tarjetas' && <Link href={`/academy/cursos/${id}/escenario`} target="_blank" className="px-4 py-2 border border-accent text-accent rounded-lg text-sm inline-flex items-center gap-2"><Mic size={15} /> Modo escenario</Link>}
          {puedeEditar && existe && <button onClick={guardar} disabled={!sucio || guardando} className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium inline-flex items-center gap-2 disabled:opacity-40">{guardando ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}{sucio ? 'Guardar cambios' : 'Guardado'}</button>}
        </>} />

      {tipo === 'tarjetas' && <p className="text-xs text-text-muted -mt-3 mb-4">Estas tarjetas solo las ven el speaker del curso y la dirección. <Ayuda termino="tarjetas_speaker" /></p>}

      {!existe || !c ? (
        <div className="bg-white rounded-xl border border-border p-8 text-center">
          <p className="text-sm text-text-muted max-w-md mx-auto">{admin ? 'Todavía no hay este material. Se genera a partir de la malla, las sesiones y el objetivo del curso. Antes de gastar nada te mostramos cuánto costaría.' : 'Todavía no hay este material. Pídele a la dirección que lo genere.'}</p>
          {!curso.malla?.length && <p className="text-sm text-amber-800 mt-3">Primero define la malla del curso (pestaña «Malla y contenido»).</p>}
        </div>
      ) : (
        <fieldset disabled={!puedeEditar} className="min-w-0">
          {tipo === 'presentacion' && <EditorDiapositivas c={c} cambiar={cambiar} estilo={curso.estilo} />}
          {(tipo === 'manual_instructor' || tipo === 'manual_alumno') && <EditorManual c={c} cambiar={cambiar} />}
          {tipo === 'tarjetas' && <EditorTarjetas c={c} cambiar={cambiar} duracion={Number(curso.duracion_horas) || 0} />}
        </fieldset>
      )}
    </div>
  )
}

function mover<T>(a: T[], i: number, d: number): T[] { const j = i + d; if (j < 0 || j >= a.length) return a; const b = [...a];[b[i], b[j]] = [b[j], b[i]]; return b }

function EditorDiapositivas({ c, cambiar, estilo }: { c: Contenido; cambiar: (n: Contenido) => void; estilo: string }) {
  const d = c.diapositivas || []
  const [sel, setSel] = useState(0)
  const s = d[Math.min(sel, d.length - 1)]
  const idx = Math.min(sel, d.length - 1)
  const set = (p: Partial<Diapositiva>) => cambiar({ ...c, diapositivas: d.map((x, i) => (i === idx ? { ...x, ...p } : x)) })
  const oscuro = ['tecnologico', 'conversion'].includes(estilo)
  const fondo = estilo === 'kraft' ? '#d8bb92' : oscuro ? '#0b1020' : '#ffffff', texto = estilo === 'kraft' ? '#1b1410' : oscuro ? '#ffffff' : '#0f172a'
  const miniatura = useMemo(() => (x: Diapositiva) => (
    <div className="aspect-video rounded-md overflow-hidden p-2 text-[7px] leading-tight" style={{ background: fondo, color: texto }}>
      <b className="block text-[9px] truncate">{x.titulo}</b>{x.puntos.slice(0, 3).map((p, i) => <span key={i} className="block truncate">• {p}</span>)}
    </div>
  ), [fondo, texto])
  if (!s) return <p className="text-sm text-text-muted">No hay diapositivas.</p>
  return (
    <div className="grid gap-4 lg:grid-cols-[230px_1fr]">
      <div className="grid gap-2 content-start max-h-[75vh] overflow-y-auto pr-1">
        {d.map((x, i) => (
          <button type="button" key={i} onClick={() => setSel(i)} className={`text-left rounded-lg border p-1.5 ${i === idx ? 'border-accent ring-2 ring-accent/20' : 'border-border'} bg-white`}>
            <div className="flex items-center justify-between text-[10px] text-text-muted px-1 pb-1"><span>{i + 1} · {x.tipo}</span></div>{miniatura(x)}
          </button>
        ))}
        <button type="button" onClick={() => { cambiar({ ...c, diapositivas: [...d.slice(0, idx + 1), { tipo: 'contenido', titulo: 'Nueva diapositiva', puntos: [] }, ...d.slice(idx + 1)] }); setSel(idx + 1) }} className="text-sm text-accent inline-flex items-center gap-1 py-2"><Plus size={14} /> Agregar después de esta</button>
      </div>
      <div className="bg-white rounded-xl border border-border p-5 grid gap-4 content-start">
        <div className="aspect-video rounded-xl overflow-hidden p-8 flex flex-col justify-center" style={{ background: fondo, color: texto, borderLeft: estilo === 'kraft' || !oscuro ? '10px solid #e8501c' : undefined }}>
          <p className="text-3xl font-bold leading-tight">{s.titulo}</p>
          {s.subtitulo && <p className="text-lg opacity-70 mt-2">{s.subtitulo}</p>}
          <ul className="mt-4 grid gap-1.5 text-xl">{s.puntos.map((p, i) => <li key={i}>{s.tipo === 'agenda' ? `${i + 1}. ` : '• '}{p}</li>)}</ul>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Tipo"><select className={entrada} value={s.tipo} onChange={(e) => set({ tipo: e.target.value as Diapositiva['tipo'] })}>{TIPOS_SLIDE.map((t) => <option key={t} value={t}>{t}</option>)}</select></Campo>
          <Campo label="Título"><input className={entrada} value={s.titulo} onChange={(e) => set({ titulo: e.target.value })} /></Campo>
          <div className="sm:col-span-2"><Campo label="Subtítulo (opcional)"><input className={entrada} value={s.subtitulo || ''} onChange={(e) => set({ subtitulo: e.target.value })} /></Campo></div>
          <div className="sm:col-span-2"><Campo label="Puntos (uno por línea; que se lean desde el fondo de la sala)"><textarea rows={5} className={entrada} value={s.puntos.join('\n')} onChange={(e) => set({ puntos: lineas(e.target.value) })} /></Campo></div>
          <div className="sm:col-span-2"><Campo label="Notas del orador (no se proyectan)"><textarea rows={3} className={entrada} value={s.notas || ''} onChange={(e) => set({ notas: e.target.value })} /></Campo></div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button type="button" onClick={() => { cambiar({ ...c, diapositivas: mover(d, idx, -1) }); setSel(Math.max(0, idx - 1)) }} className="px-3 py-1.5 border border-border rounded-lg text-sm inline-flex items-center gap-1"><ArrowUp size={14} /> Subir</button>
          <button type="button" onClick={() => { cambiar({ ...c, diapositivas: mover(d, idx, 1) }); setSel(Math.min(d.length - 1, idx + 1)) }} className="px-3 py-1.5 border border-border rounded-lg text-sm inline-flex items-center gap-1"><ArrowDown size={14} /> Bajar</button>
          <button type="button" onClick={() => { cambiar({ ...c, diapositivas: [...d.slice(0, idx + 1), { ...s }, ...d.slice(idx + 1)] }); setSel(idx + 1) }} className="px-3 py-1.5 border border-border rounded-lg text-sm inline-flex items-center gap-1"><Copy size={14} /> Duplicar</button>
          <button type="button" onClick={() => { if (d.length > 1) { cambiar({ ...c, diapositivas: d.filter((_, i) => i !== idx) }); setSel(Math.max(0, idx - 1)) } }} className="px-3 py-1.5 text-red-600 text-sm inline-flex items-center gap-1 ml-auto"><Trash2 size={14} /> Quitar</button>
        </div>
      </div>
    </div>
  )
}

function EditorManual({ c, cambiar }: { c: Contenido; cambiar: (n: Contenido) => void }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div><p className="text-xs font-medium text-text-muted mb-1">Texto (formato simple: # título, ## subtítulo, - lista, 1. numerada, **negrita**)</p>
        <textarea className={`${entrada} font-mono text-[13px] leading-relaxed`} rows={32} value={c.markdown || ''} onChange={(e) => cambiar({ ...c, markdown: e.target.value })} /></div>
      <div><p className="text-xs font-medium text-text-muted mb-1">Así se verá</p><div className="bg-white rounded-xl border border-border p-6 max-h-[75vh] overflow-y-auto"><Markdown texto={c.markdown || ''} /></div></div>
    </div>
  )
}

function EditorTarjetas({ c, cambiar, duracion }: { c: Contenido; cambiar: (n: Contenido) => void; duracion: number }) {
  const t = c.tarjetas || []
  const [abierta, setAbierta] = useState(0)
  const total = t.reduce((a, x) => a + (Number(x.minutos) || 0), 0)
  const set = (i: number, p: Partial<Tarjeta>) => cambiar({ ...c, tarjetas: t.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  return (
    <div className="grid gap-3">
      <p className="text-sm text-text-muted">{t.length} tarjetas · {total} min planificados{duracion ? ` de ${duracion * 60} min del curso` : ''}{duracion && Math.abs(total - duracion * 60) > duracion * 6 ? <span className="text-amber-700"> (no coincide con la duración del curso)</span> : null}</p>
      {t.map((x, i) => (
        <div key={i} className="bg-white rounded-xl border border-border">
          <button type="button" onClick={() => setAbierta(abierta === i ? -1 : i)} className="w-full flex items-center gap-3 p-4 text-left">
            <span className="w-8 h-8 rounded-full bg-primary text-white text-sm flex items-center justify-center shrink-0">{i + 1}</span>
            <span className="flex-1 min-w-0"><b className="block truncate">{x.titulo}</b><span className="text-xs text-text-muted">{x.modulo}</span></span>
            <span className="text-sm text-text-muted tabular-nums">{x.minutos} min</span>
          </button>
          {abierta === i && (
            <div className="px-4 pb-4 grid gap-3 sm:grid-cols-2">
              <Campo label="Título"><input className={entrada} value={x.titulo} onChange={(e) => set(i, { titulo: e.target.value })} /></Campo>
              <div className="grid grid-cols-[1fr_90px] gap-2"><Campo label="Módulo"><input className={entrada} value={x.modulo} onChange={(e) => set(i, { modulo: e.target.value })} /></Campo><Campo label="Minutos"><input type="number" min={0} className={entrada} value={x.minutos} onChange={(e) => set(i, { minutos: Number(e.target.value) })} /></Campo></div>
              <div className="sm:col-span-2"><Campo label="Puntos (uno por línea)"><textarea rows={4} className={entrada} value={x.puntos.join('\n')} onChange={(e) => set(i, { puntos: lineas(e.target.value) })} /></Campo></div>
              <Campo label="Frase de apertura o de impacto"><textarea rows={2} className={entrada} value={x.frase || ''} onChange={(e) => set(i, { frase: e.target.value })} /></Campo>
              <Campo label="Pregunta para el público"><textarea rows={2} className={entrada} value={x.pregunta || ''} onChange={(e) => set(i, { pregunta: e.target.value })} /></Campo>
              <Campo label="Para pasar a la siguiente"><textarea rows={2} className={entrada} value={x.transicion || ''} onChange={(e) => set(i, { transicion: e.target.value })} /></Campo>
              <Campo label="Atención (tiempo, riesgo, cuidado)"><textarea rows={2} className={entrada} value={x.alerta || ''} onChange={(e) => set(i, { alerta: e.target.value })} /></Campo>
              <div className="sm:col-span-2 flex gap-2">
                <button type="button" onClick={() => { cambiar({ ...c, tarjetas: mover(t, i, -1) }); setAbierta(Math.max(0, i - 1)) }} className="px-3 py-1.5 border border-border rounded-lg text-sm inline-flex items-center gap-1"><ArrowUp size={14} /> Subir</button>
                <button type="button" onClick={() => { cambiar({ ...c, tarjetas: mover(t, i, 1) }); setAbierta(Math.min(t.length - 1, i + 1)) }} className="px-3 py-1.5 border border-border rounded-lg text-sm inline-flex items-center gap-1"><ArrowDown size={14} /> Bajar</button>
                <button type="button" onClick={() => cambiar({ ...c, tarjetas: [...t.slice(0, i + 1), { id: String(Date.now()), modulo: x.modulo, titulo: 'Nueva tarjeta', minutos: 5, puntos: [] }, ...t.slice(i + 1)] })} className="px-3 py-1.5 border border-border rounded-lg text-sm inline-flex items-center gap-1"><Plus size={14} /> Agregar después</button>
                <button type="button" onClick={() => cambiar({ ...c, tarjetas: t.filter((_, j) => j !== i) })} className="px-3 py-1.5 text-red-600 text-sm inline-flex items-center gap-1 ml-auto"><Trash2 size={14} /> Quitar</button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
