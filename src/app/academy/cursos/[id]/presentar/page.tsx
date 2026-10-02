'use client'

// Modo presentación: pantalla completa para el proyector. ← → o espacio avanzan, F pantalla completa, N notas del orador, B pantalla en negro, Esc sale.
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { acaFetch } from '@/lib/academy/cliente'
import type { Curso, Diapositiva } from '@/lib/academy/tipos'

export default function Presentar() {
  const { id } = useParams<{ id: string }>()
  const [curso, setCurso] = useState<Curso | null>(null)
  const [d, setD] = useState<Diapositiva[] | null>(null)
  const [i, setI] = useState(0)
  const [notas, setNotas] = useState(false)
  const [negro, setNegro] = useState(false)
  const [logo, setLogo] = useState<{ claro: string; oscuro: string } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      acaFetch<{ curso: Curso }>(`/api/academy/cursos/${id}`),
      acaFetch<{ material: { contenido: { diapositivas: Diapositiva[] } } | null }>(`/api/academy/cursos/${id}/materiales/presentacion`),
      acaFetch<{ marca: { logo_url: string; logo_blanco_url?: string } }>('/api/academy/config').catch(() => null),
    ]).then(([c, m, cfg]) => {
      setCurso(c.curso); setD(m.material?.contenido.diapositivas || [])
      if (cfg) setLogo({ oscuro: cfg.marca.logo_url, claro: cfg.marca.logo_blanco_url || cfg.marca.logo_url })
    }).catch((e) => setError(e.message))
  }, [id])

  const total = d?.length || 0
  const ir = useCallback((n: number) => setI((x) => Math.min(Math.max(0, x + n), Math.max(0, total - 1))), [total])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); ir(1) }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); ir(-1) }
      else if (e.key === 'Home') setI(0)
      else if (e.key === 'End') setI(Math.max(0, total - 1))
      else if (e.key.toLowerCase() === 'n') setNotas((v) => !v)
      else if (e.key.toLowerCase() === 'b') setNegro((v) => !v)
      else if (e.key.toLowerCase() === 'f') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.() }
      else if (e.key === 'Escape' && !document.fullscreenElement) window.history.length > 1 ? window.history.back() : window.close()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [ir, total])

  if (error) return <div className="fixed inset-0 z-[100] bg-black text-white flex items-center justify-center p-8">{error}</div>
  if (!curso || !d) return <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center"><Loader2 className="animate-spin text-white" /></div>
  if (!d.length) return <div className="fixed inset-0 z-[100] bg-black text-white flex items-center justify-center p-8">Esta presentación todavía no se ha generado.</div>

  const s = d[i]
  const kraft = curso.estilo === 'kraft', oscuro = ['tecnologico', 'conversion'].includes(curso.estilo)
  const acento = curso.landing?.color_acento || '#e8501c'
  const fondo = kraft ? '#d8bb92' : oscuro ? '#0b1020' : '#ffffff'
  const texto = kraft ? '#1b1410' : oscuro ? '#ffffff' : '#0f172a'
  const suave = kraft ? '#5b4636' : oscuro ? '#9aa6d0' : '#64748b'
  const titulo = kraft || curso.estilo === 'conversion' ? { fontFamily: 'var(--font-anton), Impact, sans-serif', textTransform: 'uppercase' as const } : {}
  const grande = s.tipo === 'portada' || s.tipo === 'pausa' || s.tipo === 'cierre'

  return (
    <div className="fixed inset-0 z-[100] select-none overflow-hidden" style={{ background: negro ? '#000' : fondo, color: texto }}>
      {!negro && (
        <>
          <div className="absolute inset-0 flex" aria-hidden><button className="w-1/3 h-full cursor-w-resize" onClick={() => ir(-1)} /><button className="w-2/3 h-full cursor-e-resize" onClick={() => ir(1)} /></div>
          {s.tipo === 'ejercicio' && <div className="absolute top-0 inset-x-0 h-[7vh] flex items-center px-[5vw] text-white font-bold tracking-widest" style={{ background: acento, fontSize: '2.4vh', ...titulo }}>EJERCICIO</div>}
          {!grande && s.tipo !== 'ejercicio' && <div className="absolute left-0 top-0 bottom-0 w-[1.4vw]" style={{ background: acento }} />}
          <div className={`absolute inset-0 flex flex-col pointer-events-none ${grande ? 'justify-center items-start px-[7vw]' : 'justify-start px-[6vw] pt-[12vh]'}`}>
            {s.tipo === 'portada' && logo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={oscuro && !kraft ? logo.claro : logo.oscuro} alt="" className="absolute top-[6vh] left-[7vw] h-[9vh]" />}
            <h1 style={{ ...titulo, fontSize: grande ? '9vh' : '6.4vh', lineHeight: 1.05, fontWeight: 800 }}>{s.titulo}</h1>
            {s.subtitulo && <p style={{ fontSize: grande ? '3.6vh' : '3vh', color: s.tipo === 'portada' ? acento : suave, fontWeight: s.tipo === 'portada' ? 700 : 400, marginTop: '2vh' }}>{s.subtitulo}</p>}
            {s.puntos.length > 0 && (
              <ul className="mt-[4vh] grid gap-[2.2vh]" style={{ fontSize: grande ? '3.4vh' : '4.2vh', lineHeight: 1.2, maxWidth: '86vw' }}>
                {s.puntos.map((p, k) => <li key={k} className="flex gap-[1.4vw]"><span style={{ color: acento, fontWeight: 800 }}>{s.tipo === 'agenda' ? `${k + 1}.` : '●'}</span><span>{p}</span></li>)}
              </ul>
            )}
          </div>
          <div className="absolute bottom-0 inset-x-0 h-[0.7vh]" style={{ background: `${suave}33` }}><div className="h-full" style={{ width: `${((i + 1) / total) * 100}%`, background: acento }} /></div>
          <span className="absolute bottom-[2vh] right-[3vw] pointer-events-none" style={{ fontSize: '1.8vh', color: suave }}>{i + 1} / {total}</span>
          {notas && s.notas && <div className="absolute bottom-[4vh] left-[3vw] right-[3vw] rounded-2xl p-5 shadow-2xl pointer-events-none" style={{ background: 'rgba(0,0,0,.88)', color: '#fff', fontSize: '2.4vh', lineHeight: 1.35 }}><b className="block text-xs tracking-widest opacity-60 mb-1">NOTAS DEL ORADOR</b>{s.notas}</div>}
        </>
      )}
    </div>
  )
}
