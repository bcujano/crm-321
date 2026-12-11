'use client'

import { useState, useEffect, type FormEvent } from 'react'
import Logo321 from '@/components/Logo321'
import MarcaInmo from '@/components/MarcaInmo'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'

export default function LoginPage() {
  const router = useRouter()
  const { login, agent, loading } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // Marca de la pantalla de acceso: los suscriptores ven aiuda. INMO; el logo de empresa es solo del sistema a la medida (321).
  // Se sabe por el enlace (?m=inmo, desde la landing y el registro) o porque este navegador ya entró antes como suscriptor.
  const [marca, setMarca] = useState<'inmo' | '321' | null>(null)
  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get('m')
    setMarca(m === 'inmo' || localStorage.getItem('marca_login') === 'inmo' ? 'inmo' : '321')
  }, [])
  useEffect(() => {
    if (agent) localStorage.setItem('marca_login', agent.empresa_id && agent.empresa_id !== '00000000-0000-0000-0000-000000000321' ? 'inmo' : '321')
  }, [agent])

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && agent) {
      router.push('/')
    }
  }, [loading, agent, router])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      await login(email, password)
      router.push('/')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error al iniciar sesión'
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  // Show nothing while checking session
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-primary">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
      </div>
    )
  }

  // Already authenticated - useEffect will redirect
  if (agent) return null

  return (
    <div className="flex min-h-screen items-center justify-center bg-primary px-4">
      <div className="w-full max-w-md rounded-2xl bg-surface p-8 shadow-xl">
        {/* Branding */}
        <div className="mb-8 text-center">
          {marca === 'inmo' && <div className="flex justify-center"><MarcaInmo className="scale-[1.9] origin-center py-4" /></div>}
          {marca === '321' && <div className="flex justify-center"><Logo321 alto={132} texto={<><h1 className="text-3xl font-bold text-primary">321</h1>
          <p className="mt-1 text-sm text-text-muted">Soluciones Inmobiliarias</p></>} /></div>}
        </div>

        <h2 className="mb-6 text-center text-xl font-semibold text-text">
          Iniciar Sesión
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email */}
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-text">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-text placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-text">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-text placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-light disabled:opacity-60"
          >
            {submitting ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-text-muted">
          Contacta a tu administrador si no tienes una cuenta.
        </p>
      </div>
    </div>
  )
}
