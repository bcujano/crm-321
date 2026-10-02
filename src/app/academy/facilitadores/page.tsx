'use client'

// Facilitadores y organizaciones: la FUENTE de «quién dicta» cada curso. Aquí viven los perfiles (foto, cargo, credenciales,
// cifras, honorario habitual) y las organizaciones (AiUDA, 321, aliados) con su logo. Los cursos solo los eligen.
import { useCallback, useEffect, useState } from 'react'
import { Building2, Loader2, Plus, X } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { lecturasFacilitadores } from '@/lib/lecturas-academy'
import BibliotecaMedios, { type Dueno } from '@/components/academy/BibliotecaMedios'
import { acaFetch } from '@/lib/academy/cliente'
import type { Facilitador, Medio, Organizacion } from '@/lib/academy/tipos'
import { NOMBRE_BASE } from '@/lib/academy/economia'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'

const entrada = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white'
const lineas = (v: string) => v.split('\n').map((x) => x.trim()).filter(Boolean)
const HONORARIOS = ['fijo', 'por_hora', 'porcentaje_ventas', 'por_alumno', 'por_sesion'] as const
interface UsuarioMin { id: string; nombre: string; email: string; academy_rol: string | null }

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-xs font-medium text-text-muted mb-1">{label}</span>{children}</label>
}

