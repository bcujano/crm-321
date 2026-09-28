'use client'

// D2 · SIMULADOR DE INVERSIÓN. Entra un monto; sale, por zona del Index 321, cuántos m² compra, cuánto
// arriendo daría y en cuántos años se repaga. Las cuentas están en lib/inversion.ts y las lecturas en
// lib/lecturas-mercado.ts: ninguna cifra la escribe una IA.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ExternalLink, Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { fetchInversion } from '@/lib/api'
import { opcionesInversion, type FilaZona } from '@/lib/inversion'
import { lecturaInversion } from '@/lib/lecturas-mercado'
import { MUESTRAS_MINIMAS } from '@/lib/cruces'
import { urlDe } from '@/lib/fuente-dato'

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const dec = (n: number, d = 1) => n.toLocaleString('es-EC', { minimumFractionDigits: d, maximumFractionDigits: d })
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function Enlace({ fuente, texto }: { fuente: string | null; texto: string }) {
  const u = urlDe(fuente)
  return u
    ? <a href={u} target="_blank" rel="noreferrer" className="text-accent inline-flex items-center gap-0.5">{texto}<ExternalLink size={10} /></a>
    : <span className="text-text-muted">{texto} sin enlace</span>
}

export default function InversionPage() {
  const [filas, setFilas] = useState<FilaZona[] | null>(null)
  const [error, setError] = useState('')
  const [texto, setTexto] = useState('')
  const monto = Number(texto.replace(/[^\d]/g, '')) || 0

  useEffect(() => { fetchInversion().then((d) => setFilas(d.filas)).catch((e) => setError(e.message)) }, [])
  const opciones = useMemo(() => opcionesInversion(monto, filas || []), [monto, filas])

  return (
    <div>
      <PageHeader eyebrow="Mercado" title="Simulador de inversión"
        subtitle="Escribe cuánto quieres invertir y mira, zona por zona, cuánto compras, cuánto arriendo da y en cuántos años se repaga." />

      <div className="bg-white rounded-xl border border-border p-5 mb-4 flex flex-wrap items-end gap-4">
        <label className="text-sm">
          <span className="block text-xs text-text-muted mb-1">Monto a invertir (USD)</span>
          <input value={texto} onChange={(e) => setTexto(e.target.value)} inputMode="numeric" placeholder="p. ej. 100000"
            className="rounded-lg border border-border px-3 py-2 text-sm w-48 focus:border-accent focus:outline-none" />
        </label>
        <p className="text-xs text-text-muted max-w-xl">
          Es para comprar un inmueble hecho y arrendarlo. Si la idea es construir, usa{' '}
          <Link href="/municipio/factibilidad" className="text-accent">Factibilidad</Link>; si es un proyecto con contenedores, el{' '}
          <Link href="/mercado/simulador" className="text-accent">Simulador de contenedores</Link>.
        </p>
      </div>

      {error && <div className="bg-white rounded-xl border border-border p-5 text-sm text-text-muted">No se pudieron leer los precios del Index: {error}</div>}
      {!filas && !error && <div className="bg-white rounded-xl border border-border p-6 text-sm text-text-muted inline-flex items-center gap-2"><Loader2 size={15} className="animate-spin" /> Leyendo los precios del Index…</div>}
      {filas && !monto && <div className="bg-white rounded-xl border border-border p-6 text-sm text-text-muted">Escribe un monto para ver las opciones.</div>}

      {filas && monto > 0 && (
        <div className="space-y-4">
          <Lecturas items={lecturaInversion(monto, opciones)} titulo="¿Dónde conviene poner este monto?" />
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">Qué compra {usd(monto)} en cada zona</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[760px]">
                <thead><tr className="text-left text-xs text-text-muted border-b border-border">
                  <th className="pb-2">Zona</th>
                  <th className="text-right">Venta /m²</th>
                  <th className="text-right">m² que compra</th>
                  <th className="text-right">Arriendo /m² mes</th>
                  <th className="text-right">Arriendo al mes</th>
                  <th className="text-right whitespace-nowrap">Bruto al año <Ayuda termino="rentabilidad_bruta" lado="izquierda" /></th>
                  <th className="text-right whitespace-nowrap">Repago <Ayuda termino="anios_repago" lado="izquierda" /></th>
                  <th className="text-right">Respaldo</th>
                </tr></thead>
                <tbody>
                  {opciones.map((o) => (
                    <tr key={o.zona} className={`border-b border-border last:border-0 ${o.medida ? '' : 'text-text-muted'}`}>
                      <td className="py-2 font-medium">{cap(o.zona)}{!o.medida && <span className="block text-[10px] font-normal">indicio</span>}</td>
                      <td className="text-right tabular-nums">{usd(o.venta_m2)}</td>
                      <td className="text-right tabular-nums">{dec(o.m2, 0)}</td>
                      <td className="text-right tabular-nums">${dec(o.arriendo_m2, 2)}</td>
                      <td className="text-right tabular-nums">{usd(o.renta_mensual)}</td>
                      <td className="text-right tabular-nums font-medium">{dec(o.bruta_pct, 2)} %</td>
                      <td className="text-right tabular-nums">{dec(o.anios_repago)} años</td>
                      <td className="text-right text-[11px] leading-tight">
                        <Enlace fuente={o.fuente_venta} texto={`venta ${o.muestras_venta}`} /><br />
                        <Enlace fuente={o.fuente_arriendo} texto={`arriendo ${o.muestras_arriendo}`} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-text-muted">
              Precios del Index 321, último período. «Respaldo» = anuncios detrás de cada precio. En gris, las zonas con menos de{' '}
              {MUESTRAS_MINIMAS} anuncios o sin enlace a la fuente, en venta o en arriendo: son indicios y no se usan para concluir. Rentabilidad bruta: no descuenta
              vacancia, alícuota, predial, mantenimiento ni gastos de compra.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
