'use client'

// MARKETING → ANIMACIONES Y REELS. Un solo lugar: escribes el tema (cualquiera) y sale un REEL (video con voz, música y efectos, hecho con código)
// y/o una ANIMACIÓN (código que se ve, se afina y se descarga). Los reels pasan por la cola del motor y quedan listos para aprobar y programar.
// El laboratorio compara motores de imagen (OpenAI, Google, gratuitos) para quedarse con los que dan buen resultado.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Clapperboard, FlaskConical, Loader2, Sparkles, Volume2, Wand2, BookOpen, Library, Paperclip, X } from 'lucide-react'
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
import { EstilosReel } from './EstilosReel'
import { ReelsPanel } from './ReelsPanel'
import { ColaGlobal } from '@/components/marketing/ColaGlobal'
import { PrediccionTemprana } from '../viralidad/PrediccionTemprana'
import { Biblioteca, tomarReferenciaPendiente, type Adjunto } from './Biblioteca'
import { RecrearReferencia } from './RecrearReferencia'
import { MarcaDeAgua, type ConfigMarcaAgua } from './MarcaDeAgua'
import SelectorRecurso from '../recursos/SelectorRecurso'
import { EstrategiaReel, ESTRATEGIA_INICIAL, OBJETIVOS, type Estrategia } from './EstrategiaReel'
import { EtiquetasContenido, type CuentaContenido } from './EtiquetasContenido'

