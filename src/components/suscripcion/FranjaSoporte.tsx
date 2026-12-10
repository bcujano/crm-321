'use client'

// Franja de soporte: mientras el superadmin de la plataforma trabaja «como» una empresa cliente, esta barra lo dice siempre y deja salir.
import { useEffect, useState } from 'react'
import { Eye } from 'lucide-react'
import { getAuthHeaders } from '@/lib/auth-context'

export function FranjaSoporte() {
  const [empresa, setEmpresa] = useState<{ id: string; nombre: string } | null>(null)
  useEffect(() => {
    const id = window.sessionStorage.getItem('empresa_activa_id')
    if (id) setEmpresa({ id, nombre: window.sessionStorage.getItem('empresa_activa_nombre') || 'una empresa cliente' })
  }, [])
  if (!empresa) return null

  async function salir() {
    const e = empresa!
    await fetch('/api/saas/soporte', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()), 'x-empresa-activa': '' }, body: JSON.stringify({ accion: 'salir', empresa_id: e.id }) }).catch(() => undefined)
    window.sessionStorage.removeItem('empresa_activa_id'); window.sessionStorage.removeItem('empresa_activa_nombre')
    window.location.href = '/direccion/planes'
  }

  return (
    <div className="sticky top-0 z-40 -mx-4 mb-4 flex flex-wrap items-center gap-3 bg-red-700 px-4 py-2 text-sm text-white lg:-mx-8 lg:px-8" role="status">
      <Eye size={16} className="shrink-0" />
      <span className="min-w-0 flex-1">Estás dentro de <b>{empresa.nombre}</b> como superadmin. Lo que cambies queda registrado y la empresa lo puede ver.</span>
      <button onClick={salir} className="rounded-md bg-white px-3 py-1 font-semibold text-red-700">Salir</button>
    </div>
  )
}
