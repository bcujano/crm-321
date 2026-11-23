'use client'

// Panel de Control → Ejecución → Resultados por intención de pieza (decisión de Byron, 2026-11-20 noche): por cuenta e intención, las piezas,
// la mediana de su métrica por 1.000 de alcance, la mejor y la peor, semana actual contra la anterior.
import { useState } from 'react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { lecturasIntencion } from '@/lib/lecturas-intencion'
import { METRICA_INTENCION, NOMBRE_INTENCION, type FilaIntencion, type GrupoInt } from '@/lib/marketing/por-intencion'

const num = (n: number) => n.toLocaleString('es-EC', { maximumFractionDigits: 1 })
const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')

function Celda({ g, antes }: { g: GrupoInt; antes?: GrupoInt }) {
  if (!g.piezas) return <span className="text-text-muted">—</span>
  if (g.mediana == null) return <span className="text-text-muted">muestra insuficiente <span className="tabular-nums">({g.medidas} de {g.piezas} medidas)</span></span>
  const d = antes?.mediana ? (g.mediana - antes.mediana) / antes.mediana : null
  return <span className="tabular-nums"><span className="font-semibold">{num(g.mediana)}</span>{d != null && <span className={d >= 0 ? 'text-emerald-700' : 'text-red-600'}> {d >= 0 ? '+' : ''}{Math.round(d * 100)} %</span>}</span>
}

type Resultado = { filas: FilaIntencion[]; sinIntencion: number }

export default function ResultadosPorIntencion({ datos: total }: { datos: (Resultado & { lineas?: Record<string, Resultado>; nombres?: string[]; ofertas?: Record<string, Resultado>; nombresOfertas?: string[] }) | null }) {
  const [linea, setLinea] = useState('')
  const [oferta, setOferta] = useState('')
  if (!total || !total.filas.length) return null
  // La línea y la oferta no se combinan aquí (cada corte se recalcula entero): elegir una deja la otra en «Todas»
  const datos: Resultado = (oferta && total.ofertas?.[oferta]) || (linea && total.lineas?.[linea]) || total
  return (
    <div className="space-y-3">
      <p className="eyebrow flex items-center gap-1">Resultados por intención de pieza <Ayuda termino="resultados_por_intencion" /></p>
      {(!!total.nombres?.length || !!total.nombresOfertas?.length) && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
          {!!total.nombres?.length && <label className="flex items-center gap-2">Línea de negocio <Ayuda termino="linea_negocio" />
            <select value={linea} onChange={(e) => { setLinea(e.target.value); setOferta('') }} className="rounded-lg border border-border bg-white px-2 py-1 text-xs text-text">
              <option value="">Todas</option>{total.nombres.map((n) => <option key={n} value={n}>{n}</option>)}
            </select></label>}
          {!!total.nombresOfertas?.length && <label className="flex items-center gap-2">Oferta (palabra) <Ayuda termino="oferta_palabra" />
            <select value={oferta} onChange={(e) => { setOferta(e.target.value); setLinea('') }} className="rounded-lg border border-border bg-white px-2 py-1 text-xs text-text">
              <option value="">Todas</option>{total.nombresOfertas.map((n) => <option key={n} value={n}>{n}</option>)}
            </select></label>}
        </div>
      )}
      {!datos.filas.length && <p className="text-xs text-text-muted">Esa línea u oferta no tiene piezas en las últimas 2 semanas.</p>}
      <Lecturas items={lecturasIntencion(datos.filas, datos.sinIntencion)} titulo="¿Qué hago con esto?" className="rounded-xl border border-border bg-white" />
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead><tr className="border-b border-border text-left text-text-muted">
            <th className="py-1 pr-3 font-medium">Cuenta</th><th className="px-2 font-medium">Intención</th>
            <th className="px-2 text-right font-medium">Piezas<span className="block font-normal">esta · anterior</span></th>
            <th className="px-2 text-right font-medium">Mediana por 1.000<span className="block font-normal">esta semana</span></th>
            <th className="px-2 text-right font-medium">Mediana por 1.000<span className="block font-normal">semana anterior</span></th>
            <th className="px-2 font-medium">Mejor</th><th className="pl-2 font-medium">Peor</th>
          </tr></thead>
          <tbody>{datos.filas.map((f) => (
            <tr key={`${f.cuenta}|${f.intencion}`} className="border-b border-border/50 align-top">
              <td className="py-1 pr-3">{f.cuenta}</td>
              <td className="px-2">{NOMBRE_INTENCION[f.intencion]}<span className="block text-[10px] text-text-muted">{METRICA_INTENCION[f.intencion]}</span>
                {f.intencion === 'captar' && (f.actual.piezas > 0) && <span className="block text-[10px] text-text-muted">{f.actual.comentariosConPalabra} comentarios → {f.actual.dms} mensajes → {f.actual.leads} leads → {usd(f.actual.cobrado)}</span>}</td>
              <td className="px-2 text-right tabular-nums">{f.actual.piezas} · {f.anterior.piezas}</td>
              <td className="px-2 text-right"><Celda g={f.actual} antes={f.anterior} /></td>
              <td className="px-2 text-right"><Celda g={f.anterior} /></td>
              <td className="px-2">{f.actual.mejor ? <span title={f.actual.mejor.tema}><span className="font-mono">{f.actual.mejor.codigo || '—'}</span> <span className="tabular-nums">{num(f.actual.mejor.valor)}</span></span> : '—'}</td>
              <td className="pl-2">{f.actual.peor ? <span title={f.actual.peor.tema}><span className="font-mono">{f.actual.peor.codigo || '—'}</span> <span className="tabular-nums">{num(f.actual.peor.valor)}</span></span> : '—'}</td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-text-muted">Semana = últimos 7 días de Quito. Una pieza se mide con 48 h y alcance de al menos 100. Mediana, mejor y peor solo con 3 o más piezas medidas. «Seguir» usa los seguidores nuevos de la cuenta el día de la pieza, porque Instagram no los da por pieza.</p>
    </div>
  )
}
