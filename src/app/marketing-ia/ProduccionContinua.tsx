'use client'

// Producción por cuenta (2026-10-31): vive en Contenido → Programaciones, junto a las programaciones a mano. Cada cuenta (321, Byron, AiUDA)
// con sus turnos (hora · reel o carrusel · estilos que rotan · línea), la semana a la vista y todo editable. Activa = las fábricas encargan
// solas lo que falte para tener sus días llenos (cada mañana a las 6:00, o «Llenar ahora»). Todo llega a «Por aprobar».
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, Pencil, Plus, Trash2, X, Zap } from 'lucide-react'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import VistaEstilo from '@/components/VistaEstilo'
import { lecturasProduccion, type EstiloProd, type MarcaProd, type NoticiasProd } from '@/lib/lecturas-produccion'

interface Datos { marcas: MarcaProd[]; agenda: { fecha_programada: string; tipo: string; estado: string; cuenta: string }[]; estilos: EstiloProd[] }
type Turno = { hora: string; tipo: string; estilos: string[]; lineas?: string[] }
const QUITO = 'America/Guayaquil'
const diaDe = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: QUITO })
const horaDe = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { timeZone: QUITO, hour: '2-digit', minute: '2-digit' })
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
const NOMBRE_LINEA: Record<string, string> = { inmobiliaria: 'Inmobiliaria', ia: 'IA' }
const chip = (on: boolean) => `rounded-full border px-2 py-0.5 text-[10px] ${on ? 'border-accent bg-accent text-white' : 'border-border bg-white text-text-muted hover:border-accent'}`

