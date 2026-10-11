'use client'

// Cursos de Academy: una lista de trabajo (no una pila de tarjetas). Se busca, se filtra, se agrupa y se ordena; el estado de cada curso
// (precio vigente, fecha, cupo, inscritos, pagados, landing y ebook) se ve en la fila sin tener que entrar.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react'
import { toast } from '@/lib/toast'
import { PageHeader, Kpi } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import ListaPro, { type AgruparPro, type ColumnaPro, type FiltroPro } from '@/components/ListaPro'
import { acaFetch, fechaCorta } from '@/lib/academy/cliente'
import { NOMBRE_ESTADO_CURSO, type EstadoCurso, type Precio } from '@/lib/academy/tipos'
import { resolverEtapa, dinero } from '@/lib/academy/precios'
import { objetivoDe } from '@/lib/academy/objetivos'
import { useAuth } from '@/lib/auth-context'

interface FilaCurso {
  id: string; slug: string; titulo: string; estado: EstadoCurso; cupo: number | null; inscritos: number; pagados: number; gratis: number; lista_espera: number
  proxima_fecha: string | null; precios: Precio[]; modalidad: string; objetivo_negocio: string; facilitador_ids: string[]; duracion_horas: number | null; created_at: string
  contenido?: { banco?: { orden: number; nivel: number; linea: 'general' | 'agentes' | 'empresarios' } }
}
const LINEA_BANCO = { general: 'General', agentes: 'Agentes inmobiliarios', empresarios: 'Empresarios inmobiliarios' } as const
const COLOR: Record<EstadoCurso, string> = { borrador: 'bg-gray-100 text-gray-700', revision: 'bg-amber-100 text-amber-800', publicado: 'bg-emerald-100 text-emerald-800', cerrado: 'bg-slate-200 text-slate-700', archivado: 'bg-slate-100 text-slate-500' }
const ORDEN_ESTADO = ['publicado', 'revision', 'borrador', 'cerrado', 'archivado']
const MODALIDAD: Record<string, string> = { presencial: 'Presencial', virtual: 'Virtual', hibrido: 'Híbrido' }
const precioVigente = (c: FilaCurso) => resolverEtapa(c.precios, {}).vigente
const esGratis = (c: FilaCurso) => { const v = precioVigente(c); return v ? Number(v.precio) === 0 : false }
const mes = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('es-EC', { month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' }) : null)

export default function Cursos() {
  const { agent } = useAuth()
  const router = useRouter()
  const [cursos, setCursos] = useState<FilaCurso[] | null>(null)
  const [facs, setFacs] = useState<Record<string, string>>({})
  const [nuevo, setNuevo] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState('')
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'

  useEffect(() => {
    acaFetch<{ cursos: FilaCurso[] }>('/api/academy/cursos').then((r) => setCursos(r.cursos)).catch((e) => setError(e.message))
    acaFetch<{ facilitadores: { id: string; nombre: string }[] }>('/api/academy/facilitadores').then((r) => setFacs(Object.fromEntries(r.facilitadores.map((f) => [f.id, f.nombre])))).catch(() => undefined)
  }, [])

  const borrar = async (c: FilaCurso) => {
    const aviso = c.estado === 'publicado' ? `\n\nEstá PUBLICADO: su landing dejará de existir.` : ''
    if (!confirm(`¿Borrar «${c.titulo}»?${aviso}\n\nSe borran sus materiales, fechas, precios y ${c.inscritos} inscripción(es) sin pago. Las personas se conservan. No se puede deshacer.`)) return
    try { await acaFetch(`/api/academy/cursos/${c.id}`, { method: 'DELETE' }); setCursos((p) => (p || []).filter((x) => x.id !== c.id)); toast.success('Curso borrado') }
    catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo borrar') }
  }
  const crear = async () => {
    if (!titulo.trim()) return
    setCreando(true)
    try { const r = await acaFetch<{ curso: { id: string } }>('/api/academy/cursos', { body: { titulo } }); router.push(`/academy/cursos/${r.curso.id}`) }
    catch (e) { setError(e instanceof Error ? e.message : 'Error'); setCreando(false) }
  }

  const columnas: ColumnaPro<FilaCurso>[] = useMemo(() => [
    { id: 'curso', titulo: 'Curso', orden: (c) => c.titulo.toLowerCase(), render: (c) => (
      <div className="min-w-[220px]"><p className="font-medium leading-snug">{c.titulo}</p>
        <p className="mt-0.5 text-xs text-text-muted">{objetivoDe(c.objetivo_negocio).nombre}{c.contenido?.banco ? ` · Banco gratis, nivel ${c.contenido.banco.nivel}` : ''}</p></div>
    ) },
    { id: 'estado', titulo: 'Estado', orden: (c) => ORDEN_ESTADO.indexOf(c.estado), render: (c) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLOR[c.estado]}`}>{NOMBRE_ESTADO_CURSO[c.estado]}</span> },
    { id: 'fecha', titulo: 'Empieza', orden: (c) => c.proxima_fecha, render: (c) => <span className="whitespace-nowrap text-xs">{c.proxima_fecha ? fechaCorta(c.proxima_fecha) : <span className="text-text-muted">Sin fecha</span>}</span>, ocultarMovil: true },
    { id: 'precio', titulo: 'Precio vigente', orden: (c) => { const v = precioVigente(c); return v ? Number(v.precio) : null }, ocultarMovil: true, render: (c) => { const v = precioVigente(c); return v ? <span className="whitespace-nowrap text-xs"><b>{Number(v.precio) === 0 ? 'Gratis' : dinero(Number(v.precio))}</b> <span className="text-text-muted">{v.nombre}</span></span> : <span className="text-xs text-text-muted">Sin etapa vigente</span> } },
    { id: 'ocupacion', titulo: 'Cupos', alinear: 'centro', orden: (c) => (c.cupo ? (c.pagados + c.gratis) / c.cupo : null), render: (c) => (
      <div className="text-center text-xs tabular-nums"><b>{c.pagados + c.gratis}{c.cupo ? `/${c.cupo}` : ''}</b>
        {c.cupo ? <div className="mx-auto mt-1 h-1.5 w-16 overflow-hidden rounded-full bg-surface-alt"><div className="h-full bg-accent" style={{ width: `${Math.min(100, ((c.pagados + c.gratis) / c.cupo) * 100)}%` }} /></div> : null}</div>
    ) },
    { id: 'inscritos', titulo: 'Inscritos', alinear: 'centro', orden: (c) => c.inscritos, render: (c) => <span className="text-xs tabular-nums">{c.inscritos}{c.lista_espera > 0 ? <span className="text-text-muted"> · {c.lista_espera} en espera</span> : null}</span>, ocultarMovil: true },
    { id: 'facilitador', titulo: 'Facilitador', ocultarMovil: true, render: (c) => <span className="text-xs">{(c.facilitador_ids || []).map((i) => facs[i]).filter(Boolean).join(', ') || <span className="text-text-muted">—</span>}</span> },
    { id: 'landing', titulo: 'Landing', alinear: 'centro', ocultarMovil: true, render: (c) => (c.estado === 'publicado' || c.estado === 'cerrado' ? <a href={`/a/${c.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-accent hover:underline" onClick={(e) => e.stopPropagation()}>Ver <ExternalLink size={11} /></a> : <span className="text-xs text-text-muted">—</span>) },
  ], [facs])

  const filtros: FiltroPro<FilaCurso>[] = useMemo(() => [
    { id: 'estado', titulo: 'Estado', botones: true, valor: (c) => c.estado, etiqueta: (v) => NOMBRE_ESTADO_CURSO[v as EstadoCurso] || v, orden: ORDEN_ESTADO },
    { id: 'pago', titulo: 'Precio', valor: (c) => (precioVigente(c) ? (esGratis(c) ? 'gratis' : 'pago') : null), etiqueta: (v) => (v === 'gratis' ? 'Gratuitos' : 'De pago') },
    { id: 'modalidad', titulo: 'Modalidad', valor: (c) => c.modalidad || null, etiqueta: (v) => MODALIDAD[v] || v },
    { id: 'objetivo', titulo: 'Objetivo', valor: (c) => c.objetivo_negocio || null, etiqueta: (v) => objetivoDe(v).nombre },
    { id: 'linea', titulo: 'Línea', valor: (c) => c.contenido?.banco?.linea || null, etiqueta: (v) => LINEA_BANCO[v as keyof typeof LINEA_BANCO] || v },
    { id: 'facilitador', titulo: 'Facilitador', valor: (c) => (c.facilitador_ids || []).map((i) => facs[i]).filter(Boolean)[0] || null },
    { id: 'fecha', titulo: 'Fecha', valor: (c) => (c.proxima_fecha ? 'con' : 'sin'), etiqueta: (v) => (v === 'con' ? 'Con fecha próxima' : 'Sin fecha próxima') },
  ], [facs])

  const agrupar: AgruparPro<FilaCurso>[] = useMemo(() => [
    { id: 'estado', titulo: 'Estado', valor: (c) => c.estado, etiqueta: (v) => NOMBRE_ESTADO_CURSO[v as EstadoCurso] || v, orden: ORDEN_ESTADO },
    { id: 'objetivo', titulo: 'Objetivo', valor: (c) => c.objetivo_negocio, etiqueta: (v) => objetivoDe(v).nombre },
    { id: 'linea', titulo: 'Línea del banco', valor: (c) => c.contenido?.banco?.linea || '', etiqueta: (v) => LINEA_BANCO[v as keyof typeof LINEA_BANCO] || v },
    { id: 'facilitador', titulo: 'Facilitador', valor: (c) => (c.facilitador_ids || []).map((i) => facs[i]).filter(Boolean)[0] || '' },
    { id: 'mes', titulo: 'Mes de inicio', valor: (c) => (c.proxima_fecha || '').slice(0, 7), etiqueta: (v) => mes(`${v}-15`) || v },
  ], [facs])

  return (
    <div>
      <PageHeader eyebrow="Academy" title="Cursos" subtitle="Cada curso tiene su propia landing, etapas de precio y fechas. Nacen en borrador y solo salen al aire cuando tú los apruebas."
        actions={admin && <button onClick={() => setNuevo(true)} className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white"><Plus size={16} /> Nuevo curso</button>} />
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      {nuevo && (
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-border bg-white p-5 sm:flex-row">
          <input autoFocus value={titulo} onChange={(e) => setTitulo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && crear()} placeholder="Nombre del curso, ej. Prompting para negocios" className="flex-1 rounded-lg border border-border px-3 py-2 text-sm" />
          <button onClick={crear} disabled={creando} className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{creando ? 'Creando…' : 'Crear y diseñar'}</button>
          <button onClick={() => setNuevo(false)} className="px-3 py-2 text-sm text-text-muted">Cancelar</button>
        </div>
      )}
      {!cursos ? <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div> : (
        <ListaPro<FilaCurso>
          id="academy-cursos" items={cursos} clave={(c) => c.id} nombrePlural="cursos" placeholderBuscar="Buscar curso, facilitador, objetivo…"
          buscar={(c) => `${c.titulo} ${c.slug} ${objetivoDe(c.objetivo_negocio).nombre} ${(c.facilitador_ids || []).map((i) => facs[i] || '').join(' ')} ${NOMBRE_ESTADO_CURSO[c.estado]}`}
          columnas={columnas} filtros={filtros} agrupar={agrupar} agruparInicial="estado" ordenInicial={{ columna: 'fecha' }}
          href={(c) => `/academy/cursos/${c.id}`}
          resumen={(v) => (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Kpi label="Cursos en la vista" value={v.length} hint={`${v.filter((c) => c.estado === 'publicado').length} publicados`} />
              <Kpi label="Inscritos" value={v.reduce((t, c) => t + c.inscritos, 0)} hint="Suma de los cursos mostrados" />
              <Kpi label="Pagados" value={v.reduce((t, c) => t + c.pagados, 0)} hint={`${v.reduce((t, c) => t + c.gratis, 0)} lugares gratis`} />
              <Kpi label={<span className="inline-flex items-center gap-1">Próximo inicio <Ayuda termino="etapa_precio" /></span> as unknown as string} value={(() => { const f = v.map((c) => c.proxima_fecha).filter(Boolean).sort()[0]; return f ? fechaCorta(f) : '—' })()} hint="El más cercano de la vista" />
            </div>
          )}
          acciones={admin ? (c) => <button onClick={() => borrar(c)} aria-label={`Borrar ${c.titulo}`} title="Borrar curso" className="rounded-lg p-1.5 text-text-muted opacity-50 transition hover:bg-red-50 hover:text-red-600 hover:opacity-100"><Trash2 size={15} /></button> : undefined}
          tarjeta={(c) => (
            <Link href={`/academy/cursos/${c.id}`} className="block h-full rounded-xl border border-border bg-white p-4 transition hover:border-accent/40">
              <div className="flex items-start justify-between gap-2"><p className="font-medium leading-snug">{c.titulo}</p><span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${COLOR[c.estado]}`}>{NOMBRE_ESTADO_CURSO[c.estado]}</span></div>
              <p className="mt-1 text-xs text-text-muted">{objetivoDe(c.objetivo_negocio).nombre}</p>
              <p className="mt-3 text-xs">{c.proxima_fecha ? `Empieza ${fechaCorta(c.proxima_fecha)}` : 'Sin fecha'} · {(() => { const v = precioVigente(c); return v ? (Number(v.precio) === 0 ? 'Gratis' : dinero(Number(v.precio))) : 'sin precio vigente' })()}</p>
              <p className="mt-1 text-xs text-text-muted">{c.inscritos} inscritos · {c.pagados + c.gratis}{c.cupo ? `/${c.cupo}` : ''} lugares</p>
            </Link>
          )}
        />
      )}
    </div>
  )
}
