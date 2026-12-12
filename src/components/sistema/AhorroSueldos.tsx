'use client'

// «Cuántos sueldos te ahorras»: puestos que cubre cada nivel y lo que costarían al sueldo básico legal. La cuenta vive en lib/suscripciones/ahorro.ts
// (sueldo básico 2026 de Ecuador + aporte patronal + décimos + vacaciones); aquí solo se muestra, con su fórmula a la vista.
import { useEffect, useState } from 'react'
import { ahorroPorNivel, APORTE_PATRONAL, costoMensualDePuesto, SBU } from '@/lib/suscripciones/ahorro'

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const usd2 = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const COLOR: Record<string, string> = { BASICO: '#ff8a45', PRO: '#ff6a1a', LEYENDA: '#ea580c', EMPRESAS: '#34d399' }

export default function AhorroSueldos() {
  const [precios, setPrecios] = useState<Record<string, number>>({})
  useEffect(() => { fetch('/api/publico/saas/planes').then((r) => r.json()).then((j) => setPrecios(Object.fromEntries((j.planes || []).map((p: { codigo: string; precio_mensual: number }) => [p.codigo, p.precio_mensual])))).catch(() => undefined) }, [])
  const niveles = ahorroPorNivel()
  const un = costoMensualDePuesto()
  return (
    <div>
      <div className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
        {niveles.map((n) => {
          const precio = n.plan === 'EMPRESAS' ? 150 : precios[n.plan]
          return (
            <div key={n.plan} data-rev className="relative w-[78vw] shrink-0 snap-center overflow-hidden rounded-3xl border bg-surface p-5 lg:w-auto" style={{ borderColor: COLOR[n.plan] + '66' }}>
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-3xl" style={{ background: COLOR[n.plan] + '33' }} />
              <p className="relative text-xs font-semibold uppercase tracking-wider" style={{ color: COLOR[n.plan] }}>{n.etiqueta}</p>
              <p className="relative mt-3 font-display text-6xl leading-none text-text"><span data-cuenta={n.puestos}>{n.puestos}</span></p>
              <p className="relative mt-1 text-sm font-medium text-text">puestos de trabajo cubiertos</p>
              <p className="relative mt-3 text-sm text-text-muted">Contratarlos costaría al menos <b className="text-text">{usd(n.sueldosMes)} al mes</b>.</p>
              {precio ? <p className="relative mt-1 text-sm text-text-muted">{n.plan === 'EMPRESAS' ? 'Sistema propio desde ' : 'Tu plan: '}<b style={{ color: COLOR[n.plan] }}>{usd2(precio)}/mes</b></p> : null}
              <ul className="relative mt-4 space-y-1 text-xs text-text-muted">
                {n.nuevos.map((p) => <li key={p} className="flex gap-1.5"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: COLOR[n.plan] }} />{p}</li>)}
              </ul>
              {n.plan !== 'BASICO' && <p className="relative mt-3 text-[11px] text-text-muted/80">Más los puestos del nivel anterior.</p>}
            </div>
          )
        })}
      </div>
      <p data-rev className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-text-muted">
        Cuenta conservadora: un puesto al sueldo básico 2026 de Ecuador ({usd2(SBU)}) con aporte patronal al IESS ({(APORTE_PATRONAL * 100).toFixed(2).replace('.', ',')} %), décimo tercero, décimo cuarto y vacaciones cuesta {usd2(un)} al mes.
        Sin fondos de reserva, equipo ni oficina; un community manager o un editor reales ganan más. No significa despedir a nadie: es el trabajo que dejas de contratar o de hacer a mano.
      </p>
    </div>
  )
}
