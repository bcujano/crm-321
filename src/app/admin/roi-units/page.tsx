'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/auth-context'
import { useRouter } from 'next/navigation'
import {
  fetchRoiUnits,
  createRoiUnit,
  updateRoiUnit,
  deleteRoiUnit,
  driveToDirectUrl,
  type RoiUnit,
} from '@/lib/api'
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  ToggleLeft,
  ToggleRight,
  X,
  Check,
  DollarSign,
  Ruler,
  ArrowLeft,
  ExternalLink,
  ImagePlus,
} from 'lucide-react'
import Link from 'next/link'

interface UnitForm {
  nombre: string
  precio: string
  metros_cuadrados: string
  tarifa_noche_sugerida: string
  orden: string
  activo: boolean
  imagenes: string[]
}

const emptyForm: UnitForm = {
  nombre: '',
  precio: '',
  metros_cuadrados: '',
  tarifa_noche_sugerida: '',
  orden: '0',
  activo: true,
  imagenes: [],
}

/* ── Image Manager subcomponent ── */
function ImageManager({
  imagenes,
  onChange,
}: {
  imagenes: string[]
  onChange: (imgs: string[]) => void
}) {
  const [newUrl, setNewUrl] = useState('')

  const addImage = () => {
    const trimmed = newUrl.trim()
    if (!trimmed) return
    const directUrl = driveToDirectUrl(trimmed)
    onChange([...imagenes, directUrl])
    setNewUrl('')
  }

  const removeImage = (idx: number) => {
    onChange(imagenes.filter((_, i) => i !== idx))
  }

  return (
    <div>
      <label className="block text-sm font-medium text-text mb-1">
        Imágenes ({imagenes.length})
      </label>
      <div className="flex gap-2 mb-2">
        <input
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addImage())}
          className="flex-1 px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
          placeholder="Pegar URL o link de Google Drive..."
        />
        <button
          type="button"
          onClick={addImage}
          className="px-3 py-2 bg-accent text-white rounded-lg text-sm hover:bg-accent-light transition-colors"
        >
          <ImagePlus size={16} />
        </button>
      </div>
      {imagenes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {imagenes.map((url, idx) => (
            <div key={idx} className="relative group">
              <img
                src={url}
                alt={`Imagen ${idx + 1}`}
                className="w-16 h-16 rounded-lg object-cover border border-border"
                onError={(e) => {
                  ;(e.target as HTMLImageElement).src = ''
                  ;(e.target as HTMLImageElement).className = 'w-16 h-16 rounded-lg bg-red-50 border border-red-200'
                }}
              />
              <button
                type="button"
                onClick={() => removeImage(idx)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X size={10} />
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="text-[10px] text-text-muted mt-1">
        Links de Google Drive se convierten automáticamente. Puedes agregar múltiples imágenes.
      </p>
    </div>
  )
}

export default function AdminRoiUnitsPage() {
  const { agent: me, isAdmin, loading: authLoading } = useAuth()
  const router = useRouter()

  const [units, setUnits] = useState<RoiUnit[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Create form
  const [showNew, setShowNew] = useState(false)
  const [newForm, setNewForm] = useState<UnitForm>({ ...emptyForm })
  const [creating, setCreating] = useState(false)

  // Edit form
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<UnitForm>({ ...emptyForm })
  const [saving, setSaving] = useState(false)

  // Delete
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Auth guard
  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.push('/')
    }
  }, [authLoading, isAdmin, router])

  // Fetch units
  useEffect(() => {
    if (isAdmin) {
      loadUnits()
    }
  }, [isAdmin])

  async function loadUnits() {
    setLoading(true)
    try {
      const data = await fetchRoiUnits(true) // include inactive for admin
      setUnits(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar unidades')
    } finally {
      setLoading(false)
    }
  }

  // --- CREATE ---
  async function handleCreate() {
    if (!newForm.nombre || !newForm.precio || !newForm.metros_cuadrados) {
      setError('Nombre, precio y metros cuadrados son requeridos')
      return
    }
    setCreating(true)
    setError(null)
    try {
      const unit = await createRoiUnit({
        nombre: newForm.nombre,
        precio: parseFloat(newForm.precio),
        metros_cuadrados: parseFloat(newForm.metros_cuadrados),
        tarifa_noche_sugerida: newForm.tarifa_noche_sugerida
          ? parseFloat(newForm.tarifa_noche_sugerida)
          : null,
        orden: parseInt(newForm.orden) || 0,
        activo: newForm.activo,
        imagenes: newForm.imagenes,
      })
      setUnits((prev) => [...prev, unit].sort((a, b) => a.orden - b.orden))
      setShowNew(false)
      setNewForm({ ...emptyForm })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear unidad')
    } finally {
      setCreating(false)
    }
  }

  // --- EDIT ---
  function startEdit(unit: RoiUnit) {
    setEditingId(unit.id)
    setEditForm({
      nombre: unit.nombre,
      precio: String(unit.precio),
      metros_cuadrados: String(unit.metros_cuadrados),
      tarifa_noche_sugerida: unit.tarifa_noche_sugerida != null ? String(unit.tarifa_noche_sugerida) : '',
      orden: String(unit.orden),
      activo: unit.activo,
      imagenes: Array.isArray(unit.imagenes) ? unit.imagenes : [],
    })
    setShowNew(false)
    setError(null)
  }

  function cancelEdit() {
    setEditingId(null)
    setEditForm({ ...emptyForm })
  }

  async function handleSaveEdit() {
    if (!editingId) return
    if (!editForm.nombre || !editForm.precio || !editForm.metros_cuadrados) {
      setError('Nombre, precio y metros cuadrados son requeridos')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const updated = await updateRoiUnit(editingId, {
        nombre: editForm.nombre,
        precio: parseFloat(editForm.precio),
        metros_cuadrados: parseFloat(editForm.metros_cuadrados),
        tarifa_noche_sugerida: editForm.tarifa_noche_sugerida
          ? parseFloat(editForm.tarifa_noche_sugerida)
          : null,
        orden: parseInt(editForm.orden) || 0,
        activo: editForm.activo,
        imagenes: editForm.imagenes,
      })
      setUnits((prev) =>
        prev.map((u) => (u.id === editingId ? updated : u)).sort((a, b) => a.orden - b.orden),
      )
      setEditingId(null)
      setEditForm({ ...emptyForm })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar unidad')
    } finally {
      setSaving(false)
    }
  }

  // --- DELETE ---
  async function handleDelete(id: string) {
    setError(null)
    try {
      await deleteRoiUnit(id)
      setUnits((prev) => prev.filter((u) => u.id !== id))
      setDeletingId(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar unidad')
    }
  }

  // --- TOGGLE ACTIVO ---
  async function handleToggle(unit: RoiUnit) {
    setError(null)
    try {
      const updated = await updateRoiUnit(unit.id, { activo: !unit.activo })
      setUnits((prev) => prev.map((u) => (u.id === unit.id ? updated : u)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar estado')
    }
  }

  // --- FORMAT ---
  function fmtUsd(n: number) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
  }

  // --- LOADING / AUTH ---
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-accent transition-colors mb-2"
          >
            <ArrowLeft size={14} />
            Admin
          </Link>
          <h1 className="text-2xl font-bold">Calculadora ROI — Unidades</h1>
          <p className="text-sm text-text-muted mt-1">
            {units.length} unidad{units.length !== 1 ? 'es' : ''} registrada{units.length !== 1 ? 's' : ''}
            {' \u00B7 '}
            {units.filter((u) => u.activo).length} activa{units.filter((u) => u.activo).length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/calculadora-roi"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 border border-border text-text-muted rounded-lg text-sm font-medium hover:border-accent hover:text-accent transition-colors whitespace-nowrap"
          >
            <ExternalLink size={14} />
            Ver como cliente
          </a>
          <button
            onClick={() => { setShowNew(true); setEditingId(null); setError(null) }}
            className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors whitespace-nowrap"
          >
            <Plus size={16} />
            Nueva Unidad
          </button>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="p-1 hover:bg-red-100 rounded">
            <X size={14} />
          </button>
        </div>
      )}

      {/* New unit form */}
      {showNew && (
        <div className="bg-white rounded-xl p-6 border border-border mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Crear Nueva Unidad</h2>
            <button
              onClick={() => { setShowNew(false); setError(null) }}
              className="p-1 hover:bg-surface-alt rounded"
            >
              <X size={18} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-text mb-1">Nombre</label>
              <input
                value={newForm.nombre}
                onChange={(e) => setNewForm((f) => ({ ...f, nombre: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                placeholder="Ej: Suite Premium"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Precio (USD)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={newForm.precio}
                onChange={(e) => setNewForm((f) => ({ ...f, precio: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                placeholder="85000"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Metros cuadrados</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={newForm.metros_cuadrados}
                onChange={(e) => setNewForm((f) => ({ ...f, metros_cuadrados: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                placeholder="45"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Tarifa noche sugerida (USD)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={newForm.tarifa_noche_sugerida}
                onChange={(e) => setNewForm((f) => ({ ...f, tarifa_noche_sugerida: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                placeholder="55"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Orden</label>
              <input
                type="number"
                min="0"
                value={newForm.orden}
                onChange={(e) => setNewForm((f) => ({ ...f, orden: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                placeholder="0"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <ImageManager
                imagenes={newForm.imagenes}
                onChange={(imgs) => setNewForm((f) => ({ ...f, imagenes: imgs }))}
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer pb-2">
                <input
                  type="checkbox"
                  checked={newForm.activo}
                  onChange={(e) => setNewForm((f) => ({ ...f, activo: e.target.checked }))}
                  className="w-4 h-4 rounded border-border text-accent focus:ring-accent/20"
                />
                <span className="text-sm font-medium text-text">Activo</span>
              </label>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={handleCreate}
              disabled={creating}
              className="flex items-center gap-2 px-5 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors disabled:opacity-50"
            >
              {creating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Crear Unidad
            </button>
          </div>
        </div>
      )}

      {/* Units table */}
      {units.length === 0 ? (
        <div className="bg-white rounded-xl p-12 border border-border text-center">
          <DollarSign size={40} className="mx-auto text-text-muted mb-3" />
          <p className="text-text-muted">No hay unidades registradas</p>
          <button
            onClick={() => setShowNew(true)}
            className="mt-4 text-sm text-accent hover:underline"
          >
            Crear la primera unidad
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-alt/50">
                  <th className="text-left px-4 py-3 font-medium text-text-muted">Nombre</th>
                  <th className="text-right px-4 py-3 font-medium text-text-muted">Precio</th>
                  <th className="text-right px-4 py-3 font-medium text-text-muted">m&sup2;</th>
                  <th className="text-right px-4 py-3 font-medium text-text-muted">Tarifa/noche</th>
                  <th className="text-center px-4 py-3 font-medium text-text-muted">Orden</th>
                  <th className="text-center px-4 py-3 font-medium text-text-muted">Activo</th>
                  <th className="text-right px-4 py-3 font-medium text-text-muted">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {units.map((unit) => (
                  <tr
                    key={unit.id}
                    className={`border-b border-border last:border-b-0 hover:bg-surface-alt/30 transition-colors ${
                      !unit.activo ? 'opacity-50' : ''
                    }`}
                  >
                    {editingId === unit.id ? (
                      <>
                        <td className="px-4 py-2">
                          <input
                            value={editForm.nombre}
                            onChange={(e) => setEditForm((f) => ({ ...f, nombre: e.target.value }))}
                            className="w-full px-2 py-1 text-sm border border-border rounded focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                          />
                          <div className="mt-1">
                            <ImageManager
                              imagenes={editForm.imagenes}
                              onChange={(imgs) => setEditForm((f) => ({ ...f, imagenes: imgs }))}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            step="0.01"
                            value={editForm.precio}
                            onChange={(e) => setEditForm((f) => ({ ...f, precio: e.target.value }))}
                            className="w-full px-2 py-1 text-sm border border-border rounded text-right focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            step="0.01"
                            value={editForm.metros_cuadrados}
                            onChange={(e) => setEditForm((f) => ({ ...f, metros_cuadrados: e.target.value }))}
                            className="w-full px-2 py-1 text-sm border border-border rounded text-right focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            step="0.01"
                            value={editForm.tarifa_noche_sugerida}
                            onChange={(e) =>
                              setEditForm((f) => ({ ...f, tarifa_noche_sugerida: e.target.value }))
                            }
                            className="w-full px-2 py-1 text-sm border border-border rounded text-right focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            value={editForm.orden}
                            onChange={(e) => setEditForm((f) => ({ ...f, orden: e.target.value }))}
                            className="w-20 mx-auto px-2 py-1 text-sm border border-border rounded text-center focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                          />
                        </td>
                        <td className="px-4 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={editForm.activo}
                            onChange={(e) => setEditForm((f) => ({ ...f, activo: e.target.checked }))}
                            className="w-4 h-4 rounded border-border text-accent focus:ring-accent/20"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={handleSaveEdit}
                              disabled={saving}
                              className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors disabled:opacity-50"
                              title="Guardar"
                            >
                              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="p-1.5 rounded-lg bg-gray-50 text-gray-500 hover:bg-gray-100 transition-colors"
                              title="Cancelar"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3 font-medium">
                          <div className="flex items-center gap-2">
                            {unit.imagenes && unit.imagenes.length > 0 ? (
                              <div className="flex -space-x-1 flex-shrink-0">
                                {unit.imagenes.slice(0, 3).map((url, i) => (
                                  <img key={i} src={url} alt="" className="w-8 h-8 rounded object-cover border-2 border-white" />
                                ))}
                                {unit.imagenes.length > 3 && (
                                  <div className="w-8 h-8 rounded bg-gray-200 border-2 border-white flex items-center justify-center text-[10px] font-bold text-gray-500">
                                    +{unit.imagenes.length - 3}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center flex-shrink-0">
                                <DollarSign size={14} className="text-gray-400" />
                              </div>
                            )}
                            {unit.nombre}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{fmtUsd(unit.precio)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {unit.metros_cuadrados} m&sup2;
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {unit.tarifa_noche_sugerida != null
                            ? fmtUsd(unit.tarifa_noche_sugerida)
                            : <span className="text-text-muted">&mdash;</span>}
                        </td>
                        <td className="px-4 py-3 text-center tabular-nums">{unit.orden}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleToggle(unit)}
                            className="inline-flex items-center justify-center"
                            title={unit.activo ? 'Desactivar' : 'Activar'}
                          >
                            {unit.activo ? (
                              <ToggleRight size={22} className="text-green-500" />
                            ) : (
                              <ToggleLeft size={22} className="text-gray-400" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => startEdit(unit)}
                              className="p-1.5 rounded-lg hover:bg-blue-50 text-text-muted hover:text-blue-600 transition-colors"
                              title="Editar"
                            >
                              <Pencil size={14} />
                            </button>
                            {deletingId === unit.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleDelete(unit.id)}
                                  className="px-2 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-xs font-medium transition-colors"
                                >
                                  Confirmar
                                </button>
                                <button
                                  onClick={() => setDeletingId(null)}
                                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setDeletingId(unit.id)}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-text-muted hover:text-red-600 transition-colors"
                                title="Eliminar"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-border">
            {units.map((unit) => (
              <div
                key={unit.id}
                className={`p-4 ${!unit.activo ? 'opacity-50' : ''}`}
              >
                {editingId === unit.id ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-text-muted mb-1">Nombre</label>
                      <input
                        value={editForm.nombre}
                        onChange={(e) => setEditForm((f) => ({ ...f, nombre: e.target.value }))}
                        className="w-full px-2 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                      />
                    </div>
                    <ImageManager
                      imagenes={editForm.imagenes}
                      onChange={(imgs) => setEditForm((f) => ({ ...f, imagenes: imgs }))}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-text-muted mb-1">Precio (USD)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editForm.precio}
                          onChange={(e) => setEditForm((f) => ({ ...f, precio: e.target.value }))}
                          className="w-full px-2 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-text-muted mb-1">m&sup2;</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editForm.metros_cuadrados}
                          onChange={(e) => setEditForm((f) => ({ ...f, metros_cuadrados: e.target.value }))}
                          className="w-full px-2 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-text-muted mb-1">Tarifa/noche</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editForm.tarifa_noche_sugerida}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, tarifa_noche_sugerida: e.target.value }))
                          }
                          className="w-full px-2 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-text-muted mb-1">Orden</label>
                        <input
                          type="number"
                          value={editForm.orden}
                          onChange={(e) => setEditForm((f) => ({ ...f, orden: e.target.value }))}
                          className="w-full px-2 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
                        />
                      </div>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editForm.activo}
                        onChange={(e) => setEditForm((f) => ({ ...f, activo: e.target.checked }))}
                        className="w-4 h-4 rounded border-border text-accent focus:ring-accent/20"
                      />
                      <span className="text-sm">Activo</span>
                    </label>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        onClick={cancelEdit}
                        className="px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={handleSaveEdit}
                        disabled={saving}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors disabled:opacity-50"
                      >
                        {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        Guardar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex items-start gap-2">
                        {unit.imagenes && unit.imagenes.length > 0 ? (
                          <img src={unit.imagenes[0]} alt={unit.nombre} className="w-8 h-8 rounded object-cover flex-shrink-0 mt-0.5" />
                        ) : (
                          <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <DollarSign size={14} className="text-gray-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                        <p className="font-medium">{unit.nombre}</p>
                        <div className="flex items-center gap-3 mt-1 text-sm text-text-muted">
                          <span className="flex items-center gap-1">
                            <DollarSign size={12} />
                            {fmtUsd(unit.precio)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Ruler size={12} />
                            {unit.metros_cuadrados} m&sup2;
                          </span>
                        </div>
                        {unit.tarifa_noche_sugerida != null && (
                          <p className="text-xs text-text-muted mt-0.5">
                            Tarifa sugerida: {fmtUsd(unit.tarifa_noche_sugerida)}/noche
                          </p>
                        )}
                        <p className="text-xs text-text-muted mt-0.5">Orden: {unit.orden}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => handleToggle(unit)}
                          title={unit.activo ? 'Desactivar' : 'Activar'}
                        >
                          {unit.activo ? (
                            <ToggleRight size={22} className="text-green-500" />
                          ) : (
                            <ToggleLeft size={22} className="text-gray-400" />
                          )}
                        </button>
                        <button
                          onClick={() => startEdit(unit)}
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-text-muted hover:text-blue-600 transition-colors"
                        >
                          <Pencil size={14} />
                        </button>
                        {deletingId === unit.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(unit.id)}
                              className="px-2 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-xs font-medium"
                            >
                              Si
                            </button>
                            <button
                              onClick={() => setDeletingId(null)}
                              className="p-1 rounded-lg hover:bg-gray-100 text-gray-500"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeletingId(unit.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-text-muted hover:text-red-600 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
