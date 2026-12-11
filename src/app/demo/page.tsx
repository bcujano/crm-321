'use client'

// Entrada al DEMO PÚBLICO: abre una sesión de solo lectura en la empresa de demostración y lleva al sistema. Sin registro ni tarjeta.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import MarcaInmo from '@/components/MarcaInmo'
import { evento } from '@/components/sistema/PixelInmo'

export default function DemoPage() {
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    (async () => {
      try {
        evento('Lead', { content_name: 'Demo aiuda INMO' })
        await supabase.auth.signOut().catch(() => undefined)
        const r = await fetch('/api/publico/demo', { method: 'POST' })
        const j = await r.json().catch(() => ({}))
        if (!r.ok) { setError(j.error || 'No se pudo abrir la demo.'); return }
        const { error: e } = await supabase.auth.setSession({ access_token: j.access_token, refresh_token: j.refresh_token })
        if (e) { setError('No se pudo abrir la demo.'); return }
        await new Promise((r) => setTimeout(r, 500)) // deja salir el evento del Pixel antes de cambiar de página
        window.location.href = '/'
      } catch { setError('No hay conexión. Intenta de nuevo.') }
    })()
  }, [])
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-surface-alt px-6 text-center">
      <MarcaInmo />
      {error ? (
        <>
          <p className="max-w-sm text-sm text-red-700">{error}</p>
          <div className="flex gap-3"><button onClick={() => window.location.reload()} className="btn btn-primario">Reintentar</button><Link href="/sistema" className="btn btn-borde">Volver</Link></div>
        </>
      ) : (
        <>
          <Loader2 className="animate-spin text-accent" size={30} />
          <p className="text-sm text-text-muted">Preparando tu demo con datos de ejemplo…</p>
        </>
      )}
    </div>
  )
}
