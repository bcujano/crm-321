'use client'

// MARKETING → LÍNEAS Y OFERTAS (dirección general 2026-11-22 (3); Byron: «necesito esas tablas/matrices de lo que establecemos como líneas
// y contenido en mi sistema… que pueda editar para agregar o eliminar líneas, ofertas, etc., y con eso trabaja la fábrica»). La matriz única
// de la fábrica: marca → líneas (público, peso, encuesta) → ofertas (palabra única, regalo, privado, preguntas, producto), la mezcla de
// intenciones, «Generar» por línea u oferta y el resultado de cada una. Antes «Recursos y palabras clave» (misma pantalla, mejorada).
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Archive, Check, Loader2, Pencil, Plus, Sparkles, Trash2, Undo2, X } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { MarcasCuentas } from '@/app/marketing/animaciones/MarcasCuentas'
import { Lecturas } from '@/components/Lecturas'
import ListaPro from '@/components/ListaPro'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { lecturasLineas, lecturasRecursos } from '@/lib/lecturas-recursos'
import { NOMBRE_TIPO, TIPOS_RECURSO, problemasDe, type Recurso, type TablaProducto } from '@/lib/marketing/recursos'
import { INTENCIONES, INTENCION_INFO, type Intencion } from '@/lib/marketing/intencion'
import type { FilaLinea, FilaRecurso, PalabraVieja, PanelRecursos } from '@/lib/marketing/panel-recursos'
import type { LineaConOfertas, MatrizMarca } from '@/lib/marketing/lineas-ofertas'
import type { Entregable } from '@/lib/entregables'

type Producto = { id: string; nombre: string; precio: string | null }
interface Datos {
  hayTabla: boolean; hayLineas?: boolean; marcas: { id: string; nombre: string; cuenta: string }[]; matriz?: MatrizMarca[]; recursos?: Recurso[]; entregables?: Entregable[]
  productos?: Record<TablaProducto, Producto[]>; panel?: PanelRecursos & { desde: string; sinCitas: boolean }; puedeEditar?: boolean
}
const campo = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'
const boton = 'inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs hover:bg-surface-alt disabled:opacity-50'
const NOMBRE_TABLA: Record<TablaProducto, string> = { catalogo_aiuda: 'Catálogo de AiUDA', catalogo_321: 'Catálogo 321', academy_cursos: 'Cursos de Academy' }
const ESTADO: Record<string, { t: string; c: string }> = {
  aprobado: { t: 'Aprobada', c: 'bg-emerald-50 text-emerald-700' }, propuesta: { t: 'Propuesta', c: 'bg-amber-50 text-amber-700' },
  archivado: { t: 'Archivada', c: 'bg-surface-alt text-text-muted' }, activa: { t: 'Activa', c: 'bg-emerald-50 text-emerald-700' },
  archivada: { t: 'Archivada', c: 'bg-surface-alt text-text-muted' }, aprobada: { t: 'Aprobada', c: 'bg-emerald-50 text-emerald-700' },
}
const usd = (n: number) => `$${Math.round(n).toLocaleString('es-EC')}`
const num = (n: number) => n.toLocaleString('es-EC')
const vacioRes: Omit<FilaLinea, 'clave'> = { piezas: 0, publicadas: 0, alcance: 0, comentarios: 0, personas: 0, conWhatsapp: 0, conReunion: 0, pagaron: 0, dolares: 0 }
const Estado = ({ e }: { e: string }) => <span className={`rounded-full px-2 py-0.5 text-xs ${(ESTADO[e] || ESTADO.propuesta).c}`}>{(ESTADO[e] || ESTADO.propuesta).t}</span>

type Generar = { linea: LineaConOfertas; oferta?: Recurso; tipo: 'reel' | 'carrusel' | 'historia'; cantidad: number }
type Oferta = Recurso & { res: FilaRecurso | undefined; lineaNombre: string }

