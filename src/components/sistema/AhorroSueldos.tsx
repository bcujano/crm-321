'use client'

// «Cuenta los sueldos que dejas de pagar»: la pieza más grande de la landing. Un selector de nivel y, debajo, cifras ENORMES en orden de importancia:
// 1) puestos de trabajo cubiertos, 2) lo que costarían al mes, 3) cuántas veces más que el plan, 4) la lista de puestos.
// La cuenta vive en lib/suscripciones/ahorro.ts (sueldo básico 2026 + IESS patronal + décimos + vacaciones); aquí solo se muestra, con su fórmula a la vista.
import { useEffect, useRef, useState } from 'react'
import { ahorroPorNivel, APORTE_PATRONAL, costoMensualDePuesto, SBU } from '@/lib/suscripciones/ahorro'

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const usd2 = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const COLOR: Record<string, string> = { BASICO: '#ff8a45', PRO: '#ff6a1a', LEYENDA: '#ea580c', EMPRESAS: '#34d399' }

/** Número que corre hasta su valor cada vez que cambia (se queda quieto con «reducir movimiento»). */
function Corre({ valor, formato }: { valor: number; formato: (n: number) => string }) {
  const [v, setV] = useState(valor)
  const antes = useRef(valor)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(valor); antes.current = valor; return }
    const desde = antes.current, t0 = performance.now(), dur = 900
    let id = 0
    const paso = (t: number) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); setV(desde + (valor - desde) * e); if (k < 1) id = requestAnimationFrame(paso); else antes.current = valor }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [valor])
  return <>{formato(v)}</>
}

