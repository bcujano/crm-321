'use client'

// MARKETING → RECURSOS (Byron, 2026-11-19: «para cada recurso, regalo o lo que sea, una sola palabra clave»). El catálogo único de lo
// que se entrega a quien comenta: su palabra, qué se entrega, de qué marca es, qué producto vende al final, sus textos y sus preguntas.
// Las fábricas eligen de aquí y el agente responde con esto. Abajo, el resultado por recurso y a dónde va cada palabra vieja.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Loader2, Pencil, Plus, Archive, Undo2, X } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import ListaPro from '@/components/ListaPro'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { lecturasRecursos } from '@/lib/lecturas-recursos'
import { NOMBRE_TIPO, TIPOS_RECURSO, problemasDe, type Recurso, type TablaProducto } from '@/lib/marketing/recursos'
import type { FilaRecurso, PalabraVieja, PanelRecursos } from '@/lib/marketing/panel-recursos'
import type { Entregable } from '@/lib/entregables'

type Producto = { id: string; nombre: string; precio: string | null }
interface Datos {
  hayTabla: boolean; marcas: { id: string; nombre: string; cuenta: string }[]; recursos?: Recurso[]; entregables?: Entregable[]
  productos?: Record<TablaProducto, Producto[]>; panel?: PanelRecursos & { desde: string; sinCitas: boolean }; puedeEditar?: boolean
}
const campo = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'
const NOMBRE_TABLA: Record<TablaProducto, string> = { catalogo_aiuda: 'Catálogo de AiUDA', catalogo_321: 'Catálogo 321', academy_cursos: 'Cursos de Academy' }
const ESTADO: Record<string, { t: string; c: string }> = {
  aprobado: { t: 'Aprobado', c: 'bg-emerald-50 text-emerald-700' }, propuesta: { t: 'Propuesta', c: 'bg-amber-50 text-amber-700' },
  archivado: { t: 'Archivado', c: 'bg-surface-alt text-text-muted' }, asesor: { t: 'Sin recurso', c: 'bg-surface-alt text-text-muted' },
}
const usd = (n: number) => `$${Math.round(n).toLocaleString('es-EC')}`
const vacio: Partial<Recurso> = { palabra: '', nombre: '', tipo: 'ebook', marcas: [], preguntas: [], alias: [], entrega_tras_preguntas: true, respuesta_publica: '¡Listo! Te escribí por mensaje directo 📩' }

type Fila = FilaRecurso & { recurso?: Recurso }