type Pestana = 'reels' | 'biblioteca' | 'animaciones' | 'laboratorio' | 'guia'
const campo = 'w-full rounded-lg border border-border px-3 py-2 text-sm bg-white'
/** Un paso del panel: número, título y, cerrado, el resumen de lo elegido (o qué se decide en él). */
function Paso({ n, titulo, detalle, resumen, abierto = false, children }: { n: number; titulo: string; detalle: string; resumen?: string; abierto?: boolean; children: React.ReactNode }) {
  return (
    <details open={abierto} className="group rounded-xl border border-border bg-surface">
      <summary className="flex min-h-12 cursor-pointer list-none items-start gap-3 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">{n}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{titulo}</span>
          <span className="block text-xs text-text-muted group-open:hidden">{resumen || detalle}</span>
          <span className="hidden text-xs text-text-muted group-open:block">{detalle}</span>
        </span>
        <ChevronDown size={16} className="mt-1 shrink-0 text-text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-3 border-t border-border p-3">{children}</div>
    </details>
  )
}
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
  const [imagenes, setImagenes] = useState('codigo')   // por defecto SOLO CÓDIGO
  const [direccion, setDireccion] = useState('completo')   // «libre» = carpeta vacía + gusto de 321 (2026-10-25); el modo de siempre queda por defecto
  const [recursoId, setRecursoId] = useState('')   // catálogo de recursos: la palabra de la pieza sale de aquí
  const [estilo, setEstilo] = useState<string>('')   // EstilosReel pone el primer estilo aprobado por defecto (2026-10-26); '' = sin estilo
  const [personajes, setPersonajes] = useState<string[]>([])   // del elenco del estilo; el primero presenta (2026-10-27)
  const [cfgHF, setCfgHF] = useState<ConfigHyperFrames>(CONFIG_HF_INICIAL)
  const [cfgRM, setCfgRM] = useState<ConfigRemotion>(CONFIG_REMOTION_INICIAL)
  const [adjuntos, setAdjuntos] = useState<Adjunto[]>([])
  const [referencia, setReferencia] = useState<Adjunto | null>(null)   // el reel a recrear (enlace de Instagram o MP4), 2026-10-27
  const [estrategia, setEstrategia] = useState<Estrategia>(ESTRATEGIA_INICIAL)
  const [partes, setPartes] = useState(1)   // serie o historia en varias partes (2026-10-26)
  const [votacion, setVotacion] = useState(false)   // la parte siguiente sale de lo que vota el público (2026-11-01)
  const [serieNombre, setSerieNombre] = useState('')
  const [marcaAgua, setMarcaAgua] = useState<ConfigMarcaAgua>({ marca_id: '', modo: 'texto', cada: 5 })   // MarcaDeAgua pone la última usada o la favorita
  const agente = ['hyperframes', 'remotion'].includes(motorImagen)   // HyperFrames y Remotion los arma un agente con la skill completa
  const alternarAdjunto = (a: Adjunto) => setAdjuntos((xs) => xs.some((x) => x.clave === a.clave) ? xs.filter((x) => x.clave !== a.clave) : [...xs, a].slice(0, 30))
  const [voz, setVoz] = useState('')
  const [vozUnica, setVozUnica] = useState(false)
  const [oyendo, setOyendo] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  const [topes, setTopes] = useState<{ topeReel: number; topeMes: number; gastoMes: number } | null>(null)
  const est = useMemo(() => estimarCostoReel(duracion, nivel, modeloIA, motorImagen), [duracion, nivel, modeloIA, motorImagen])
  const [pestana, setPestana] = useState<Pestana>('reels')
  const [ocupado, setOcupado] = useState(false)
  const [refresco, setRefresco] = useState(0)
  const [enviando, setEnviando] = useState<string[]>([])   // reels recién mandados: se ven en la cola mientras el servidor los crea
  const [disparo, setDisparo] = useState(0)
  // Carrusel hermano (Byron, 2026-10-28): con cada reel, su carrusel del mismo tema. Encendido o apagado lo recuerda este navegador.
  const [conCarrusel, setConCarrusel] = useState(false)
  useEffect(() => { try { setConCarrusel(localStorage.getItem('reels.con_carrusel') === '1') } catch { /* sin almacenamiento */ } }, [])
  const cambiarConCarrusel = (v: boolean) => { setConCarrusel(v); try { localStorage.setItem('reels.con_carrusel', v ? '1' : '0') } catch { /* sin almacenamiento */ } }
  useEffect(() => { accionContenidoIA<{ topeReel: number; topeMes: number; gastoMes: number }>('estudio_topes').then(setTopes).catch(() => undefined) }, [refresco])
  // Etiqueta (ads / orgánico) y cuenta del contenido que se encarga (2026-10-30)
  const [etiquetas, setEtiquetas] = useState<string[]>([])
  const [cuenta, setCuenta] = useState<{ ig: string; pagina: string }>({ ig: '', pagina: '' })
  const [extras, setExtras] = useState<string[]>([])   // cuentas a las que se sube además una copia (Byron, 2026-11-17)
  const [cuentas, setCuentas] = useState<CuentaContenido[]>([])
  useEffect(() => { acaFetch<{ cuentas: CuentaContenido[] }>('/api/marketing/cuentas-ig').then((d) => setCuentas(d.cuentas)).catch(() => undefined) }, [])
  useEffect(() => {   // referencia que viene de la ficha abierta en Carruseles: el pedido de reel queda armado (2026-11-17)
    const r = tomarReferenciaPendiente()
    if (r) { setMotorImagen('hyperframes'); setEstilo(''); setReferencia({ ...r.a, tipo: 'referencia' }); setTema(`Recrea la referencia: ${r.tema}`); toast.success('Pedido armado con la referencia: revisa y toca «Crear reel»') }
  }, [])
  const marcas = { etiquetas: etiquetas.length ? etiquetas : undefined, cuenta_ig: cuenta.ig || undefined, pagina_id: cuenta.pagina || undefined, cuentas_extra: extras.length ? extras : undefined }

  // Avisos de combinaciones que dan mal resultado. La configuración del panel SIEMPRE manda; esto solo te dice qué puede pasar y cómo evitarlo.
  const conflictos: string[] = []
  if (['remotion', 'comparar'].includes(motorImagen) && (cfgRM.cine.length > 0 || cfgRM.efectos.includes('luz'))) conflictos.push('Las transiciones de cine y el destello de luz de Remotion pueden colgar el render en GitHub: si pasa, se repite sin ellos (tarda hasta 8 minutos más).')
  if (['hyperframes', 'comparar'].includes(motorImagen) && cfgHF.piezas.length > 6) conflictos.push('Con más de 6 piezas extra el video se carga de efectos y la IA tiene menos espacio para el guion: elige pocas y con intención.')
  if (['hyperframes', 'comparar'].includes(motorImagen) && cfgHF.ejemplo && cfgHF.piezas.length > 0) conflictos.push('El ejemplo base y las piezas extra pueden chocar de estilo: si el resultado sale recargado, quita las piezas.')
  if (!agente && est.total > (topes?.topeReel ?? 99)) conflictos.push('El costo estimado pasa el tope por reel: baja la duración, el nivel o elige un modelo más económico.')
  if (agente && tema.trim().length > 0 && tema.trim().length < 40) conflictos.push('El agente trabaja mejor con un prompt detallado: qué historia, para quién, qué estilo, qué debe sentir el espectador.')

  async function crearReel() {
    const r = await accionContenidoIA<{ aviso_render?: string; partes?: number; votacion?: boolean; total?: number; pieza?: { id: string } }>('crear_pieza', {
      origen: 'tema', linea: 'marca_personal', tipo: 'reel', tema: tema.trim(), adjuntos: [...adjuntos, ...(referencia ? [referencia] : [])].map(({ clave, ...a }) => ({ ...a, clave })), recrear_referencia: referencia ? true : undefined, formato_estudio: formato || undefined, tono: tono.trim() || undefined, duracion_s: duracion, nivel, motor_imagen: motorImagen, modelo_ia: modeloIA, imagenes, direccion, estilo: estilo || undefined, personajes: estilo && personajes.length ? personajes : undefined, hf_config: ['hyperframes', 'comparar'].includes(motorImagen) && !estilo ? cfgHF : undefined, rm_config: ['remotion', 'comparar'].includes(motorImagen) ? cfgRM : undefined, voz: voz || undefined, voz_unica: voz ? vozUnica : undefined, recurso_id: recursoId || undefined,
      marca_agua: marcaAgua.modo !== 'ninguna' && marcaAgua.marca_id ? marcaAgua : undefined,
      estrategia: agente ? estrategia : undefined,
      partes: agente && partes > 1 ? partes : undefined, serie_nombre: agente && partes > 1 ? serieNombre.trim() || undefined : undefined, votacion: agente && partes > 1 && votacion ? true : undefined,
      ahora: true, requiere_aprobacion: true, plataformas: ['instagram', 'facebook'], fecha_programada: new Date().toISOString(), ...marcas,
    })
    // Su carrusel: mismo tema, estrategia, adjuntos y marca; espera a que el reel esté hecho y toma su guion (motor/carrusel.py)
    if (conCarrusel && agente && r?.pieza?.id) {
      try {
        await accionContenidoIA('crear_pieza', {
          origen: 'tema', linea: 'marca_personal', tipo: 'carrusel', motor_imagen: 'carrusel', reel_de: r.pieza.id, recurso_id: recursoId || undefined, tema: tema.trim(), formato: '4:5', laminas: '5 a 8', imagenes,
          estrategia, adjuntos: [...adjuntos, ...(referencia ? [referencia] : [])].map(({ clave, ...a }) => ({ ...a, clave })), recrear_referencia: referencia ? true : undefined,
          marca_agua: marcaAgua.marca_id ? { ...marcaAgua, modo: marcaAgua.modo === 'ninguna' ? 'texto' : marcaAgua.modo } : undefined, sin_marca_agua: marcaAgua.modo === 'ninguna' || undefined,
          requiere_aprobacion: true, plataformas: ['instagram'], fecha_programada: new Date().toISOString(), ...marcas,
        })
      } catch (e) { toast.error(`El reel quedó en cola, pero su carrusel no: ${(e as Error).message}`) }
    }
    // Si quien lo pide es administrador, el motor arranca ya; si no, lo toma en el próximo pulso (≈ 10 min).
    accionContenidoIA('generar_ahora').catch(() => undefined)
    setRefresco((x) => x + 1)
    return r
  }
  async function crear(que: 'reel' | 'animacion' | 'ambos') {
    if (tema.trim().length < 8) return toast.error('Escribe el prompt con un poco más de detalle')
    setOcupado(true)
    if (que !== 'animacion') {   // se ve en la cola desde el clic, sin esperar al servidor
      setPestana('reels'); setEnviando([tema.trim().slice(0, 200)])
      requestAnimationFrame(() => document.getElementById('lista-reels')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    }
    try {
      if (que !== 'animacion') { const r = await crearReel(); const n = r?.votacion ? `Parte 1 de ${r.total} en cola; cada parte siguiente sale de lo que vote el público` : (r?.partes ?? 1) > 1 ? `Serie de ${r?.partes} partes en cola (se hacen en orden)` : 'Reel en cola'; toast.success(r?.aviso_render ? `${n}. ${r.aviso_render}` : `${n}: aparece abajo y se refresca solo`) }
      if (que !== 'reel') { setDisparo((x) => x + 1) }
      setPestana(que === 'animacion' ? 'animaciones' : 'reels')
    } catch (e) { toast.error((e as Error).message) }
    setEnviando([])
    setOcupado(false)
  }

  // Resúmenes de cada paso (se ven con el paso cerrado)
  const etiquetaDe = (lista: [string, string][], id: string) => (lista.find(([k]) => k === id)?.[1] || '').split(' — ')[0]
  const resumenIdea = tema.trim() ? `«${tema.trim().slice(0, 90)}${tema.trim().length > 90 ? '…' : ''}»${adjuntos.length ? ` · ${adjuntos.length} adjunto(s)` : ''}` : ''
  const resumenEstrategia = agente
    ? [estrategia.objetivo ? etiquetaDe(OBJETIVOS, estrategia.objetivo) : 'Objetivo: lo decide el agente', estrategia.publico ? `para ${estrategia.publico}` : ''].filter(Boolean).join(' · ')
    : [formato ? `guion: ${formato.replace('_', ' ')}` : 'Guion: lo elige la IA', tono ? `tono ${tono}` : ''].filter(Boolean).join(' · ')
  const resumenVisual = [({ hyperframes: 'HyperFrames', remotion: 'Remotion', skia: 'Clásico (Skia)' } as Record<string, string>)[motorImagen] || motorImagen,
    agente ? ({ codigo: 'solo código', codigo_arte: 'código + arte', libre: 'imágenes libres' } as Record<string, string>)[imagenes] : `nivel ${nivel}`,
    motorImagen === 'hyperframes' ? (estilo ? `estilo ${estilo}` : 'sin estilo') : '', agente && !(motorImagen === 'hyperframes' && estilo) ? (direccion === 'libre' ? 'dirección libre' : 'encargo completo') : ''].filter(Boolean).join(' · ')
  const resumenDuracion = [`${duracion} s`, partes > 1 ? `serie de ${partes} partes${votacion ? ' (vota el público)' : ''}` : 'un solo reel', voz ? `voz ${voz}` : 'voz: la elige la IA'].join(' · ')
  const resumenMarca = [marcaAgua.modo === 'ninguna' ? 'sin marca de agua' : `marca de agua: ${marcaAgua.modo}`,
    agente ? (cuentas.find((c) => c.ig_id === cuenta.ig)?.usuario ? `@${cuentas.find((c) => c.ig_id === cuenta.ig)?.usuario}` : 'cuenta sin elegir') : '',
    agente && etiquetas.length ? etiquetas.join(', ').toUpperCase() : '', agente && conCarrusel ? 'con su carrusel' : ''].filter(Boolean).join(' · ')
  const resumenModelo = `${MODELOS_IA[modeloIA as keyof typeof MODELOS_IA]?.nombre || modeloIA}${agente ? '' : ` · ≈ ${usd(est.total)}`}`

  const Pest = ({ id, icono: I, texto }: { id: Pestana; icono: typeof Clapperboard; texto: string }) => (
    <button onClick={() => setPestana(id)} className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm ${pestana === id ? 'border-accent font-medium text-accent' : 'border-transparent text-text-muted hover:text-text'}`}><I size={16} /> {texto}</button>
  )

  return (
    <div>
      <PageHeader eyebrow="Marketing IA" title="Animaciones y Reels" subtitle="Pide el reel con tus palabras. HyperFrames y Remotion los arma un agente con la skill completa (en tu PC con Claude Code, o en la nube de respaldo), con voz, música y arte." />
      <p className="mb-3 text-xs text-text-muted">Clips de tus videos largos: <a href="/marketing/clipping" className="text-accent hover:underline">Clipping</a> · hablar a cámara: <a href="/marketing/yapping" className="text-accent hover:underline">Yapping</a>. La planificación de cada cuenta (turnos, estilos y qué publica) está en <a href="/marketing/contenido?pestana=programaciones" className="text-accent hover:underline">Contenido → Programaciones</a>.</p>
      <div className="mb-6 grid gap-3 rounded-xl border border-border bg-white p-4">
        {/* Panel ordenado en pasos (mismo orden que en Montes Tech, 2026-12-05, dueño: «quiero esto»). Cada paso se pliega y, cerrado, muestra un resumen de lo elegido. Todos los controles de antes siguen aquí. */}
        <Paso n={1} titulo="¿Qué reel quieres?" detalle="Escribe la idea; si quieres, adjunta material." resumen={resumenIdea} abierto>
        <div className="flex flex-wrap gap-1.5">{IDEAS.map((i) => <button key={i} onClick={() => setTema(i)} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-text-muted hover:border-accent hover:text-text">{i}</button>)}</div>
        <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">{agente ? 'Tu prompt: pide el reel con tus palabras, como en Claude Code' : '¿Sobre qué quieres el contenido?'} <Ayuda termino="reel_estudio" /></span>
          <textarea className={campo} rows={agente ? 6 : 3} value={tema} onChange={(e) => setTema(e.target.value)} maxLength={agente ? 4000 : 400} placeholder={agente ? 'Ej.: Un reel cinematográfico de 30 s sobre el primer día de una agente inmobiliaria en Quito: amanecer, nervios, su primera visita y el momento en que el cliente dice «sí». Estilo animación 3D cálida, música emotiva, subtítulos grandes. Cierra invitando a la Academy.' : 'Ej.: cómo hacer un huevo frito perfecto'} />
          <span className="mt-0.5 block text-right text-[10px] text-text-muted">{tema.length}/{agente ? 4000 : 400}</span></label>
        {agente && <PrediccionTemprana cuenta={cuenta.ig} tipo="reel" estilo={estilo} segundos={duracion} texto={tema} motor={motorImagen} />}
        {agente && <RecrearReferencia referencia={referencia} cambiar={setReferencia} />}
        {agente && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setPestana('biblioteca')} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-accent"><Paperclip size={12} /> Adjuntar de la Biblioteca</button>
            {adjuntos.map((a) => <span key={a.clave} className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] text-accent">{a.tipo}: {a.nombre}<button type="button" onClick={() => alternarAdjunto(a)}><X size={11} /></button></span>)}
            {!adjuntos.length && <span className="text-[11px] text-text-muted">Opcional: estilos, plantillas, elementos, personajes, tu marca o tus archivos.</span>}
          </div>
        )}
        </Paso>
        <Paso n={2} titulo="Estrategia" detalle="Para qué es el reel, a quién le habla y qué debe hacer quien lo vea." resumen={resumenEstrategia}>
        {agente && <EstrategiaReel valor={estrategia} cambiar={setEstrategia} />}
        {!agente && <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Estilo de guion del reel</span>
            <select className={campo} value={formato} onChange={(e) => setFormato(e.target.value)}>
              <option value="">La IA elige el mejor para este tema</option><option value="como_hacer">Paso a paso</option><option value="mito_realidad">Mito vs realidad</option>
              <option value="historia">Historia con personajes</option><option value="pov">POV</option><option value="lista">Lista</option>
              <option value="pregunta_respuesta">Pregunta y respuesta</option><option value="comparacion">Comparación</option><option value="dato_curioso">Dato curioso</option>
            </select></label>
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Tono (opcional)</span>
            <input className={campo} value={tono} onChange={(e) => setTono(e.target.value)} maxLength={120} placeholder="divertido, juvenil, serio, inspirador…" /></label>
        </div>}
        </Paso>
        <Paso n={3} titulo="Cómo se ve" detalle="Motor, imágenes, estilo y cómo lo dirige el agente." resumen={resumenVisual}>
          <div className="grid gap-3 sm:grid-cols-2">
          {!agente && <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Nivel de producción <Ayuda termino="nivel_produccion" /></span>
            <select className={campo} value={nivel} onChange={(e) => setNivel(e.target.value)}>
              <option value="basico">1 · Básico — texto, iconos y un narrador</option>
              <option value="estandar">2 · Estándar — personaje, plantillas variadas, música</option>
              <option value="avanzado">3 · Avanzado — ambientes, diálogo entre personajes, cámara elaborada</option>
              <option value="cortometraje">4 · Cortometraje — historia en actos, acabado de cine</option>
            </select></label>}
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Motor de imagen <Ayuda termino="motor_imagen" /></span>
            <select className={campo} value={motorImagen} onChange={(e) => setMotorImagen(e.target.value)}>
              <option value="hyperframes">HyperFrames — un agente lo arma con la skill completa</option>
              <option value="remotion">Remotion — un agente lo arma con la skill completa (uso personal)</option>
              <option value="skia">Clásico — plantillas del sistema (respaldo)</option>
            </select></label>
          {agente && <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Imágenes <Ayuda termino="imagenes_reel" /></span>
            <select className={campo} value={imagenes} onChange={(e) => setImagenes(e.target.value)}>
              <option value="codigo">Solo código — todo dibujado y animado con código (por defecto)</option>
              <option value="codigo_arte">Código + arte — imágenes generadas, animadas por capas (nunca foto con zoom)</option>
              <option value="libre">Libre — el agente decide</option>
            </select></label>}
          {motorImagen === 'hyperframes' && <EstilosReel estilo={estilo} alCambiar={setEstilo} personajes={personajes} alCambiarPersonajes={setPersonajes} />}
          {agente && !(motorImagen === 'hyperframes' && estilo) && <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Cómo lo dirige el agente <Ayuda termino="direccion_agente" /></span>
            <select className={campo} value={direccion} onChange={(e) => setDireccion(e.target.value)}>
              <option value="completo">Encargo completo — con todas las reglas del estudio (el de siempre)</option>
              <option value="libre">Dirección libre — tu prompt + el gusto de 321; el agente elige su herramienta (nuevo)</option>
            </select></label>}
          {/* Con estilo elegido el kit ya fija letra, subtítulos, movimiento y sonido: los ajustes del motor lo romperían, así que no se muestran */}
          {agente && !(motorImagen === 'hyperframes' && estilo) && (
            <details className="min-w-0 sm:col-span-2">
              <summary className="cursor-pointer text-xs font-medium text-text-muted">Ajustes opcionales de {motorImagen === 'remotion' ? 'Remotion' : 'HyperFrames'} (pistas para el agente, no órdenes rígidas)</summary>
              <div className="mt-2 min-w-0">{motorImagen === 'hyperframes' ? <PanelHyperFrames valor={cfgHF} cambiar={setCfgHF} /> : <PanelRemotion valor={cfgRM} cambiar={setCfgRM} />}</div>
            </details>
          )}
          </div>
        </Paso>
        <Paso n={4} titulo="Duración, partes y voz" detalle="Cuánto dura, si es una serie y qué voz narra." resumen={resumenDuracion}>
          <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Duración del reel <Ayuda termino="duracion_reel" /></span>
            <select className={campo} value={duracion} onChange={(e) => setDuracion(Number(e.target.value))}>
              {[15, 30, 45, 60, 90, 120, 180].map((d) => <option key={d} value={d}>{d < 60 ? `${d} segundos` : d % 60 === 0 ? `${d / 60} minuto${d > 60 ? 's' : ''}` : `${d} segundos`}{d >= 90 ? ' · cortometraje' : ''}</option>)}
            </select></label>
          {agente && <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">Partes <Ayuda termino="serie_reel" /></span>
            <select className={campo} value={partes} onChange={(e) => setPartes(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n === 1 ? 'Un solo reel' : `Serie de ${n} partes`}</option>)}
            </select></label>}
          {agente && partes > 1 && <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium text-text-muted">Nombre de la serie <Ayuda termino="serie_reel" /></span>
            <input className={campo} value={serieNombre} onChange={(e) => setSerieNombre(e.target.value)} maxLength={80} placeholder="Ej.: La casa de Ana" /></label>}
          {agente && partes > 1 && <label className="flex items-start gap-2 text-xs sm:col-span-2"><input type="checkbox" className="mt-0.5" checked={votacion} onChange={(e) => setVotacion(e.target.checked)} />
            <span><b>El público decide</b> <Ayuda termino="serie_votacion" /> — cada parte cierra con «comenta A o B» y la siguiente se hace con la opción que más votos tuvo. Se encarga solo la parte 1; las demás, una por día.</span></label>}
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
        </Paso>
        <Paso n={5} titulo="Marca y dónde sale" detalle="Marca de agua, cuenta, etiqueta y su carrusel." resumen={resumenMarca}>
          <div className="grid gap-3 sm:grid-cols-2">
          <MarcaDeAgua valor={marcaAgua} cambiar={setMarcaAgua} />
          <SelectorRecurso marcaId={marcaAgua.marca_id} valor={recursoId} cambiar={setRecursoId} />
          {agente && (
            <label className="flex items-start gap-2 rounded-lg border border-border bg-surface-alt/40 p-2.5 text-xs sm:col-span-2">
              <input type="checkbox" className="mt-0.5" checked={conCarrusel} onChange={(e) => cambiarConCarrusel(e.target.checked)} />
              <span><b>Crear también su carrusel</b> <Ayuda termino="carrusel_del_reel" /><br />
                <span className="text-text-muted">El mismo tema y la misma historia, contados en láminas. Se hace cuando el reel esté listo y lo ves en <a href="/marketing/carruseles" className="text-accent underline">Carruseles</a> con su vista previa.{partes > 1 ? ' En una serie, el carrusel sale de la parte 1.' : ''}{conCarrusel && !marcaAgua.marca_id ? ' Elige la marca: el carrusel la necesita.' : ''}</span></span>
            </label>
          )}
          </div>
        {agente && (
          <div className="grid gap-1">
            <span className="text-xs font-medium text-text-muted">Etiqueta y cuenta del contenido</span>
            <EtiquetasContenido etiquetas={etiquetas} cuenta={cuenta.ig} cuentas={cuentas} extras={extras}
              alCambiar={(c) => {
                if (c.etiquetas) setEtiquetas(c.etiquetas)
                if (c.cuenta_ig !== undefined) { setCuenta({ ig: c.cuenta_ig, pagina: c.pagina_id || '' }); setExtras((xs) => xs.filter((x) => x !== c.cuenta_ig)) }   // la principal no puede ser también adicional
                if (c.cuentas_extra) setExtras(c.cuentas_extra)
              }} />
            {extras.length > 0 && <p className="text-[11px] text-text-muted">El reel se hace con la marca de la cuenta principal y, cuando sale, se sube una copia a: {extras.map((id) => `@${cuentas.find((c) => c.ig_id === id)?.usuario || id}`).join(', ')}. Si el reel no puede salir por la marca de alguna, se omite y queda dicho por qué.</p>}
            {etiquetas.includes('ads') && <p className="text-[11px] text-violet-700">«Ads»: se publica apenas tu PC lo termine y pase la revisión, sin pasar por «por aprobar».</p>}
          </div>
        )}
        </Paso>
        <Paso n={6} titulo="Modelo y costo" detalle="Qué modelo usa la nube y cuánto cuesta." resumen={resumenModelo}>
          <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="mb-1 block text-xs font-medium text-text-muted">{agente ? 'Modelo del agente (tu PC y respaldo por API)' : 'Modelo de IA'} <Ayuda termino="modelo_ia" /></span>
            <select className={campo} value={modeloIA} onChange={(e) => setModeloIA(e.target.value)}>
              {(Object.keys(MODELOS_IA) as (keyof typeof MODELOS_IA)[]).map((k) => (
                <option key={k} value={k}>{MODELOS_IA[k].nombre} — ≈ {usd(estimarCostoReel(duracion, nivel, k, motorImagen).ia)} de IA</option>
              ))}
            </select></label>
          </div>
        {agente ? (
          <div className="rounded-lg border border-border bg-surface-alt/50 p-3 text-xs">
            <p className="font-medium">Costo: con tu PC encendida, Claude no cobra (plan Max) y usa el modelo que elegiste arriba (Sonnet por defecto); la voz de Google y el arte cuestan centavos.</p>
            <p className="mt-1 text-text-muted">Si tu PC está apagada o se acaba el cupo de Max, lo arma la nube: Claude por API (tope US$ 3 por reel) y, si falla, OpenAI. Cada reel muestra por dónde salió y cuánto costó de verdad.</p>
          </div>
        ) : (<div className="rounded-lg border border-border bg-surface-alt/50 p-3 text-xs">
          <p className="font-medium">Costo estimado de este reel: <b>{usd(est.total)}</b> <span className="font-normal text-text-muted">(IA {usd(est.ia)}: texto {usd(est.texto)} + voz {usd(est.voz)} · cómputo de render {usd(est.render)}, {minutos(est.renderMin)} de render)</span></p>
          {topes && <p className="mt-1 text-text-muted">Tope por reel {usd(topes.topeReel)} · Gastado este mes en reels: {usd(topes.gastoMes)} de {usd(topes.topeMes)}{est.total > topes.topeReel ? ' · ⚠️ este reel pasa el tope por reel: baja duración o nivel' : ''}</p>}
          <p className="mt-1 text-[11px] text-text-muted">Estimación con precios de referencia; el costo real de cada reel se mide y aparece en su tarjeta. Los topes se cambian en Panel de Control → Automatizaciones.</p>
        </div>)}
        </Paso>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => crear('reel')} disabled={ocupado} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">{ocupado ? <Loader2 size={15} className="animate-spin" /> : <Clapperboard size={15} />} Crear reel</button>
          <button onClick={() => crear('animacion')} disabled={ocupado} className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:border-accent disabled:opacity-50"><Wand2 size={15} /> Crear animación</button>
          <button onClick={() => crear('ambos')} disabled={ocupado} className="inline-flex items-center gap-2 rounded-lg border border-accent px-4 py-2.5 text-sm font-medium text-accent disabled:opacity-50"><Sparkles size={15} /> Crear los dos</button>
        </div>
        <p className="rounded-lg bg-surface-alt px-3 py-2 text-[11px] text-text-muted">Se creará con: <b>{({ hyperframes: 'HyperFrames (agente con la skill)', remotion: 'Remotion (agente con la skill)', skia: 'Motor clásico' } as Record<string, string>)[motorImagen] || motorImagen}</b> · voz <b>{voz || 'la que decida el agente'}</b> · {duracion} s{agente ? ` · ${({ codigo: 'solo código', codigo_arte: 'código + arte', libre: 'imágenes libres' } as Record<string, string>)[imagenes]} · ${adjuntos.length} adjunto(s)` : ` · nivel ${nivel} · costo de IA ≈ ${usd(est.ia)}`}.</p>
        {conflictos.length > 0 && <ul className="grid gap-1 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">{conflictos.map((c) => <li key={c}>⚠️ {c}</li>)}</ul>}
        <p className="text-[11px]"><button type="button" onClick={() => setPestana('guia')} className="font-medium text-accent underline">¿Primera vez o dudas? Lee «Cómo usarlo»</button> — paso a paso, costos y qué hacer si algo se rompe.</p>
        <p className="text-[11px] text-text-muted">El reel queda «Por aprobar»: tú decides si se programa. En la lista de Reels ves en qué paso va mientras se genera.</p>
      </div>

      <div id="cola" className="mb-4 scroll-mt-4"><ColaGlobal /></div>

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-border">
        <Pest id="reels" icono={Clapperboard} texto="Reels" />
        <Pest id="biblioteca" icono={Library} texto={`Biblioteca${adjuntos.length ? ` (${adjuntos.length})` : ''}`} />
        <Pest id="animaciones" icono={Wand2} texto="Animaciones" />
        <Pest id="guia" icono={BookOpen} texto="Cómo usarlo" /><Pest id="laboratorio" icono={FlaskConical} texto="Laboratorio de imágenes" /><span className="self-center pl-1"><Ayuda termino="laboratorio_motores" /></span>
      </div>
      <div id="lista-reels" hidden={pestana !== 'reels'}><ReelsPanel refresco={refresco} enviando={enviando} /></div>
      {pestana === 'biblioteca' && <Biblioteca adjuntos={adjuntos} alternar={alternarAdjunto} usarPrompt={(t) => { setTema(t); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
        recrear={(a, t, e) => {   // el pedido queda armado: estilo del original, el original adjunto y el tema; Byron solo revisa y crea
          setMotorImagen('hyperframes'); setEstilo(e); setReferencia({ ...a, tipo: 'referencia' }); setTema(`Recrea la referencia: ${t}`)
          window.scrollTo({ top: 0, behavior: 'smooth' }); toast.success('Pedido armado: revisa y toca «Crear reel»')
        }} />}
      <div hidden={pestana !== 'animaciones'}><AnimacionesCuerpo briefInicial={tema} disparo={disparo} /></div>
      {pestana === 'laboratorio' && <Laboratorio />}
      {pestana === 'guia' && <Guia />}
    </div>
  )
}
