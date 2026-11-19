'use client'

// A qué cuentas aporta una referencia y para qué tipo de contenido (Byron, 2026-11-19: «ponme algo en cada tarjeta de referente donde pueda
// decidir a qué cuenta o cuentas aporta»). En la tarjeta va en corto (las cuentas); en la ficha, completo (cuentas, tipos y «todas las de
// este creador»). Las cuentas salen de las fichas de marca: una marca nueva aparece sola. Lo decidido manda en la fábrica.
import { useState } from 'react'
import { Check, Loader2, Plus } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { TIPOS_CONTENIDO_BASE, destinoDe, type DestinoReferencia as Destino, type MarcaContenido } from '@/lib/marketing/destino-referencia'

export function DestinoReferencia({ id, contenido, marcas, tiposExtra = [], compacto, creador, onGuardado }: {
  id: string; contenido: unknown; marcas: MarcaContenido[]; tiposExtra?: string[]; compacto?: boolean; creador?: string
  onGuardado: (d: Destino | null) => void
}) {
  const actual = destinoDe(contenido)
  const [cuentas, setCuentas] = useState<string[]>(actual?.cuentas || [])
  const [tipos, setTipos] = useState<string[]>(actual?.tipos || [])
  const [nuevo, setNuevo] = useState('')
  const [todas, setTodas] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const opcionesTipo = [...new Set([...TIPOS_CONTENIDO_BASE, ...tiposExtra, ...tipos])]

  async function guardar(c = cuentas, t = tipos, delCreador = todas) {
    setOcupado(true)
    try {
      const r = await acaFetch<{ destino: Destino; cambiadas: number }>('/api/marketing/estudio', { body: { accion: 'destino_referencia', id, cuentas: c, tipos: t, todas_del_creador: delCreador } })
      onGuardado(r.destino.cuentas.length || r.destino.tipos.length ? r.destino : null)
      if (!compacto) toast.success(r.cambiadas > 1 ? `Guardado en ${r.cambiadas} referencias de @${creador}` : 'Guardado: la fábrica la usa solo en esas cuentas')
    } catch (e) { toast.error((e as Error).message) }
    setOcupado(false)
  }
  const alternar = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x])

  if (!marcas.length) return <p className="text-[10px] text-text-muted">Aún no hay marcas con su cuenta de Instagram: créalas en Biblioteca → Marca.</p>

  if (compacto) return (
    <div className="flex flex-wrap items-center gap-1" onClick={(e) => e.stopPropagation()}>
      {marcas.map((m) => {
        const on = cuentas.includes(m.id)
        return <button key={m.id} type="button" disabled={ocupado} title={`${on ? 'Quitar' : 'Usar en'} ${m.nombre}${m.cuenta ? ` (${m.cuenta})` : ''}`}
          onClick={() => { const c = alternar(cuentas, m.id); setCuentas(c); guardar(c, tipos, false) }}
          className={`rounded-full border px-1.5 py-0.5 text-[9px] ${on ? 'border-accent bg-accent text-white' : 'border-border text-text-muted'}`}>{on && <Check size={9} className="-mt-px mr-0.5 inline" />}{m.corto}</button>
      })}
      {!cuentas.length && <span className="text-[9px] text-amber-700">sin decidir</span>}
      {ocupado && <Loader2 size={10} className="animate-spin text-text-muted" />}
    </div>
  )

  return (
    <div className="grid gap-2">
      <div>
        <p className="mb-1 text-[11px] font-medium">A qué cuenta o cuentas aporta <Ayuda termino="destino_referencia" /></p>
        <div className="flex flex-wrap gap-1">{marcas.map((m) => (
          <button key={m.id} type="button" onClick={() => setCuentas(alternar(cuentas, m.id))}
            className={`rounded-full border px-2.5 py-1 text-xs ${cuentas.includes(m.id) ? 'border-accent bg-accent text-white' : 'border-border'}`}>{m.nombre}{m.cuenta ? <span className="opacity-70"> · {m.cuenta}</span> : null}</button>))}</div>
        {!cuentas.length && <p className="mt-1 text-[10px] text-amber-700">Sin decidir: la fábrica la reparte sola según su tema. Al elegir cuentas, solo sale por esas.</p>}
      </div>
      <div>
        <p className="mb-1 text-[11px] font-medium">Para qué tipo de contenido <Ayuda termino="tipo_contenido_referencia" /></p>
        <div className="flex flex-wrap items-center gap-1">
          {opcionesTipo.map((t) => <button key={t} type="button" onClick={() => setTipos(alternar(tipos, t))}
            className={`rounded-full border px-2 py-0.5 text-[11px] ${tipos.includes(t) ? 'border-primary bg-primary text-white' : 'border-border'}`}>{t}</button>)}
          <span className="inline-flex items-center gap-1">
            <input value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder="Otro tipo…" maxLength={40} className="w-28 rounded-lg border border-border px-2 py-0.5 text-[11px]"
              onKeyDown={(e) => { if (e.key === 'Enter' && nuevo.trim()) { setTipos([...new Set([...tipos, nuevo.trim()])]); setNuevo('') } }} />
            <button type="button" aria-label="Agregar tipo" disabled={!nuevo.trim()} onClick={() => { setTipos([...new Set([...tipos, nuevo.trim()])]); setNuevo('') }} className="rounded border border-border p-0.5"><Plus size={11} /></button>
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {creador && <label className="inline-flex items-center gap-1 text-[11px] text-text-muted"><input type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} /> Lo mismo para todas las referencias de @{creador}</label>}
        <button type="button" disabled={ocupado} onClick={() => guardar()} className="ml-auto inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs text-white">{ocupado ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />} Guardar decisión</button>
      </div>
    </div>
  )
}
