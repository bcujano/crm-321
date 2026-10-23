'use client'

// MARKETING → ANIMACIONES Y REELS. Un solo lugar: escribes el tema (cualquiera) y sale un REEL (video con voz, música y efectos, hecho con código)
// y/o una ANIMACIÓN (código que se ve, se afina y se descarga). Los reels pasan por la cola del motor y quedan listos para aprobar y programar.
// El laboratorio compara motores de imagen (OpenAI, Google, gratuitos) para quedarse con los que dan buen resultado.
import { useState } from 'react'
import { Clapperboard, FlaskConical, Loader2, Sparkles, Wand2 } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import { AnimacionesCuerpo } from './Animaciones'
import { Laboratorio } from './Laboratorio'
import { ReelsPanel } from './ReelsPanel'

type Pestana = 'reels' | 'animaciones' | 'laboratorio'
const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
const IDEAS = ['Cómo freír un huevo perfecto', 'Qué es un prompt y cómo escribir uno bueno', '3 errores al empezar un negocio', 'Historia: el curso que cambió el sábado de Ana', 'Mito: «necesito mucho dinero para emprender»']

export default function AnimacionesYReelsPage() {
  const [tema, setTema] = useState('')
  const [formato, setFormato] = useState('')
  const [tono, setTono] = useState('')
  const [pestana, setPestana] = useState<Pestana>('reels')
  const [ocupado, setOcupado] = useState(false)
  const [refresco, setRefresco] = useState(0)
  const [disparo, setDisparo] = useState(0)

  async function crearReel() {
    await accionContenidoIA('crear_pieza', {
      origen: 'tema', linea: 'marca_personal', tipo: 'reel', tema: tema.trim(), formato_estudio: formato || undefined, tono: tono.trim() || undefined,
      ahora: true, requiere_aprobacion: true, plataformas: ['instagram', 'facebook'], fecha_programada: new Date().toISOString(),
    })
    // Si quien lo pide es administrador, el motor arranca ya; si no, lo toma en el próximo pulso (≈ 10 min).
    accionContenidoIA('generar_ahora').catch(() => undefined)
    setRefresco((x) => x + 1)
  }
  async function crear(que: 'reel' | 'animacion' | 'ambos') {
    if (tema.trim().length < 8) return toast.error('Escribe el tema con un poco más de detalle')
    setOcupado(true)
    try {
      if (que !== 'animacion') { await crearReel(); toast.success('Reel en cola: aparece abajo y se refresca solo') }
      if (que !== 'reel') { setDisparo((x) => x + 1) }
      setPestana(que === 'animacion' ? 'animaciones' : 'reels')
    } catch (e) { toast.error((e as Error).message) }
    setOcupado(false)
  }

  const Pest = ({ id, icono: I, texto }: { id: Pestana; icono: typeof Clapperboard; texto: string }) => (
    <button onClick={() => setPestana(id)} className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm ${pestana === id ? 'border-accent font-medium text-accent' : 'border-transparent text-text-muted hover:text-text'}`}><I size={16} /> {texto}</button>
  )

  return (
    <div>
      <PageHeader eyebrow="Marketing IA" title="Animaciones y Reels" subtitle="Escribe un tema, el que sea: un curso, una receta, una historia, un negocio. Sale un reel con voz, música y efectos, y una animación para anuncios y landings. Todo hecho con código, sin gastar créditos de Higgsfield." />
      <div className="mb-6 grid gap-3 rounded-xl border border-border bg-white p-4">
        <div className="flex flex-wrap gap-1.5">{IDEAS.map((i) => <button key={i} onClick={() => setTema(i)} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-text-muted hover:border-accent hover:text-text">{i}</button>)}</div>
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">¿Sobre qué quieres el contenido? <Ayuda termino="reel_estudio" /></span>
          <textarea className={campo} rows={3} value={tema} onChange={(e) => setTema(e.target.value)} maxLength={400} placeholder="Ej.: cómo hacer un huevo frito perfecto · el taller de prompting del 21 de octubre · la historia de dos amigas que descubren el poder de un buen prompt" /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Estilo de guion del reel</span>
            <select className={campo} value={formato} onChange={(e) => setFormato(e.target.value)}>
              <option value="">La IA elige el mejor para este tema</option><option value="como_hacer">Paso a paso</option><option value="mito_realidad">Mito vs realidad</option>
              <option value="historia">Historia con personajes</option><option value="pov">POV</option><option value="lista">Lista</option>
              <option value="pregunta_respuesta">Pregunta y respuesta</option><option value="comparacion">Comparación</option><option value="dato_curioso">Dato curioso</option>
            </select></label>
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Tono (opcional)</span>
            <input className={campo} value={tono} onChange={(e) => setTono(e.target.value)} maxLength={120} placeholder="divertido, juvenil, serio, inspirador…" /></label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => crear('reel')} disabled={ocupado} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">{ocupado ? <Loader2 size={15} className="animate-spin" /> : <Clapperboard size={15} />} Crear reel</button>
          <button onClick={() => crear('animacion')} disabled={ocupado} className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:border-accent disabled:opacity-50"><Wand2 size={15} /> Crear animación</button>
          <button onClick={() => crear('ambos')} disabled={ocupado} className="inline-flex items-center gap-2 rounded-lg border border-accent px-4 py-2.5 text-sm font-medium text-accent disabled:opacity-50"><Sparkles size={15} /> Crear los dos</button>
        </div>
        <p className="text-[11px] text-text-muted">El reel tarda unos minutos (se dibuja cuadro por cuadro) y queda «Por aprobar»: tú decides si se programa. La animación sale al instante y cuesta centavos.</p>
      </div>

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-border">
        <Pest id="reels" icono={Clapperboard} texto="Reels" />
        <Pest id="animaciones" icono={Wand2} texto="Animaciones" />
        <Pest id="laboratorio" icono={FlaskConical} texto="Laboratorio de motores" /><span className="self-center pl-1"><Ayuda termino="laboratorio_motores" /></span>
      </div>
      <div hidden={pestana !== 'reels'}><ReelsPanel refresco={refresco} /></div>
      <div hidden={pestana !== 'animaciones'}><AnimacionesCuerpo briefInicial={tema} disparo={disparo} /></div>
      {pestana === 'laboratorio' && <Laboratorio />}
    </div>
  )
}
