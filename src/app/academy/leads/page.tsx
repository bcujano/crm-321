'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Loader2, Search, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { acaFetch, fechaCorta } from '@/lib/academy/cliente'
import { ETAPAS, type LeadAcademy } from '@/lib/academy/tipos'
import { toast } from '@/lib/toast'

type Fila = LeadAcademy & { academy_cursos?: { titulo: string } | null }
const TEMP: Record<string, string> = { caliente: 'bg-red-100 text-red-700', tibio: 'bg-amber-100 text-amber-700', frio: 'bg-sky-100 text-sky-700' }

export default function Personas() {
  const [leads, setLeads] = useState<Fila[] | null>(null)
  const [q, setQ] = useState('')
  const [etapa, setEtapa] = useState('')
  const [espera, setEspera] = useState(false)
  const [nuevo, setNuevo] = useState(false)
  const { agent } = useAuth()
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [f, setF] = useState({ nombre: '', telefono: '', email: '' })

  const cargar = () => acaFetch<{ leads: Fila[] }>(`/api/academy/leads${etapa ? `?etapa=${etapa}` : ''}`).then((r) => setLeads(r.leads)).catch((e) => toast.error(e.message))
  useEffect(() => { cargar() }, [etapa]) // eslint-disable-line react-hooks/exhaustive-deps
  const filtrados = useMemo(() => (leads || []).filter((l) => (!espera || l.lista_espera) && (!q || `${l.nombre} ${l.telefono} ${l.email || ''} ${l.empresa || ''}`.toLowerCase().includes(q.toLowerCase()))), [leads, q, espera])

  const alternar = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const borrarSel = async () => {
    if (!sel.size || !confirm(`¿Borrar ${sel.size} persona(s) con todo su historial, diagnóstico e inscripciones? No se puede deshacer.`)) return
    try { await acaFetch(`/api/academy/leads?ids=${[...sel].join(',')}`, { method: 'DELETE' }); toast.success('Borradas'); setSel(new Set()); cargar() }
    catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo borrar') }
  }

  const crear = async () => {
    try { await acaFetch('/api/academy/leads', { body: f }); setNuevo(false); setF({ nombre: '', telefono: '', email: '' }); cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') }
  }
  return (
    <div>
      <PageHeader eyebrow="Academy" title="Personas" subtitle="Todos los inscritos y contactos de Academy. Son independientes de los leads de 321 INMO."
        actions={<button onClick={() => setNuevo(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium"><Plus size={16} /> Agregar persona</button>} />
      {nuevo && (
        <div className="bg-white rounded-xl border border-border p-4 mb-4 grid gap-3 sm:grid-cols-4 items-end">
          {(['nombre', 'telefono', 'email'] as const).map((k) => <input key={k} placeholder={k === 'telefono' ? 'WhatsApp' : k[0].toUpperCase() + k.slice(1)} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="px-3 py-2 text-sm border border-border rounded-lg" />)}
          <div className="flex gap-2"><button onClick={crear} className="px-4 py-2 bg-accent text-white rounded-lg text-sm">Guardar</button><button onClick={() => setNuevo(false)} className="px-3 text-sm text-text-muted">Cancelar</button></div>
        </div>
      )}
      <div className="flex gap-2 flex-wrap mb-4">
        <div className="relative flex-1 min-w-48"><Search size={15} className="absolute left-3 top-2.5 text-text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, teléfono o correo" className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded-lg bg-white" /></div>
        <select value={etapa} onChange={(e) => setEtapa(e.target.value)} className="px-3 py-2 text-sm border border-border rounded-lg bg-white"><option value="">Todas las etapas</option>{ETAPAS.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
        <label className="inline-flex items-center gap-2 text-sm px-3"><input type="checkbox" checked={espera} onChange={(e) => setEspera(e.target.checked)} /> Solo lista de espera <Ayuda termino="lista_espera" /></label>
      </div>
      {admin && sel.size > 0 && (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm">
          <span className="text-red-800">{sel.size} seleccionada(s)</span>
          <div className="flex gap-3"><button onClick={() => setSel(new Set())} className="text-text-muted">Quitar selección</button><button onClick={borrarSel} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white"><Trash2 size={14} /> Borrar</button></div>
        </div>
      )}
      {!leads ? <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div> : (
        <div className="bg-white rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-text-muted border-b border-border">{admin && <th className="p-3 w-10"><input type="checkbox" aria-label="Seleccionar todas" checked={filtrados.length > 0 && filtrados.every((l) => sel.has(l.id))} onChange={(e) => setSel(e.target.checked ? new Set(filtrados.map((l) => l.id)) : new Set())} /></th>}<th className="p-3">Persona</th><th className="p-3">Curso</th><th className="p-3">Etapa</th><th className="p-3">Encaje <Ayuda termino="encaje_consultoria" /></th><th className="p-3">Desde</th></tr></thead>
            <tbody>
              {filtrados.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-0 hover:bg-surface-alt">
                  {admin && <td className="p-3"><input type="checkbox" aria-label={`Seleccionar ${l.nombre}`} checked={sel.has(l.id)} onChange={() => alternar(l.id)} /></td>}
                  <td className="p-3"><Link href={`/academy/leads/${l.id}`} className="font-medium hover:text-accent">{l.nombre}</Link><p className="text-xs text-text-muted">{l.telefono || 'sin teléfono visible'}{l.lista_espera ? ' · en espera' : ''}</p></td>
                  <td className="p-3 text-text-muted">{l.academy_cursos?.titulo || '—'}</td>
                  <td className="p-3"><span className="text-xs rounded-full px-2 py-0.5 text-white" style={{ background: ETAPAS.find((e) => e.id === l.etapa)?.color }}>{ETAPAS.find((e) => e.id === l.etapa)?.nombre}</span></td>
                  <td className="p-3"><span className={`text-xs rounded-full px-2 py-0.5 ${TEMP[l.temperatura]}`}>{l.temperatura}</span></td>
                  <td className="p-3 text-text-muted whitespace-nowrap">{fechaCorta(l.created_at)}</td>
                </tr>
              ))}
              {!filtrados.length && <tr><td colSpan={admin ? 6 : 5} className="p-6 text-center text-text-muted">Sin resultados.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
