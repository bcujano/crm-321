'use client'

// Director de marketing automático (Byron, 2026-11-11: «como si fuera mi gerente director de marketing»). Cada lunes mide la semana de cada
// marca, aplica lo que su regla permite (estilos en prueba → núcleo o archivo, ganchos que ganan o pierden) y propone lo que necesita el
// «dale» de Byron. Todo se puede deshacer aquí. Lógica en src/lib/marketing/director.ts; bitácora en director_informes (SQL 109).
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ExternalLink, Loader2, Play, Undo2 } from 'lucide-react'
import ListaPro from '@/components/ListaPro'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { lecturasDirector } from '@/lib/lecturas-director'
import type { DatosDirector, Decision, FilaRendimiento } from '@/lib/marketing/director'

interface Informe { id: string; marca_id: string; marca: string; semana: string; datos: DatosDirector; decisiones: Decision[]; enviado_at: string | null }
const ESTADO: Record<string, { t: string; c: string }> = {
  aplicada: { t: 'Aplicada', c: 'bg-emerald-50 text-emerald-700' }, aprobada: { t: 'Aprobada', c: 'bg-emerald-50 text-emerald-700' },
  por_aprobar: { t: 'Espera tu «dale»', c: 'bg-amber-50 text-amber-800' }, por_hacer: { t: 'Por hacer', c: 'bg-sky-50 text-sky-700' },
  descartada: { t: 'Descartada', c: 'bg-surface-alt text-text-muted' }, deshecha: { t: 'Deshecha', c: 'bg-surface-alt text-text-muted' },
}
const ROL: Record<string, string> = { nucleo: 'Núcleo', prueba: 'En prueba', otro: 'Fuera de turno' }
const fx = (x: number | null | undefined) => (x == null ? '—' : `${x.toLocaleString('es-EC', { maximumFractionDigits: 2 })}×`)
const num = (x: number | null | undefined) => (x == null ? '—' : x.toLocaleString('es-EC', { maximumFractionDigits: 1 }))
const color = (x: number | null) => (x == null ? '' : x >= 1.5 ? 'text-emerald-700' : x < 0.5 ? 'text-red-600' : '')

