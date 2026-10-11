'use client'

import { useEffect, useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { PageHeader } from '@/components/ui'
import ListaPro from '@/components/ListaPro'
import { acaFetch, fechaCorta } from '@/lib/academy/cliente'
import { ETAPAS, type LeadAcademy } from '@/lib/academy/tipos'
import { toast } from '@/lib/toast'

type Fila = LeadAcademy & { academy_cursos?: { titulo: string } | null }
const TEMP: Record<string, string> = { caliente: 'bg-red-100 text-red-700', tibio: 'bg-amber-100 text-amber-700', frio: 'bg-sky-100 text-sky-700' }

export default function Personas() {
  const [leads, setLeads] = useState<Fila[] | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const { agent } = useAuth()
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [f, setF] = useState({ nombre: '', telefono: '', email: '' })

  const cargar = () => acaFetch<{ leads: Fila[] }>('/api/academy/leads').then((r) => setLeads(r.leads)).catch((e) => toast.error(e.message))
  useEffect(() => { cargar() }, []) // eslint-disable-line react-hooks/exhaustive-deps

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
      {admin && sel.size > 0 && (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm">
          <span className="text-red-800">{sel.size} seleccionada(s)</span>
          <div className="flex gap-3"><button onClick={() => setSel(new Set())} className="text-text-muted">Quitar selección</button><button onClick={borrarSel} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white"><Trash2 size={14} /> Borrar</button></div>
        </div>
      )}
      {!leads ? <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div> : (
        <ListaPro<Fila>
          id="academy-personas" items={leads} clave={(l) => l.id} nombrePlural="personas" placeholderBuscar="Buscar por nombre, teléfono, correo o empresa…"
          buscar={(l) => `${l.nombre} ${l.telefono || ''} ${l.email || ''} ${l.empresa || ''} ${l.academy_cursos?.titulo || ''}`}
          href={(l) => `/academy/leads/${l.id}`} agruparInicial="etapa" ordenInicial={{ columna: 'desde', desc: true }}
          filtros={[
            { id: 'etapa', titulo: 'Etapa', botones: true, valor: (l) => l.etapa, etiqueta: (v) => ETAPAS.find((e) => e.id === v)?.nombre || v, orden: ETAPAS.map((e) => e.id) },
            { id: 'curso', titulo: 'Curso', valor: (l) => l.academy_cursos?.titulo || null },
            { id: 'temp', titulo: 'Encaje', valor: (l) => l.temperatura || null, etiqueta: (v) => v[0].toUpperCase() + v.slice(1), orden: ['caliente', 'tibio', 'frio'] },
            { id: 'espera', titulo: 'Lista de espera', valor: (l) => (l.lista_espera ? 'si' : 'no'), etiqueta: (v) => (v === 'si' ? 'En lista de espera' : 'No está en espera') },
            { id: 'contacto', titulo: 'Contacto', valor: (l) => (l.telefono ? (l.email ? 'ambos' : 'tel') : l.email ? 'mail' : 'nada'), etiqueta: (v) => ({ ambos: 'Teléfono y correo', tel: 'Solo teléfono', mail: 'Solo correo', nada: 'Sin contacto' } as Record<string, string>)[v] },
          ]}
          agrupar={[
            { id: 'etapa', titulo: 'Etapa', valor: (l) => l.etapa, etiqueta: (v) => ETAPAS.find((e) => e.id === v)?.nombre || v, orden: ETAPAS.map((e) => e.id) },
            { id: 'curso', titulo: 'Curso', valor: (l) => l.academy_cursos?.titulo || '' },
            { id: 'temp', titulo: 'Encaje', valor: (l) => l.temperatura || '', etiqueta: (v) => v[0].toUpperCase() + v.slice(1), orden: ['caliente', 'tibio', 'frio'] },
            { id: 'mes', titulo: 'Mes de llegada', valor: (l) => (l.created_at || '').slice(0, 7), etiqueta: (v) => new Date(`${v}-15`).toLocaleDateString('es-EC', { month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' }) },
          ]}
          resumen={(v) => (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[['Personas en la vista', v.length, `${v.filter((l) => l.lista_espera).length} en lista de espera`], ['Calientes', v.filter((l) => l.temperatura === 'caliente').length, 'con mayor encaje'], ['Con teléfono', v.filter((l) => l.telefono).length, 'se les puede escribir por WhatsApp'], ['Llegaron esta semana', v.filter((l) => Date.now() - new Date(l.created_at).getTime() < 7 * 86400000).length, 'últimos 7 días']].map(([a, b, c]) => (
                <div key={String(a)} className="rounded-xl border border-border bg-white p-4"><p className="eyebrow">{a}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{b}</p><p className="mt-0.5 text-[11px] text-text-muted">{c}</p></div>
              ))}
            </div>
          )}
          columnas={[
            ...(admin ? [{ id: 'sel', titulo: '', ancho: '36px', render: (l: Fila) => <input type="checkbox" aria-label={`Seleccionar ${l.nombre}`} checked={sel.has(l.id)} onClick={(e) => e.stopPropagation()} onChange={() => alternar(l.id)} /> }] : []),
            { id: 'persona', titulo: 'Persona', orden: (l: Fila) => l.nombre.toLowerCase(), render: (l: Fila) => <div className="min-w-[200px]"><p className="font-medium">{l.nombre}</p><p className="text-xs text-text-muted">{l.telefono || 'sin teléfono visible'}{l.email ? ` · ${l.email}` : ''}{l.lista_espera ? ' · en espera' : ''}</p></div> },
            { id: 'curso', titulo: 'Curso', ocultarMovil: true, orden: (l: Fila) => l.academy_cursos?.titulo || '', render: (l: Fila) => <span className="text-xs text-text-muted">{l.academy_cursos?.titulo || '—'}</span> },
            { id: 'etapa', titulo: 'Etapa', orden: (l: Fila) => ETAPAS.findIndex((e) => e.id === l.etapa), render: (l: Fila) => <span className="text-xs rounded-full px-2 py-0.5 text-white" style={{ background: ETAPAS.find((e) => e.id === l.etapa)?.color }}>{ETAPAS.find((e) => e.id === l.etapa)?.nombre}</span> },
            { id: 'temp', titulo: 'Encaje', orden: (l: Fila) => ['caliente', 'tibio', 'frio'].indexOf(l.temperatura), render: (l: Fila) => <span className={`text-xs rounded-full px-2 py-0.5 ${TEMP[l.temperatura]}`}>{l.temperatura}</span> },
            { id: 'desde', titulo: 'Desde', ocultarMovil: true, orden: (l: Fila) => l.created_at, render: (l: Fila) => <span className="whitespace-nowrap text-xs text-text-muted">{fechaCorta(l.created_at)}</span> },
          ]}
        />
      )}
    </div>
  )
}
