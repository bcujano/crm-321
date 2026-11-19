'use client'

// MARKETING → RADAR DE REFERENTES (Byron, 2026-10-26: «espiar cuentas referentes para tener contenido fresco, analizar la competencia y
// elevar nuestros estándares»). 2026-11-02: un radar por cuenta (321, Byron, AiUDA) sin mezclar nada, con sus pilares; cuentas nuevas
// que el sistema descubre y valida (virales comprobados, no golpes de suerte) y anuncios ganadores de la Biblioteca de anuncios de Meta.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, ExternalLink, Loader2, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import ListaPro from '@/components/ListaPro'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import type { Lectura } from '@/lib/hoy-lectura'
import { FUERTE_MIN, MULTIPLO_PEGA, type Cuenta, type PublicacionLeida } from '@/lib/radar'
import type { Candidato, Pilar } from '@/lib/radar-descubrir'

const campo = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'
const num = (n: number | null | undefined) => (n == null ? '—' : n.toLocaleString('es-EC'))
const veces = (n: number | null) => (n == null ? '—' : `${n.toLocaleString('es-EC', { maximumFractionDigits: 1 })}×`)
const FORMATO: Record<string, string> = { REELS: 'Reel', FEED: 'Foto', CAROUSEL_ALBUM: 'Carrusel', IMAGE: 'Foto', VIDEO: 'Video' }
const fecha = (f: string | null) => (f ? new Date(f).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' }) : '—')
interface Anuncio { id: string; ad_id: string; page_id: string | null; busqueda_id?: string | null; pilar: string | null; termino: string | null; pais: string | null; page_name: string | null; titulo: string | null; cuerpo: string | null
  inicio: string | null; activo: boolean | null; snapshot_url: string | null; variantes: number; nivel: 'ganador' | 'prometedor' | 'nuevo'; dias: number | null }
interface Datos { marca: string; marcas: string[]; pilares: Pilar[]; cuentas: Cuenta[]; publicaciones: PublicacionLeida[]; lecturas: Lectura[]; candidatos: Candidato[]; descartadas: number; anuncios: Anuncio[]; busquedas?: Busqueda[]; estudio?: Record<string, TrabajoPc>; falta_sql?: boolean }
interface TrabajoPc { estado: string; aviso: string | null; ultima: string | null }
const TRABAJOS_PC: [string, string][] = [['biblioteca_anuncios', 'Biblioteca de anuncios'], ['guardados_instagram', 'Guardados de Instagram']]
const ESTADO_PC: Record<string, string> = { ok: 'al día', bloqueada: 'Meta la frenó', sesion_vencida: 'sesión vencida', verificacion: 'Instagram pide verificar', limitada: 'Instagram pidió esperar', sin_perfil: 'falta iniciar sesión', error: 'falló' }
interface Busqueda { id: string; termino: string | null; page_id: string | null; page_name: string | null; paises: string[]; estado: 'pendiente' | 'hecha' | 'error'; resultados: number | null; nota: string | null; created_at: string; hecha_at: string | null }
// Países del explorador: USA es la fuente dura (Byron, 2026-11-02); luego México, Colombia y España, y Ecuador
const PAISES: { id: string; nombre: string; lista: string[] }[] = [{ id: 'us', nombre: 'Estados Unidos', lista: ['US'] }, { id: 'latam', nombre: 'México, Colombia y España', lista: ['MX', 'CO', 'ES'] },
  { id: 'ec', nombre: 'Ecuador', lista: ['EC'] }, { id: 'todos', nombre: 'Todos', lista: ['US', 'MX', 'CO', 'ES', 'EC', 'AR', 'CL', 'PE'] }]

// Los pilares se editan como texto: «Nombre: palabra, palabra | cruza: Otra marca» (una línea por pilar)
const aTexto = (ps: Pilar[]) => ps.map((p) => `${p.nombre}: ${p.palabras.join(', ')}${p.cruza?.length ? ` | cruza: ${p.cruza.join(', ')}` : ''}`).join('\n')
const deTexto = (t: string): Pilar[] => t.split('\n').map((l, i) => {
  const [cuerpo, cruza] = l.split('| cruza:')
  const [nombre, palabras] = cuerpo.split(':')
  return { id: (nombre || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `p${i + 1}`,
    nombre: (nombre || '').trim(), palabras: (palabras || '').split(',').map((w) => w.trim()).filter(Boolean), cruza: (cruza || '').split(',').map((w) => w.trim()).filter(Boolean) }
}).filter((p) => p.nombre && p.palabras.length)

export default function RadarPage() {
  const [d, setD] = useState<Datos | null>(null)
  const [marcaSel, setMarcaSel] = useState('')
  const [nueva, setNueva] = useState({ usuario: '', tipo: 'referente', nota: '', pilar: '' })
  const [propuestas, setPropuestas] = useState('')
  const [pilaresTxt, setPilaresTxt] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [busca, setBusca] = useState({ termino: '', paises: 'us' })
  const [verBusqueda, setVerBusqueda] = useState('')

  const cargar = useCallback(async () => {
    try {
      const r = await acaFetch<Datos>(`/api/marketing/radar${marcaSel ? `?marca=${encodeURIComponent(marcaSel)}` : ''}`)
      setD(r); setPilaresTxt(aTexto(r.pilares || []))
      if (!marcaSel && r.marca) setMarcaSel(r.marca)
    } catch (e) { toast.error((e as Error).message) }
  }, [marcaSel])
  useEffect(() => { cargar() }, [cargar])

  async function accion<T = unknown>(body: Record<string, unknown>, que: string, ok: string | ((r: T) => string)) {
    setOcupado(que)
    try { const r = await acaFetch<T>('/api/marketing/radar', { body }); toast.success(typeof ok === 'function' ? ok(r) : ok); await cargar() } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  const pubs = useMemo(() => d?.publicaciones || [], [d])
  const comprobadas = useMemo(() => pubs.filter((p) => p.comprobada).length, [pubs])
  const nombrePilar = (id?: string | null) => d?.pilares.find((p) => p.id === id)?.nombre || id || '—'
  const sugeridas = (d?.candidatos || []).filter((c) => c.estado === 'sugerida')
  const enCola = (d?.candidatos || []).filter((c) => c.estado === 'por_validar').length
  const marca = d?.marca || marcaSel
  const busquedas = d?.busquedas || []
  const pendientes = busquedas.filter((b) => b.estado === 'pendiente').length
  const anunciosVista = useMemo(() => (d?.anuncios || []).filter((a) => !verBusqueda || a.busqueda_id === verBusqueda), [d, verBusqueda])
  const versiones = (a: Anuncio) => a.page_id && accion({ accion: 'buscar_anuncios', marca, page_id: a.page_id, page_name: a.page_name, paises: PAISES[3].lista }, `v-${a.id}`, `Pedidas todas las versiones de ${a.page_name || 'este anunciante'}: llegan cuando tu PC las busque`)

  return (
    <div>
      <PageHeader eyebrow="Marketing" title="Radar de referentes" subtitle="Un radar por cuenta: sus referentes, las cuentas nuevas que el sistema descubre y los anuncios que están ganando. Se actualiza solo cada día." />
      {d?.falta_sql && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Falta pegar el SQL 096 en Supabase para el radar por cuenta.</p>}
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-text-muted">Radar de <Ayuda termino="radar_marca" /></span>
        {(d?.marcas || []).map((m) => <button key={m} type="button" onClick={() => setMarcaSel(m)}
          className={`rounded-full border px-3 py-1 text-sm ${marca === m ? 'border-accent bg-accent/10 font-medium text-accent' : 'border-border text-text-muted'}`}>{m}</button>)}
      </div>

      <div className="mb-4 rounded-xl border border-border bg-white p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-text-muted">Pilares de {marca} <Ayuda termino="radar_pilar" /></span>
          {(d?.pilares || []).map((p) => <span key={p.id} className="rounded-full bg-surface-alt px-2.5 py-0.5 text-xs">{p.nombre}{p.cruza?.length ? <span className="text-violet-700"> · cruza con {p.cruza.join(', ')}</span> : null}</span>)}
          {!d?.pilares.length && <span className="text-xs text-amber-700">Sin pilares: el radar no puede saber qué cuentas nuevas te sirven. Escríbelos abajo.</span>}
        </div>
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer text-text-muted">Editar pilares</summary>
          <p className="mt-1 text-[11px] text-text-muted">Una línea por pilar: «Nombre: palabra, palabra, palabra». Si cruza con otra cuenta, agrega «| cruza: Nombre de la marca».</p>
          <textarea className={`${campo} mt-1 font-mono text-xs`} rows={6} value={pilaresTxt} onChange={(e) => setPilaresTxt(e.target.value)} />
          <button type="button" disabled={!!ocupado} onClick={() => accion({ accion: 'guardar_pilares', marca, pilares: deTexto(pilaresTxt) }, 'pilares', 'Pilares guardados')}
            className="mt-1 rounded-lg bg-primary px-3 py-1.5 text-xs text-white disabled:opacity-50">{ocupado === 'pilares' ? <Loader2 size={12} className="inline animate-spin" /> : null} Guardar pilares</button>
        </details>
      </div>

      {!!d?.estudio && (
        <section className="mb-4 rounded-xl border border-border bg-white p-3 text-xs">
          <p className="mb-1 flex items-center gap-1 font-semibold">Lo que trae tu PC cada día <Ayuda termino="radar_pc" /></p>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            {TRABAJOS_PC.map(([k, nombre]) => {
              const t = d.estudio?.[k]
              return <span key={k}>{nombre}: <b className={t && t.estado !== 'ok' ? 'text-amber-700' : ''}>{t ? ESTADO_PC[t.estado] || t.estado || '—' : 'todavía no corre'}</b>{t?.ultima ? ` · última vez ${fecha(t.ultima)} ${new Date(t.ultima).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}` : ''}</span>
            })}
          </div>
          {TRABAJOS_PC.map(([k]) => d.estudio?.[k]?.aviso).filter(Boolean).map((a) => (
            <p key={a} className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-800">{a}</p>
          ))}
        </section>
      )}
      <Lecturas items={d?.lecturas || []} titulo={`¿Qué sacar del radar de ${marca}?`} />

      <section className="mb-8">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold">Cuentas nuevas sugeridas <Ayuda termino="radar_sugeridas" /></h2>
          <span className="text-xs text-text-muted">{sugeridas.length} por revisar · {enCola} en cola para validar · {d?.descartadas || 0} ya descartadas (no vuelven a salir)</span>
          <button type="button" disabled={!!ocupado} onClick={() => accion<{ cosechadas: number; validadas: number; sugeridas: number; limitado: boolean }>({ accion: 'descubrir' }, 'descubrir',
            (r) => `${r.cosechadas} menciones nuevas · ${r.validadas} validadas · ${r.sugeridas} sugeridas${r.limitado ? ' · Meta limitó: sigue en la revisión diaria' : ''}`)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs disabled:opacity-50">
            {ocupado === 'descubrir' ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Buscar nuevas ahora</button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {sugeridas.map((c) => (
            <div key={c.id} className="flex flex-col gap-1 rounded-lg border border-border bg-white p-3 text-xs">
              <div className="flex items-center gap-2">
                <a href={`https://www.instagram.com/${c.usuario}/`} target="_blank" rel="noreferrer" className="font-semibold text-accent hover:underline">@{c.usuario}</a>
                <span className="text-text-muted">{num(c.seguidores)} seg.</span>
                <span className="ml-auto rounded-full bg-surface-alt px-2 py-0.5">{nombrePilar(c.pilar)}</span>
              </div>
              <p><b className="text-accent">{c.virales_fuertes ?? 0} virales comprobados</b> <Ayuda termino="radar_comprobado" /> · {c.virales ?? 0} pasan {MULTIPLO_PEGA}× · mejor: {num(c.mejor_interacciones)} interacciones (lo normal: {num(c.mediana)})</p>
              {c.biografia && <p className="line-clamp-2 text-text-muted">{c.biografia}</p>}
              <p className="text-[11px] text-text-muted">De dónde salió: {c.origen}{c.veces_visto > 1 ? ` (${c.veces_visto} veces)` : ''}</p>
              <div className="mt-1 flex gap-1.5">
                <button type="button" disabled={!!ocupado} onClick={() => accion({ accion: 'aceptar_candidato', id: c.id }, c.id, `@${c.usuario} entra al radar de ${marca}`)} className="inline-flex items-center gap-1 rounded-md bg-accent px-2 py-1 text-white disabled:opacity-50"><Check size={12} /> Referente</button>
                <button type="button" disabled={!!ocupado} onClick={() => accion({ accion: 'aceptar_candidato', id: c.id, tipo: 'competencia' }, c.id, `@${c.usuario} entra como competencia`)} className="rounded-md border border-border px-2 py-1 disabled:opacity-50">Competencia</button>
                <button type="button" disabled={!!ocupado} onClick={() => accion({ accion: 'descartar_candidato', id: c.id }, c.id, 'Descartada: no vuelve a salir')} className="ml-auto inline-flex items-center gap-1 text-red-600 disabled:opacity-50"><X size={12} /> Descartar</button>
              </div>
            </div>
          ))}
          {!sugeridas.length && <p className="rounded-lg border border-dashed border-border p-4 text-xs text-text-muted sm:col-span-2 xl:col-span-3">Sin sugeridas por ahora. Toca «Buscar nuevas ahora» o propón cuentas abajo: cada día se validan más.</p>}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <input className={`${campo} flex-1`} placeholder="Proponer cuentas: @usuario, @otra… (se validan con Meta y quedan aquí si sirven)" value={propuestas} onChange={(e) => setPropuestas(e.target.value)} />
          <button type="button" disabled={!!ocupado || !propuestas.trim()} onClick={() => accion<{ nuevas: number; sugeridas: number }>({ accion: 'proponer', marca, usuarios: propuestas, origen: 'propuesta a mano' }, 'proponer',
            (r) => `${r.nuevas} en cola · ${r.sugeridas} sugeridas`).then(() => setPropuestas(''))} className="rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-50">Proponer</button>
        </div>
      </section>

      <section className="mb-8">
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-base font-semibold">Lo que está pegando <Ayuda termino="radar_pega" /></h2>
          <span className="text-xs text-text-muted">{comprobadas} virales comprobados (≥{MULTIPLO_PEGA}× lo normal y ≥{FUERTE_MIN.toLocaleString('es-EC')} interacciones) de {pubs.length} publicaciones</span>
        </div>
        <ListaPro<PublicacionLeida> id={`radar-publicaciones-${marca}`} items={pubs} clave={(p) => p.id} nombrePlural="publicaciones"
          buscar={(p) => `${p.usuario} ${p.texto || ''} ${p.palabra_clave || ''}`}
          ordenInicial={{ columna: 'inter', desc: true }}
          filtros={[{ id: 'pega', titulo: 'Rinde', botones: true, valor: (p) => (p.comprobada ? 'Comprobado' : (p.veces ?? 0) >= MULTIPLO_PEGA ? 'Pega (sin comprobar)' : 'Normal'), orden: ['Comprobado', 'Pega (sin comprobar)', 'Normal'] },
            { id: 'pilar', titulo: 'Pilar', valor: (p) => nombrePilar(p.pilar) },
            { id: 'tipo', titulo: 'Origen', valor: (p) => (p.tipo === 'competencia' ? 'Competencia' : p.tipo === 'tema' ? 'Tema' : 'Referente') },
            { id: 'formato', titulo: 'Formato', valor: (p) => FORMATO[p.formato || ''] || p.formato },
            { id: 'palabra', titulo: 'Pide comentar', valor: (p) => (p.palabra_clave ? 'Sí' : 'No') }]}
          columnas={[
            { id: 'veces', titulo: <>Frente a lo normal <Ayuda termino="radar_pega" /></>, render: (p) => <b className={p.comprobada ? 'text-accent' : ''}>{veces(p.veces)}{p.comprobada ? ' ✓' : ''}</b>, orden: (p) => p.veces, ancho: '120px' },
            { id: 'inter', titulo: <>Interacciones <Ayuda termino="radar_comprobado" /></>, render: (p) => num(p.interacciones), orden: (p) => p.interacciones, alinear: 'der', ancho: '120px' },
            { id: 'cuenta', titulo: 'Cuenta o tema', render: (p) => `${p.tipo === 'tema' ? '#' : '@'}${p.usuario}`, orden: (p) => p.usuario, ancho: '150px' },
            { id: 'gancho', titulo: <>Gancho <Ayuda termino="radar_gancho" /></>, render: (p) => <span className="line-clamp-2">{p.gancho || '—'}</span> },
            { id: 'palabra', titulo: 'Pide comentar', render: (p) => (p.palabra_clave ? <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent">{p.palabra_clave}</span> : '—'), ancho: '120px', ocultarMovil: true },
            { id: 'formato', titulo: 'Formato', render: (p) => FORMATO[p.formato || ''] || p.formato || '—', ancho: '90px', ocultarMovil: true },
            { id: 'fecha', titulo: 'Fecha', render: (p) => fecha(p.fecha), orden: (p) => p.fecha, ancho: '80px' },
          ]}
          acciones={(p) => p.enlace ? <a href={p.enlace} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">Ver <ExternalLink size={12} /></a> : null}
          vacio={`Todavía no hay publicaciones en el radar de ${marca}: acepta cuentas sugeridas o agrega referentes abajo.`} />
      </section>

      <section className="mb-8">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold">Explorar la Biblioteca de anuncios <Ayuda termino="radar_explorar_anuncios" /></h2>
          <span className="text-xs text-text-muted">{pendientes ? `${pendientes} en cola: tu PC las busca en cuanto termine lo que está haciendo` : 'Escribe lo que quieres ver y el sistema lo trae de Meta'}</span>
        </div>
        <div className="grid gap-2 rounded-xl border border-border bg-white p-3 sm:grid-cols-[1fr_220px_auto]">
          <input className={campo} placeholder="Qué buscar (ej.: real estate coaching, container home, IA para inmobiliarias)" value={busca.termino}
            onChange={(e) => setBusca({ ...busca, termino: e.target.value })} />
          <select className={campo} value={busca.paises} onChange={(e) => setBusca({ ...busca, paises: e.target.value })}>
            {PAISES.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
          <button type="button" disabled={!!ocupado || !busca.termino.trim()}
            onClick={() => accion({ accion: 'buscar_anuncios', marca, termino: busca.termino, paises: PAISES.find((p) => p.id === busca.paises)?.lista }, 'buscar', 'Búsqueda en cola: tu PC la hace en cuanto termine lo que está haciendo').then(() => setBusca({ ...busca, termino: '' }))}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-50">
            {ocupado === 'buscar' ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} Buscar anuncios</button>
        </div>
        {!!busquedas.length && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {busquedas.map((b) => (
              <span key={b.id} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs ${verBusqueda === b.id ? 'border-accent bg-accent/10 text-accent' : 'border-border'}`}>
                <button type="button" disabled={b.estado !== 'hecha'} onClick={() => setVerBusqueda(verBusqueda === b.id ? '' : b.id)} title={b.estado === 'hecha' ? 'Ver solo los anuncios de esta búsqueda' : b.nota || ''}>
                  {b.page_id ? `Anunciante: ${b.page_name || b.page_id}` : b.termino} · {b.paises.join(', ')} · {b.estado === 'pendiente' ? 'en cola' : b.estado === 'error' ? <span className="text-red-600">no se pudo</span> : `${b.resultados ?? 0} anuncios`}
                </button>
                {b.estado === 'pendiente' && <button type="button" title="Quitar de la cola" onClick={() => accion({ accion: 'cancelar_busqueda', id: b.id }, b.id, 'Búsqueda quitada')} className="text-text-muted hover:text-red-600"><X size={11} /></button>}
              </span>))}
          </div>
        )}
      </section>

      <section className="mb-8">
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-base font-semibold">Anuncios ganadores <Ayuda termino="radar_anuncios" /></h2>
          <span className="text-xs text-text-muted">{(d?.anuncios || []).filter((a) => a.nivel === 'ganador').length} ganadores · {(d?.anuncios || []).filter((a) => a.nivel === 'prometedor').length} prometedores de {(d?.anuncios || []).length} anuncios</span>
        </div>
        <ListaPro<Anuncio> id={`radar-anuncios-${marca}`} items={anunciosVista} clave={(a) => a.id} nombrePlural="anuncios"
          buscar={(a) => `${a.page_name || ''} ${a.titulo || ''} ${a.cuerpo || ''} ${a.termino || ''}`}
          ordenInicial={{ columna: 'dias', desc: true }}
          filtros={[{ id: 'nivel', titulo: 'Nivel', botones: true, valor: (a) => (a.nivel === 'ganador' ? 'Ganador' : a.nivel === 'prometedor' ? 'Prometedor' : 'Nuevo'), orden: ['Ganador', 'Prometedor', 'Nuevo'] },
            { id: 'pilar', titulo: 'Pilar', valor: (a) => nombrePilar(a.pilar) }, { id: 'pais', titulo: 'País', valor: (a) => a.pais || '—' }]}
          columnas={[
            { id: 'nivel', titulo: 'Nivel', render: (a) => <span className={`rounded-full px-2 py-0.5 text-xs ${a.nivel === 'ganador' ? 'bg-emerald-50 text-emerald-700' : a.nivel === 'prometedor' ? 'bg-amber-50 text-amber-700' : 'bg-surface-alt text-text-muted'}`}>{a.nivel === 'ganador' ? 'Ganador' : a.nivel === 'prometedor' ? 'Prometedor' : 'Nuevo'}</span>, ancho: '110px' },
            { id: 'dias', titulo: 'Días activo', render: (a) => (a.dias == null ? '—' : `${a.dias} d`), orden: (a) => a.dias, alinear: 'der', ancho: '100px' },
            { id: 'anunciante', titulo: 'Anunciante', render: (a) => <span>{a.page_name || '—'}<span className="text-text-muted"> · {a.variantes} activos</span></span>, orden: (a) => a.page_name, ancho: '220px' },
            { id: 'texto', titulo: 'Anuncio', render: (a) => <span className="line-clamp-2">{a.titulo || a.cuerpo || '(solo imagen o video)'}</span> },
            { id: 'termino', titulo: 'Búsqueda', render: (a) => a.termino || '—', ancho: '150px', ocultarMovil: true },
          ]}
          acciones={(a) => <span className="inline-flex items-center gap-2">
            {a.page_id && <button type="button" disabled={!!ocupado} onClick={() => versiones(a)} title="Pide todas las versiones activas de este anunciante y desde cuándo corren" className="text-xs text-text-muted hover:text-accent disabled:opacity-50">Sus versiones</button>}
            {a.snapshot_url && <a href={a.snapshot_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">Ver <ExternalLink size={12} /></a>}</span>}
          vacio="Todavía no hay anuncios: la búsqueda diaria en la Biblioteca de anuncios los trae por los pilares de esta cuenta." />
      </section>

      <section>
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-base font-semibold">Cuentas del radar de {marca} <Ayuda termino="radar_referentes" /></h2>
          <button type="button" disabled={!!ocupado || !d?.cuentas.length} onClick={() => accion({ accion: 'actualizar' }, 'actualizar', 'Radar actualizado')}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs disabled:opacity-50">
            {ocupado === 'actualizar' ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} Actualizar ahora</button>
        </div>
        <div className="mb-3 grid gap-2 rounded-xl border border-border bg-white p-3 sm:grid-cols-[1.2fr_0.8fr_0.9fr_1.2fr_auto]">
          <input className={campo} placeholder={nueva.tipo === 'tema' ? 'Tema como hashtag (ej.: inmobiliariaquito)' : 'Usuario de Instagram (ej.: speedy_devv)'} value={nueva.usuario} onChange={(e) => setNueva({ ...nueva, usuario: e.target.value })} />
          <select className={campo} value={nueva.tipo} onChange={(e) => setNueva({ ...nueva, tipo: e.target.value })}>
            <option value="referente">Referente (inspiración)</option><option value="competencia">Competencia</option><option value="tema">Tema (hashtag)</option>
          </select>
          <select className={campo} value={nueva.pilar} onChange={(e) => setNueva({ ...nueva, pilar: e.target.value })}>
            <option value="">Pilar…</option>{(d?.pilares || []).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
          <input className={campo} placeholder="Por qué la sigues (opcional)" value={nueva.nota} onChange={(e) => setNueva({ ...nueva, nota: e.target.value })} />
          <button type="button" disabled={!!ocupado || !nueva.usuario.trim()} onClick={() => accion({ accion: 'agregar', ...nueva, marca }, 'agregar', `Agregado al radar de ${marca}`).then(() => setNueva({ ...nueva, usuario: '', nota: '' }))}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-50">
            {ocupado === 'agregar' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Agregar</button>
        </div>
        <ListaPro<Cuenta> id={`radar-cuentas-${marca}`} items={d?.cuentas || []} clave={(c) => c.id} nombrePlural="cuentas" buscar={(c) => `${c.usuario} ${c.nombre || ''} ${c.nota || ''}`}
          filtros={[{ id: 'tipo', titulo: 'Tipo', botones: true, valor: (c) => (c.tipo === 'competencia' ? 'Competencia' : c.tipo === 'tema' ? 'Tema' : 'Referente') },
            { id: 'pilar', titulo: 'Pilar', valor: (c) => nombrePilar(c.pilar) }, { id: 'origen', titulo: 'Origen', valor: (c) => (c.origen === 'descubierta' ? 'Descubierta' : 'A mano') }]}
          columnas={[
            { id: 'usuario', titulo: 'Cuenta', render: (c) => <span><b>{c.tipo === 'tema' ? '#' : '@'}{c.usuario}</b>{c.nombre ? <span className="text-text-muted"> · {c.nombre}</span> : null}</span>, orden: (c) => c.usuario },
            { id: 'tipo', titulo: 'Tipo', render: (c) => (c.tipo === 'competencia' ? 'Competencia' : c.tipo === 'tema' ? 'Tema' : 'Referente'), ancho: '110px' },
            { id: 'pilar', titulo: 'Pilar', render: (c) => nombrePilar(c.pilar), ancho: '170px', ocultarMovil: true },
            { id: 'seguidores', titulo: 'Seguidores', render: (c) => num(c.seguidores), orden: (c) => c.seguidores, alinear: 'der', ancho: '110px' },
            { id: 'estado', titulo: 'Estado', render: (c) => (c.ultimo_error ? <span className="text-xs text-red-600">{c.ultimo_error}</span> : <span className="text-xs text-text-muted">Leída {fecha(c.actualizado_at)}</span>) },
          ]}
          acciones={(c) => <button type="button" title="Quitar del radar" onClick={() => { if (confirm(`¿Quitar @${c.usuario} del radar?`)) accion({ accion: 'quitar', id: c.id }, 'quitar', 'Cuenta quitada') }} className="text-red-600"><Trash2 size={14} /></button>}
          vacio={`Aún no hay cuentas en el radar de ${marca}.`} />
      </section>
    </div>
  )
}
