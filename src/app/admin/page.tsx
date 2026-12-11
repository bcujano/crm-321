'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/auth-context'
import { useRouter } from 'next/navigation'
import { fetchAgents, createAgent, updateAgent, deactivateAgent, deleteAgentPermanent } from '@/lib/api'
import { Agent } from '@/types'
import { Loader2, Plus, Shield, UserCheck, UserX, X, Trash2, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { toast } from '@/lib/toast'

const ROLE_LABELS: Record<string, string> = {
  superadmin: 'Super Admin',
  admin: 'Admin',
  agent: 'Agente',
}

const ROLE_COLORS: Record<string, string> = {
  superadmin: 'bg-purple-100 text-purple-700',
  admin: 'bg-blue-100 text-blue-700',
  agent: 'bg-gray-100 text-gray-600',
}

export default function AdminPage() {
  const { agent: me, isAdmin, loading: authLoading } = useAuth()
  const router = useRouter()
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [newForm, setNewForm] = useState({ nombre: '', email: '', password: '', role: 'agent' })
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.push('/')
    }
  }, [authLoading, isAdmin, router])

  useEffect(() => {
    if (isAdmin) {
      fetchAgents()
        .then(setAgents)
        .catch(() => {})
        .finally(() => setLoading(false))
    }
  }, [isAdmin])

  const handleCreate = async () => {
    if (!newForm.nombre || !newForm.email || !newForm.password) {
      setError('Todos los campos son requeridos')
      return
    }
    setCreating(true)
    setError(null)
    try {
      const agent = await createAgent(newForm)
      setAgents((prev) => [...prev, agent])
      setShowNew(false)
      setNewForm({ nombre: '', email: '', password: '', role: 'agent' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear agente')
    } finally {
      setCreating(false)
    }
  }

  const handleToggleActive = async (agent: Agent) => {
    if (agent.id === me?.id) return
    try {
      if (agent.active) {
        const updated = await deactivateAgent(agent.id)
        setAgents((prev) => prev.map((a) => (a.id === agent.id ? updated : a)))
      } else {
        const updated = await updateAgent(agent.id, { active: true })
        setAgents((prev) => prev.map((a) => (a.id === agent.id ? updated : a)))
      }
    } catch {
      // silent
    }
  }

  const handleRoleChange = async (agent: Agent, newRole: string) => {
    try {
      const updated = await updateAgent(agent.id, { role: newRole } as Partial<Agent>)
      setAgents((prev) => prev.map((a) => (a.id === agent.id ? updated : a)))
    } catch {
      // silent
    }
  }

  const handleAccess = async (agent: Agent, cambio: Partial<Agent>) => {
    try {
      const updated = await updateAgent(agent.id, cambio)
      setAgents((prev) => prev.map((a) => (a.id === agent.id ? updated : a)))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo cambiar el acceso')
    }
  }

  const handleDelete = async (agent: Agent) => {
    if (agent.id === me?.id) return
    if (!confirm(`¿Eliminar permanentemente a "${agent.nombre}"?\n\nEsta acción no se puede deshacer. Se desasignarán todos sus leads.`)) return
    try {
      await deleteAgentPermanent(agent.id)
      setAgents((prev) => prev.filter((a) => a.id !== agent.id))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al eliminar agente')
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  if (!isAdmin) return null

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold">Gestión de Agentes</h1>
          <p className="text-sm text-text-muted mt-1">{agents.length} agentes registrados</p>
        </div>
        <button
          onClick={() => setShowNew(true)}
          className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors whitespace-nowrap"
        >
          <Plus size={16} />
          Nuevo Agente
        </button>
      </div>

      {/* New agent form */}
      {showNew && (
        <div className="bg-white rounded-xl p-6 border border-border mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Crear Nuevo Agente</h2>
            <button onClick={() => { setShowNew(false); setError(null) }} className="p-1 hover:bg-surface-alt rounded">
              <X size={18} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text mb-1">Nombre</label>
              <input
                value={newForm.nombre}
                onChange={(e) => setNewForm((f) => ({ ...f, nombre: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                placeholder="Nombre completo"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Email</label>
              <input
                type="email"
                value={newForm.email}
                onChange={(e) => setNewForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                placeholder="agente@321archlab.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Contraseña</label>
              <input
                type="password"
                value={newForm.password}
                onChange={(e) => setNewForm((f) => ({ ...f, password: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                placeholder="Min. 6 caracteres"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Rol</label>
              <select
                value={newForm.role}
                onChange={(e) => setNewForm((f) => ({ ...f, role: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent bg-white"
              >
                <option value="agent">Agente</option>
                <option value="admin">Admin</option>
                {me?.role === 'superadmin' && <option value="superadmin">Super Admin</option>}
              </select>
            </div>
          </div>
          {error && (
            <div className="mt-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="mt-4 flex justify-end">
            <button
              onClick={handleCreate}
              disabled={creating}
              className="flex items-center gap-2 px-5 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors disabled:opacity-50"
            >
              {creating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Crear Agente
            </button>
          </div>
        </div>
      )}

      {/* Agents list */}
      <div className="space-y-3">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className={`bg-white rounded-xl p-5 border border-border flex flex-col sm:flex-row sm:items-center gap-4 ${
              !agent.active ? 'opacity-50' : ''
            }`}
          >
            <Link href={`/admin/${agent.id}`} className="flex items-center gap-3 flex-1 min-w-0 group cursor-pointer">
              <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-white font-bold flex-shrink-0">
                {agent.nombre.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium truncate group-hover:text-accent transition-colors">{agent.nombre}</p>
                  {agent.id === me?.id && (
                    <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">Tú</span>
                  )}
                </div>
                <p className="text-sm text-text-muted truncate">{agent.email}</p>
              </div>
              <ChevronRight size={16} className="text-text-muted opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
            </Link>

            <div className="flex items-center gap-3 flex-shrink-0">
              {/* Role badge / selector */}
              {agent.id === me?.id ? (
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${ROLE_COLORS[agent.role]}`}>
                  {ROLE_LABELS[agent.role]}
                </span>
              ) : (
                <select
                  value={agent.role}
                  onChange={(e) => handleRoleChange(agent, e.target.value)}
                  className="px-2 py-1 text-xs border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20"
                >
                  <option value="agent">Agente</option>
                  <option value="admin">Admin</option>
                  {me?.role === 'superadmin' && <option value="superadmin">Super Admin</option>}
                </select>
              )}

              {/* Acceso por sistema: el mismo usuario puede tener 321 INMO, Academy o los dos. Solo de la plataforma: una empresa suscrita no ve ni da acceso a Academy. */}
              {!me?.modulos && <div className="flex items-center gap-2 text-xs">
                <label className={`flex items-center gap-1 ${me?.role === 'superadmin' && agent.role !== 'superadmin' ? 'cursor-pointer' : 'opacity-60'}`} title="Acceso al sistema de 321 INMO">
                  <input type="checkbox" checked={agent.role === 'superadmin' || agent.acceso_inmo !== false}
                    disabled={me?.role !== 'superadmin' || agent.role === 'superadmin'}
                    onChange={(e) => handleAccess(agent, { acceso_inmo: e.target.checked })} /> INMO
                </label>
                <label className={`flex items-center gap-1 ${agent.role === 'superadmin' ? 'opacity-60' : 'cursor-pointer'}`} title="Acceso al sistema de Academy">
                  <input type="checkbox" checked={agent.role === 'superadmin' || !!agent.acceso_academy}
                    disabled={agent.role === 'superadmin'}
                    onChange={(e) => handleAccess(agent, { acceso_academy: e.target.checked })} /> Academy
                </label>
                {agent.role !== 'superadmin' && agent.acceso_academy && (
                  <select value={agent.academy_rol || 'asesor'} onChange={(e) => handleAccess(agent, { academy_rol: e.target.value as 'admin' | 'asesor' | 'facilitador' })}
                    className="px-1.5 py-1 text-xs border border-border rounded-lg bg-white" title="Rol dentro de Academy">
                    <option value="admin">Administrador</option>
                    <option value="asesor">Asesor</option>
                    <option value="facilitador">Facilitador</option>
                  </select>
                )}
              </div>}

              {/* Active/Deactivate toggle */}
              {agent.id !== me?.id && (
                <button
                  onClick={() => handleToggleActive(agent)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    agent.active
                      ? 'bg-red-50 text-red-600 hover:bg-red-100'
                      : 'bg-green-50 text-green-600 hover:bg-green-100'
                  }`}
                >
                  {agent.active ? (
                    <><UserX size={14} /> Desactivar</>
                  ) : (
                    <><UserCheck size={14} /> Activar</>
                  )}
                </button>
              )}

              {/* Permanent delete — superadmin only */}
              {me?.role === 'superadmin' && agent.id !== me?.id && (
                <button
                  onClick={() => handleDelete(agent)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-50 text-red-600 hover:bg-red-200 transition-colors"
                  title="Eliminar permanentemente"
                >
                  <Trash2 size={14} /> Eliminar
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
