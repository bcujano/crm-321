'use client'

// MARKETING → ANIMACIONES Y REELS. Un solo lugar: escribes el tema (cualquiera) y sale un REEL (video con voz, música y efectos, hecho con código)
// y/o una ANIMACIÓN (código que se ve, se afina y se descarga). Los reels pasan por la cola del motor y quedan listos para aprobar y programar.
// El laboratorio compara motores de imagen (OpenAI, Google, gratuitos) para quedarse con los que dan buen resultado.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Clapperboard, FlaskConical, Loader2, Sparkles, Volume2, Wand2, BookOpen } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import { acaFetch } from '@/lib/academy/cliente'
import { estimarCostoReel, minutos, usd, MODELOS_IA } from '@/lib/costo-reel'
import { AnimacionesCuerpo } from './Animaciones'
import { Laboratorio } from './Laboratorio'
import { PanelHyperFrames, CONFIG_HF_INICIAL, type ConfigHyperFrames } from './PanelHyperFrames'
import { Guia } from './Guia'
import { PanelRemotion } from './PanelRemotion'
import { CONFIG_REMOTION_INICIAL, type ConfigRemotion } from '@/lib/motores/remotion-catalogo'
import { ReelsPanel } from './ReelsPanel'

type Pestana = 'reels' | 'animaciones' | 'laboratorio' | 'guia'
const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
const VOCES: { id: string; nombre: string; genero: 'Mujer' | 'Hombre'; rasgo: string }[] = [
  { id: 'Kore', nombre: 'Kore', genero: 'Mujer', rasgo: 'firme y clara' }, { id: 'Leda', nombre: 'Leda', genero: 'Mujer', rasgo: 'juvenil' }, { id: 'Aoede', nombre: 'Aoede', genero: 'Mujer', rasgo: 'aireada y ligera' },
  { id: 'Zephyr', nombre: 'Zephyr', genero: 'Mujer', rasgo: 'brillante' }, { id: 'Sulafat', nombre: 'Sulafat', genero: 'Mujer', rasgo: 'cálida' }, { id: 'Achernar', nombre: 'Achernar', genero: 'Mujer', rasgo: 'suave' },
  { id: 'Callirrhoe', nombre: 'Callirrhoe', genero: 'Mujer', rasgo: 'relajada' }, { id: 'Vindemiatrix', nombre: 'Vindemiatrix', genero: 'Mujer', rasgo: 'amable' },
  { id: 'Puck', nombre: 'Puck', genero: 'Hombre', rasgo: 'alegre' }, { id: 'Charon', nombre: 'Charon', genero: 'Hombre', rasgo: 'informativo' }, { id: 'Fenrir', nombre: 'Fenrir', genero: 'Hombre', rasgo: 'excitable' },
  { id: 'Orus', nombre: 'Orus', genero: 'Hombre', rasgo: 'firme' }, { id: 'Gacrux', nombre: 'Gacrux', genero: 'Hombre', rasgo: 'maduro' }, { id: 'Algenib', nombre: 'Algenib', genero: 'Hombre', rasgo: 'grave y áspero' },
  { id: 'Umbriel', nombre: 'Umbriel', genero: 'Hombre', rasgo: 'tranquilo' }, { id: 'Enceladus', nombre: 'Enceladus', genero: 'Hombre', rasgo: 'susurrante' },
]
const IDEAS = ['Cómo freír un huevo perfecto', 'Qué es un prompt y cómo escribir uno bueno', '3 errores al empezar un negocio', 'Historia: el curso que cambió el sábado de Ana', 'Mito: «necesito mucho dinero para emprender»']

