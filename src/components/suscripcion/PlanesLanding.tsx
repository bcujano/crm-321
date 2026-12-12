'use client'

// Planes de la landing /sistema: se leen en vivo de los planes de Dirección → Planes (nada de precios escritos aquí).
// Demo gratis, Básico, Pro y Leyenda (esta última se muestra con su precio y «muy pronto» hasta que esté lista para vender).
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, Minus } from 'lucide-react'
import { EMPRESA } from '@/lib/empresa'
import { abrirFormularioEmpresas } from '@/components/sistema/FormularioEmpresas'
import { ETIQUETA_MODULO, MODULOS, type Modulo } from '@/lib/suscripciones/reglas'

/** En la tarjeta solo el nombre de cada herramienta (antes de los dos puntos); el detalle está en «Todo lo que incluye». */
const corto = (c: string) => (c.includes(': ') ? c.split(': ')[0] : c)
const TOPE_LISTA = 9
interface Plan { codigo: string; nombre: string; descripcion: string; caracteristicas: string[]; precio_mensual: number; precio_anual: number | null; ahorro_anual: number; cuota_inicial: number; usuarios_max: number | null; leads_max: number | null; modulos: Modulo[]; proximamente: boolean; es_demo: boolean; a_medida?: boolean }
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })

export default function PlanesLanding() {
  const [planes, setPlanes] = useState<Plan[] | null>(null)
  const [periodo, setPeriodo] = useState<'mensual' | 'anual'>('mensual')

  useEffect(() => { fetch('/api/publico/saas/planes').then((r) => r.json()).then((j) => setPlanes(j.planes || [])).catch(() => setPlanes([])) }, [])

  if (planes === null) return <div className="h-72 animate-pulse rounded-3xl bg-surface" aria-hidden />
  if (!planes.length) return (
    <div className="mx-auto max-w-lg rounded-3xl border border-border bg-surface p-8 text-center">
      <p className="text-lg font-semibold text-text">Estamos abriendo las suscripciones</p>
      <p className="mt-2 text-sm text-text-muted">Escríbenos por WhatsApp y te avisamos el día que abrimos.</p>
      <a href={`https://wa.me/${EMPRESA.whatsapp}`} className="btn btn-primario mt-5">Escribir por WhatsApp</a>
    </div>
  )

  const medida = planes.find((p) => p.a_medida)
  const lista = planes.filter((p) => !p.a_medida)
  const recomendado = lista.find((p) => p.codigo === 'PRO')?.codigo
  const hayAnual = lista.some((p) => p.precio_anual)
  return (
    <div>
      {hayAnual && (
        <div className="mb-10 flex justify-center">
          <div className="tabs" role="tablist" aria-label="Período de pago">
            {(['mensual', 'anual'] as const).map((x) => <button key={x} role="tab" aria-selected={periodo === x} onClick={() => setPeriodo(x)} className="tab !px-5">{x === 'mensual' ? 'Mensual' : 'Anual · 2 meses gratis'}</button>)}
          </div>
        </div>
      )}
      <div className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-4 pt-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 xl:grid-cols-4">
        {lista.map((p) => {
          const anual = periodo === 'anual' && !!p.precio_anual
          const valor = anual ? p.precio_anual! : p.precio_mensual
          const destacado = p.codigo === recomendado
          return (
            <div key={p.codigo} data-rev className={`relative flex w-[84vw] shrink-0 snap-center flex-col rounded-3xl border p-6 sm:w-auto ${destacado ? 'border-accent bg-surface shadow-[0_30px_90px_-40px_rgba(255,106,26,0.7)]' : 'border-border bg-surface'}`}>
              {destacado && <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-white">Recomendado</span>}
              <h3 className="font-display text-xl text-text">{p.nombre}</h3>
              <p className="mt-1 min-h-10 text-sm text-text-muted">{p.descripcion}</p>
              <p className="mt-5 text-4xl font-bold tracking-tight text-text">{p.precio_mensual === 0 ? 'Gratis' : usd(valor)}{p.precio_mensual > 0 && <span className="text-sm font-normal text-text-muted"> / {anual ? 'año' : 'mes'}</span>}</p>
              <p className="mt-1 min-h-5 text-xs text-text-muted">{p.precio_mensual === 0 ? 'Sin tarjeta, sin vencimiento' : anual ? `Ahorras ${usd(p.ahorro_anual)} frente a pagar cada mes` : p.precio_anual ? `o ${usd(p.precio_anual)} al año` : ''}</p>
              <ul className="mt-5 flex-1 space-y-2.5 text-sm text-text">
                {p.caracteristicas.slice(0, TOPE_LISTA).map((c) => <li key={c} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-accent" />{corto(c)}</li>)}
              </ul>
              {p.caracteristicas.length > TOPE_LISTA && <a href="#incluye" className="mt-3 inline-block text-xs font-medium text-accent hover:underline">y {p.caracteristicas.length - TOPE_LISTA} más · ver todo lo que incluye →</a>}
              {p.proximamente
                ? <a href={`https://wa.me/${EMPRESA.whatsapp}?text=${encodeURIComponent('Hola, quiero entrar a la lista de espera del plan Leyenda')}`} className="btn btn-borde mt-6">Entrar a la lista de espera</a>
                : <Link href={`/registro?plan=${encodeURIComponent(p.codigo)}&periodo=${anual ? 'anual' : 'mensual'}`} className={`btn mt-6 ${destacado || p.es_demo ? 'btn-primario' : 'btn-borde'}`}>{p.es_demo ? 'Crear mi demo gratis' : 'Elegir este plan'}</Link>}
              {p.proximamente && <p className="mt-2 text-center text-[11px] font-medium text-accent">Muy pronto</p>}
            </div>
          )
        })}
      </div>

      {medida && (
        <div data-rev className="relative mt-6 overflow-hidden rounded-3xl border border-accent/40 bg-surface p-6 sm:p-8">
          <div className="pointer-events-none absolute -left-10 -top-10 h-48 w-48 rounded-full bg-accent/20 blur-3xl" />
          <div className="relative grid items-center gap-6 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="eyebrow">Sistema propio a la medida</p>
              <h3 className="mt-1 font-display text-3xl text-text">{medida.nombre}</h3>
              <p className="mt-2 text-text-muted">{medida.descripcion}</p>
              <ul className="mt-4 grid gap-2 text-sm text-text sm:grid-cols-2">{medida.caracteristicas.slice(0, 12).map((c) => <li key={c} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-accent" />{corto(c)}</li>)}</ul>
            </div>
            <div className="text-center lg:text-right">
              <p className="text-xs text-text-muted">Desde</p>
              <p className="text-4xl font-bold tracking-tight text-text">{usd(medida.cuota_inicial)}<span className="text-sm font-normal text-text-muted"> de instalación</span></p>
              <p className="text-lg text-text">+ desde {usd(medida.precio_mensual)}<span className="text-sm text-text-muted"> al mes</span></p>
              <button onClick={abrirFormularioEmpresas} className="btn btn-primario mt-4">Hablar con el equipo</button>
            </div>
          </div>
        </div>
      )}

      <div data-rev className="mt-10 hidden overflow-x-auto rounded-3xl border border-border bg-surface sm:block">
        <table className="w-full min-w-[640px] text-sm">
          <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wider text-text-muted"><th className="px-5 py-3 font-medium">Qué incluye</th>{lista.map((p) => <th key={p.codigo} className="px-3 py-3 text-center font-medium">{p.nombre}</th>)}</tr></thead>
          <tbody>
            {MODULOS.map((m) => (
              <tr key={m} className="border-b border-border last:border-0">
                <td className="px-5 py-3 text-text">{ETIQUETA_MODULO[m]}</td>
                {lista.map((p) => <td key={p.codigo} className="px-3 py-3 text-center">{p.modulos.includes(m) ? <Check size={16} className="mx-auto text-accent" /> : <Minus size={16} className="mx-auto text-text-muted/40" />}</td>)}
              </tr>
            ))}
            <tr className="border-b border-border"><td className="px-5 py-3 text-text">Usuarios</td>{lista.map((p) => <td key={p.codigo} className="px-3 py-3 text-center text-text-muted">{p.usuarios_max ?? 'Sin tope'}</td>)}</tr>
            <tr><td className="px-5 py-3 text-text">Leads</td>{lista.map((p) => <td key={p.codigo} className="px-3 py-3 text-center text-text-muted">{p.leads_max ?? 'Sin tope'}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-center text-xs text-text-muted">En todos los planes la IA trabaja con tus propias APIs (OpenAI, Anthropic, Google…): pagas solo lo que uses, directo al proveedor y sin recargo nuestro.</p>
    </div>
  )
}
