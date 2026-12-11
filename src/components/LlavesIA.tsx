'use client'

// MIS LLAVES DE IA (Configuración): cada empresa conecta sus propias llaves; la IA del sistema corre con ellas y se cobra en su cuenta del proveedor.
import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, KeyRound, Loader2, Trash2 } from 'lucide-react'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'
import Ayuda from '@/components/Ayuda'

interface Prov { id: string; nombre: string; para: string; donde: string }
interface Datos { proveedores: Prov[]; propias: { proveedor: string; ultimos4: string }[]; plataforma: boolean; puedeGuardar: boolean }

export default function LlavesIA() {
  const { isAdmin } = useAuth()
  const [d, setD] = useState<Datos | null>(null)
  const [valor, setValor] = useState<Record<string, string>>({})
  const [trabajando, setTrabajando] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null)

  const cargar = useCallback(async () => {
    const r = await fetch('/api/ia-llaves', { headers: await getAuthHeaders() })
    if (r.ok) setD(await r.json())
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  async function enviar(metodo: 'PUT' | 'DELETE', proveedor: string) {
    setTrabajando(proveedor); setMensaje(null)
    try {
      const r = await fetch('/api/ia-llaves', { method: metodo, headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) }, body: JSON.stringify({ proveedor, llave: valor[proveedor] || '' }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setMensaje({ ok: false, texto: j.error || 'No se pudo completar.' }); return }
      setValor((v) => ({ ...v, [proveedor]: '' }))
      setMensaje({ ok: true, texto: metodo === 'PUT' ? 'Llave guardada.' : 'Llave quitada.' })
      await cargar()
    } finally { setTrabajando(null) }
  }

  if (!d || d.plataforma) return null
  const tiene = (id: string) => d.propias.find((p) => p.proveedor === id)
  return (
    <section className="mb-6 max-w-2xl rounded-2xl border border-border bg-surface p-6">
      <div className="mb-1 flex items-center gap-3"><KeyRound size={20} className="text-accent" /><h3 className="font-semibold text-text">Mis llaves de IA <Ayuda termino="llaves_ia" /></h3></div>
      <p className="mb-4 text-sm text-text-muted">La inteligencia artificial de tu sistema (gerentes, calificación de leads, lectura de fotos) trabaja con TUS llaves y se cobra en tu cuenta de cada proveedor. Nosotros nunca la usamos para otra cosa; se guarda cifrada y solo ves los últimos 4 caracteres.</p>
      {!d.puedeGuardar && <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">Todavía no se pueden guardar llaves: falta activar el almacén seguro en el servidor.</p>}
      {mensaje && <p className={`mb-3 rounded-lg border px-3 py-2 text-sm ${mensaje.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>{mensaje.texto}</p>}
      <div className="space-y-3">
        {d.proveedores.map((p) => {
          const t = tiene(p.id)
          return (
            <div key={p.id} className="rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><p className="text-sm font-semibold text-text">{p.nombre}</p><p className="text-xs text-text-muted">{p.para} · <a href={p.donde} target="_blank" rel="noreferrer" className="underline">dónde conseguirla</a></p></div>
                {t && <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><CheckCircle2 size={14} /> Conectada · …{t.ultimos4}</span>}
              </div>
              {isAdmin && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <input type="password" autoComplete="off" placeholder={t ? 'Pega una llave nueva para reemplazarla' : 'Pega tu llave aquí'} value={valor[p.id] || ''} onChange={(e) => setValor((v) => ({ ...v, [p.id]: e.target.value }))}
                    className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text" />
                  <button disabled={!d.puedeGuardar || !(valor[p.id] || '').trim() || trabajando === p.id} onClick={() => enviar('PUT', p.id)} className="btn btn-primario disabled:opacity-50">{trabajando === p.id ? <Loader2 size={14} className="animate-spin" /> : 'Guardar'}</button>
                  {t && <button disabled={trabajando === p.id} onClick={() => window.confirm(`¿Quitar la llave de ${p.nombre}?`) && enviar('DELETE', p.id)} className="btn btn-borde" aria-label={`Quitar la llave de ${p.nombre}`}><Trash2 size={14} /></button>}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