export function DirectorMarketing() {
  const [r, setR] = useState<{ informes: Informe[]; falta_sql?: boolean; puede?: boolean } | null>(null)
  const [marca, setMarca] = useState('')
  const [ocupado, setOcupado] = useState('')
  const cargar = useCallback(async () => {
    try { setR(await acaFetch('/api/marketing/director')) } catch (e) { toast.error((e as Error).message) }
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  const marcas = useMemo(() => [...new Set((r?.informes || []).map((i) => i.marca))], [r])
  const inf = useMemo(() => (r?.informes || []).find((i) => i.marca === (marca || marcas[0])), [r, marca, marcas])
  const lecturas = useMemo(() => lecturasDirector(inf?.datos), [inf])

  async function accion(body: Record<string, unknown>, clave: string, ok: string) {
    setOcupado(clave)
    try { await acaFetch('/api/marketing/director', { body }); toast.success(ok); await cargar() } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  const tabla = (id: string, items: FilaRendimiento[], titulo: string) => (
    <ListaPro<FilaRendimiento> id={`director-${id}`} items={items} clave={(f) => f.clave} buscar={(f) => f.clave} nombrePlural="filas" ordenInicial={{ columna: 'x', desc: true }} vacio="Todavía sin piezas medidas."
      columnas={[
        { id: 'clave', titulo, render: (f) => <span className="text-xs">{f.clave}</span>, orden: (f) => f.clave },
        { id: 'n', titulo: 'Piezas', alinear: 'der', render: (f) => <span className="tabular-nums">{f.n}</span>, orden: (f) => f.n, ancho: '80px' },
        { id: 'x', titulo: <span className="inline-flex items-center gap-1">Frente a lo normal <Ayuda termino="director_x_normal" lado="izquierda" /></span>, alinear: 'der', orden: (f) => f.x,
          render: (f) => <b className={`tabular-nums ${color(f.x)}`}>{fx(f.x)}</b>, ancho: '140px' },
        { id: 'guard', titulo: 'Guardados por 1000', alinear: 'der', render: (f) => <span className="tabular-nums">{num(f.guardados_mil)}</span>, orden: (f) => f.guardados_mil, ancho: '130px', ocultarMovil: true },
        { id: 'seg', titulo: 'Segundos vistos', alinear: 'der', render: (f) => <span className="tabular-nums">{f.seg == null ? '—' : `${num(f.seg)} s`}</span>, orden: (f) => f.seg, ancho: '120px', ocultarMovil: true },
      ]} />
  )

  return (
    <section className="mb-4 rounded-xl border border-border bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">Director de marketing <Ayuda termino="director_marketing" /></h2>
        <div className="flex items-center gap-2 text-[11px] text-text-muted">
          {inf && <span>Semana del {inf.semana}{inf.enviado_at ? ' · resumen enviado por WhatsApp' : ''}</span>}
          {r?.puede && <button type="button" disabled={!!ocupado} onClick={() => accion({ accion: 'correr' }, 'correr', 'Director corrido: informe de la semana actualizado')}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs text-text hover:border-accent disabled:opacity-50">
            {ocupado === 'correr' ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />} Correr ahora</button>}
        </div>
      </div>
      {!r && <p className="py-6 text-center text-xs text-text-muted"><Loader2 className="mr-1 inline animate-spin" size={13} />Leyendo el informe…</p>}
      {r?.falta_sql && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Falta crear el lugar donde el director guarda sus informes: pega el SQL 109 en Supabase.</p>}
      {r && !r.falta_sql && !inf && <p className="rounded-lg border border-dashed border-border p-4 text-xs text-text-muted">El primer informe sale el lunes a las 8:00{r.puede ? ', o toca «Correr ahora»' : ''}.</p>}
      {inf && (
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-1.5">
            {marcas.map((m) => <button key={m} type="button" onClick={() => setMarca(m)} className={`rounded-full px-3 py-1 text-xs ${inf.marca === m ? 'bg-accent text-white' : 'border border-border hover:border-accent'}`}>{m}</button>)}
          </div>
          <Lecturas items={lecturas} titulo="¿Qué hago con esto?" className="rounded-xl border border-border bg-white" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-border p-3"><p className="text-[11px] text-text-muted">Publicadas en 7 días</p><p className="text-lg font-semibold tabular-nums">{inf.datos.cumplimiento.publicadas} de {inf.datos.cumplimiento.encargadas}</p></div>
            <div className="rounded-lg border border-border p-3"><p className="text-[11px] text-text-muted">Con error</p><p className={`text-lg font-semibold tabular-nums ${inf.datos.cumplimiento.con_error ? 'text-red-600' : ''}`}>{inf.datos.cumplimiento.con_error}</p></div>
            <div className="rounded-lg border border-border p-3"><p className="flex items-center gap-1 text-[11px] text-text-muted">Candidatas a anuncio <Ayuda termino="director_ganadora" /></p><p className="text-lg font-semibold tabular-nums">{inf.datos.ganadores.length}</p></div>
            <div className="rounded-lg border border-border p-3"><p className="text-[11px] text-text-muted">Historias en 7 días</p><p className="text-lg font-semibold tabular-nums">{inf.datos.historias.n}</p></div>
          </div>

          <div>
            <h3 className="mb-1.5 flex items-center gap-1 text-xs font-semibold">Decisiones de la semana <Ayuda termino="director_reglas" /></h3>
            {!inf.decisiones.length && <p className="rounded-lg border border-dashed border-border p-3 text-xs text-text-muted">Nada que decidir esta semana: ningún estilo terminó sus 4 piezas de prueba y ninguna forma de gancho junta 4 piezas medidas.</p>}
            <div className="grid gap-2">
              {inf.decisiones.map((d, i) => (
                <div key={i} className="flex flex-wrap items-start gap-2 rounded-lg border border-border p-3 text-xs">
                  <span className={`rounded-full px-2 py-0.5 ${ESTADO[d.estado]?.c}`}>{ESTADO[d.estado]?.t || d.estado}</span>
                  <div className="min-w-0 flex-1"><p className="font-medium">{d.que}</p><p className="mt-0.5 text-text-muted">{d.por_que}</p></div>
                  {r?.puede && <div className="flex gap-1.5">
                    {(d.estado === 'aplicada' || d.estado === 'aprobada') && d.tipo !== 'optimizar' && <button type="button" disabled={!!ocupado} onClick={() => accion({ accion: 'deshacer', informe_id: inf.id, idx: i }, `${i}`, 'Deshecho: la ficha de la marca volvió a como estaba')}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 disabled:opacity-50"><Undo2 size={11} /> Deshacer</button>}
                    {d.estado === 'por_aprobar' && <button type="button" disabled={!!ocupado} onClick={() => accion({ accion: 'aprobar', informe_id: inf.id, idx: i }, `${i}`, 'Aprobado y aplicado')} className="rounded-md bg-accent px-2 py-1 text-white disabled:opacity-50">Dale</button>}
                    {d.estado === 'por_hacer' && <button type="button" disabled={!!ocupado} onClick={() => accion({ accion: 'hecha', informe_id: inf.id, idx: i }, `${i}`, 'Marcada como hecha')} className="rounded-md border border-border px-2 py-1 disabled:opacity-50">Ya está hecha</button>}
                    {(d.estado === 'por_aprobar' || d.estado === 'por_hacer') && <button type="button" disabled={!!ocupado} onClick={() => accion({ accion: 'descartar', informe_id: inf.id, idx: i }, `${i}`, 'Descartada')} className="rounded-md px-2 py-1 text-red-600 disabled:opacity-50">No</button>}
                  </div>}
                </div>))}
            </div>
          </div>

          {!!inf.datos.ganadores.length && (
            <div>
              <h3 className="mb-1.5 flex items-center gap-1 text-xs font-semibold">Candidatas a anuncio <Ayuda termino="director_ganadora" /></h3>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {inf.datos.ganadores.map((g) => (
                  <a key={g.media_id} href={g.enlace || '#'} target="_blank" rel="noopener" className="flex items-center gap-2 rounded-lg border border-border p-2 text-xs hover:border-accent">
                    <b className="tabular-nums text-emerald-700">{fx(g.x)}</b><span className="min-w-0 flex-1 truncate">{g.texto || 'Sin texto'}</span>
                    <span className="text-text-muted">{g.estilo || g.tipo}</span><ExternalLink size={11} /></a>))}
              </div>
            </div>
          )}

          <details className="text-xs" open>
            <summary className="mb-1.5 cursor-pointer font-semibold">Estilos de esta cuenta</summary>
            <ListaPro<DatosDirector['estilos'][number]> id="director-estilos" items={inf.datos.estilos} clave={(f) => f.clave} buscar={(f) => f.clave} nombrePlural="estilos" ordenInicial={{ columna: 'x', desc: true }}
              filtros={[{ id: 'rol', titulo: 'Rol', botones: true, valor: (f) => ROL[f.rol], orden: ['Núcleo', 'En prueba', 'Fuera de turno'] }]} vacio="Todavía sin piezas medidas."
              columnas={[
                { id: 'clave', titulo: 'Estilo', render: (f) => <span className="text-xs">{f.clave}</span>, orden: (f) => f.clave },
                { id: 'rol', titulo: 'Rol', render: (f) => <span className="text-xs">{ROL[f.rol]}{f.rol === 'prueba' ? ` · ${f.pruebas || 0} de 4 pruebas medidas` : ''}</span>, ancho: '190px' },
                { id: 'n', titulo: 'Piezas', alinear: 'der', render: (f) => <span className="tabular-nums">{f.n}</span>, orden: (f) => f.n, ancho: '80px' },
                { id: 'x', titulo: <span className="inline-flex items-center gap-1">Frente a lo normal <Ayuda termino="director_x_normal" lado="izquierda" /></span>, alinear: 'der', orden: (f) => f.x,
                  render: (f) => <b className={`tabular-nums ${color(f.x)}`}>{fx(f.x)}</b>, ancho: '140px' },
                { id: 'guard', titulo: 'Guardados por 1000', alinear: 'der', render: (f) => <span className="tabular-nums">{num(f.guardados_mil)}</span>, orden: (f) => f.guardados_mil, ancho: '130px', ocultarMovil: true },
              ]} />
          </details>
          <details className="text-xs">
            <summary className="mb-1.5 cursor-pointer font-semibold">Formas de gancho, fuentes de la idea y horas</summary>
            <div className="grid gap-3">{tabla('ganchos', inf.datos.ganchos, 'Forma de gancho')}{tabla('fuentes', inf.datos.fuentes, 'De dónde salió la idea')}{tabla('horas', inf.datos.horas.filter((h) => h.n >= 2), 'Hora y tipo')}</div>
          </details>
        </div>
      )}
    </section>
  )
}
