'use client'

// MARKETING → RADAR DE REFERENTES (Byron, 2026-10-26: «espiar cuentas referentes para tener contenido fresco, analizar la competencia y
// elevar nuestros estándares»). Las cuentas se leen con la vía oficial de Meta; lo que «pega» es una cuenta sobre likes y comentarios.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ExternalLink, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import ListaPro from '@/components/ListaPro'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import type { Lectura } from '@/lib/hoy-lectura'
import { MULTIPLO_PEGA, type Cuenta, type PublicacionLeida } from '@/lib/radar'

const campo = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'
const num = (n: number | null | undefined) => (n == null ? '—' : n.toLocaleString('es-EC'))
const veces = (n: number | null) => (n == null ? '—' : `${n.toLocaleString('es-EC', { maximumFractionDigits: 1 })}×`)
const FORMATO: Record<string, string> = { REELS: 'Reel', FEED: 'Foto', CAROUSEL_ALBUM: 'Carrusel', IMAGE: 'Foto', VIDEO: 'Video' }
const fecha = (f: string | null) => (f ? new Date(f).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' }) : '—')

export default function RadarPage() {
  const [cuentas, setCuentas] = useState<Cuenta[]>([])
  const [pubs, setPubs] = useState<PublicacionLeida[]>([])
  const [lecturas, setLecturas] = useState<Lectura[]>([])
  const [faltaSql, setFaltaSql] = useState(false)
  const [nueva, setNueva] = useState({ usuario: '', tipo: 'referente', nota: '', marca: '' })
  const [marcas, setMarcas] = useState<string[]>([])
  const [marcaSel, setMarcaSel] = useState('')   // la marca que se estudia ('' = todas)
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try {
      const r = await acaFetch<{ cuentas: Cuenta[]; publicaciones: PublicacionLeida[]; lecturas: Lectura[]; marcas?: string[]; falta_sql?: boolean }>(`/api/marketing/radar${marcaSel ? `?marca=${encodeURIComponent(marcaSel)}` : ''}`)
      setCuentas(r.cuentas); setPubs(r.publicaciones); setLecturas(r.lecturas); setMarcas(r.marcas || []); setFaltaSql(!!r.falta_sql)
    } catch (e) { toast.error((e as Error).message) }
  }, [marcaSel])
  useEffect(() => { cargar() }, [cargar])

  async function accion(body: Record<string, unknown>, que: string, ok: string) {
    setOcupado(que)
    try { await acaFetch('/api/marketing/radar', { body }); toast.success(ok); await cargar() } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  const pegan = useMemo(() => pubs.filter((p) => (p.veces ?? 0) >= MULTIPLO_PEGA), [pubs])

  return (
    <div>
      <PageHeader eyebrow="Marketing" title="Radar de referentes" subtitle="Las cuentas de Instagram que te inspiran o con las que compites, y lo que les está funcionando. Se actualiza solo cada día." />
      {faltaSql && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Falta pegar el SQL 068 en Supabase para guardar las cuentas del radar.</p>}
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-text-muted">Estudiar para <Ayuda termino="radar_marca" /></span>
        {['', ...marcas].map((m) => <button key={m || 'todas'} type="button" onClick={() => setMarcaSel(m)}
          className={`rounded-full border px-2.5 py-1 text-xs ${marcaSel === m ? 'border-accent text-accent' : 'border-border text-text-muted'}`}>{m || 'Todas las marcas'}</button>)}
      </div>
      <Lecturas items={lecturas} titulo="¿Qué sacar del radar?" />

      <div className="mb-6 grid gap-3 rounded-xl border border-border bg-white p-4">
        <p className="text-sm font-medium">Agregar una cuenta <Ayuda termino="radar_referentes" /></p>
        <div className="grid gap-2 sm:grid-cols-[1.2fr_0.8fr_1fr_1.2fr_auto]">
          <input className={campo} placeholder={nueva.tipo === 'tema' ? 'Tema como hashtag (ej.: inmobiliariaquito)' : 'Usuario de Instagram (ej.: speedy_devv)'} value={nueva.usuario} onChange={(e) => setNueva({ ...nueva, usuario: e.target.value })} />
          <select className={campo} value={nueva.tipo} onChange={(e) => setNueva({ ...nueva, tipo: e.target.value })}>
            <option value="referente">Referente (inspiración)</option>
            <option value="competencia">Competencia</option>
            <option value="tema">Tema (hashtag)</option>
          </select>
          <select className={campo} value={nueva.marca} onChange={(e) => setNueva({ ...nueva, marca: e.target.value })}>
            <option value="">Para todas las marcas (viralidad)</option>
            {marcas.map((m) => <option key={m} value={m}>Para {m}</option>)}
          </select>
          <input className={campo} placeholder="Por qué la sigues (opcional)" value={nueva.nota} onChange={(e) => setNueva({ ...nueva, nota: e.target.value })} />
          <button type="button" disabled={!!ocupado || !nueva.usuario.trim()} onClick={() => accion({ accion: 'agregar', ...nueva }, 'agregar', `Agregado al radar`).then(() => setNueva({ usuario: '', tipo: nueva.tipo, nota: '', marca: nueva.marca }))}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-50">
            {ocupado === 'agregar' ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Agregar</button>
        </div>
        <p className="text-[11px] text-text-muted">Solo cuentas de empresa o de creador: las cuentas personales Meta no las deja leer. Al agregarla se comprueba y se traen sus últimas 25 publicaciones.</p>
      </div>

      <section className="mb-8">
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-base font-semibold">Lo que está pegando <Ayuda termino="radar_pega" /></h2>
          <span className="text-xs text-text-muted">{pegan.length} de {pubs.length} publicaciones pasan de {MULTIPLO_PEGA} veces lo normal de su cuenta</span>
        </div>
        <ListaPro<PublicacionLeida> id="radar-publicaciones" items={pubs} clave={(p) => p.id} nombrePlural="publicaciones"
          buscar={(p) => `${p.usuario} ${p.texto || ''} ${p.palabra_clave || ''}`}
          ordenInicial={{ columna: 'veces', desc: true }}
          filtros={[{ id: 'pega', titulo: 'Rinde', botones: true, valor: (p) => ((p.veces ?? 0) >= MULTIPLO_PEGA ? 'Pega' : 'Normal'), orden: ['Pega', 'Normal'] },
            { id: 'tipo', titulo: 'Origen', valor: (p) => (p.tipo === 'competencia' ? 'Competencia' : p.tipo === 'tema' ? 'Tema' : 'Referente') },
            { id: 'formato', titulo: 'Formato', valor: (p) => FORMATO[p.formato || ''] || p.formato },
            { id: 'palabra', titulo: 'Pide comentar', valor: (p) => (p.palabra_clave ? 'Sí' : 'No') }]}
          columnas={[
            { id: 'veces', titulo: <>Frente a lo normal <Ayuda termino="radar_pega" /></>, render: (p) => <b className={(p.veces ?? 0) >= MULTIPLO_PEGA ? 'text-accent' : ''}>{veces(p.veces)}</b>, orden: (p) => p.veces, ancho: '120px' },
            { id: 'cuenta', titulo: 'Cuenta o tema', render: (p) => `${p.tipo === 'tema' ? '#' : '@'}${p.usuario}`, orden: (p) => p.usuario, ancho: '150px' },
            { id: 'gancho', titulo: <>Gancho <Ayuda termino="radar_gancho" /></>, render: (p) => <span className="line-clamp-2">{p.gancho || '—'}</span> },
            { id: 'palabra', titulo: 'Pide comentar', render: (p) => (p.palabra_clave ? <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent">{p.palabra_clave}</span> : '—'), ancho: '120px', ocultarMovil: true },
            { id: 'formato', titulo: 'Formato', render: (p) => FORMATO[p.formato || ''] || p.formato || '—', ancho: '90px', ocultarMovil: true },
            { id: 'inter', titulo: 'Likes + comentarios', render: (p) => `${num(p.likes)} + ${num(p.comentarios)}`, orden: (p) => p.interacciones, alinear: 'der', ancho: '150px', ocultarMovil: true },
            { id: 'fecha', titulo: 'Fecha', render: (p) => fecha(p.fecha), orden: (p) => p.fecha, ancho: '80px' },
          ]}
          acciones={(p) => p.enlace ? <a href={p.enlace} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">Ver <ExternalLink size={12} /></a> : null}
          vacio="Todavía no hay publicaciones: agrega cuentas arriba." />
      </section>

      <section>
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-base font-semibold">Cuentas del radar</h2>
          <button type="button" disabled={!!ocupado || !cuentas.length} onClick={() => accion({ accion: 'actualizar' }, 'actualizar', 'Radar actualizado')}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs disabled:opacity-50">
            {ocupado === 'actualizar' ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} Actualizar ahora</button>
        </div>
        <ListaPro<Cuenta> id="radar-cuentas" items={cuentas} clave={(c) => c.id} nombrePlural="cuentas" buscar={(c) => `${c.usuario} ${c.nombre || ''} ${c.nota || ''}`}
          filtros={[{ id: 'tipo', titulo: 'Tipo', botones: true, valor: (c) => (c.tipo === 'competencia' ? 'Competencia' : c.tipo === 'tema' ? 'Tema' : 'Referente') }]}
          columnas={[
            { id: 'usuario', titulo: 'Cuenta', render: (c) => <span><b>{c.tipo === 'tema' ? '#' : '@'}{c.usuario}</b>{c.nombre ? <span className="text-text-muted"> · {c.nombre}</span> : null}</span>, orden: (c) => c.usuario },
            { id: 'tipo', titulo: 'Tipo', render: (c) => (c.tipo === 'competencia' ? 'Competencia' : c.tipo === 'tema' ? 'Tema' : 'Referente'), ancho: '110px' },
            { id: 'marca', titulo: 'Para', render: (c) => c.marca || 'Todas', ancho: '170px', ocultarMovil: true },
            { id: 'seguidores', titulo: 'Seguidores', render: (c) => num(c.seguidores), orden: (c) => c.seguidores, alinear: 'der', ancho: '110px' },
            { id: 'estado', titulo: 'Estado', render: (c) => (c.ultimo_error ? <span className="text-xs text-red-600">{c.ultimo_error}</span> : <span className="text-xs text-text-muted">Leída {fecha(c.actualizado_at)}</span>) },
          ]}
          acciones={(c) => <button type="button" title="Quitar del radar" onClick={() => { if (confirm(`¿Quitar @${c.usuario} del radar?`)) accion({ accion: 'quitar', id: c.id }, 'quitar', 'Cuenta quitada') }} className="text-red-600"><Trash2 size={14} /></button>}
          vacio="Aún no sigues ninguna cuenta." />
      </section>
    </div>
  )
}
