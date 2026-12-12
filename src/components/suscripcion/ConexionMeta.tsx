'use client'

// «Mi conexión con Meta» (Configuración): la empresa conecta SU cuenta publicitaria, página, Instagram y píxel. Los anuncios, los resultados y el agente de redes
// trabajan con esta conexión; si Meta da un error, lo gestiona la empresa con Meta (su cuenta es suya). El token no se vuelve a mostrar.
import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Loader2, Plug, Trash2 } from 'lucide-react'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'

interface Estado { plataforma?: boolean; conectada?: boolean; ultimos4?: string; cuenta?: string; pagina?: string; instagram?: string; pixel?: string; whatsapp?: string; verificado?: string | null }
const CAMPOS: [keyof Pick<Estado, 'cuenta' | 'pagina' | 'instagram' | 'pixel' | 'whatsapp'>, string, string][] = [
  ['cuenta', 'Cuenta publicitaria', 'Solo el número, del Administrador de anuncios'], ['pagina', 'Página de Facebook', 'Número (ID) de tu página'], ['instagram', 'Instagram profesional', 'Número (ID) de la cuenta vinculada'],
  ['pixel', 'Píxel de Meta', 'Opcional: para medir las ventas de tus anuncios'], ['whatsapp', 'WhatsApp de tus anuncios', 'Con código de país, sin espacios. Opcional'],
]

export default function ConexionMeta() {
  const { isAdmin } = useAuth()
  const [d, setD] = useState<Estado | null>(null)
  const [token, setToken] = useState('')
  const [v, setV] = useState<Record<string, string>>({})
  const [trabajando, setTrabajando] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)

  const cargar = useCallback(async () => {
    const r = await fetch('/api/suscripcion/meta', { headers: await getAuthHeaders() }).catch(() => null)
    if (r?.ok) { const j: Estado = await r.json(); setD(j); setV({ cuenta: j.cuenta || '', pagina: j.pagina || '', instagram: j.instagram || '', pixel: j.pixel || '', whatsapp: j.whatsapp || '' }) }
  }, [])
  useEffect(() => { void cargar() }, [cargar])
  if (!d || d.plataforma) return null

  async function enviar(metodo: 'PUT' | 'DELETE') {
    setTrabajando(true); setMsg(null)
    try {
      const r = await fetch('/api/suscripcion/meta', { method: metodo, headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) }, body: metodo === 'PUT' ? JSON.stringify({ token, ...v }) : undefined })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setMsg({ ok: false, t: j.error || 'No se pudo completar.' }); return }
      setToken(''); setMsg({ ok: true, t: metodo === 'PUT' ? `Meta confirmó tu conexión${j.nombreCuenta ? ` con «${j.nombreCuenta}»` : ''}.` : 'Conexión quitada.' }); await cargar()
    } finally { setTrabajando(false) }
  }

  const campo = 'w-full rounded-lg border border-border bg-surface-alt px-3 py-2 text-sm'
  return (
    <section id="meta" className="mt-6 rounded-2xl border border-border bg-surface p-5">
      <h2 className="flex items-center gap-2 font-semibold text-text"><Plug size={16} className="text-accent" />Mi conexión con Meta</h2>
      <p className="mt-1 text-sm text-text-muted">Conecta TU cuenta de Meta: los anuncios, los resultados y el agente de redes trabajan con ella. La cuenta es tuya: si Meta pide algo o da un error, lo resuelves tú directamente con Meta.</p>
      {d.conectada && <p className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><CheckCircle2 size={15} />Conectada (token terminado en …{d.ultimos4}){d.verificado ? ` · verificada el ${d.verificado.slice(0, 10)}` : ''}</p>}
      {!isAdmin ? <p className="mt-3 text-sm text-text-muted">Solo el administrador de tu empresa puede conectar Meta.</p> : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="sm:col-span-2 text-sm"><span className="mb-1 block font-medium text-text">Token de acceso{d.conectada ? ' (déjalo vacío para conservar el actual)' : ''}</span>
            <input type="password" autoComplete="off" className={campo} value={token} onChange={(e) => setToken(e.target.value)} placeholder="Pega aquí el token de tu usuario del sistema de Meta" /></label>
          {CAMPOS.map(([k, t, ayuda]) => (
            <label key={k} className="text-sm"><span className="mb-1 block font-medium text-text">{t}</span>
              <input className={campo} value={v[k] || ''} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))} placeholder={ayuda} inputMode="numeric" /></label>
          ))}
          <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
            <button disabled={trabajando} onClick={() => enviar('PUT')} className="btn btn-primario">{trabajando ? <Loader2 size={14} className="animate-spin" /> : <Plug size={14} />}{d.conectada ? 'Actualizar conexión' : 'Conectar mi Meta'}</button>
            {d.conectada && <button disabled={trabajando} onClick={() => enviar('DELETE')} className="btn btn-borde"><Trash2 size={14} />Quitar</button>}
          </div>
          <details className="sm:col-span-2 rounded-lg border border-border bg-surface-alt p-3 text-xs text-text-muted">
            <summary className="cursor-pointer font-medium text-text">Cómo obtener el token (una sola vez)</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>En Meta Business Suite entra a Configuración del negocio → Usuarios → Usuarios del sistema y crea uno con rol de administrador.</li>
              <li>Asígnale tu cuenta publicitaria, tu página y tu Instagram con control total.</li>
              <li>Genera un token que no venza con estos permisos: ads_management, ads_read, business_management, pages_show_list, pages_read_engagement, pages_manage_metadata, instagram_basic, instagram_manage_comments y instagram_manage_messages.</li>
              <li>Pégalo aquí. Lo guardamos cifrado y no se vuelve a mostrar.</li>
            </ol>
          </details>
        </div>
      )}
      {msg && <p className={`mt-3 text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.t}</p>}
    </section>
  )
}
