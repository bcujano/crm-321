'use client'

// Lista de precios: todo lo que se vende (321, AiUDA y cursos), del más barato al más caro, con dónde se edita cada precio.
// Aquí no se edita nada: cada fila lleva a su único lugar (docs/47 §3). El vigía revisa que lo visible cuadre con esta lista.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ExternalLink, Loader2, Lock, ShieldCheck, Tags } from 'lucide-react'
import ListaPro from '@/components/ListaPro'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { getAuthHeaders } from '@/lib/auth-context'
import { MODALIDADES, type FilaPrecio, type Marca, type Modalidad } from '@/lib/precios/lista'
import type { Hallazgo } from '@/lib/precios/vigia'
import { lecturasPrecios, type RefMercado } from '@/lib/lecturas-precios'

const FUENTE: Record<FilaPrecio['fuente'], string> = { catalogo_321: 'Catálogo 321', catalogo_aiuda: 'Catálogo de AiUDA', academy_precios: 'Precios del curso' }
const MARCA_COLOR: Record<Marca, string> = { '321': 'bg-emerald-100 text-emerald-800', AiUDA: 'bg-violet-100 text-violet-800', 'Byron Cujano': 'bg-amber-100 text-amber-800', Academy: 'bg-sky-100 text-sky-800' }
const fecha = (f: string | null) => (f ? new Date(f).toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')

export default function ListaDePrecios() {
  const [filas, setFilas] = useState<FilaPrecio[] | null>(null)
  const [desde, setDesde] = useState('2026-11-01')
  const [mercado, setMercado] = useState<RefMercado[]>([])
  const [error, setError] = useState('')
  const [vigia, setVigia] = useState<{ hallazgos: Hallazgo[]; revisados: Record<string, number> } | null>(null)
  const [revisando, setRevisando] = useState(false)

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch('/api/precios', { headers: await getAuthHeaders() })
        const j = await r.json()
        if (!r.ok) throw new Error(j.error || 'No se pudo leer la lista')
        setFilas(j.filas); setMercado(j.mercado || []); if (j.vigentes_desde) setDesde(j.vigentes_desde)
      } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo leer la lista') }
    })()
  }, [])

  const revisar = async () => {
    setRevisando(true)
    try { const r = await fetch('/api/precios/vigia', { headers: await getAuthHeaders() }); if (r.ok) setVigia(await r.json()) } finally { setRevisando(false) }
  }

  const lecturas = useMemo(() => (filas ? lecturasPrecios(filas, { vigentesDesde: desde, hallazgos: vigia?.hallazgos, mercado }) : []), [filas, desde, vigia, mercado])

  if (error) return <p className="py-20 text-center text-sm text-red-600">{error}</p>
  if (!filas) return <div className="flex justify-center py-20"><Loader2 size={32} className="animate-spin text-orange-500" /></div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl"><Tags size={26} className="text-orange-500" /> Lista de precios <Ayuda termino="lista_precios" /></h1>
          <p className="mt-1 text-sm text-text-muted">Todo lo que vendemos, del más barato al más caro. Cada precio se cambia en un solo lugar y aquí se ve al instante.</p>
        </div>
        <button onClick={revisar} disabled={revisando} className="inline-flex items-center gap-2 self-start rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-60">
          {revisando ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />} Revisar precios visibles <Ayuda termino="vigia_precios" />
        </button>
      </div>

      <Lecturas items={lecturas} titulo="¿Qué hacer con esta lista?" className="rounded-xl border border-border bg-white p-5" />

      {vigia && (
        <div className={`rounded-xl border p-4 text-sm ${vigia.hallazgos.length ? 'border-amber-300 bg-amber-50' : 'border-emerald-300 bg-emerald-50'}`}>
          <p className="font-medium">{vigia.hallazgos.length ? `${vigia.hallazgos.length} precio(s) visibles no cuadran` : 'Todo lo visible cuadra con la lista'}</p>
          <p className="mt-1 text-xs text-text-muted">Revisado: agente de WhatsApp, {vigia.revisados.landings ?? 0} landings, {vigia.revisados.piezas ?? 0} piezas sin publicar, sitio de 321, {vigia.revisados.cargotectura ?? 0} módulos de cargotectura{vigia.revisados.cotiza ? ' y cotiza.321' : ' (cotiza.321 no respondió)'}.</p>
          {vigia.hallazgos.length > 0 && (
            <ul className="mt-3 space-y-2">
              {vigia.hallazgos.map((h, i) => (
                <li key={i} className="rounded-lg bg-white p-3">
                  <p className="font-medium">{h.enlace ? <Link href={h.enlace} className="hover:underline" target={h.enlace.startsWith('http') ? '_blank' : undefined}>{h.lugar}</Link> : h.lugar}</p>
                  <p className="text-xs text-text-muted">{h.detalle}</p>
                  <p className="mt-1 text-xs italic text-text-muted">«{h.texto.slice(0, 180)}»</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ListaPro<FilaPrecio>
        id="lista-precios" items={filas} clave={(f) => `${f.fuente}:${f.id}`} nombrePlural="precios" placeholderBuscar="Buscar producto o servicio…"
        buscar={(f) => `${f.nombre} ${f.categoria} ${f.marca} ${f.etiqueta}`}
        filtros={[
          { id: 'marca', titulo: 'Marca', botones: true, valor: (f) => f.marcas.join(' + '), orden: ['321', 'Byron Cujano', 'AiUDA', 'Academy'] },
          { id: 'modalidad', titulo: 'Cómo se cobra', valor: (f) => f.modalidad, etiqueta: (v) => MODALIDADES[v as Modalidad]?.nombre || v },
          { id: 'fuente', titulo: 'Dónde se edita', valor: (f) => f.fuente, etiqueta: (v) => FUENTE[v as FilaPrecio['fuente']] || v },
        ]}
        agrupar={[
          { id: 'marca', titulo: 'Marca', valor: (f) => f.marca },
          { id: 'modalidad', titulo: 'Cómo se cobra', valor: (f) => MODALIDADES[f.modalidad].nombre },
        ]}
        columnas={[
          { id: 'nombre', titulo: 'Producto o servicio', render: (f) => (
            <div className="min-w-0">
              <p className="font-medium">{f.nombre}</p>
              <p className="text-xs text-text-muted">{f.marcas.map((m) => <span key={m} className={`mr-1.5 rounded px-1.5 py-0.5 text-[11px] ${MARCA_COLOR[m]}`}>{m}</span>)}{f.categoria}</p>
            </div>) },
          { id: 'precio', titulo: 'Precio', render: (f) => <span className="tabular-nums">{f.etiqueta}</span> },
          { id: 'modalidad', titulo: <span className="inline-flex items-center gap-1">Cómo se cobra <Ayuda termino={MODALIDADES.fijo.ayuda} /></span>, ocultarMovil: true,
            render: (f) => <span className="inline-flex items-center gap-1 text-xs">{MODALIDADES[f.modalidad].nombre}<Ayuda termino={MODALIDADES[f.modalidad].ayuda} /></span> },
          { id: 'origen', titulo: 'De dónde sale', ocultarMovil: true, render: (f) => <span className="text-xs text-text-muted">{f.origen || 'Sin origen'}</span> },
          { id: 'fecha', titulo: 'Fijado', ocultarMovil: true, orden: (f) => f.fecha || '', render: (f) => <span className={`text-xs ${f.fecha && f.fecha.slice(0, 10) < desde ? 'text-amber-700' : 'text-text-muted'}`}>{fecha(f.fecha)}</span> },
          { id: 'editar', titulo: <span className="inline-flex items-center gap-1">Dónde se edita <Ayuda termino="donde_se_edita_precio" lado="izquierda" /></span>, render: (f) => f.calculado
            ? <span className="inline-flex items-center gap-1 text-xs text-text-muted" title="Se cambia en su cálculo y se vuelve a publicar"><Lock size={12} /> Cálculo de cargotectura <Ayuda termino="precio_calculado" lado="izquierda" /></span>
            : <Link href={f.editar} className="inline-flex items-center gap-1 text-xs text-orange-600 hover:underline">{FUENTE[f.fuente]} <ExternalLink size={12} /></Link> },
        ]}
      />
    </div>
  )
}
