'use client'

// MODO DEMO de un módulo que el plan no incluye (Byron, 2026-12-11): se ve y se manipula la herramienta REAL, tal como es, pero las acciones
// que generan resultados no se ejecutan: piden mejorar el plan. El servidor aplica la misma regla (lib/auth-helpers + reglas.demoPermite):
// aquí solo se corta antes de salir del navegador para avisar con claridad en vez de dejar un error mudo.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Check, Lock, X } from 'lucide-react'
import { pantallaDe } from '@/lib/suscripciones/catalogo-modulos'
import { demoCorta, ETIQUETA_MODULO, herramientaDemo, moduloDeRuta, planQueIncluye, TOPE_DEMO, type Modulo } from '@/lib/suscripciones/reglas'

export default function ModoDemo({ modulo, pathname, children }: { modulo: Modulo; pathname: string; children: ReactNode }) {
  const plan = planQueIncluye(modulo)
  const [aviso, setAviso] = useState<'accion' | 'tope' | null>(null)
  const ultimo = useRef(0)

  useEffect(() => {
    const original = window.fetch
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      let consulta = false
      try {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
        const u = new URL(url, window.location.origin)
        const metodo = (init?.method || (typeof input !== 'string' && !(input instanceof URL) ? input.method : 'GET') || 'GET').toUpperCase()
        if (u.origin === window.location.origin && u.pathname.startsWith('/api/') && moduloDeRuta(u.pathname) === modulo && demoCorta(metodo, u.pathname)) {
          // Escrituras y acciones: se avisa. Lecturas que la plataforma no sirve en el demo: se rechazan sin ruido.
          if (metodo !== 'GET' && metodo !== 'HEAD' && Date.now() - ultimo.current > 800) { ultimo.current = Date.now(); setAviso('accion') }
          return new Response(JSON.stringify({ error: `Es un demo: esta acción se activa con el plan ${plan}.`, demo: true }), { status: 403, headers: { 'content-type': 'application/json' } })
        }
        consulta = u.origin === window.location.origin && moduloDeRuta(u.pathname) === modulo && herramientaDemo(u.pathname) !== null
      } catch { /* si no se puede leer la petición, sigue normal: el servidor igual la corta */ }
      const r = await original(input, init)
      // Una consulta con cupo que el servidor cierra (401) es que ya se usaron las gratis de esa herramienta.
      if (consulta && r.status === 401 && Date.now() - ultimo.current > 800) { ultimo.current = Date.now(); setAviso('tope') }
      return r
    }
    return () => { window.fetch = original }
  }, [modulo, plan])

  const p = pantallaDe(pathname)
  return (
    <>
      <div className="sticky top-0 z-30 -mx-4 mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-accent/40 bg-surface/95 px-4 py-2.5 text-sm backdrop-blur lg:-mx-8 lg:px-8">
        <p className="flex items-center gap-2 text-text"><Lock size={15} className="shrink-0 text-accent" /><span><b>Modo demo</b> · {ETIQUETA_MODULO[modulo]} es del plan <b>{plan}</b>. Explora y manipula todo; las acciones que generan resultados se activan al mejorar y las consultas de datos oficiales traen 5 gratis por herramienta.</span></p>
        <Link href="/suscripcion#planes" className="btn btn-primario !min-h-8 !px-3 text-xs">Mejorar mi plan</Link>
      </div>
      {children}
      {aviso && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true" onClick={() => setAviso(null)}>
          <div className="relative w-full max-w-md rounded-3xl border border-border bg-surface p-7 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button className="absolute right-4 top-4 text-text-muted hover:text-text" onClick={() => setAviso(null)} aria-label="Cerrar"><X size={18} /></button>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/15 text-accent"><Lock size={20} /></span>
            <h2 className="mt-4 font-display text-2xl text-text">{aviso === 'tope' ? `Usaste las ${TOPE_DEMO} consultas gratis de esta herramienta` : `Esta acción se activa con el plan ${plan}`}</h2>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">{aviso === 'tope' ? <>El demo de <b className="text-text">{p?.titulo || ETIQUETA_MODULO[modulo]}</b> incluye {TOPE_DEMO} consultas con datos reales. Con el plan {plan} consultas sin límite.</> : <>Estás en el demo de <b className="text-text">{p?.titulo || ETIQUETA_MODULO[modulo]}</b>: puedes recorrer todo, pero lo que genera el resultado se ejecuta con el módulo activo.</>}</p>
            {p && <ul className="mt-4 space-y-2 text-sm text-text">{p.hace.map((h) => <li key={h} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-accent" />{h}</li>)}</ul>}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Link href="/suscripcion#planes" className="btn btn-primario flex-1">Mejorar mi plan</Link>
              <button onClick={() => setAviso(null)} className="btn btn-borde flex-1">Seguir explorando</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