export default function AnimacionesYReelsPage() {
  const [tema, setTema] = useState('')
  const [formato, setFormato] = useState('')
  const [tono, setTono] = useState('')
  const [duracion, setDuracion] = useState(30)
  const [nivel, setNivel] = useState('estandar')
  const [motorImagen, setMotorImagen] = useState('hyperframes')
  const [modeloIA, setModeloIA] = useState('sonnet')
  const [cfgHF, setCfgHF] = useState<ConfigHyperFrames>(CONFIG_HF_INICIAL)
  const [cfgRM, setCfgRM] = useState<ConfigRemotion>(CONFIG_REMOTION_INICIAL)
  const [voz, setVoz] = useState('')
  const [vozUnica, setVozUnica] = useState(false)
  const [oyendo, setOyendo] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  const [topes, setTopes] = useState<{ topeReel: number; topeMes: number; gastoMes: number } | null>(null)
  const est = useMemo(() => estimarCostoReel(duracion, nivel, modeloIA, motorImagen), [duracion, nivel, modeloIA, motorImagen])
  const [pestana, setPestana] = useState<Pestana>('reels')
  const [ocupado, setOcupado] = useState(false)
  const [refresco, setRefresco] = useState(0)
  const [disparo, setDisparo] = useState(0)
  useEffect(() => { accionContenidoIA<{ topeReel: number; topeMes: number; gastoMes: number }>('estudio_topes').then(setTopes).catch(() => undefined) }, [refresco])

  // Avisos de combinaciones que dan mal resultado. La configuración del panel SIEMPRE manda; esto solo te dice qué puede pasar y cómo evitarlo.
  const conflictos: string[] = []
  if (motorImagen === 'comparar') conflictos.push('Comparar dibuja el guion dos veces: tarda el doble y no es para producir a diario.')
  if (['remotion', 'comparar'].includes(motorImagen) && (cfgRM.cine.length > 0 || cfgRM.efectos.includes('luz'))) conflictos.push('Las transiciones de cine y el destello de luz de Remotion pueden colgar el render en GitHub: si pasa, se repite sin ellos (tarda hasta 8 minutos más).')
  if (['hyperframes', 'comparar'].includes(motorImagen) && cfgHF.piezas.length > 6) conflictos.push('Con más de 6 piezas extra el video se carga de efectos y la IA tiene menos espacio para el guion: elige pocas y con intención.')
  if (['hyperframes', 'comparar'].includes(motorImagen) && cfgHF.ejemplo && cfgHF.piezas.length > 0) conflictos.push('El ejemplo base y las piezas extra pueden chocar de estilo: si el resultado sale recargado, quita las piezas.')
  if (est.total > (topes?.topeReel ?? 99)) conflictos.push('El costo estimado pasa el tope por reel: baja la duración, el nivel o elige un modelo más económico.')

  async function crearReel() {
    return await accionContenidoIA<{ aviso_render?: string }>('crear_pieza', {
      origen: 'tema', linea: 'marca_personal', tipo: 'reel', tema: tema.trim(), formato_estudio: formato || undefined, tono: tono.trim() || undefined, duracion_s: duracion, nivel, motor_imagen: motorImagen, modelo_ia: modeloIA, hf_config: ['hyperframes', 'comparar'].includes(motorImagen) ? cfgHF : undefined, rm_config: ['remotion', 'comparar'].includes(motorImagen) ? cfgRM : undefined, voz: voz || undefined, voz_unica: voz ? vozUnica : undefined,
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
      if (que !== 'animacion') { const r = await crearReel(); toast.success(r?.aviso_render ? `Reel en cola. ${r.aviso_render}` : 'Reel en cola: GitHub ya lo está dibujando; aparece abajo y se refresca solo') }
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
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Duración del reel <Ayuda termino="duracion_reel" /></span>
            <select className={campo} value={duracion} onChange={(e) => setDuracion(Number(e.target.value))}>
              {[15, 30, 45, 60, 90, 120, 180].map((d) => <option key={d} value={d}>{d < 60 ? `${d} segundos` : d % 60 === 0 ? `${d / 60} minuto${d > 60 ? 's' : ''}` : `${d} segundos`}{d >= 90 ? ' · cortometraje' : ''}</option>)}
            </select></label>
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Nivel de producción <Ayuda termino="nivel_produccion" /></span>
            <select className={campo} value={nivel} onChange={(e) => setNivel(e.target.value)}>
              <option value="basico">1 · Básico — texto, iconos y un narrador</option>
              <option value="estandar">2 · Estándar — personaje, plantillas variadas, música</option>
              <option value="avanzado">3 · Avanzado — ambientes, diálogo entre personajes, cámara elaborada</option>
              <option value="cortometraje">4 · Cortometraje — historia en actos, acabado de cine</option>
            </select></label>
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Motor de imagen <Ayuda termino="motor_imagen" /></span>
            <select className={campo} value={motorImagen} onChange={(e) => setMotorImagen(e.target.value)}>
              <option value="hyperframes">HyperFrames — la IA arma el video con la skill (recomendado)</option>
              <option value="remotion">Remotion — transiciones y subtítulos propios, solo uso personal</option>
              <option value="comparar">Comparar — el mismo guion en HyperFrames y en Remotion, lado a lado</option>
              <option value="skia">Clásico — motor anterior de dibujo</option>
            </select></label>
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Modelo de IA <Ayuda termino="modelo_ia" /></span>
            <select className={campo} value={modeloIA} onChange={(e) => setModeloIA(e.target.value)}>
              {(Object.keys(MODELOS_IA) as (keyof typeof MODELOS_IA)[]).map((k) => (
                <option key={k} value={k}>{MODELOS_IA[k].nombre} — ≈ {usd(estimarCostoReel(duracion, nivel, k, motorImagen).ia)} de IA</option>
              ))}
            </select></label>
          {['hyperframes', 'comparar'].includes(motorImagen) && <div className="min-w-0 sm:col-span-2"><PanelHyperFrames valor={cfgHF} cambiar={setCfgHF} /></div>}
          {['remotion', 'comparar'].includes(motorImagen) && <div className="min-w-0 sm:col-span-2"><PanelRemotion valor={cfgRM} cambiar={setCfgRM} /></div>}
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Voz <Ayuda termino="voz_reel" /></span>
            <select className={campo} value={voz} onChange={(e) => setVoz(e.target.value)}>
              <option value="">La IA elige la voz de cada personaje</option>
              {(['Mujer', 'Hombre'] as const).map((g) => <optgroup key={g} label={g}>{VOCES.filter((v) => v.genero === g).map((v) => <option key={v.id} value={v.id}>{v.nombre} · {v.rasgo}</option>)}</optgroup>)}
            </select></label>
          <div className="flex items-end gap-2">
            <button type="button" disabled={!voz || oyendo} onClick={async () => {
              setOyendo(true)
              try { const r = await acaFetch<{ audio: string }>('/api/marketing/voz-muestra', { body: { voz } }); if (audio.current) audio.current.pause(); audio.current = new Audio(r.audio); await audio.current.play() } catch (e) { toast.error((e as Error).message) }
              setOyendo(false)
            }} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs hover:border-accent disabled:opacity-50">{oyendo ? <Loader2 size={13} className="animate-spin" /> : <Volume2 size={13} />} Escuchar</button>
          </div>
          {voz && <label className="flex items-center gap-2 text-[11px] text-text-muted sm:col-span-2"><input type="checkbox" checked={vozUnica} onChange={(e) => setVozUnica(e.target.checked)} /> Usar esta voz también para los personajes (si no, solo para el narrador y la IA elige las demás)</label>}
        </div>
        <div className="rounded-lg border border-border bg-surface-alt/50 p-3 text-xs">
          <p className="font-medium">Costo estimado de este reel: <b>{usd(est.total)}</b> <span className="font-normal text-text-muted">(IA {usd(est.ia)}: texto {usd(est.texto)} + voz {usd(est.voz)} · cómputo de render {usd(est.render)}, {minutos(est.renderMin)} de render)</span></p>
          {topes && <p className="mt-1 text-text-muted">Tope por reel {usd(topes.topeReel)} · Gastado este mes en reels: {usd(topes.gastoMes)} de {usd(topes.topeMes)}{est.total > topes.topeReel ? ' · ⚠️ este reel pasa el tope por reel: baja duración o nivel' : ''}</p>}
          <p className="mt-1 text-[11px] text-text-muted">Estimación con precios de referencia; el costo real de cada reel se mide y aparece en su tarjeta. Los topes se cambian en Panel de Control → Automatizaciones.</p>
        </div>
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
        <p className="rounded-lg bg-surface-alt px-3 py-2 text-[11px] text-text-muted">Se creará con: <b>{{ hyperframes: 'HyperFrames', remotion: 'Remotion', comparar: 'HyperFrames + Remotion (comparar)', skia: 'Motor clásico' }[motorImagen]}</b> · IA <b>{MODELOS_IA[modeloIA as keyof typeof MODELOS_IA].nombre}</b> · voz <b>{voz || 'la que decida la IA'}</b> · {duracion} s · nivel <b>{nivel}</b> · costo de IA ≈ <b>{usd(est.ia)}</b>. Estos ajustes están arriba, en la fila «Motor de imagen» y «Modelo de IA».</p>
        {conflictos.length > 0 && <ul className="grid gap-1 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">{conflictos.map((c) => <li key={c}>⚠️ {c}</li>)}</ul>}
        <p className="text-[11px]"><button type="button" onClick={() => setPestana('guia')} className="font-medium text-accent underline">¿Primera vez o dudas? Lee «Cómo usarlo»</button> — paso a paso, costos y qué hacer si algo se rompe.</p>
        <p className="text-[11px] text-text-muted">El reel tarda unos minutos (se dibuja cuadro por cuadro) y queda «Por aprobar»: tú decides si se programa. La animación sale al instante y cuesta centavos.</p>
      </div>

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-border">
        <Pest id="reels" icono={Clapperboard} texto="Reels" />
        <Pest id="animaciones" icono={Wand2} texto="Animaciones" />
        <Pest id="guia" icono={BookOpen} texto="Cómo usarlo" /><Pest id="laboratorio" icono={FlaskConical} texto="Laboratorio de imágenes" /><span className="self-center pl-1"><Ayuda termino="laboratorio_motores" /></span>
      </div>
      <div hidden={pestana !== 'reels'}><ReelsPanel refresco={refresco} /></div>
      <div hidden={pestana !== 'animaciones'}><AnimacionesCuerpo briefInicial={tema} disparo={disparo} /></div>
      {pestana === 'laboratorio' && <Laboratorio />}
      {pestana === 'guia' && <Guia />}
    </div>
  )
}
