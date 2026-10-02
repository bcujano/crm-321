'use client'

// Usuarios de Academy: el administrador da acceso a gente que ya existe en el sistema o crea asesores y facilitadores nuevos.
import { useEffect, useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { NOMBRE_ROL_ACADEMY, type RolAcademy } from '@/lib/academy/tipos'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'

interface U { id: string; nombre: string; email: string; role: string; active: boolean; acceso_inmo: boolean; acceso_academy: boolean; academy_rol: RolAcademy | null }
const entrada = 'px-3 py-2 text-sm border border-border rounded-lg bg-white'

export default function Equipo() {
  const { agent } = useAuth()
  const [todos, setTodos] = useState<U[] | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const [f, setF] = useState({ nombre: '', email: '', password: '', rol: 'asesor' as RolAcademy })
  const esSuper = agent?.role === 'superadmin'

  const cargar = () => acaFetch<{ usuarios: U[] }>('/api/academy/usuarios?todos=1').then((r) => setTodos(r.usuarios)).catch((e) => toast.error(e.message))
  useEffect(() => { cargar() }, [])
  const cambiar = async (id: string, c: Record<string, unknown>) => { try { await acaFetch('/api/academy/usuarios', { method: 'PATCH', body: { id, ...c } }); await cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } }
  const crear = async () => {
    try { await acaFetch('/api/academy/usuarios', { body: f }); toast.success('Usuario creado'); setNuevo(false); setF({ nombre: '', email: '', password: '', rol: 'asesor' }); cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') }
  }
  if (!todos) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const conAcceso = todos.filter((u) => u.acceso_academy || u.role === 'superadmin')
  const sin = todos.filter((u) => !u.acceso_academy && u.role !== 'superadmin')
  return (
    <div className="max-w-4xl">
      <PageHeader eyebrow="Academy" title={<>Equipo <Ayuda termino="rol_academy" /></>} subtitle="Quién entra a Academy y con qué rol. Un usuario puede tener acceso a 321 INMO, a Academy o a los dos."
        actions={<button onClick={() => setNuevo(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium"><Plus size={16} /> Nuevo usuario</button>} />
      {nuevo && (
        <div className="bg-white rounded-xl border border-border p-5 mb-5 grid gap-3 sm:grid-cols-2">
          <input className={entrada} placeholder="Nombre completo" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} />
          <input className={entrada} type="email" placeholder="Correo" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <input className={entrada} type="password" placeholder="Contraseña (mínimo 8 caracteres)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <select className={entrada} value={f.rol} onChange={(e) => setF({ ...f, rol: e.target.value as RolAcademy })}>{(Object.keys(NOMBRE_ROL_ACADEMY) as RolAcademy[]).map((r) => <option key={r} value={r}>{NOMBRE_ROL_ACADEMY[r]}</option>)}</select>
          <p className="sm:col-span-2 text-xs text-text-muted">El usuario nuevo solo entra a Academy. Si también debe entrar a 321 INMO, el superadmin se lo activa en Configuración → Equipo y accesos.</p>
          <div className="sm:col-span-2 flex gap-2"><button onClick={crear} className="px-4 py-2 bg-accent text-white rounded-lg text-sm">Crear</button><button onClick={() => setNuevo(false)} className="px-3 text-sm text-text-muted">Cancelar</button></div>
        </div>
      )}
      <div className="bg-white rounded-xl border border-border divide-y divide-border">
        {conAcceso.map((u) => (
          <div key={u.id} className={`p-4 flex flex-wrap items-center gap-3 ${u.active ? '' : 'opacity-50'}`}>
            <div className="flex-1 min-w-48"><p className="font-medium text-sm">{u.nombre} {u.id === agent?.id && <span className="text-xs text-accent">(tú)</span>}</p><p className="text-xs text-text-muted">{u.email} · {u.acceso_inmo || u.role === 'superadmin' ? 'INMO + Academy' : 'Solo Academy'}</p></div>
            {u.role === 'superadmin' ? <span className="text-xs bg-purple-100 text-purple-700 rounded-full px-3 py-1">Super Admin · acceso total</span> : (
              <>
                <select className={entrada} value={u.academy_rol || 'asesor'} onChange={(e) => cambiar(u.id, { rol: e.target.value })}>{(Object.keys(NOMBRE_ROL_ACADEMY) as RolAcademy[]).map((r) => <option key={r} value={r}>{NOMBRE_ROL_ACADEMY[r]}</option>)}</select>
                {esSuper && <label className="text-xs flex items-center gap-1.5"><input type="checkbox" checked={u.acceso_inmo} onChange={(e) => cambiar(u.id, { acceso_inmo: e.target.checked })} /> También INMO</label>}
                <button onClick={() => cambiar(u.id, { active: !u.active })} className="text-xs text-text-muted underline">{u.active ? 'Desactivar' : 'Activar'}</button>
                <button onClick={() => { if (confirm(`¿Quitar el acceso a Academy de ${u.nombre}?`)) cambiar(u.id, { acceso_academy: false }) }} className="text-xs text-red-600 underline">Quitar acceso</button>
              </>
            )}
          </div>
        ))}
      </div>
      {sin.length > 0 && (
        <div className="mt-6">
          <h2 className="font-semibold text-sm mb-2">Usuarios del sistema sin acceso a Academy</h2>
          <div className="bg-white rounded-xl border border-border divide-y divide-border">
            {sin.map((u) => (
              <div key={u.id} className="p-3 flex items-center gap-3 text-sm"><span className="flex-1">{u.nombre} <span className="text-xs text-text-muted">· {u.email}</span></span>
                <button onClick={() => acaFetch('/api/academy/usuarios', { body: { agent_id: u.id, rol: 'asesor' } }).then(cargar).catch((e) => toast.error(e.message))} className="text-xs px-3 py-1.5 border border-border rounded-lg">Dar acceso a Academy</button></div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
