'use client'

// Teleprompter de yapping (docs/50 §5.3): los puntos grandes en el celular, con desplazamiento automático. Son puntos para acordarse,
// no un guion para leer: la persona habla con sus palabras.
import { use, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { accionContenidoIA } from '@/lib/api'

interface Guion { contenido: { ganchos: string[]; puntos: string[]; cierre: string } }

export default function Teleprompter({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const elegido = useSearchParams().get('gancho') || ''
  const [g, setG] = useState<Guion | null>(null)
  const [error, setError] = useState('')
  const [corriendo, setCorriendo] = useState(false)
  const [velocidad, setVelocidad] = useState(30)    // píxeles por segundo
  const [letra, setLetra] = useState(44)
  const [espejo, setEspejo] = useState(false)
  const caja = useRef<HTMLDivElement | null>(null)
  useEffect(() => { accionContenidoIA<{ guion: Guion }>('yapping_guion', { id }).then((d) => setG(d.guion)).catch((e) => setError((e as Error).message)) }, [id])
  useEffect(() => {
    if (!corriendo) return
    // La posición se acumula aparte: el navegador redondea scrollTop y medio píxel por cuadro nunca movería el texto
    let ultimo = performance.now(), raf = 0, pos = caja.current?.scrollTop || 0
    const paso = (t: number) => { pos += (velocidad * (t - ultimo)) / 1000; if (caja.current) caja.current.scrollTop = pos; ultimo = t; raf = requestAnimationFrame(paso) }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [corriendo, velocidad])

  const c = g?.contenido
  const gancho = c && (c.ganchos.includes(elegido) ? elegido : c.ganchos[0])
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/15 px-4 py-2 text-xs">
        <button type="button" onClick={() => setCorriendo((x) => !x)} className="rounded-md bg-white px-3 py-1.5 font-medium text-black">{corriendo ? 'Pausa' : 'Empezar'}</button>
        <button type="button" onClick={() => { if (caja.current) caja.current.scrollTop = 0; setCorriendo(false) }} className="rounded-md border border-white/40 px-3 py-1.5">Al inicio</button>
        <label className="flex items-center gap-1.5">Velocidad <input type="range" min={10} max={90} value={velocidad} onChange={(e) => setVelocidad(Number(e.target.value))} /></label>
        <label className="flex items-center gap-1.5">Letra <input type="range" min={28} max={72} value={letra} onChange={(e) => setLetra(Number(e.target.value))} /></label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={espejo} onChange={(e) => setEspejo(e.target.checked)} /> Espejo</label>
      </div>
      {error && <p className="p-6 text-red-300">{error}</p>}
      {!c && !error && <p className="p-6 text-white/60">Cargando…</p>}
      {c && (
        <div ref={caja} className="flex-1 overflow-y-auto px-6 pb-[60vh] pt-[30vh]" style={{ transform: espejo ? 'scaleX(-1)' : undefined }} onClick={() => setCorriendo((x) => !x)}>
          <div className="mx-auto max-w-3xl font-semibold leading-snug" style={{ fontSize: letra }}>
            <p className="mb-10 text-yellow-300">{gancho}</p>
            {c.puntos.map((p, i) => <p key={i} className="mb-10"><span className="mr-3 text-white/40">{i + 1}.</span>{p}</p>)}
            <p className="text-yellow-300">{c.cierre}</p>
          </div>
        </div>
      )}
    </div>
  )
}
