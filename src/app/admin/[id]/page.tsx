'use client'

import { use, useState, useEffect } from 'react'
import { Agent } from '@/types'
import {
  ArrowLeft, Edit3, Save, X, Loader2, Phone, Mail, User,
  Shield, UserCheck, UserX, Trash2, FileText, Hash, Calendar,
  ChevronRight, AlertTriangle,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchAgent, updateAgent, deleteAgentPermanent } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'

const ROLE_LABELS: Record<string, string> = { superadmin: 'Super Admin', admin: 'Admin', agent: 'Agente' }
const ROLE_COLORS: Record<string, string> = {
  superadmin: 'bg-purple-100 text-purple-700 border-purple-200',
  admin: 'bg-blue-100 text-blue-700 border-blue-200',
  agent: 'bg-gray-100 text-gray-600 border-gray-200',
}

export default function AgentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { agent: me, isAdmin } = useAuth()

  const [agent, setAgent] = useState<Agent | null>(null)
  const [stats, setStats] = useState({ leadsCount: 0 })
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState<Partial<Agent>>({})
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const isSelf = me?.id === id
  const isSuperAdmin = (me as any)?.role === 'superadmin'

  useEffect(() => {
    fetchAgent(id)
      .then(({ agent, stats }) => { setAgent(agent); setStats(stats) })
      .catch(() => toast.error('Error al cargar agente'))
      .finally(() => setLoading(false))
  }, [id])

  function startEdit() {
    if (!agent) return
    setDraft({
      nombre: agent.nombre,
      email: agent.email,
      telefono: agent.telefono || '',
      bio: agent.bio || '',
      role: agent.role,
      active: agent.active,
    })
    setEditing(true)
  }

  async function handleSave() {
    if (!agent) return
    setSaving(true)
    try {
      const changes: Record<string, unknown> = {}
      if (draft.nombre !== undefined && draft.nombre !== agent.nombre) changes.nombre = draft.nombre
      if (draft.email !== undefined && draft.email !== agent.email) changes.email = draft.email
      if (draft.telefono !== undefined && draft.telefono !== (agent.telefono || '')) changes.telefono = draft.telefono || null
      if (draft.bio !== undefined && draft.bio !== (agent.bio || '')) changes.bio = draft.bio || null
      if (!isSelf && draft.role !== undefined && draft.role !== agent.role) changes.role = draft.role
      if (!isSelf && draft.active !== undefined && draft.active !== agent.active) changes.active = draft.active

      if (Object.keys(changes).length === 0) {
        setEditing(false)
        return
      }

      const { agent: updated } = await updateAgent(agent.id, changes as Partial<Agent>)
      setAgent(updated)
      setEditing(false)
      toast.success('Agente actualizado')
    } catch (e: any) {
      toast.error(e.message || 'Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!agent) return
    try {
      await deleteAgentPermanent(agent.id)
      toast.success('Agente eliminado permanentemente')
      router.push('/admin')
    } catch (e: any) {
      toast.error(e.message || 'Error al eliminar')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  if (!agent) {
    return (
      <div className="text-center py-20">
        <p className="text-text-muted">Agente no encontrado</p>
        <Link href="/admin" className="text-accent hover:underline mt-2 inline-block">Volver a Agentes</Link>
      </div>
    )
  }

  const initials = agent.nombre.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="max-w-4xl mx-auto">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-6">
        <Link href="/admin" className="flex items-center gap-2 text-sm text-text-muted hover:text-accent transition-colors">
          <ArrowLeft size={16} />
          Volver a Agentes
        </Link>
        <div className="flex items-center gap-2">
          {editing ? (
            <>
              <button
                onClick={() => setEditing(false)}
                className="flex items-center gap-1.5 px-3 py-2 text-sm text-text-muted border border-border rounded-lg hover:bg-surface-alt transition-colors"
              >
                <X size={14} /> Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Guardar
              </button>
            </>
          ) : (
            <button
              onClick={startEdit}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors"
            >
              <Edit3 size={14} /> Editar
            </button>
          )}
        </div>
      </div>

      {/* Profile header + Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        {/* Profile card */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-border p-6">
          <div className="flex items-start gap-5">
            <div className="w-20 h-20 rounded-full bg-accent/10 border-2 border-accent/30 flex items-center justify-center flex-shrink-0">
              {agent.avatar_url ? (
                <img src={agent.avatar_url} alt={agent.nombre} className="w-20 h-20 rounded-full object-cover" />
              ) : (
                <span className="text-2xl font-bold text-accent">{initials}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              {editing ? (
                <input
                  value={draft.nombre || ''}
                  onChange={e => setDraft(d => ({ ...d, nombre: e.target.value }))}
                  className="text-xl font-bold w-full px-3 py-1.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 mb-2"
                  placeholder="Nombre del agente"
                />
              ) : (
                <h1 className="text-xl font-bold truncate">{agent.nombre}</h1>
              )}
              <div className="flex items-center gap-2 text-sm text-text-muted mt-1">
                <Mail size={14} />
                {editing ? (
                  <input
                    value={draft.email || ''}
                    onChange={e => setDraft(d => ({ ...d, email: e.target.value }))}
                    className="flex-1 px-2 py-1 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                    placeholder="email@example.com"
                  />
                ) : (
                  <span>{agent.email}</span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${ROLE_COLORS[agent.role]}`}>
                  {ROLE_LABELS[agent.role]}
                </span>
                <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                  agent.active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-600 border-red-200'
                }`}>
                  {agent.active ? 'Activo' : 'Inactivo'}
                </span>
                {isSelf && (
                  <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-accent/10 text-accent border border-accent/20">
                    Tu cuenta
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Stats card */}
        <div className="bg-white rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-4">Estadisticas</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-text-muted">
                <User size={14} />
                <span>Leads asignados</span>
              </div>
              <Link href={`/leads`} className="text-sm font-semibold text-accent hover:underline">
                {stats.leadsCount}
              </Link>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-text-muted">
                <Shield size={14} />
                <span>Rol</span>
              </div>
              <span className="text-sm font-medium">{ROLE_LABELS[agent.role]}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-text-muted">
                <Calendar size={14} />
                <span>Miembro desde</span>
              </div>
              <span className="text-sm font-medium">
                {format(new Date(agent.created_at), 'dd MMM yyyy', { locale: es })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Contact & Details */}
      <div className="bg-white rounded-xl border border-border p-6 mb-4">
        <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-4">Informacion de Contacto</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-text-muted mb-1.5">
              <Phone size={12} /> Telefono
            </label>
            {editing ? (
              <input
                value={draft.telefono || ''}
                onChange={e => setDraft(d => ({ ...d, telefono: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="0999123456"
              />
            ) : (
              <p className="text-sm">{agent.telefono || <span className="text-text-muted italic">Sin telefono</span>}</p>
            )}
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-text-muted mb-1.5">
              <Mail size={12} /> Email
            </label>
            <p className="text-sm">{agent.email}</p>
          </div>
        </div>
        <div className="mt-4">
          <label className="flex items-center gap-1.5 text-xs font-medium text-text-muted mb-1.5">
            <FileText size={12} /> Bio / Notas
          </label>
          {editing ? (
            <textarea
              value={draft.bio || ''}
              onChange={e => setDraft(d => ({ ...d, bio: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 resize-none"
              placeholder="Notas sobre el agente, especialidades, etc."
            />
          ) : (
            <p className="text-sm whitespace-pre-wrap">{agent.bio || <span className="text-text-muted italic">Sin bio</span>}</p>
          )}
        </div>
      </div>

      {/* Role & Permissions */}
      {editing && !isSelf && (
        <div className="bg-white rounded-xl border border-border p-6 mb-4">
          <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-4">Rol y Permisos</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-text-muted mb-1.5">
                <Shield size={12} /> Rol
              </label>
              <select
                value={draft.role || agent.role}
                onChange={e => setDraft(d => ({ ...d, role: e.target.value as Agent['role'] }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                <option value="agent">Agente</option>
                <option value="admin">Admin</option>
                {isSuperAdmin && <option value="superadmin">Super Admin</option>}
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-text-muted mb-1.5">
                {agent.active ? <UserCheck size={12} /> : <UserX size={12} />} Estado
              </label>
              <button
                onClick={() => setDraft(d => ({ ...d, active: !d.active }))}
                className={`w-full px-3 py-2 text-sm font-medium rounded-lg border transition-colors ${
                  draft.active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
                }`}
              >
                {draft.active ? 'Activo' : 'Inactivo'} — click para cambiar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Danger zone */}
      {isSuperAdmin && !isSelf && (
        <div className="bg-white rounded-xl border border-red-200 p-6">
          <h3 className="text-xs font-semibold text-red-600 uppercase tracking-wider mb-2">Zona Peligrosa</h3>
          <p className="text-sm text-text-muted mb-4">
            Eliminar permanentemente este agente. Se desasignaran todos sus leads. Esta accion no se puede deshacer.
          </p>
          {showDeleteConfirm ? (
            <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg border border-red-200">
              <AlertTriangle size={16} className="text-red-600 flex-shrink-0" />
              <span className="text-sm text-red-700 flex-1">Confirmar eliminacion de {agent.nombre}</span>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1.5 text-xs border border-border rounded-lg hover:bg-white transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Si, eliminar
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 size={14} />
              Eliminar agente permanentemente
            </button>
          )}
        </div>
      )}
    </div>
  )
}