export default function Facilitadores() {
  const { agent } = useAuth()
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'
  const [facs, setFacs] = useState<Facilitador[] | null>(null)
  const [orgs, setOrgs] = useState<Organizacion[]>([])
  const [usuarios, setUsuarios] = useState<UsuarioMin[]>([])
  const [edit, setEdit] = useState<Partial<Facilitador> | null>(null)
  const [editOrg, setEditOrg] = useState<Partial<Organizacion> | null>(null)
  const [elegirFoto, setElegirFoto] = useState<null | 'fac' | 'org'>(null)
  const duenoElegir: Dueno | null = elegirFoto === 'fac' && edit?.id ? { tipo: 'facilitador', id: edit.id, etiqueta: edit.nombre || 'Facilitador' } : elegirFoto === 'org' && editOrg?.id ? { tipo: 'organizacion', id: editOrg.id, etiqueta: editOrg.nombre || 'Organización' } : null
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    try {
      const [f, o] = await Promise.all([acaFetch<{ facilitadores: Facilitador[]; error?: string }>('/api/academy/facilitadores'), acaFetch<{ organizaciones: Organizacion[] }>('/api/academy/organizaciones')])
      setFacs(f.facilitadores); setOrgs(o.organizaciones); if (f.error) setError(f.error)
      if (admin) acaFetch<{ usuarios: UsuarioMin[] }>('/api/academy/usuarios?todos=1').then((r) => setUsuarios(r.usuarios)).catch(() => undefined)
    } catch (e) { setError(e instanceof Error ? e.message : 'Error') }
  }, [admin])
  useEffect(() => { cargar() }, [cargar])

  const guardar = async () => {
    if (!edit) return
    try {
      if (edit.id) await acaFetch(`/api/academy/facilitadores/${edit.id}`, { method: 'PATCH', body: edit })
      else await acaFetch('/api/academy/facilitadores', { body: edit })
      toast.success('Guardado'); setEdit(null); cargar()
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') }
  }
  const borrar = async (f: Facilitador) => { if (!confirm(`¿Borrar a ${f.nombre}?`)) return; try { await acaFetch(`/api/academy/facilitadores/${f.id}`, { method: 'DELETE' }); cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } }
  const guardarOrg = async () => {
    if (!editOrg) return
    try {
      if (editOrg.id) await acaFetch('/api/academy/organizaciones', { method: 'PATCH', body: editOrg })
      else await acaFetch('/api/academy/organizaciones', { body: editOrg })
      toast.success('Guardado'); setEditOrg(null); cargar()
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') }
  }
  const borrarOrg = async (o: Organizacion) => { if (!confirm(`¿Borrar ${o.nombre}?`)) return; try { await acaFetch(`/api/academy/organizaciones?id=${o.id}`, { method: 'DELETE' }); cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } }
  const fotoElegida = (m: Medio) => { if (elegirFoto === 'fac') setEdit((x) => ({ ...x, foto_url: m.url })); else setEditOrg((x) => ({ ...x, logo_url: m.url })); setElegirFoto(null) }

  if (!facs) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  return (
    <div className="max-w-5xl grid gap-8">
      <PageHeader eyebrow="Academy" title={<>Facilitadores <Ayuda termino="facilitador_perfil" /></>}
        subtitle="Quiénes dictan tus cursos. Cada perfil se elige luego en el curso y alimenta la sección «Tu speaker» de la landing y los certificados."
        actions={admin && <button onClick={() => setEdit({ credenciales: [], stats: [], activo: true })} className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium"><Plus size={16} /> Nuevo facilitador</button>} />
      <Lecturas items={lecturasFacilitadores(facs, orgs, admin)} />
      {error && <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        {facs.map((f) => (
          <div key={f.id} className={`bg-white rounded-xl border border-border p-4 flex gap-4 ${f.activo === false ? 'opacity-50' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.foto_url ? <img src={f.foto_url} alt={f.nombre} className="w-20 h-20 rounded-xl object-cover shrink-0" style={{ objectPosition: '50% 20%' }} /> : <div className="w-20 h-20 rounded-xl bg-accent text-white text-2xl font-semibold flex items-center justify-center shrink-0">{f.nombre[0]}</div>}
            <div className="min-w-0 flex-1">
              <p className="font-semibold truncate">{f.nombre}</p>
              <p className="text-xs text-text-muted line-clamp-2">{f.titulo || 'Sin cargo'}</p>
              {admin && <p className="text-xs text-text-muted mt-1">{f.agent_id ? 'Con usuario del sistema' : 'Solo perfil (sin usuario)'}{f.honorario_tipo ? ` · ${NOMBRE_BASE[f.honorario_tipo as keyof typeof NOMBRE_BASE] || f.honorario_tipo}: ${f.honorario_valor ?? '—'}` : ''}</p>}
              {admin && <div className="flex gap-3 mt-2 text-xs"><button onClick={() => setEdit(f)} className="text-accent">Editar</button><button onClick={() => borrar(f)} className="text-red-600">Borrar</button></div>}
            </div>
          </div>
        ))}
        {!facs.length && <p className="text-sm text-text-muted">Todavía no hay facilitadores. Crea el primero y luego elígelo en un curso.</p>}
      </div>

      <div>
        <div className="flex items-end justify-between mb-3 gap-3"><div><h2 className="font-display text-2xl">Quién dicta: organizaciones <Ayuda termino="organizacion_dicta" /></h2><p className="text-sm text-text-muted">Las marcas que dictan o respaldan los cursos. Su logo sale en la landing y en el certificado.</p></div>
          {admin && <button onClick={() => setEditOrg({ es_propia: false })} className="inline-flex items-center gap-2 px-3 py-2 border border-border rounded-lg text-sm"><Plus size={14} /> Nueva organización</button>}</div>
        <div className="grid gap-3 sm:grid-cols-3">
          {orgs.map((o) => (
            <div key={o.id} className="bg-white rounded-xl border border-border p-4 flex gap-3 items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {o.logo_url ? <img src={o.logo_url} alt={o.nombre} className="w-14 h-14 rounded-lg object-contain bg-surface-alt shrink-0" /> : <div className="w-14 h-14 rounded-lg bg-surface-alt flex items-center justify-center text-text-muted shrink-0"><Building2 size={22} /></div>}
              <div className="min-w-0 flex-1"><p className="font-medium text-sm truncate">{o.nombre}</p><p className="text-xs text-text-muted">{o.es_propia ? 'Marca propia' : 'Aliado'}</p>
                {admin && <div className="flex gap-3 mt-1 text-xs"><button onClick={() => setEditOrg(o)} className="text-accent">Editar</button><button onClick={() => borrarOrg(o)} className="text-red-600">Borrar</button></div>}</div>
            </div>
          ))}
        </div>
      </div>

      {edit && (
        <div className="fixed inset-0 z-[70] bg-black/50 flex items-start justify-center p-4 overflow-y-auto" onClick={() => setEdit(null)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl p-6 my-8 relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setEdit(null)} className="absolute right-4 top-4 text-text-muted" aria-label="Cerrar"><X size={18} /></button>
            <h3 className="font-semibold text-lg mb-4">{edit.id ? 'Editar facilitador' : 'Nuevo facilitador'}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo label="Nombre"><input className={entrada} value={edit.nombre || ''} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} /></Campo>
              <Campo label="Cargo o presentación corta"><input className={entrada} value={edit.titulo || ''} onChange={(e) => setEdit({ ...edit, titulo: e.target.value })} placeholder="Fundador y CEO de AiUDA" /></Campo>
              <div className="sm:col-span-2 flex gap-3 items-end">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {edit.foto_url && <img src={edit.foto_url} alt="" className="w-16 h-16 rounded-lg object-cover" style={{ objectPosition: '50% 20%' }} />}
                <div className="flex-1"><Campo label="Foto (ruta o enlace)"><input className={entrada} value={edit.foto_url || ''} onChange={(e) => setEdit({ ...edit, foto_url: e.target.value })} placeholder="/academy/facilitadores/foto.webp" /></Campo></div>
                <button type="button" disabled={!edit.id} title={edit.id ? '' : 'Guarda el perfil para poder subir sus fotos'} onClick={() => setElegirFoto('fac')} className="px-3 py-2 border border-border rounded-lg text-sm whitespace-nowrap disabled:opacity-40">Fotos de este facilitador</button>
              </div>
              <div className="sm:col-span-2"><Campo label="Biografía"><textarea rows={3} className={entrada} value={edit.bio || ''} onChange={(e) => setEdit({ ...edit, bio: e.target.value })} /></Campo></div>
              <div className="sm:col-span-2"><Campo label="Credenciales (una por línea)"><textarea rows={4} className={entrada} value={(edit.credenciales || []).join('\n')} onChange={(e) => setEdit({ ...edit, credenciales: lineas(e.target.value) })} /></Campo></div>
              <div className="sm:col-span-2"><Campo label="Cifras destacadas (formato: 4 | años de experiencia en IA, una por línea, máximo 4)"><textarea rows={2} className={entrada} value={(edit.stats || []).map((s) => `${s.valor} | ${s.etiqueta}`).join('\n')} onChange={(e) => setEdit({ ...edit, stats: lineas(e.target.value).map((x) => { const [v, ...r] = x.split('|'); return { valor: v.trim(), etiqueta: r.join('|').trim() } }).filter((s) => s.valor && s.etiqueta) })} /></Campo></div>
              <Campo label="Organización"><select className={entrada} value={edit.organizacion_id || ''} onChange={(e) => setEdit({ ...edit, organizacion_id: e.target.value || null })}><option value="">Ninguna</option>{orgs.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}</select></Campo>
              <Campo label="Contacto (solo dirección)"><input className={entrada} value={edit.contacto || ''} onChange={(e) => setEdit({ ...edit, contacto: e.target.value })} placeholder="correo o teléfono" /></Campo>
              <Campo label="Honorario habitual (solo dirección)"><select className={entrada} value={edit.honorario_tipo || ''} onChange={(e) => setEdit({ ...edit, honorario_tipo: e.target.value || null })}><option value="">Sin definir</option>{HONORARIOS.map((h) => <option key={h} value={h}>{NOMBRE_BASE[h]}</option>)}</select></Campo>
              <Campo label="Valor del honorario"><input type="number" step="0.01" className={entrada} value={edit.honorario_valor ?? ''} onChange={(e) => setEdit({ ...edit, honorario_valor: e.target.value ? Number(e.target.value) : null })} placeholder="USD o %" /></Campo>
              <div className="sm:col-span-2"><Campo label="Usuario del sistema (para que entre a ver sus cursos, tarjetas y manual)">
                <select className={entrada} value={edit.agent_id || ''} onChange={(e) => setEdit({ ...edit, agent_id: e.target.value || null })}>
                  <option value="">Sin usuario: solo aparece como facilitador</option>
                  {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nombre} · {u.email}{u.academy_rol ? ` · ${u.academy_rol}` : ''}</option>)}
                </select></Campo><p className="text-xs text-text-muted mt-1">Si la persona aún no tiene usuario, créalo en Equipo (rol Facilitador) y vuelve aquí a vincularlo.</p></div>
              <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={edit.activo !== false} onChange={(e) => setEdit({ ...edit, activo: e.target.checked })} /> Activo</label>
            </div>
            <div className="flex gap-2 justify-end mt-6"><button onClick={() => setEdit(null)} className="px-4 py-2 text-sm text-text-muted">Cancelar</button><button onClick={guardar} className="px-5 py-2 bg-accent text-white rounded-lg text-sm font-medium">Guardar</button></div>
          </div>
        </div>
      )}

      {editOrg && (
        <div className="fixed inset-0 z-[70] bg-black/50 flex items-start justify-center p-4 overflow-y-auto" onClick={() => setEditOrg(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 my-8 relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setEditOrg(null)} className="absolute right-4 top-4 text-text-muted" aria-label="Cerrar"><X size={18} /></button>
            <h3 className="font-semibold text-lg mb-4">{editOrg.id ? 'Editar organización' : 'Nueva organización'}</h3>
            <div className="grid gap-3">
              <Campo label="Nombre"><input className={entrada} value={editOrg.nombre || ''} onChange={(e) => setEditOrg({ ...editOrg, nombre: e.target.value })} /></Campo>
              <Campo label="Descripción"><textarea rows={2} className={entrada} value={editOrg.descripcion || ''} onChange={(e) => setEditOrg({ ...editOrg, descripcion: e.target.value })} /></Campo>
              <div className="flex gap-2 items-end"><div className="flex-1"><Campo label="Logo (ruta o enlace)"><input className={entrada} value={editOrg.logo_url || ''} onChange={(e) => setEditOrg({ ...editOrg, logo_url: e.target.value })} placeholder="/academy/auspiciantes/logo.png" /></Campo></div><button type="button" disabled={!editOrg.id} title={editOrg.id ? '' : 'Guarda la organización para poder subir su logo'} onClick={() => setElegirFoto('org')} className="px-3 py-2 border border-border rounded-lg text-sm whitespace-nowrap disabled:opacity-40">Subir o elegir logo</button></div>
              <Campo label="Sitio web"><input className={entrada} value={editOrg.sitio_web || ''} onChange={(e) => setEditOrg({ ...editOrg, sitio_web: e.target.value })} placeholder="https://" /></Campo>
              <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={!!editOrg.es_propia} onChange={(e) => setEditOrg({ ...editOrg, es_propia: e.target.checked })} /> Es una marca propia (no un aliado)</label>
            </div>
            <div className="flex gap-2 justify-end mt-6"><button onClick={() => setEditOrg(null)} className="px-4 py-2 text-sm text-text-muted">Cancelar</button><button onClick={guardarOrg} className="px-5 py-2 bg-accent text-white rounded-lg text-sm font-medium">Guardar</button></div>
          </div>
        </div>
      )}

      {elegirFoto && duenoElegir && (
        <div className="fixed inset-0 z-[80] bg-black/60 flex items-start justify-center p-4 overflow-y-auto" onClick={() => setElegirFoto(null)}>
          <div className="bg-surface-alt rounded-2xl w-full max-w-4xl p-6 my-8 relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setElegirFoto(null)} className="absolute right-4 top-4 text-text-muted" aria-label="Cerrar"><X size={18} /></button>
            <h3 className="font-semibold mb-1">{elegirFoto === 'fac' ? `Fotos de ${duenoElegir.etiqueta}` : `Logo de ${duenoElegir.etiqueta}`}</h3>
            <p className="text-xs text-text-muted mb-4">{elegirFoto === 'fac' ? 'Sube aquí todas las fotos de este speaker: cada sección de la landing podrá usar una distinta.' : 'Sube el logo y elígelo.'}</p>
            <BibliotecaMedios duenos={[duenoElegir]} admin={admin} soloTipos={['imagen']} usos={elegirFoto === 'fac' ? ['speaker', 'hero', 'cierre', 'galeria'] : ['logo']} onElegir={fotoElegida} />
          </div>
        </div>
      )}
    </div>
  )
}