export default function RecursosPage() {
  const [d, setD] = useState<Datos | null>(null)
  const [edit, setEdit] = useState<Partial<Recurso> | null>(null)
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try { setD(await acaFetch<Datos>('/api/marketing/recursos')) } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const recursos = d?.recursos || []
  const marcaNombre = useCallback((id: string) => d?.marcas.find((m) => m.id === id)?.nombre || 'marca sin ficha', [d])
  const producto = useCallback((r: Partial<Recurso>) => {
    if (!r.producto_tabla || !r.producto_id) return null
    return d?.productos?.[r.producto_tabla]?.find((p) => p.id === r.producto_id) || null
  }, [d])
  const filas: Fila[] = useMemo(() => (d?.panel?.filas || []).map((f) => ({ ...f, recurso: recursos.find((r) => r.id === f.clave) })), [d, recursos])

  const accion = async (accion: string, r: Partial<Recurso>) => {
    setOcupado(`${accion}:${r.id || 'nuevo'}`)
    try {
      await acaFetch('/api/marketing/recursos', { body: { accion, recurso: r } })
      toast.success(accion === 'aprobar' ? `${r.palabra} aprobado: desde ahora responde así` : accion === 'archivar' ? 'Archivado' : accion === 'propuesta' ? 'Vuelve a propuesta: deja de responder' : 'Guardado')
      setEdit(null); await cargar()
    } catch (e) { toast.error((e as Error).message) } finally { setOcupado('') }
  }

  if (!d) return <div className="p-6 text-sm text-text-muted"><Loader2 className="mr-2 inline animate-spin" size={16} />Cargando el catálogo…</div>
  if (!d.hayTabla) return (
    <div className="p-4 sm:p-6">
      <PageHeader eyebrow="Marketing" title="Recursos y palabras clave" />
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        El catálogo todavía no está activo. Byron: pega <b>sql/114_recursos_palabra_clave.sql</b> en el editor SQL de Supabase y vuelve a abrir esta pantalla. Trae la propuesta inicial lista para revisar.
      </div>
    </div>
  )
  const p = d.panel!
  const lecturas = lecturasRecursos(p, recursos)
  const enEdicion = edit ? problemasDe(edit, recursos, { paraAprobar: true }) : []

  return (
    <div className="p-4 sm:p-6">
      <PageHeader eyebrow="Marketing" title={<>Recursos y palabras clave <Ayuda termino="recurso_palabra" /></>}
        subtitle="Una palabra por recurso. Las fábricas eligen de aquí y el agente responde con esto. Una propuesta no cambia nada hasta que la apruebas."
        actions={d.puedeEditar ? <button onClick={() => setEdit({ ...vacio })} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-sm text-white"><Plus size={15} />Nuevo recurso</button> : undefined} />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Piezas con palabra', p.totales.piezas], ['Palabras distintas usadas', p.totales.palabras], ['Piezas que entregan un recurso', `${p.totales.piezas ? Math.round((p.totales.conRecurso / p.totales.piezas) * 100) : 0} %`], ['Recursos aprobados', recursos.filter((r) => r.estado === 'aprobado').length]].map(([t, v]) => (
          <div key={String(t)} className="rounded-xl border border-border bg-white p-3"><p className="text-xs text-text-muted">{t}</p><p className="text-xl font-semibold">{v}</p></div>
        ))}
      </div>
      <Lecturas items={lecturas} />

      <h2 className="mb-2 mt-6 font-display text-lg">Catálogo y resultado por recurso <Ayuda termino="recurso_panel" /></h2>
      <p className="mb-2 text-xs text-text-muted">Desde el 20 de octubre. {p.sinCitas ? 'Las reuniones no se pudieron leer: la columna queda sin dato.' : ''} Los dólares son cobros pagados de esas personas; las ventas cerradas sin cobro registrado no aparecen.</p>
      <ListaPro<Fila> id="marketing-recursos" items={filas} clave={(f) => f.clave} nombrePlural="recursos"
        buscar={(f) => `${f.palabra || ''} ${f.nombre} ${(f.recurso?.alias || []).join(' ')}`}
        filtros={[{ id: 'estado', titulo: 'Estado', botones: true, valor: (f) => ESTADO[f.estado].t, orden: ['Aprobado', 'Propuesta', 'Sin recurso'] },
          { id: 'marca', titulo: 'Marca', valor: (f) => (f.recurso ? f.recurso.marcas.map(marcaNombre).join(' y ') || 'Sin marca' : f.nombre.replace(/^Asesor de /, '')) }]}
        columnas={[
          { id: 'palabra', titulo: 'Palabra', render: (f) => <b>{f.palabra || '—'}</b>, orden: (f) => f.palabra || 'ZZZ', ancho: '130px' },
          { id: 'nombre', titulo: 'Qué se entrega', render: (f) => <span>{f.nombre}{f.recurso && <span className="block text-xs text-text-muted">{NOMBRE_TIPO[f.recurso.tipo]} · {f.recurso.marcas.map(marcaNombre).join(' y ') || 'sin marca'}{producto(f.recurso) ? ` · vende ${producto(f.recurso)!.nombre}${producto(f.recurso)!.precio ? ` (${producto(f.recurso)!.precio})` : ''}` : ' · sin producto'}</span>}{f.recurso?.nota && <span className="block text-xs text-amber-700">{f.recurso.nota}</span>}</span> },
          { id: 'estado', titulo: 'Estado', render: (f) => <span className={`rounded-full px-2 py-0.5 text-xs ${ESTADO[f.estado].c}`}>{ESTADO[f.estado].t}</span>, ancho: '110px' },
          { id: 'piezas', titulo: 'Piezas', render: (f) => f.piezas, orden: (f) => f.piezas, alinear: 'der', ancho: '80px' },
          { id: 'comentarios', titulo: 'Comentarios', render: (f) => f.comentarios, orden: (f) => f.comentarios, alinear: 'der', ancho: '100px', ocultarMovil: true },
          { id: 'personas', titulo: 'Personas', render: (f) => f.personas, orden: (f) => f.personas, alinear: 'der', ancho: '90px' },
          { id: 'wa', titulo: 'Con WhatsApp', render: (f) => f.conWhatsapp, orden: (f) => f.conWhatsapp, alinear: 'der', ancho: '110px', ocultarMovil: true },
          { id: 'reunion', titulo: 'Reunión', render: (f) => (p.sinCitas ? 'sin dato' : f.conReunion), orden: (f) => f.conReunion, alinear: 'der', ancho: '90px', ocultarMovil: true },
          { id: 'usd', titulo: 'Pagado', render: (f) => (f.dolares ? <b>{usd(f.dolares)}</b> : '$0'), orden: (f) => f.dolares, alinear: 'der', ancho: '100px' },
        ]}
        acciones={(f) => f.recurso && d.puedeEditar ? <span className="inline-flex items-center gap-2">
          <button title="Editar" onClick={() => setEdit({ ...f.recurso! })} className="text-text-muted hover:text-text"><Pencil size={15} /></button>
          {f.recurso.estado === 'propuesta' && <button title="Aprobar" disabled={!!ocupado} onClick={() => accion('aprobar', f.recurso!)} className="text-emerald-700"><Check size={16} /></button>}
          {f.recurso.estado === 'aprobado' && <button title="Volver a propuesta (deja de responder)" disabled={!!ocupado} onClick={() => accion('propuesta', f.recurso!)} className="text-text-muted"><Undo2 size={15} /></button>}
          <button title="Archivar" disabled={!!ocupado} onClick={() => confirm(`¿Archivar ${f.recurso!.palabra}? Deja de responder y su palabra queda libre.`) && accion('archivar', f.recurso!)} className="text-text-muted"><Archive size={15} /></button>
        </span> : null} />

      <h2 className="mb-2 mt-8 font-display text-lg">Palabras viejas: a dónde responden <Ayuda termino="recurso_palabras_viejas" /></h2>
      <p className="mb-2 text-xs text-text-muted">Cada palabra que usaron las piezas desde el 20 de octubre. Las que no tienen recurso van al asesor de su marca, como siempre.</p>
      <ListaPro<PalabraVieja> id="marketing-recursos-viejas" items={p.viejas} clave={(v) => v.palabra} nombrePlural="palabras" buscar={(v) => `${v.palabra} ${v.recurso || ''}`}
        filtros={[{ id: 'destino', titulo: 'Responde con', botones: true, valor: (v) => (v.recurso ? 'Un recurso' : 'Asesor de su marca'), orden: ['Un recurso', 'Asesor de su marca'] }]}
        ordenInicial={{ columna: 'piezas', desc: true }}
        columnas={[
          { id: 'palabra', titulo: 'Palabra', render: (v) => <b>{v.palabra}</b>, orden: (v) => v.palabra, ancho: '150px' },
          { id: 'piezas', titulo: 'Piezas', render: (v) => v.piezas, orden: (v) => v.piezas, alinear: 'der', ancho: '80px' },
          { id: 'marcas', titulo: 'Marca', render: (v) => v.marcas.join(', ') || '—', ocultarMovil: true },
          { id: 'destino', titulo: 'Responde con', render: (v) => (v.recurso ? <span><b>{v.recurso}</b> <span className="text-xs text-text-muted">({v.via})</span>{recursos.find((r) => r.palabra === v.recurso)?.estado !== 'aprobado' && <span className="text-xs text-amber-700"> · cuando se apruebe</span>}</span> : <span className="text-text-muted">Asesor de su marca</span>) },
        ]} />

      {edit && <Editor r={edit} setR={setEdit} d={d} problemas={enEdicion} ocupado={!!ocupado} guardar={(a) => accion(a, edit)} />}
    </div>
  )
}