export function ProduccionContinua() {
  const [d, setD] = useState<Datos | null>(null)
  const [ocupado, setOcupado] = useState('')
  const [editando, setEditando] = useState<string>('')   // id de la marca en edición
  const [borrador, setBorrador] = useState<{ turnos: Turno[]; dias: number; pilares: string; publico: string; noticias: NoticiasProd } | null>(null)
  const cargar = useCallback(() => accionContenidoIA<Datos>('produccion_continua').then(setD).catch((e) => toast.error((e as Error).message)), [])
  useEffect(() => { void cargar() }, [cargar])
  useEffect(() => { const t = setInterval(() => { if (!editando) void cargar() }, 60000); return () => clearInterval(t) }, [cargar, editando])   // la semana se mantiene al día sola
  const dias = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(Date.now() + (i + 1) * 86400e3).toLocaleDateString('en-CA', { timeZone: QUITO })), [])
  // Turno cubierto = hay una pieza de ese tipo en esa cuenta ese día, a esa hora (±45 min)
  const cubierto = useCallback((m: MarcaProd, dia: string, hora: string, tipo: string) => (d?.agenda || []).some((a) => a.cuenta === m.ig && a.tipo === tipo
    && diaDe(a.fecha_programada) === dia && Math.abs(minutos(horaDe(a.fecha_programada)) - minutos(hora)) <= 45), [d])
  const conteo = useMemo(() => {
    const cub: Record<string, number> = {}, pos: Record<string, number> = {}
    for (const m of d?.marcas || []) for (const t of m.produccion?.turnos || []) for (const dia of dias) { pos[m.id] = (pos[m.id] || 0) + 1; if (cubierto(m, dia, t.hora, t.tipo)) cub[m.id] = (cub[m.id] || 0) + 1 }
    return { cub, pos }
  }, [d, dias, cubierto])
  if (!d) return <p className="py-3 text-xs text-text-muted"><Loader2 className="mr-1 inline animate-spin" size={12} />Cargando la producción por cuenta…</p>
  const nombreEstilo = (id: string) => d.estilos.find((e) => e.id === id)?.nombre.replace(' · carrusel', '') || id
  const aprobados = (tipo: string, ya: string[] = []) => d.estilos.filter((e) => e.kit === tipo && (e.estado === 'aprobado' || ya.includes(e.id))).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const marcas = d.marcas.filter((m) => m.produccion)

  async function accion(clave: string, a: string, datos: Record<string, unknown>, ok: (r: { creadas?: unknown[]; omitidos?: unknown[] }) => string) {
    setOcupado(clave)
    try { const r = await accionContenidoIA(a, datos); toast.success(ok(r)); await cargar(); return true } catch (e) { toast.error((e as Error).message); return false } finally { setOcupado('') }
  }
  function editar(m: MarcaProd) {
    setEditando(m.id)
    setBorrador({ turnos: (m.produccion?.turnos || []).map((t) => ({ ...t, estilos: [...t.estilos], lineas: t.lineas ? [...t.lineas] : undefined })),
      dias: m.produccion?.dias || 7, pilares: m.produccion?.pilares || '', publico: m.produccion?.publico || '',
      noticias: { activa: false, reels: 2, carruseles: 2, ...(m.produccion?.noticias || {}) } })
  }
  const cambiarTurno = (i: number, c: Partial<Turno>) => setBorrador((b) => b && { ...b, turnos: b.turnos.map((t, k) => (k === i ? { ...t, ...c } : t)) })
  const alternar = (lista: string[] = [], v: string) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v])
  async function guardar(m: MarcaProd) {
    if (!borrador) return
    const ok = await accion(m.id, 'produccion_guardar', { marca_id: m.id, turnos: borrador.turnos, dias: borrador.dias, pilares: borrador.pilares, publico: borrador.publico, noticias: borrador.noticias }, () => `Planificación de ${m.nombre} guardada`)
    if (ok) { setEditando(''); setBorrador(null) }
  }

  return (
    <section className="rounded-xl border border-border bg-white p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold"><Zap size={15} className="text-accent" /> Producción por cuenta <Ayuda termino="produccion_continua" /></h2>
        <button type="button" disabled={!!ocupado} onClick={() => accion('todas', 'rellenar_agenda', {}, (r) => `${r.creadas?.length || 0} piezas encargadas${r.omitidos?.length ? ` · ${r.omitidos.length} turnos no se pudieron` : ''}`)}
          className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent disabled:opacity-50">{ocupado === 'todas' ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />} Llenar ahora</button>
      </div>
      <Lecturas items={lecturasProduccion(marcas, d.estilos, conteo.cub, conteo.pos)} titulo="¿Qué falta?" className="mb-3 rounded-xl border border-border bg-white" />
      <div className="grid gap-3 lg:grid-cols-3">
        {marcas.map((m) => {
          const ed = editando === m.id && borrador
          return (
            <div key={m.id} className="rounded-lg border border-border p-3 text-xs">
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="font-semibold">{m.nombre} <span className="font-normal text-text-muted">{m.cuenta}</span></p>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={!!m.produccion?.activa} disabled={!!ocupado} onChange={(e) => accion(m.id, 'produccion_guardar', { marca_id: m.id, activa: e.target.checked }, () => (e.target.checked ? 'Producción activada' : 'Producción apagada'))} />
                  {m.produccion?.activa ? 'Activa' : 'Apagada'}
                </label>
              </div>
              <p className="mb-2 text-[11px] text-text-muted">{conteo.cub[m.id] || 0} de {conteo.pos[m.id] || 0} turnos de los próximos 7 días con pieza · llena {m.produccion?.dias || 7} días</p>

              {!ed && (
                <>
                  <ul className="space-y-1.5">
                    {(m.produccion?.turnos || []).map((t) => (
                      <li key={t.hora + t.tipo} className="rounded border border-border/70 p-1.5">
                        <p className="font-medium">{t.hora} · {t.tipo === 'carrusel' ? 'Carrusel' : 'Reel'}{t.lineas?.length ? ` · ${[...new Set(t.lineas)].map((l) => NOMBRE_LINEA[l] || l).join(' / ')}` : ''}</p>
                        <p className="text-[10px] text-text-muted">{t.estilos.map(nombreEstilo).join(' · ')}</p>
                        <div className="mt-1 flex gap-0.5">{dias.map((dia) => <span key={dia} title={dia} className={`h-2 flex-1 rounded-sm ${cubierto(m, dia, t.hora, t.tipo) ? 'bg-emerald-500' : 'bg-gray-200'}`} />)}</div>
                      </li>
                    ))}
                  </ul>
                  {(() => { const n = m.produccion?.noticias; return (
                    <p className="mt-1.5 text-[11px] text-text-muted">Noticias del día <Ayuda termino="noticias_contenido" />: {n?.activa ? `${n.reels} reels y ${n.carruseles} carruseles cada día` : 'apagadas'}</p>) })()}
                  <button type="button" onClick={() => editar(m)} disabled={!!editando} className="mt-2 inline-flex items-center gap-1 text-[11px] text-accent hover:underline disabled:opacity-40"><Pencil size={11} /> Editar planificación</button>
                </>
              )}

              {ed && (
                <div className="space-y-2">
                  {borrador.turnos.map((t, i) => (
                    <div key={i} className="space-y-1 rounded border border-accent/40 p-1.5">
                      <div className="flex items-center gap-1.5">
                        <input type="time" value={t.hora} onChange={(e) => cambiarTurno(i, { hora: e.target.value })} className="rounded border border-border px-1 py-0.5" aria-label="Hora" />
                        <select value={t.tipo} onChange={(e) => cambiarTurno(i, { tipo: e.target.value, estilos: [] })} className="rounded border border-border px-1 py-0.5" aria-label="Tipo">
                          <option value="reel">Reel</option><option value="carrusel">Carrusel</option>
                        </select>
                        <button type="button" onClick={() => setBorrador((b) => b && { ...b, turnos: b.turnos.filter((_, k) => k !== i) })} className="ml-auto text-red-600" aria-label="Quitar turno"><Trash2 size={12} /></button>
                      </div>
                      <div className="flex flex-wrap gap-1">{aprobados(t.tipo, t.estilos).map((e) => <VistaEstilo key={e.id} nombre={nombreEstilo(e.id)} medios={e.medios || {}}><button type="button" onClick={() => cambiarTurno(i, { estilos: alternar(t.estilos, e.id) })} className={chip(t.estilos.includes(e.id))}>{nombreEstilo(e.id)}</button></VistaEstilo>)}</div>
                      {(m.lineas || []).length > 1 && (
                        <div className="flex flex-wrap items-center gap-1 text-[10px] text-text-muted">Línea por día:
                          {(m.lineas || []).map((l) => <button key={l} type="button" onClick={() => cambiarTurno(i, { lineas: [...(t.lineas || []), l] })} className={chip(false)}>+ {NOMBRE_LINEA[l] || l}</button>)}
                          {(t.lineas || []).map((l, k) => <button key={k} type="button" onClick={() => cambiarTurno(i, { lineas: (t.lineas || []).filter((_, j) => j !== k) })} className={chip(true)} title="Quitar">{NOMBRE_LINEA[l] || l} ×</button>)}
                        </div>
                      )}
                    </div>
                  ))}
                  <button type="button" onClick={() => setBorrador((b) => b && { ...b, turnos: [...b.turnos, { hora: '12:00', tipo: 'reel', estilos: [] }] })} className="inline-flex items-center gap-1 text-[11px] text-accent"><Plus size={11} /> Turno</button>
                  <div className="space-y-1 rounded border border-border p-1.5">
                    <label className="flex items-center gap-1.5 font-medium"><input type="checkbox" checked={borrador.noticias.activa} onChange={(e) => setBorrador((b) => b && { ...b, noticias: { ...b.noticias, activa: e.target.checked } })} /> Noticias del día <Ayuda termino="noticias_contenido" /></label>
                    {borrador.noticias.activa && (['reel', 'carrusel'] as const).map((tp) => {
                      const k = tp === 'reel' ? 'reels' : 'carruseles', kh = tp === 'reel' ? 'horas_reel' : 'horas_carrusel'
                      const horas = borrador.noticias[kh] || (tp === 'reel' ? ['14:30', '17:30', '21:30', '22:30'] : ['11:00', '15:30', '13:00', '16:30'])
                      return (
                        <div key={tp} className="flex flex-wrap items-center gap-1.5">
                          <select value={borrador.noticias[k]} onChange={(e) => setBorrador((b) => b && { ...b, noticias: { ...b.noticias, [k]: Number(e.target.value) } })} className="rounded border border-border px-1 py-0.5" aria-label={k}>
                            {[0, 1, 2, 3, 4].map((x) => <option key={x} value={x}>{x}</option>)}
                          </select>
                          {tp === 'reel' ? 'reels a las' : 'carruseles a las'}
                          {horas.slice(0, borrador.noticias[k]).map((h, i) => <input key={i} type="time" value={h} aria-label="Hora"
                            onChange={(e) => setBorrador((b) => b && { ...b, noticias: { ...b.noticias, [kh]: horas.map((x, j) => (j === i ? e.target.value : x)) } })} className="rounded border border-border px-1 py-0.5" />)}
                        </div>
                      )
                    })}
                  </div>
                  <label className="flex items-center gap-1.5">Llenar
                    <select value={borrador.dias} onChange={(e) => setBorrador((b) => b && { ...b, dias: Number(e.target.value) })} className="rounded border border-border px-1 py-0.5">{[3, 5, 7, 10, 14].map((n) => <option key={n} value={n}>{n} días</option>)}</select>
                  </label>
                  <details>
                    <summary className="cursor-pointer text-[11px] text-text-muted">Qué publica esta cuenta (pilares y público) <Ayuda termino="pilares_cuenta" /></summary>
                    <textarea value={borrador.pilares} onChange={(e) => setBorrador((b) => b && { ...b, pilares: e.target.value })} rows={5} className="mt-1 w-full rounded border border-border p-1.5" placeholder="Los temas de los que habla la cuenta" />
                    <textarea value={borrador.publico} onChange={(e) => setBorrador((b) => b && { ...b, publico: e.target.value })} rows={2} className="mt-1 w-full rounded border border-border p-1.5" placeholder="A quién le habla" />
                  </details>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => guardar(m)} disabled={!!ocupado} className="rounded-lg bg-accent px-3 py-1 text-[11px] font-medium text-white disabled:opacity-50">{ocupado === m.id ? <Loader2 size={11} className="inline animate-spin" /> : 'Guardar'}</button>
                    <button type="button" onClick={() => { setEditando(''); setBorrador(null) }} className="inline-flex items-center gap-1 text-[11px] text-text-muted"><X size={11} /> Cancelar</button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