function LineasYOfertas({ incrustada }: { incrustada?: boolean }) {
  const [d, setD] = useState<Datos | null>(null)
  const [marcaSel, setMarcaSel] = useState('')
  const [editOferta, setEditOferta] = useState<Partial<Recurso> | null>(null)
  const [editLinea, setEditLinea] = useState<Partial<LineaConOfertas> | null>(null)
  const [gen, setGen] = useState<Generar | null>(null)
  const [mezcla, setMezcla] = useState<Record<string, number>>({})
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try { setD(await acaFetch<Datos>('/api/marketing/recursos')) } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])
  const matriz = useMemo(() => (d?.matriz || []).filter((m) => m.lineas.length || m.sinLinea.length), [d])
  useEffect(() => { if (!marcaSel && matriz[0]) setMarcaSel(matriz[0].marca_id) }, [matriz, marcaSel])
  const m = matriz.find((x) => x.marca_id === marcaSel)
  useEffect(() => { setMezcla(m?.mezcla ? Object.fromEntries(INTENCIONES.map((i) => [i, Number(m.mezcla![i]) || 0])) : {}) }, [m])

  const recursos = d?.recursos || []
  const marcaNombre = useCallback((id: string) => d?.marcas.find((x) => x.id === id)?.nombre || 'marca sin ficha', [d])
  const producto = useCallback((r: Partial<Recurso>) => (r.producto_tabla && r.producto_id ? d?.productos?.[r.producto_tabla]?.find((p) => p.id === r.producto_id) || null : null), [d])
  const resRecurso = useCallback((id: string) => d?.panel?.filas.find((f) => f.clave === id), [d])
  const resLinea = useCallback((clave: string) => ({ clave, ...vacioRes, ...(d?.panel?.porLinea?.[`${marcaSel}:${clave}`] || {}) }), [d, marcaSel])

  const ofertas: Oferta[] = useMemo(() => !m ? [] : [...m.lineas.flatMap((l) => l.ofertas.map((o) => ({ ...o, res: resRecurso(o.id), lineaNombre: l.nombre }))),
    ...m.sinLinea.map((o) => ({ ...o, res: resRecurso(o.id), lineaNombre: 'Sin línea' }))], [m, resRecurso])

  const enviar = async (body: Record<string, unknown>, ok: string, cerrar?: () => void) => {
    setOcupado(String(body.accion))
    try { const r = await acaFetch<{ aviso?: string | null }>('/api/marketing/recursos', { body }); toast.success(r?.aviso ? `${ok} ${r.aviso}` : ok); cerrar?.(); await cargar() }
    catch (e) { toast.error((e as Error).message) } finally { setOcupado('') }
  }

  if (!d) return <div className="p-6 text-sm text-text-muted"><Loader2 className="mr-2 inline animate-spin" size={16} />Cargando la matriz…</div>
  if (!d.hayTabla) return (
    <div className="p-4 sm:p-6">
      {!incrustada && <PageHeader eyebrow="Marketing" title="ADN de Marca" />}
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Falta activar las ofertas: Byron pega <b>sql/114_recursos_palabra_clave.sql</b> en el editor SQL de Supabase.</div>
    </div>
  )
  const p = d.panel!
  const puede = !!d.puedeEditar
  const sumaMezcla = INTENCIONES.reduce((s, i) => s + (Number(mezcla[i]) || 0), 0)
  const lecturas = [...(m ? lecturasLineas(m, p.porLinea || {}) : []), ...lecturasRecursos(p, recursos)]

  return (
    <div className="p-4 sm:p-6">
      {!incrustada && <PageHeader eyebrow="Marketing" title={<>ADN de Marca <Ayuda termino="oferta_linea" /></>}
        subtitle="La matriz con la que trabaja la fábrica: cada marca, sus líneas, la oferta de cada línea con su palabra única y la mezcla de intenciones. Una propuesta no cambia nada hasta que la apruebas." />}

      {!d.hayLineas && <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Las líneas se están leyendo de la ficha de cada marca. Para editarlas aquí, Byron pega <b>sql/116_lineas_y_ofertas.sql</b> en Supabase.</div>}

      <div className="mb-4 flex flex-wrap gap-2">
        {matriz.map((x) => <button key={x.marca_id} onClick={() => setMarcaSel(x.marca_id)} className={`rounded-full px-3 py-1.5 text-sm ${x.marca_id === marcaSel ? 'bg-accent text-white' : 'border border-border bg-white'}`}>{x.marca}{x.cuenta ? ` · ${x.cuenta}` : ''}</button>)}
      </div>

      {m && <>
        {m.avisos.length > 0 && <ul className="mb-4 list-disc rounded-xl border border-amber-200 bg-amber-50 p-3 pl-7 text-sm text-amber-900">{m.avisos.map((a) => <li key={a}>{a}</li>)}</ul>}
        <Lecturas items={lecturas} />

        {/* Mezcla de intenciones */}
        <div className="mb-6 rounded-xl border border-border bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg">Mezcla de intenciones <Ayuda termino="mezcla_intenciones" /> {m.mezcla && <Estado e={m.mezcla.estado} />}</h2>
            <span className={`text-sm ${Math.round(sumaMezcla) === 100 ? 'text-text-muted' : 'text-amber-700'}`}>Suma {num(sumaMezcla)} %</span>
          </div>
          {!m.mezcla && !d.hayLineas ? <p className="text-sm text-text-muted">Sin datos: la mezcla se guarda aquí cuando esté pegado sql/116.</p> : <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {INTENCIONES.map((i) => <label key={i} className="grid gap-1 text-xs text-text-muted">{INTENCION_INFO[i as Intencion].nombre} %
                <input type="number" min={0} max={100} disabled={!puede} className={campo} value={mezcla[i] ?? 0} onChange={(e) => setMezcla({ ...mezcla, [i]: Number(e.target.value) })} /></label>)}
            </div>
            {puede && <div className="mt-3 flex flex-wrap gap-2">
              <button className={boton} disabled={!!ocupado} onClick={() => enviar({ accion: 'guardar_mezcla', mezcla: { marca_id: m.marca_id, ...mezcla } }, 'Mezcla guardada')}>Guardar</button>
              {m.mezcla?.estado !== 'aprobada' && <button className={`${boton} border-emerald-300 text-emerald-700`} disabled={!!ocupado || Math.round(sumaMezcla) !== 100} onClick={() => enviar({ accion: 'aprobar_mezcla', mezcla: { marca_id: m.marca_id, ...mezcla } }, 'Mezcla aprobada')}><Check size={13} />Aprobar</button>}
            </div>}
          </>}
        </div>

        {/* Líneas */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="font-display text-lg">Líneas de {m.marca} <Ayuda termino="linea_negocio" /> <span className="text-sm font-normal text-text-muted">· peso <Ayuda termino="linea_peso" /></span></h2>
          {puede && d.hayLineas && <button className={boton} onClick={() => setEditLinea({ marca_id: m.marca_id, nombre: '', peso: 0, estado: 'propuesta' })}><Plus size={13} />Nueva línea</button>}
        </div>
        <ListaPro<LineaConOfertas> id={`lineas-${m.marca_id}`} items={m.lineas} clave={(l) => l.id || l.clave} nombrePlural="líneas" buscar={(l) => `${l.nombre} ${l.publico || ''} ${l.ofertas.map((o) => o.palabra).join(' ')}`}
          filtros={[{ id: 'estado', titulo: 'Estado', botones: true, valor: (l) => ESTADO[l.estado].t, orden: ['Activa', 'Propuesta', 'Archivada'] }]}
          columnas={[
            { id: 'nombre', titulo: 'Línea', render: (l) => <span><b>{l.nombre}</b><span className="block text-xs text-text-muted">{l.publico || '—'}</span>{l.encuesta && <span className="block text-xs text-text-muted">Encuesta: {l.encuesta}</span>}</span> },
            { id: 'peso', titulo: 'Peso', render: (l) => <span className={l.peso > 40 ? 'text-amber-700' : ''}>{d.hayLineas ? `${num(l.peso)} %` : '—'}</span>, orden: (l) => l.peso, alinear: 'der', ancho: '80px' },
            { id: 'ofertas', titulo: 'Palabras', render: (l) => l.ofertas.map((o) => <span key={o.id} className={`mr-1 inline-block rounded px-1.5 text-xs ${o.estado === 'aprobado' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{o.palabra}</span>), ancho: '180px' },
            { id: 'estado', titulo: 'Estado', render: (l) => <Estado e={l.estado} />, ancho: '100px' },
            { id: 'piezas', titulo: 'Piezas', render: (l) => `${resLinea(l.clave).publicadas}/${resLinea(l.clave).piezas}`, orden: (l) => resLinea(l.clave).piezas, alinear: 'der', ancho: '80px' },
            { id: 'alcance', titulo: 'Alcance', render: (l) => num(resLinea(l.clave).alcance), orden: (l) => resLinea(l.clave).alcance, alinear: 'der', ancho: '90px', ocultarMovil: true },
            { id: 'personas', titulo: 'Personas', render: (l) => resLinea(l.clave).personas, orden: (l) => resLinea(l.clave).personas, alinear: 'der', ancho: '80px' },
            { id: 'reunion', titulo: 'Reunión', render: (l) => (p.sinCitas ? 'sin dato' : resLinea(l.clave).conReunion), alinear: 'der', ancho: '80px', ocultarMovil: true },
            { id: 'usd', titulo: 'Pagado', render: (l) => usd(resLinea(l.clave).dolares), orden: (l) => resLinea(l.clave).dolares, alinear: 'der', ancho: '90px' },
          ]}
          acciones={(l) => puede ? <span className="inline-flex items-center gap-2">
            {l.estado !== 'archivada' && <button title="Generar piezas de esta línea" onClick={() => setGen({ linea: l, tipo: 'reel', cantidad: 3 })} className="text-accent"><Sparkles size={15} /></button>}
            {d.hayLineas && l.id && <>
              <button title="Editar línea" onClick={() => setEditLinea({ ...l })} className="text-text-muted hover:text-text"><Pencil size={15} /></button>
              <button title="Nueva oferta en esta línea" onClick={() => setEditOferta({ palabra: '', nombre: '', tipo: 'ebook', marcas: [m.marca_id], linea_id: l.id, preguntas: [], alias: [], entrega_tras_preguntas: true, respuesta_publica: '¡Listo! Te escribí por mensaje directo 📩' })} className="text-text-muted hover:text-text"><Plus size={15} /></button>
              {l.estado !== 'activa' && <button title="Activar" disabled={!!ocupado} onClick={() => enviar({ accion: 'linea_estado', linea: { id: l.id, estado: 'activa' } }, `${l.nombre} activa`)} className="text-emerald-700"><Check size={15} /></button>}
              {l.estado !== 'archivada' && <button title="Archivar" disabled={!!ocupado} onClick={() => confirm(`¿Archivar la línea ${l.nombre}? Sus piezas dejan de pedir palabra.`) && enviar({ accion: 'linea_estado', linea: { id: l.id, estado: 'archivada' } }, 'Línea archivada')} className="text-text-muted"><Archive size={15} /></button>}
              {!l.ofertas.length && <button title="Borrar" disabled={!!ocupado} onClick={() => confirm(`¿Borrar la línea ${l.nombre}? No se puede deshacer.`) && enviar({ accion: 'borrar_linea', linea: { id: l.id } }, 'Línea borrada')} className="text-red-600"><Trash2 size={15} /></button>}
            </>}
          </span> : null} />

        {/* Ofertas */}
        <h2 className="mb-2 mt-8 font-display text-lg">Ofertas de {m.marca} <Ayuda termino="oferta_linea" /></h2>
        <p className="mb-2 text-xs text-text-muted">Desde el 20 de octubre. {p.sinCitas ? 'Las reuniones no se pudieron leer.' : ''} «Pagado» son cobros pagados de esas personas; las ventas cerradas sin cobro registrado no aparecen.</p>
        <ListaPro<Oferta> id={`ofertas-${m.marca_id}`} items={ofertas} clave={(o) => o.id} nombrePlural="ofertas"
          buscar={(o) => `${o.palabra} ${o.nombre} ${o.alias.join(' ')} ${o.lineaNombre}`}
          agrupar={[{ id: 'linea', titulo: 'Línea', valor: (o) => o.lineaNombre }]} agruparInicial="linea"
          filtros={[{ id: 'estado', titulo: 'Estado', botones: true, valor: (o) => ESTADO[o.estado].t, orden: ['Aprobada', 'Propuesta'] }]}
          columnas={[
            { id: 'palabra', titulo: 'Palabra', render: (o) => <span><b>{o.palabra}</b>{o.alias.length > 0 && <span className="block text-xs text-text-muted">antes: {o.alias.join(', ')}</span>}</span>, orden: (o) => o.palabra, ancho: '150px' },
            { id: 'regalo', titulo: 'Regalo y producto', render: (o) => <span>{o.nombre}<span className="block text-xs text-text-muted">{NOMBRE_TIPO[o.tipo]}{producto(o) ? ` · termina en ${producto(o)!.nombre}${producto(o)!.precio ? ` (${producto(o)!.precio})` : ''}` : ' · sin producto'}</span>{o.nota && <span className="block text-xs text-amber-700">{o.nota}</span>}</span> },
            { id: 'estado', titulo: 'Estado', render: (o) => <Estado e={o.estado} />, ancho: '100px' },
            { id: 'piezas', titulo: 'Piezas', render: (o) => `${o.res?.publicadas || 0}/${o.res?.piezas || 0}`, orden: (o) => o.res?.piezas || 0, alinear: 'der', ancho: '80px' },
            { id: 'coment', titulo: 'Comentarios', render: (o) => o.res?.comentarios || 0, orden: (o) => o.res?.comentarios || 0, alinear: 'der', ancho: '100px', ocultarMovil: true },
            { id: 'personas', titulo: 'Personas', render: (o) => o.res?.personas || 0, orden: (o) => o.res?.personas || 0, alinear: 'der', ancho: '80px' },
            { id: 'wa', titulo: 'WhatsApp', render: (o) => o.res?.conWhatsapp || 0, alinear: 'der', ancho: '90px', ocultarMovil: true },
            { id: 'usd', titulo: 'Pagado', render: (o) => usd(o.res?.dolares || 0), orden: (o) => o.res?.dolares || 0, alinear: 'der', ancho: '90px' },
          ]}
          acciones={(o) => puede ? <span className="inline-flex items-center gap-2">
            {(() => { const l = m.lineas.find((x) => x.ofertas.some((y) => y.id === o.id)); return l ? <button title="Generar piezas de esta oferta" onClick={() => setGen({ linea: l, oferta: o, tipo: 'reel', cantidad: 3 })} className="text-accent"><Sparkles size={15} /></button> : null })()}
            <button title="Editar" onClick={() => setEditOferta({ ...o })} className="text-text-muted hover:text-text"><Pencil size={15} /></button>
            {o.estado === 'propuesta' && <button title="Aprobar" disabled={!!ocupado} onClick={() => enviar({ accion: 'aprobar', recurso: o }, `${o.palabra} aprobada: desde ahora la fábrica la pide y responde así`)} className="text-emerald-700"><Check size={16} /></button>}
            {o.estado === 'aprobado' && <button title="Volver a propuesta (deja de pedirse)" disabled={!!ocupado} onClick={() => enviar({ accion: 'propuesta', recurso: o }, 'Vuelve a propuesta')} className="text-text-muted"><Undo2 size={15} /></button>}
            <button title="Archivar" disabled={!!ocupado} onClick={() => confirm(`¿Archivar ${o.palabra}? Deja de pedirse y su palabra queda libre.`) && enviar({ accion: 'archivar', recurso: o }, 'Archivada')} className="text-text-muted"><Archive size={15} /></button>
            {o.estado !== 'aprobado' && <button title="Borrar" disabled={!!ocupado} onClick={() => confirm(`¿Borrar ${o.palabra}? No se puede deshacer.`) && enviar({ accion: 'borrar', recurso: o }, 'Oferta borrada')} className="text-red-600"><Trash2 size={15} /></button>}
          </span> : null} />
      </>}

      <h2 className="mb-2 mt-8 font-display text-lg">Palabras viejas: a qué oferta responden <Ayuda termino="recurso_palabras_viejas" /></h2>
      <p className="mb-2 text-xs text-text-muted">Palabras de piezas publicadas desde el 20 de octubre (las tres marcas) que siguen respondiendo con una oferta de la matriz.</p>
      <ListaPro<PalabraVieja> id="marketing-recursos-viejas" items={p.viejas.filter((v) => v.recurso)} clave={(v) => v.palabra} nombrePlural="palabras" buscar={(v) => `${v.palabra} ${v.recurso || ''}`}
        ordenInicial={{ columna: 'piezas', desc: true }}
        columnas={[
          { id: 'palabra', titulo: 'Palabra', render: (v) => <b>{v.palabra}</b>, orden: (v) => v.palabra, ancho: '150px' },
          { id: 'piezas', titulo: 'Piezas', render: (v) => v.piezas, orden: (v) => v.piezas, alinear: 'der', ancho: '80px' },
          { id: 'marcas', titulo: 'Marca', render: (v) => v.marcas.join(', ') || '—', ocultarMovil: true },
          { id: 'destino', titulo: 'Responde con', render: (v) => <span><b>{v.recurso}</b> <span className="text-xs text-text-muted">({v.via})</span>{recursos.find((r) => r.palabra === v.recurso)?.estado !== 'aprobado' && <span className="text-xs text-amber-700"> · cuando se apruebe</span>}</span> },
        ]} />
      {(() => {
        const ret = p.viejas.filter((v) => !v.recurso)
        if (!ret.length) return null
        return (
          <details className="mt-4 rounded-xl border border-border bg-white">
            <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-4 py-3 text-sm">
              <b>Palabras retiradas (antes de la matriz)</b> <Ayuda termino="palabras_retiradas" />
              <span className="text-text-muted">· {ret.length} palabras · {ret.reduce((s, v) => s + v.piezas, 0)} piezas</span>
            </summary>
            <div className="border-t border-border px-4 py-3">
              <p className="mb-2 text-xs text-text-muted">Ninguna pieza nueva las puede pedir. Lo ya publicado conserva su historial y responde como siempre.</p>
              <div className="flex flex-wrap gap-1.5">{ret.map((v) => <span key={v.palabra} className="rounded bg-surface-alt px-1.5 py-0.5 text-xs text-text-muted">{v.palabra} <span className="opacity-70">{v.piezas}</span></span>)}</div>
            </div>
          </details>
        )
      })()}

      {editOferta && <EditorOferta r={editOferta} setR={setEditOferta} d={d} problemas={problemasDe(editOferta, recursos, { paraAprobar: true })} ocupado={!!ocupado}
        guardar={(a) => enviar({ accion: a, recurso: editOferta }, a === 'aprobar' ? `${editOferta.palabra} aprobada` : 'Guardada', () => setEditOferta(null))} />}
      {editLinea && <EditorLinea l={editLinea} setL={setEditLinea} ocupado={!!ocupado} guardar={() => enviar({ accion: 'guardar_linea', linea: editLinea }, 'Línea guardada', () => setEditLinea(null))} />}
      {gen && m && <Modal titulo={`Generar · ${gen.oferta ? gen.oferta.palabra : gen.linea.nombre}`} cerrar={() => setGen(null)}>
        <p className="mb-3 text-sm text-text-muted">Van a la fábrica en la cuenta {m.cuenta || m.marca}, con estilos aprobados de sus turnos, y llegan a «Por aprobar». {(() => {
          const aprob = gen.oferta ? (gen.oferta.estado === 'aprobado' ? [gen.oferta] : []) : gen.linea.activas
          return aprob.length ? `Piden ${aprob.map((o) => o.palabra).join(' / ')}.` : 'No hay oferta aprobada: salen para Guardar, sin palabra.' })()} <Ayuda termino="generar_linea" /></p>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-xs text-text-muted">Qué<select className={campo} value={gen.tipo} onChange={(e) => setGen({ ...gen, tipo: e.target.value as Generar['tipo'] })}><option value="reel">Reels</option><option value="carrusel">Carruseles</option><option value="historia">Historias</option></select></label>
          <label className="grid gap-1 text-xs text-text-muted">Cuántas (máx. 10)<input type="number" min={1} max={10} className={campo} value={gen.cantidad} onChange={(e) => setGen({ ...gen, cantidad: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })} /></label>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={() => setGen(null)} className="rounded-lg border border-border px-3 py-2 text-sm">Cancelar</button>
          <button disabled={!!ocupado} onClick={() => enviar({ accion: 'generar', linea_id: gen.oferta ? undefined : gen.linea.id || undefined, recurso_id: gen.oferta?.id, tipo: gen.tipo, cantidad: gen.cantidad },
            `${gen.cantidad} en la fábrica.`, () => setGen(null))} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-sm text-white disabled:opacity-50">{ocupado === 'generar' ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}Generar</button>
        </div>
      </Modal>}
    </div>
  )
}

function Modal({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-3 sm:p-8" onClick={cerrar}>
      <div className="w-full max-w-2xl rounded-2xl bg-white p-4 shadow-xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h3 className="font-display text-xl">{titulo}</h3><button onClick={cerrar}><X size={18} /></button></div>
        {children}
      </div>
    </div>
  )
}

function EditorLinea({ l, setL, ocupado, guardar }: { l: Partial<LineaConOfertas>; setL: (l: Partial<LineaConOfertas> | null) => void; ocupado: boolean; guardar: () => void }) {
  const s = (c: Partial<LineaConOfertas>) => setL({ ...l, ...c })
  return (
    <Modal titulo={l.id ? `Editar ${l.nombre}` : 'Nueva línea'} cerrar={() => setL(null)}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Nombre<input className={campo} value={l.nombre || ''} onChange={(e) => s({ nombre: e.target.value })} placeholder="Aportantes de terreno" /></label>
        <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">A quién le habla<input className={campo} value={l.publico || ''} onChange={(e) => s({ publico: e.target.value })} /></label>
        <label className="grid gap-1 text-xs text-text-muted"><span>Peso % <Ayuda termino="linea_peso" /></span><input type="number" min={0} max={100} className={campo} value={l.peso ?? 0} onChange={(e) => s({ peso: Number(e.target.value) })} /></label>
        <label className="grid gap-1 text-xs text-text-muted">Estado<select className={campo} value={l.estado || 'propuesta'} onChange={(e) => s({ estado: e.target.value as LineaConOfertas['estado'] })}><option value="propuesta">Propuesta</option><option value="activa">Activa</option><option value="archivada">Archivada</option></select></label>
        <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Encuesta de historias<input className={campo} value={l.encuesta || ''} onChange={(e) => s({ encuesta: e.target.value })} placeholder="«¿Tienes terreno?» → SÍ · AÚN NO · BUSCO." /></label>
        <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Nota<input className={campo} value={l.nota || ''} onChange={(e) => s({ nota: e.target.value })} /></label>
      </div>
      {(l.peso || 0) > 40 && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">Pasa del tope de 40 % por línea.</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button onClick={() => setL(null)} className="rounded-lg border border-border px-3 py-2 text-sm">Cancelar</button>
        <button disabled={ocupado || !l.nombre?.trim()} onClick={guardar} className="rounded-lg bg-accent px-3 py-2 text-sm text-white disabled:opacity-50">Guardar</button>
      </div>
    </Modal>
  )
}

function EditorOferta({ r, setR, d, problemas, ocupado, guardar }: { r: Partial<Recurso>; setR: (r: Partial<Recurso> | null) => void; d: Datos; problemas: string[]; ocupado: boolean; guardar: (a: 'guardar' | 'aprobar') => void }) {
  const s = (c: Partial<Recurso>) => setR({ ...r, ...c })
  const prods = r.producto_tabla ? d.productos?.[r.producto_tabla] || [] : []
  const lineas = (x: string) => x.split('\n').map((y) => y.trim()).filter(Boolean)
  const marca = r.marcas?.[0] || ''
  const lineasMarca = (d.matriz || []).find((m) => m.marca_id === marca)?.lineas.filter((l) => l.id) || []
  return (
    <Modal titulo={r.id ? `Editar ${r.palabra}` : 'Nueva oferta'} cerrar={() => setR(null)}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs text-text-muted">Palabra clave (una sola, sin tildes)<input className={campo} value={r.palabra || ''} onChange={(e) => s({ palabra: e.target.value.toUpperCase() })} placeholder="POTENCIAL" /></label>
        <label className="grid gap-1 text-xs text-text-muted">Qué se entrega<select className={campo} value={r.tipo} onChange={(e) => s({ tipo: e.target.value as Recurso['tipo'] })}>{TIPOS_RECURSO.map((t) => <option key={t} value={t}>{NOMBRE_TIPO[t]}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Regalo (lo que recibe quien comenta)<input className={campo} value={r.nombre || ''} onChange={(e) => s({ nombre: e.target.value })} /></label>
        <label className="grid gap-1 text-xs text-text-muted">Marca (una sola)<select className={campo} value={marca} onChange={(e) => s({ marcas: e.target.value ? [e.target.value] : [], linea_id: null })}>
          <option value="">— Marca —</option>{d.marcas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-text-muted">Línea<select className={campo} value={r.linea_id || ''} onChange={(e) => s({ linea_id: e.target.value || null })} disabled={!lineasMarca.length}>
          <option value="">— Sin línea —</option>{lineasMarca.map((l) => <option key={l.id!} value={l.id!}>{l.nombre}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Entregable que ya existe en el sistema
          <select className={campo} value={r.entregable_id || ''} onChange={(e) => s({ entregable_id: e.target.value || null })}>
            <option value="">— Ninguno (usa el enlace de abajo, o es reunión o diagnóstico) —</option>
            {(d.entregables || []).map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select></label>
        <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">O un enlace propio (https://… o /ruta en el CRM)<input className={campo} value={r.url || ''} onChange={(e) => s({ url: e.target.value || null })} /></label>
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
        <label className="grid gap-1 text-xs text-text-muted sm:col-span-2"><span>Palabras viejas que responden con esta oferta (separadas por coma) <Ayuda termino="recurso_palabras_viejas" /></span><input className={campo} value={(r.alias || []).join(', ')} onChange={(e) => s({ alias: e.target.value.split(',').map((x) => x.trim().toUpperCase()) })} onBlur={(e) => s({ alias: e.target.value.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean) })} /></label>
        <label className="grid gap-1 text-xs text-text-muted sm:col-span-2">Nota<input className={campo} value={r.nota || ''} onChange={(e) => s({ nota: e.target.value })} /></label>
      </div>
      {problemas.length > 0 && <ul className="mt-3 list-disc rounded-lg bg-amber-50 p-3 pl-7 text-xs text-amber-900">{problemas.map((x) => <li key={x}>{x}</li>)}</ul>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button onClick={() => setR(null)} className="rounded-lg border border-border px-3 py-2 text-sm">Cancelar</button>
        <button disabled={ocupado} onClick={() => guardar('guardar')} className="rounded-lg border border-border px-3 py-2 text-sm">{r.estado === 'aprobado' ? 'Guardar cambios' : 'Guardar como propuesta'}</button>
        {r.estado !== 'aprobado' && <button disabled={ocupado || problemas.length > 0} onClick={() => guardar('aprobar')} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm text-white disabled:opacity-50">Aprobar: pedirla y responder así desde ya</button>}
      </div>
    </Modal>
  )
}


// ── ADN de Marca: el panel donde la empresa cuenta quién es. Todo el marketing (agente de redes, anuncios, diseño, landings, fábrica) lee de aquí. ──
type FichaAdn = { id: string; nombre: string; logo_url?: string; identidad: { rol?: string; corto?: string; lineas?: string[]; whatsapp?: string }; redes: { ig_id?: string; que_hace?: string; quien_habla?: string }; produccion: { publico?: string; pilares?: string } }

/** Qué le falta a la ficha principal: cuenta de lo que está lleno, sin estimar nada. */
function Completitud() {
  const [marcas, setMarcas] = useState<FichaAdn[] | null>(null)
  const cargar = useCallback(async () => { try { setMarcas((await acaFetch<{ marcas: FichaAdn[] }>('/api/marketing/marcas')).marcas) } catch { setMarcas([]) } }, [])
  useEffect(() => { cargar() }, [cargar])
  if (marcas === null) return null
  if (!marcas.length) return <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Todavía no cuentas quién eres. Crea tu marca abajo: es lo primero que lee el marketing para trabajar solo.</p>
  const m = marcas[0]
  const campos: [string, boolean][] = [
    ['Nombre de la marca', !!m.nombre], ['Quién eres y qué haces', !!(m.identidad.rol || m.redes.que_hace)], ['A qué público le hablas', !!m.produccion.publico], ['Cómo hablas (voz y tono)', !!m.redes.quien_habla],
    ['Líneas de negocio', !!m.identidad.lineas?.length], ['Tu WhatsApp de ventas', !!m.identidad.whatsapp], ['Tu logo', !!m.logo_url], ['Qué temas tratas (pilares)', !!m.produccion.pilares], ['Tu cuenta de Instagram', !!m.redes.ig_id],
  ]
  const llenos = campos.filter(([, v]) => v).length
  const faltan = campos.filter(([, v]) => !v).map(([t]) => t)
  return (
    <div className="mb-4 rounded-2xl border border-border bg-white p-4">
      <div className="flex flex-wrap items-center gap-3">
        <b className="text-sm text-text">ADN de {m.nombre}: {llenos} de {campos.length} datos listos</b>
        <span className="h-2 w-40 overflow-hidden rounded-full bg-surface-alt"><i className="block h-full rounded-full bg-accent" style={{ width: `${(llenos / campos.length) * 100}%` }} /></span>
      </div>
      <p className="mt-2 text-xs text-text-muted">{faltan.length ? `Te falta: ${faltan.join(', ')}. Mientras más completo, mejor trabajan solos el agente de redes, los anuncios, el diseño y las landings.` : 'Tu ADN está completo: el marketing ya tiene todo lo que necesita de tu empresa.'}</p>
    </div>
  )
}

export default function AdnDeMarcaPage() {
  const [tab, setTab] = useState<'marca' | 'lineas'>('marca')
  return (
    <div className="p-4 sm:p-6">
      <PageHeader eyebrow="Marketing" title={<>ADN de Marca <Ayuda termino="adn_marca" /></>}
        subtitle="Cuéntale al sistema quién eres, qué vendes, a quién y cómo hablas. El agente de redes, los anuncios, el diseño y las landings leen de aquí, así tu marketing trabaja solo y con tu voz." />
      <div className="mb-4 flex gap-2">
        {([['marca', 'Mi marca'], ['lineas', 'Líneas y ofertas']] as const).map(([id, t]) => <button key={id} onClick={() => setTab(id)} className={`rounded-full px-4 py-1.5 text-sm ${tab === id ? 'bg-accent text-white' : 'border border-border bg-white'}`}>{t}</button>)}
      </div>
      {tab === 'marca' ? <><Completitud /><MarcasCuentas items={[]} alGuardar={() => undefined} /></> : <LineasYOfertas incrustada />}
    </div>
  )
}