export default function AhorroSueldos({ empresasMes = 150 }: { empresasMes?: number }) {
  const [precios, setPrecios] = useState<Record<string, number>>({})
  const [i, setI] = useState(2)            // arranca en Leyenda: el golpe más grande sin irse a Empresas
  const [auto, setAuto] = useState(true)
  const niveles = ahorroPorNivel()
  useEffect(() => { fetch('/api/publico/saas/planes').then((r) => r.json()).then((j) => setPrecios(Object.fromEntries((j.planes || []).map((p: { codigo: string; precio_mensual: number }) => [p.codigo, p.precio_mensual])))).catch(() => undefined) }, [])
  useEffect(() => {
    if (!auto || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setInterval(() => setI((x) => (x + 1) % niveles.length), 5200)
    return () => window.clearInterval(t)
  }, [auto, niveles.length])

  const n = niveles[i], c = COLOR[n.plan]
  const precio = n.plan === 'EMPRESAS' ? empresasMes : precios[n.plan]
  const veces = precio ? Math.round(n.sueldosMes / precio) : null
  const pctPlan = precio ? Math.max(1.5, Math.min(100, (precio / n.sueldosMes) * 100)) : 4
  const un = costoMensualDePuesto()
  return (
    <div>
      <div className="mx-auto flex max-w-3xl flex-wrap justify-center gap-2" role="tablist" aria-label="Nivel del plan">
        {niveles.map((x, k) => (
          <button key={x.plan} role="tab" aria-selected={k === i} onClick={() => { setI(k); setAuto(false) }}
            className={`rounded-full border px-5 py-2 text-sm font-semibold transition-all ${k === i ? 'scale-105 text-white shadow-lg' : 'border-border bg-surface text-text-muted hover:text-text'}`}
            style={k === i ? { background: COLOR[x.plan], borderColor: COLOR[x.plan] } : undefined}>{x.etiqueta}</button>
        ))}
      </div>

      <div data-rev className="relative mt-8 overflow-hidden rounded-[2rem] border bg-surface p-6 sm:p-10" style={{ borderColor: c + '88', boxShadow: `0 30px 90px -30px ${c}66` }}>
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full blur-3xl transition-colors duration-700" style={{ background: c + '40' }} />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full blur-3xl transition-colors duration-700" style={{ background: c + '22' }} />

        {/* 1 · Puestos: lo primero y lo más grande */}
        <div className="relative text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em]" style={{ color: c }}>Con el plan {n.etiqueta} tienes cubiertos</p>
          <p className="mt-2 font-display font-bold leading-[0.85] text-text [font-size:clamp(7rem,26vw,17rem)]" style={{ textShadow: `0 0 80px ${c}55` }}><Corre valor={n.puestos} formato={(x) => String(Math.round(x))} /></p>
          <p className="font-display text-2xl text-text sm:text-4xl">puestos de trabajo</p>
        </div>

        {/* 2 · Dinero: lo que costaría con personas */}
        <div className="relative mt-8 text-center">
          <p className="text-sm text-text-muted sm:text-base">Contratarlos costaría <b className="text-text">al menos</b></p>
          <p className="font-display font-bold leading-none [font-size:clamp(3.2rem,12vw,7rem)]" style={{ color: c }}><Corre valor={n.sueldosMes} formato={usd} /><span className="ml-1 text-[0.32em] font-medium text-text-muted">/mes</span></p>
          <p className="mt-1 text-sm text-text-muted">en sueldos, sin contar equipo ni oficina</p>
        </div>

        {/* 3 · Contraste con el plan */}
        <div className="relative mx-auto mt-8 max-w-2xl">
          <div className="space-y-2 text-xs sm:text-sm">
            <div><div className="mb-1 flex justify-between text-text-muted"><span>Sueldos de esos puestos</span><b className="text-text">{usd(n.sueldosMes)}</b></div><div className="h-4 w-full overflow-hidden rounded-full bg-surface-alt"><div className="h-full rounded-full transition-all duration-1000" style={{ width: '100%', background: `linear-gradient(90deg,${c}55,${c})` }} /></div></div>
            <div><div className="mb-1 flex justify-between text-text-muted"><span>{n.plan === 'EMPRESAS' ? 'Sistema propio, desde' : `Plan ${n.etiqueta}`}</span><b className="text-text">{precio ? usd2(precio) : '…'}</b></div><div className="h-4 w-full overflow-hidden rounded-full bg-surface-alt"><div className="h-full rounded-full bg-emerald-400 transition-all duration-1000" style={{ width: `${pctPlan}%` }} /></div></div>
          </div>
          {veces && veces > 1 && <p className="mt-5 text-center font-display text-2xl text-text sm:text-4xl"><span style={{ color: c }}>{veces} veces</span> más barato que contratar</p>}
        </div>

        {/* 4 · Los puestos, uno por uno: los nuevos de este nivel resaltados */}
        <ul className="relative mt-8 flex flex-wrap justify-center gap-2 text-xs sm:text-sm">
          {n.lista.map((p) => {
            const nuevo = n.nuevos.includes(p)
            return <li key={p} className={`rounded-full border px-3 py-1.5 transition-colors ${nuevo ? 'font-medium text-text' : 'border-border text-text-muted'}`} style={nuevo ? { borderColor: c, background: c + '1f' } : undefined}>{p}</li>
          })}
        </ul>
        {i > 0 && <p className="relative mt-3 text-center text-[11px] text-text-muted">Resaltados: los que suma este nivel. Los demás vienen del nivel anterior.</p>}
      </div>

      <p data-rev className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-text-muted">
        La cuenta, a la vista: un puesto al sueldo básico 2026 de Ecuador ({usd2(SBU)}) con aporte patronal al IESS ({(APORTE_PATRONAL * 100).toFixed(2).replace('.', ',')} %), décimo tercero, décimo cuarto y vacaciones cuesta {usd2(un)} al mes. Es un mínimo:
        sin fondos de reserva, equipo ni oficina, y un community manager o un editor reales ganan más. No significa despedir a nadie: es el trabajo que dejas de contratar o de hacer a mano.
      </p>
    </div>
  )
}