function Editor({ r, setR, d, problemas, ocupado, guardar }: { r: Partial<Recurso>; setR: (r: Partial<Recurso> | null) => void; d: Datos; problemas: string[]; ocupado: boolean; guardar: (a: 'guardar' | 'aprobar') => void }) {
  const s = (c: Partial<Recurso>) => setR({ ...r, ...c })
  const prods = r.producto_tabla ? d.productos?.[r.producto_tabla] || [] : []
  const lineas = (x: string) => x.split('\n').map((y) => y.trim()).filter(Boolean)
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-3 sm:p-8" onClick={() => setR(null)}>
      <div className="w-full max-w-2xl rounded-2xl bg-white p-4 shadow-xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h3 className="font-display text-xl">{r.id ? `Editar ${r.palabra}` : 'Nuevo recurso'}</h3><button onClick={() => setR(null)}><X size={18} /></button></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs text-text-muted">Palabra clave (una sola, sin tildes)<input className={campo} value={r.palabra || ''} onChange={(e) => s({ palabra: e.target.value.toUpperCase() })} placeholder="PROMPTING" /></label>
          <label className="grid gap-1 text-xs text-text-muted">Qué se entrega<select className={campo} value={r.tipo} onChange={(e) => s({ tipo: e.target.value as Recurso['tipo'] })}>{TIPOS_RECURSO.map((t) => <option key={t} value={t}>{NOMBRE_TIPO[t]}</option>)}</select></label>
          <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Nombre del recurso<input className={campo} value={r.nombre || ''} onChange={(e) => s({ nombre: e.target.value })} placeholder="Taller de Prompting" /></label>
          <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Entregable que ya existe en el sistema
            <select className={campo} value={r.entregable_id || ''} onChange={(e) => s({ entregable_id: e.target.value || null })}>
              <option value="">— Ninguno (usa el enlace de abajo o es una reunión) —</option>
              {(d.entregables || []).map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select></label>
          <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">O un enlace propio (https://… o /ruta en el CRM)<input className={campo} value={r.url || ''} onChange={(e) => s({ url: e.target.value || null })} placeholder="/byroncujano/regalo-diagnostico" /></label>
          <fieldset className="grid gap-1 text-xs text-text-muted sm:col-span-2"><legend className="mb-1">Marcas que lo ofrecen</legend>
            <div className="flex flex-wrap gap-3">{d.marcas.map((m) => <label key={m.id} className="inline-flex items-center gap-1.5 text-sm text-text"><input type="checkbox" checked={(r.marcas || []).includes(m.id)} onChange={(e) => s({ marcas: e.target.checked ? [...(r.marcas || []), m.id] : (r.marcas || []).filter((x) => x !== m.id) })} />{m.nombre}</label>)}</div>
          </fieldset>
          <label className="grid gap-1 text-xs text-text-muted"><span>Producto que vende al final <Ayuda termino="recurso_producto" /></span>
            <select className={campo} value={r.producto_tabla || ''} onChange={(e) => s({ producto_tabla: (e.target.value || null) as TablaProducto | null, producto_id: null })}>
              <option value="">— Catálogo —</option>{(Object.keys(NOMBRE_TABLA) as TablaProducto[]).map((t) => <option key={t} value={t}>{NOMBRE_TABLA[t]}</option>)}
            </select></label>
          <label className="grid gap-1 text-xs text-text-muted"><span>&nbsp;</span>
            <select className={campo} value={r.producto_id || ''} onChange={(e) => s({ producto_id: e.target.value || null })} disabled={!r.producto_tabla}>
              <option value="">— Producto —</option>{prods.map((x) => <option key={x.id} value={x.id}>{x.nombre}{x.precio ? ` · ${x.precio}` : ' · sin precio'}</option>)}
            </select></label>
          <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Respuesta pública al comentario<input className={campo} value={r.respuesta_publica || ''} onChange={(e) => s({ respuesta_publica: e.target.value })} /></label>
          <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Mensaje privado (conviene que termine con la primera pregunta)<textarea rows={3} className={campo} value={r.mensaje_privado || ''} onChange={(e) => s({ mensaje_privado: e.target.value })} /></label>
          <label className="grid gap-1 text-xs text-text-muted sm:col-span-2"><span>Preguntas de calificación (una por línea, máx. 2) <Ayuda termino="recurso_preguntas" /></span><textarea rows={2} className={campo} value={(r.preguntas || []).join('\n')} onChange={(e) => s({ preguntas: e.target.value.split('\n').slice(0, 2) })} onBlur={(e) => s({ preguntas: lineas(e.target.value).slice(0, 2) })} /></label>
          <label className="inline-flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={r.entrega_tras_preguntas !== false} onChange={(e) => s({ entrega_tras_preguntas: e.target.checked })} />Entregar después de las preguntas (en 321 lo hace el agente de redes)</label>
          <label className="grid gap-1 text-xs text-text-muted sm:col-span-2"><span>Palabras viejas que responden con este recurso (separadas por coma) <Ayuda termino="recurso_palabras_viejas" /></span><input className={campo} value={(r.alias || []).join(', ')} onChange={(e) => s({ alias: e.target.value.split(',').map((x) => x.trim().toUpperCase()) })} onBlur={(e) => s({ alias: e.target.value.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean) })} /></label>
          <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Nota<input className={campo} value={r.nota || ''} onChange={(e) => s({ nota: e.target.value })} /></label>
        </div>
        {problemas.length > 0 && <ul className="mt-3 list-disc rounded-lg bg-amber-50 p-3 pl-7 text-xs text-amber-900">{problemas.map((x) => <li key={x}>{x}</li>)}</ul>}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button onClick={() => setR(null)} className="rounded-lg border border-border px-3 py-2 text-sm">Cancelar</button>
          <button disabled={ocupado} onClick={() => guardar('guardar')} className="rounded-lg border border-border px-3 py-2 text-sm">{r.estado === 'aprobado' ? 'Guardar cambios' : 'Guardar como propuesta'}</button>
          {r.estado !== 'aprobado' && <button disabled={ocupado || problemas.length > 0} onClick={() => guardar('aprobar')} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm text-white disabled:opacity-50">Aprobar: responder así desde ya</button>}
        </div>
      </div>
    </div>
  )
}
