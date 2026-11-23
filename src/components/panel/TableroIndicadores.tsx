'use client'

// Panel de Control → Ejecución → Indicadores por cuenta y día (orden de Dirección general, 2026-11-22): lo que mide Instagram de cada cuenta y lo
// que el CRM sabe de la gente que escribió, las citas, las ventas y los dólares, además de las conversaciones. «Sin dato» = la API no lo entrega.
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { lecturasIndicadores } from '@/lib/lecturas-indicadores'
import type { FilaLinea, GrupoPrueba, Indicadores, Tablero } from '@/lib/marketing/indicadores'

type Datos = Tablero & { pruebas: GrupoPrueba[]; calculado: string }

const n1 = (n: number) => n.toLocaleString('es-EC', { maximumFractionDigits: 1 })
const FILAS: { k: keyof Indicadores; t: string; f: (v: never) => string; ayuda?: string }[] = [
  { k: 'piezas', t: 'Piezas publicadas', f: ((v: number) => String(v)) as never },
  { k: 'alcance', t: 'Alcance de la cuenta', f: ((v: number) => v.toLocaleString('es-EC')) as never },
  { k: 'noSeguidores', t: 'Alcance a no seguidores', f: ((v: number) => v.toLocaleString('es-EC')) as never, ayuda: 'alcance_no_seguidores' },
  { k: 'saltoPct', t: 'Salto de 3 s (reels)', f: ((v: number) => n1(v) + ' %') as never, ayuda: 'salto_3s' },
  { k: 'tiempoSeg', t: 'Tiempo promedio (reels)', f: ((v: number) => n1(v) + ' s') as never, ayuda: 'tiempo_promedio_visualizacion' },
  { k: 'enviosPor1000', t: 'Envíos por 1.000', f: ((v: number) => n1(v)) as never, ayuda: 'por_1000_alcance' },
  { k: 'guardadosPor1000', t: 'Guardados por 1.000', f: ((v: number) => n1(v)) as never, ayuda: 'por_1000_alcance' },
  { k: 'meGustaPor1000', t: 'Me gusta por 1.000', f: ((v: number) => n1(v)) as never, ayuda: 'por_1000_alcance' },
  { k: 'comentarios', t: 'Comentarios', f: ((v: number) => String(v)) as never },
  { k: 'visitasPerfil', t: 'Visitas al perfil', f: ((v: number) => String(v)) as never },
  { k: 'seguidoresNuevos', t: 'Seguidores nuevos', f: ((v: number) => String(v)) as never },
  { k: 'respuestasHistorias', t: 'Respuestas a historias', f: ((v: number) => String(v)) as never },
  { k: 'votosEncuesta', t: 'Votos de encuesta', f: ((v: number) => String(v)) as never },
  { k: 'conversaciones', t: 'Conversaciones iniciadas', f: ((v: number) => String(v)) as never },
  { k: 'conDatos', t: 'Conversaciones con datos (calificadas)', f: ((v: number) => String(v)) as never },
  { k: 'citas', t: 'Citas', f: ((v: number) => String(v)) as never },
  { k: 'ventas', t: 'Ventas', f: ((v: number) => String(v)) as never },
  { k: 'dolares', t: 'Dólares', f: ((v: number) => '$' + Math.round(v).toLocaleString('es-EC')) as never },
]
const valor = (v: Indicadores, k: keyof Indicadores, f: (x: never) => string) => (v[k] == null ? <span className="text-text-muted" title="Sin dato">sin dato</span> : f(v[k] as never))
const diaCorto = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`

function PorLinea({ lineas, ofertas, ambas }: { lineas: FilaLinea[]; ofertas: FilaLinea[]; ambas: FilaLinea[] }) {
  const [corte, setCorte] = useState<'linea' | 'oferta' | 'linea_oferta'>('linea')
  const todas = corte === 'linea' ? lineas : corte === 'oferta' ? ofertas : ambas
  const filas = todas.slice(0, 40) // hay cientos de palabras sueltas hasta que se limpie la cola: se ven las 40 con más conversaciones y piezas
  const EXTRA = { linea: 'Línea', oferta: 'Oferta (palabra)', linea_oferta: 'Línea · oferta' }
  return (
    <div className="overflow-x-auto">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1 text-xs font-medium text-text-muted">Por línea de negocio y por oferta <Ayuda termino="linea_negocio" /> <Ayuda termino="oferta_palabra" /></p>
        <div className="flex gap-1">
          {(['linea', 'oferta', 'linea_oferta'] as const).map((c) => <button key={c} type="button" onClick={() => setCorte(c)} className={`rounded-full border px-2.5 py-0.5 text-[11px] ${c === corte ? 'border-accent bg-accent text-white' : 'border-border hover:border-accent'}`}>{c === 'linea' ? 'Línea' : c === 'oferta' ? 'Oferta' : 'Línea y oferta'}</button>)}
        </div>
      </div>
      {!filas.length
        ? <p className="text-xs text-text-muted">Aún no hay piezas con línea u oferta. Cuando CONTENIDO guarde la línea y la palabra en cada pieza, aparece aquí qué línea y qué oferta dan conversaciones.</p>
        : <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-left text-text-muted">
              <th className="py-1 pr-3 font-medium">Cuenta</th><th className="px-2 font-medium">{EXTRA[corte]}</th><th className="px-2 text-right font-medium">Piezas<span className="block font-normal">semana · anterior</span></th>
              <th className="px-2 text-right font-medium">Alcance</th><th className="px-2 text-right font-medium">Comentarios con palabra</th><th className="px-2 text-right font-medium">Conversaciones<span className="block font-normal">semana · anterior</span></th>
              <th className="px-2 text-right font-medium">Por 1.000</th><th className="px-2 text-right font-medium">Calificadas</th><th className="px-2 text-right font-medium">Citas</th><th className="px-2 text-right font-medium">Ventas</th><th className="pl-2 text-right font-medium">Dólares</th>
            </tr></thead>
            <tbody>{filas.map((f) => (
              <tr key={`${f.cuenta}|${f.linea}|${f.oferta}`} className="border-b border-border/50">
                <td className="py-1 pr-3">{f.cuenta}</td><td className="px-2">{corte === 'linea' ? f.linea : corte === 'oferta' ? <span className="font-mono">{f.oferta}</span> : <>{f.linea} · <span className="font-mono">{f.oferta}</span></>}</td>
                <td className="px-2 text-right tabular-nums">{f.semana.piezas} · {f.anterior.piezas}</td><td className="px-2 text-right tabular-nums">{f.semana.alcance.toLocaleString('es-EC')}</td>
                <td className="px-2 text-right tabular-nums">{f.semana.comentarios}</td>
                <td className="px-2 text-right tabular-nums"><span className="font-semibold">{f.semana.conversaciones}</span> · {f.anterior.conversaciones}</td>
                <td className="px-2 text-right tabular-nums">{f.semana.conversacionesPor1000 != null ? n1(f.semana.conversacionesPor1000) : 'sin dato'}</td>
                <td className="px-2 text-right tabular-nums">{f.semana.conDatos}</td><td className="px-2 text-right tabular-nums">{f.semana.citas ?? 'sin dato'}</td>
                <td className="px-2 text-right tabular-nums">{f.semana.ventas}</td><td className="pl-2 text-right tabular-nums">{f.semana.dolares ? '$' + Math.round(f.semana.dolares).toLocaleString('es-EC') : '—'}</td>
              </tr>))}
            </tbody>
          </table>}
      {todas.length > filas.length && <p className="mt-1 text-[11px] text-text-muted">Se muestran {filas.length} de {todas.length}, las que más conversaciones y piezas tienen.</p>}
    </div>
  )
}

function Pruebas({ grupos }: { grupos: GrupoPrueba[] }) {
  return (
    <div className="overflow-x-auto">
      <p className="mb-1 flex items-center gap-1 text-xs font-medium text-text-muted">Reels de prueba <Ayuda termino="reels_de_prueba" /></p>
      {!grupos.length
        ? <p className="text-xs text-text-muted">Aún no hay reels de prueba registrados. Cuando CONTENIDO publique el primero con su grupo y sus variantes, aparece aquí con su ganador y si pasó a seguidores.</p>
        : <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-left text-text-muted">
              <th className="py-1 pr-3 font-medium">Grupo</th><th className="px-2 font-medium">Cuenta</th><th className="px-2 text-right font-medium">Variantes</th>
              <th className="px-2 font-medium">Ganador</th><th className="px-2 text-right font-medium">Salto 3 s</th><th className="px-2 text-right font-medium">Tiempo</th><th className="px-2 text-right font-medium">Envíos/1.000</th><th className="pl-2 font-medium">¿Pasó a seguidores?</th>
            </tr></thead>
            <tbody>{grupos.map((g) => (
              <tr key={g.grupo} className="border-b border-border/50">
                <td className="py-1 pr-3 font-mono">{g.grupo}</td><td className="px-2">{g.cuenta}</td><td className="px-2 text-right tabular-nums">{g.variantes}</td>
                <td className="px-2">{g.ganador ? <span title={g.ganador.tema}>{g.ganador.variante ? `${g.ganador.variante} · ` : ''}<span className="font-mono">{g.ganador.codigo || '—'}</span></span> : 'aún sin ganador'}</td>
                <td className="px-2 text-right tabular-nums">{g.ganador?.saltoPct != null ? n1(g.ganador.saltoPct) + ' %' : 'sin dato'}</td>
                <td className="px-2 text-right tabular-nums">{g.ganador?.tiempoSeg != null ? n1(g.ganador.tiempoSeg) + ' s' : 'sin dato'}</td>
                <td className="px-2 text-right tabular-nums">{g.ganador?.enviosPor1000 != null ? n1(g.ganador.enviosPor1000) : 'sin dato'}</td>
                <td className="pl-2">{g.graduada === null ? <span className="text-text-muted">sin dato</span> : g.graduada ? 'Sí' : 'Aún no'}</td>
              </tr>))}
            </tbody>
          </table>}
    </div>
  )
}

export default function TableroIndicadores() {
  const [d, setD] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  const [sel, setSel] = useState(0)
  useEffect(() => { acaFetch<Datos>('/api/panel/indicadores').then(setD).catch((e) => setError(e.message)) }, [])
  if (error) return <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">Indicadores por cuenta: {error}</p>
  if (!d) return <div className="flex items-center gap-2 p-4 text-xs text-text-muted"><Loader2 size={14} className="animate-spin" /> Leyendo Instagram y el CRM…</div>
  const c = d.cuentas[Math.min(sel, d.cuentas.length - 1)]
  return (
    <section className="space-y-3 rounded-xl border border-border bg-white p-5">
      <p className="eyebrow flex items-center gap-1">Indicadores por cuenta y día <Ayuda termino="indicadores_cuenta_dia" /></p>
      <Lecturas items={lecturasIndicadores(d)} titulo="Lectura de la semana" className="rounded-xl border border-border bg-white" />
      {c && <>
        <div className="flex flex-wrap gap-1.5">
          {d.cuentas.map((x, i) => <button key={x.cuenta} type="button" onClick={() => setSel(i)} className={`rounded-full border px-3 py-1 text-xs ${i === sel ? 'border-accent bg-accent text-white' : 'border-border hover:border-accent'}`}>{x.cuenta}</button>)}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-left text-text-muted">
              <th className="py-1 pr-3 font-medium">Indicador</th>
              {c.dias.map((x) => <th key={x.dia} className="px-2 text-right font-medium">{diaCorto(x.dia)}</th>)}
              <th className="px-2 text-right font-semibold">7 días</th><th className="pl-2 text-right font-medium">Anteriores</th>
            </tr></thead>
            <tbody>{FILAS.map((r) => (
              <tr key={r.k} className="border-b border-border/50">
                <td className="py-1 pr-3 whitespace-nowrap">{r.t} {r.ayuda && <Ayuda termino={r.ayuda} />}</td>
                {c.dias.map((x) => <td key={x.dia} className="px-2 text-right tabular-nums">{valor(x.v, r.k, r.f)}</td>)}
                <td className="px-2 text-right tabular-nums font-semibold">{valor(c.semana, r.k, r.f)}</td><td className="pl-2 text-right tabular-nums text-text-muted">{valor(c.anterior, r.k, r.f)}</td>
              </tr>))}
            </tbody>
          </table>
        </div>
      </>}
      {!!d.sinDato.length && <p className="text-[11px] text-amber-800">Sin dato: {d.sinDato.join(' · ')}.</p>}
      <p className="text-[11px] text-text-muted">Día de Quito. El alcance, las visitas al perfil y los seguidores son de la cuenta (Instagram, día del Pacífico); las tasas por 1.000 y el salto son de lo publicado ese día y los últimos 2 días aún se están llenando. Conversaciones, calificadas, citas, ventas y dólares salen del CRM por la pieza de origen. Leído {new Date(d.calculado).toLocaleTimeString('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit' })}.</p>
      <PorLinea lineas={d.lineas || []} ofertas={d.ofertas || []} ambas={d.lineasOfertas || []} />
      <Pruebas grupos={d.pruebas} />
    </section>
  )
}
