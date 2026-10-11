'use client'

// Dictado por voz (gratis, lo hace el navegador): habla y el texto se agrega a lo que ya escribiste. Funciona en Chrome y Edge; en otros navegadores el botón no aparece.
import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'

interface Reconocimiento { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void }

export default function Dictar({ onTexto }: { onTexto: (t: string) => void }) {
  const [ok, setOk] = useState(false)
  const [oyendo, setOyendo] = useState(false)
  const rec = useRef<Reconocimiento | null>(null)
  useEffect(() => { const w = window as unknown as Record<string, unknown>; setOk(!!(w.SpeechRecognition || w.webkitSpeechRecognition)) }, [])
  useEffect(() => () => { rec.current?.stop() }, [])
  if (!ok) return null
  const alternar = () => {
    if (oyendo) { rec.current?.stop(); return }
    const w = window as unknown as Record<string, new () => Reconocimiento>
    const R = w.SpeechRecognition || w.webkitSpeechRecognition
    const r = new R()
    r.lang = 'es-EC'; r.continuous = true; r.interimResults = false
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onTexto(e.results[i][0].transcript.trim()) }
    r.onend = () => setOyendo(false); r.onerror = () => setOyendo(false)
    rec.current = r; r.start(); setOyendo(true)
  }
  return (
    <button type="button" onClick={alternar} aria-pressed={oyendo} title={oyendo ? 'Detener el dictado' : 'Dictar con la voz'} className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium ${oyendo ? 'border-red-300 bg-red-50 text-red-700' : 'border-border bg-white text-text-muted hover:text-text'}`}>
      {oyendo ? <><Square size={11} />Escuchando… detener</> : <><Mic size={11} />Dictar</>}
    </button>
  )
}
