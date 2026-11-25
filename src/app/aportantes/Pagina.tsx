'use client'

// Landing de aportantes de terreno. Pensada para que el dueño llegue a la reunión SOLO A FIRMAR: todo se explica aquí, con animaciones y
// popups (components/aportantes/Explicador). Orden: portada animada → manifiesto → el dolor → el fideicomiso → aportar vs vender vs construir
// solo → recorrido de 5 pasos → «todo lo que necesitas saber» (8 explicaciones animadas) → quién está detrás → el camino a la firma →
// precalificación automática con el catastro → preguntas → cierre. Todo botón principal lleva a la precalificación (#califica), que registra
// al dueño en el CRM y solo habilita la reunión si el terreno califica. Respeta «reducir movimiento». Sin cifras sobre lo que recibe (regla C).
import { useEffect, useState } from 'react'
import { ArrowRight, Check, Plus, ShieldCheck, X } from 'lucide-react'
import { EMPRESA } from '@/lib/empresa'
import requisitos from '@/data/aportantes-requisitos.json'
import { EXPLICACIONES } from '@/data/aportantes-explicaciones'
import Recorrido from '@/components/aportantes/Recorrido'
import Portada from '@/components/aportantes/Portada'
import Manifiesto from '@/components/aportantes/Manifiesto'
import Precalifica from '@/components/aportantes/Precalifica'
import { ProveedorExplicador, Saber, TarjetaSaber, useExplicador } from '@/components/aportantes/Explicador'
import { registrarLenis } from '@/lib/aportantes-scroll'

const C = { pino: '#5f7a00', calendula: '#d4ff3a', cielo: '#a6dfff', brasa: '#ff5a00', carbon: '#15170f', papel: '#e9e7df', noche: '#07090d', lima: '#d4ff3a' }
const ANTON = { fontFamily: 'var(--font-anton), Impact, sans-serif', fontWeight: 400 as const }
const MONO = { fontFamily: 'var(--font-mono-cine), ui-monospace, monospace' }
const serif = { ...ANTON, textTransform: 'uppercase' as const, letterSpacing: '0.005em' }
const GIG = ANTON
const WA = (url: string) => url
const FOTOS = { retrato: '/pagina/byroncujano/retrato-calle.webp', planos: '/pagina/byroncujano/obra-maestro-planos.webp', maestro: '/pagina/byroncujano/obra-con-el-maestro.webp', revision: '/pagina/byroncujano/obra-revision.webp', equipo: '/pagina/byroncujano/obra-equipo-planos.webp' }

/** Botón principal: lleva a la precalificación del terreno. */
function Boton({ texto, className = '' }: { texto: string; className?: string }) {
  return (
    <a href="#califica" className={`pp-lava ap-boton inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-4 text-[19px] sm:text-[22px] uppercase tracking-[0.04em] min-h-[58px] ${className}`} style={{ ...ANTON, color: '#140600' }}>
      {texto} <ArrowRight size={19} />
    </a>
  )
}
const Etiqueta = ({ children, oscuro = false }: { children: React.ReactNode; oscuro?: boolean }) => <p className="text-[12px] uppercase tracking-[0.18em]" style={{ ...MONO, color: oscuro ? C.lima : C.pino }}>{children}</p>
const H2 = ({ children, oscuro = false, className = '' }: { children: React.ReactNode; oscuro?: boolean; className?: string }) => <h2 data-entra className={`mt-3 uppercase text-[clamp(44px,10vw,140px)] leading-[0.95] tracking-[-0.005em] ${className}`} style={{ ...GIG, color: oscuro ? '#e8f3ff' : undefined }}>{children}</h2>

const SITUACIONES: [string, string][] = [
  ['Años pagando predial por un lote vacío', 'Cada año el terreno cuesta y no produce. Se hereda, se guarda y se va quedando.'],
  ['Hermanos, un terreno y nadie se pone de acuerdo', 'Partirlo en tres lo deja chico para todos. Un proyecto en conjunto puede dar a cada uno su parte.'],
  ['Te ofrecieron menos de lo que crees que vale', 'Antes de firmar una venta, mira qué se puede construir ahí y qué otras salidas tienes.'],
]

const COMPARA: { clave: string; titulo: string; destacado?: boolean; filas: [string, string][] }[] = [
  { clave: 'vender', titulo: 'Vender el terreno', filas: [['Qué haces', 'Entregas el terreno a cambio de un pago.'], ['Qué recibes', 'Dinero, una sola vez.'], ['Quién se encarga', 'El comprador decide qué se hace con él.'], ['Qué cuidar', 'Que no te ofrezcan menos de lo que vale por la urgencia. Si el sector se valoriza después, ya no participas.']] },
  { clave: 'solo', titulo: 'Construir tú solo', filas: [['Qué haces', 'Desarrollas el proyecto por tu cuenta.'], ['Qué recibes', 'Todo lo que deje el proyecto… y todo su riesgo.'], ['Quién se encarga', 'Tú: contratas, tramitas permisos y vendes.'], ['Qué cuidar', 'Necesitas dinero, equipo, tiempo y conocimiento para llevarlo hasta el final.']] },
  { clave: 'aportar', titulo: 'Aportar a un proyecto de 321', destacado: true, filas: [['Qué haces', 'Aportas tu terreno a un proyecto, dentro de un fideicomiso.'], ['Qué recibes', 'Unidades terminadas, un porcentaje de las ventas, o las dos.'], ['Quién se encarga', '321: valida el proyecto, levanta los fondos, gestiona el crédito, diseña, construye y vende.'], ['Qué cuidar', 'Lo que recibes depende de tu terreno y se acuerda por escrito antes de firmar; puede ser mayor o menor que vender.']] },
]

const CAMINO: [string, string][] = [
  ['Precalificas tu terreno', 'Aquí mismo, con solo la ubicación de tu terreno (enlace de Google Maps). Si califica, sigues.'],
  ['Videollamada de 20 minutos', 'Vemos qué se puede construir y cómo te pagarían. Sin costo.'],
  ['Propuesta por escrito', 'La lees con calma, con todo lo acordado.'],
  ['Tu abogado la revisa', 'Resuelves dudas y ajustas lo que haga falta.'],
  ['Reunión: solo firmar', 'Llegas sabiendo todo. Solo queda firmar.'],
]

// Las respuestas pueden llevar [[id|texto]]: el texto abre su explicación animada.
const PREGUNTAS: [string, string][] = [
  ['¿Tengo que vender mi terreno?', 'No. Vender es una opción tuya y asociarte es otra. En la revisión te explicamos cada camino con los datos de tu lote para que elijas con información.'],
  ['¿Qué es un fideicomiso y por qué se usa?', 'Es un patrimonio separado, con reglas escritas, que administra una fiduciaria. Tu aporte entra a un [[fideicomiso|fideicomiso]] para el proyecto, y 321 desarrolla el proyecto dentro de él. Los detalles exactos están en el contrato, que revisas con tu abogado antes de firmar.'],
  ['¿Y si aporto mi terreno y no me pagan?', 'Es la duda más importante, y por eso va primero por escrito: qué recibes, cuándo y qué pasa en cada caso se define en el contrato, dentro de un [[fideicomiso|fideicomiso]] con una fiduciaria que vela por lo firmado. Lo firmas solo después de entenderlo y de que tu abogado lo revise.'],
  ['¿Cuánto voy a recibir?', 'No damos una cifra sin ver tu terreno: depende de lo que permite construir la normativa, del avalúo y del precio que esperas. Hay [[reparto|tres formas de recibir tu parte]]: unidades, porcentaje de ventas o las dos. Por eso empezamos con la revisión y no con una promesa.'],
  ['¿Qué terrenos sirven?', `Terrenos en ${requisitos.zonas} de ${requisitos.m2_minimo} m² o más, con escrituras ${requisitos.escrituras} y donde la normativa permita construir un edificio. Lo comprobamos automáticamente en la precalificación.`],
  ['¿Cuánto cuesta la revisión?', `Nada. Es una videollamada de ${requisitos.revision_minutos} minutos donde vemos [[normativa|qué se puede construir]] en tu terreno y cómo te pagarían si te asocias.`],
  ['¿Tengo que poner dinero para construir?', 'Tu aporte es el terreno. Nosotros nos encargamos de conseguir el resto: validamos el proyecto, [[fondos|levantamos los fondos]] con inversionistas y gestionamos el crédito bancario. Las condiciones de cada financiamiento quedan por escrito.'],
  ['¿Quién se encarga de los permisos, la obra y las ventas?', 'Nosotros. 321 valida el proyecto, levanta los fondos, gestiona el crédito bancario, diseña, tramita los permisos, construye y pone la fuerza de ventas y la estrategia comercial. Tú no manejas la obra. Mira [[quien|quién pone qué]].'],
  ['¿Qué necesito para empezar?', 'El número de predio de tu terreno (está en tu carta del impuesto predial; mira [[predio|dónde encontrarlo]]) y tu WhatsApp. Más adelante, los [[papeles|papeles del terreno]].'],
  ['¿Y si mi terreno tiene varios dueños?', 'Todos participan y todos firman. Es común en terrenos heredados entre hermanos: un proyecto en conjunto puede dar a cada uno su parte.'],
  ['¿Y si mi terreno ya tiene una casa?', 'También se analiza: puede entrar a un análisis de demolición. Mira [[construccion|cómo funciona]].'],
  ['¿Puedo revisar el contrato con mi abogado?', 'Sí, y te lo recomendamos. Recibes la propuesta por escrito para leerla con calma y que tu abogado la revise antes de cualquier firma.'],
  ['¿Qué pasa en la reunión?', 'Solo se firma. Todo lo demás (qué recibes, cómo se protege tu aporte, qué papeles hacen falta) ya lo viste y lo conversaste antes. Mira [[camino|el camino hasta la firma]].'],
  ['¿Cuánto tarda el proyecto?', 'Depende del proyecto y de los permisos. En la propuesta por escrito se detallan las etapas y sus fechas estimadas; no damos plazos sin ver tu terreno.'],
  ['¿Qué pasa si decido no seguir?', 'La precalificación y la revisión no te comprometen a nada. Hasta que firmes el contrato, no hay compromiso.'],
  ['¿Mis datos están seguros?', 'Consultamos solo datos públicos del Municipio sobre tu terreno y usamos tus datos únicamente para darte seguimiento, según nuestra política de privacidad.'],
]
const plano = (s: string) => s.replace(/\[\[[^|]+\|([^\]]+)\]\]/g, '$1')
const PREGUNTAS_JSON_LD = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: PREGUNTAS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plano(a) } })) }
function Respuesta({ texto }: { texto: string }) {
  return <>{texto.split(/(\[\[[^\]]+\]\])/g).map((t, i) => { const m = t.match(/^\[\[([^|]+)\|([^\]]+)\]\]$/); return m ? <Saber key={i} id={m[1]}>{m[2]}</Saber> : <span key={i}>{t}</span> })}</>
}

const ESTILOS = `
@keyframes ap321-sube{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes ap321-corre{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.ap321 .ap-boton svg{transition:transform .25s cubic-bezier(.2,.7,.2,1)}
.ap321 .ap-boton:hover svg{transform:translateX(4px)}
.ap321 [data-entra]{opacity:0;transform:translateY(28px);transition:opacity .8s ease,transform .8s cubic-bezier(.2,.7,.2,1)}
.ap321 [data-entra].ver{opacity:1;transform:none}
.ap321 .cinta{animation:ap321-corre 38s linear infinite}
@media (prefers-reduced-motion:reduce){
  .ap321 [data-entra]{opacity:1;transform:none;transition:none}
  .ap321 .cinta{animation:none}
}
`

function Cuerpo() {
  const [fijo, setFijo] = useState(false)
  const [enPie, setEnPie] = useState(false)
  const [quieto, setQuieto] = useState(false)
  const { abrir } = useExplicador()
  useEffect(() => { setQuieto(window.matchMedia('(prefers-reduced-motion: reduce)').matches) }, [])

  // Scroll suave + entradas + botón fijo (se enciende al salir la portada; se apaga en el recorrido, la precalificación y el cierre).
  useEffect(() => {
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const limpiar: (() => void)[] = []
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ver'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' })
    document.querySelectorAll('.ap321 [data-entra]').forEach((el) => io.observe(el))
    limpiar.push(() => io.disconnect())
    const portada = document.getElementById('portada')
    const quita = ['como-funciona', 'califica', 'cierre'].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    const vistos = new Map<Element, boolean>()
    const io2 = new IntersectionObserver((es) => {
      es.forEach((e) => vistos.set(e.target, e.isIntersecting))
      setFijo(!(vistos.get(portada!) ?? true))
      setEnPie(quita.some((q) => vistos.get(q)))
    }, { threshold: 0 })
    if (portada) io2.observe(portada)
    quita.forEach((q) => io2.observe(q))
    limpiar.push(() => io2.disconnect())
    if (!reducir) {
      let vivo = true
      // El CRM pone overflow-x: hidden en html y body; eso rompe las vistas pegadas (sticky). «clip» corta igual.
      const antes = [document.documentElement.style.overflowX, document.body.style.overflowX]
      document.documentElement.style.overflowX = 'clip'; document.body.style.overflowX = 'clip'
      limpiar.push(() => { document.documentElement.style.overflowX = antes[0]; document.body.style.overflowX = antes[1] })
      import('lenis').then((m) => {
        if (!vivo) return
        const lenis = new m.default({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, anchors: true, prevent: (n: HTMLElement) => !!n.closest?.('[role="dialog"]') })
        let raf = 0
        const tic = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(tic) }
        raf = requestAnimationFrame(tic)
        registrarLenis(lenis)
        limpiar.push(() => { cancelAnimationFrame(raf); registrarLenis(null); lenis.destroy() })
      }).catch(() => undefined)
      limpiar.push(() => { vivo = false })
    }
    return () => limpiar.forEach((f) => f())
  }, [quieto])

  const palabras = ['Terreno botado', 'Fideicomiso', 'Un proyecto', 'Diseño', 'Permisos', 'Obra', 'Ventas', requisitos.zonas, 'Tú participas']
  return (
    <div className="ap321 min-h-screen pb-20 font-light tracking-[-0.01em] sm:pb-0" style={{ background: C.papel, color: C.carbon }}>
      <style>{ESTILOS}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PREGUNTAS_JSON_LD) }} />

      {/* 1 · Portada animada; con «reducir movimiento», la versión quieta */}
      {!quieto && <Portada />}
      {quieto && (
        <section id="portada" className="px-4 sm:px-8 pt-10 pb-20" style={{ background: C.noche, color: '#e8f3ff' }}>
          <h1 className="uppercase text-[clamp(56px,13vw,180px)] leading-[0.95]" style={{ ...ANTON, color: '#ff7a00' }}>¿Terreno botado? Tu terreno puede ser un proyecto.</h1>
          <p className="mt-6 max-w-[40ch] text-[22px] leading-[1.3]">Tú pones el terreno. Nosotros, todo lo demás. Todo, dentro de un fideicomiso.</p>
          <div className="mt-8"><Boton texto="Revisar mi terreno" /></div>
        </section>
      )}

      {/* Franja de palabras gigantes */}
      <div className="overflow-hidden py-5" style={{ background: C.noche, color: '#e8f3ff', borderTop: '1px solid rgba(232,243,255,.12)' }} aria-hidden="true">
        <div className="cinta flex w-max gap-10 whitespace-nowrap text-[44px] sm:text-[84px] uppercase leading-none" style={ANTON}>
          {[0, 1].flatMap((k) => palabras.map((t, i) => <span key={`${k}-${i}`} className="flex gap-10">{t}<span style={{ color: '#ff5a00' }}>◆</span></span>))}
        </div>
      </div>

      <Manifiesto />

      {/* 2 · El dolor */}
      <section id="problema" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <Etiqueta>¿Te suena?</Etiqueta>
        <H2>Un terreno botado es dinero perdido.</H2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {SITUACIONES.map(([t, d], i) => (
            <div key={t} data-entra className="rounded-[28px] border p-6 sm:p-8" style={{ borderColor: 'rgba(21,23,15,.2)', background: '#fff', transitionDelay: `${i * 90}ms` }}>
              <X size={22} style={{ color: C.brasa }} aria-hidden="true" />
              <h3 className="mt-4 text-[28px] leading-[1.05]" style={serif}>{t}</h3>
              <p className="mt-3 text-[16px] leading-[1.5] font-normal opacity-80">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3 · El fideicomiso, desde el principio */}
      <section id="fideicomiso" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <div data-entra className="grid gap-8 rounded-[36px] p-6 sm:p-12 lg:grid-cols-12 lg:items-center" style={{ background: C.noche, color: '#e8f3ff', boxShadow: '0 0 80px rgba(255,90,0,.22)' }}>
          <div className="lg:col-span-7">
            <p className="flex items-center gap-2 text-[12px] uppercase tracking-[0.18em]" style={{ ...MONO, color: C.lima }}><ShieldCheck size={16} /> La base de todo</p>
            <h2 className="mt-3 uppercase text-[clamp(44px,9vw,120px)] leading-[0.95]" style={{ ...ANTON, color: '#ff7a00' }}>Tu aporte va dentro de un fideicomiso.</h2>
            <p className="mt-6 max-w-[56ch] text-[18px] sm:text-[20px] leading-[1.5]" style={{ color: 'rgba(232,243,255,.9)' }}>
              No entregas tu terreno «a ciegas». Entra a un <Saber id="fideicomiso" claro>fideicomiso</Saber>: un patrimonio separado, con reglas escritas y administrado por una fiduciaria, donde 321 desarrolla el proyecto y cada parte recibe lo acordado.
            </p>
            <p className="mt-4 text-[14px] leading-[1.5]" style={{ color: 'rgba(232,243,255,.65)' }}>Los detalles exactos quedan en el contrato, que revisas con tu abogado antes de firmar.</p>
          </div>
          <div className="lg:col-span-5">
            <button type="button" onClick={() => abrir('fideicomiso')} className="pp-lava ap-boton inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-full px-7 text-[19px] uppercase tracking-[0.04em]" style={{ ...ANTON, color: '#140600' }}>Ver cómo funciona <ArrowRight size={19} /></button>
            <ul className="mt-6 space-y-3 text-[16px]" style={{ color: 'rgba(232,243,255,.88)' }}>
              {['Tu terreno entra a un patrimonio separado', 'Una fiduciaria administra y vela por lo firmado', '321 levanta los fondos, construye y vende', 'Tú recibes tu parte, por escrito'].map((t) => <li key={t} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0" style={{ color: C.lima }} aria-hidden="true" />{t}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* 3b · Nos encargamos de todo (sobre todo, de levantar los fondos) */}
      <section id="encargamos" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <Etiqueta>Tú pones el terreno</Etiqueta>
        <H2>Del resto nos encargamos nosotros.</H2>
        <div className="mt-10 grid gap-4 lg:grid-cols-12">
          <button type="button" onClick={() => abrir('fondos')} data-entra className="group relative overflow-hidden rounded-[28px] p-7 text-left sm:p-10 lg:col-span-7" style={{ background: C.noche, color: '#e8f3ff', border: '2px solid #ff5a00', boxShadow: '0 0 70px rgba(255,90,0,.25)' }}>
            <span className="text-[12px] uppercase tracking-[0.18em]" style={{ ...MONO, color: C.lima }}>Lo más importante</span>
            <span className="mt-3 block uppercase text-[clamp(48px,7vw,104px)] leading-[0.92]" style={{ ...ANTON, color: '#ff7a00' }}>Levantamos los fondos.</span>
            <span className="mt-5 block max-w-[46ch] text-[17px] sm:text-[19px] leading-[1.5]" style={{ color: 'rgba(232,243,255,.88)' }}>Presentamos el proyecto a inversionistas y reunimos el capital que la obra necesita. Tú no pones el dinero de la construcción: pones el terreno.</span>
            <span className="mt-6 inline-flex items-center gap-2 text-[13px] uppercase tracking-[0.16em]" style={{ ...MONO, color: '#ff7a00' }}>Ver cómo financiamos el proyecto <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
          </button>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5">
          {([['Validamos el proyecto', 'Qué permite la normativa, qué conviene construir y a quién se vende.'], ['Crédito bancario', 'Gestionamos el crédito de construcción cuando conviene.'], ['Fuerza de ventas', 'Un equipo de ventas propio para vender las unidades.'], ['Estrategia comercial', 'Cómo, a quién y a qué ritmo se vende el proyecto.']] as [string, string][]).map(([t, d], i) => (
            <div key={t} data-entra className="rounded-[28px] border p-6 sm:p-7" style={{ borderColor: 'rgba(21,23,15,.18)', background: '#fff', transitionDelay: `${i * 70}ms` }}>
              <span className="text-[12px]" style={{ ...MONO, color: C.brasa }}>0{i + 2}</span>
              <h3 className="mt-1 text-[26px] leading-[1]" style={serif}>{t}</h3>
              <p className="mt-2 text-[15px] leading-[1.45] font-normal opacity-80">{d}</p>
            </div>
          ))}
          </div>
        </div>
      </section>

      {/* 4 · Aportar, vender o construir solo */}
      <section id="aportar" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <Etiqueta>Tus tres caminos</Etiqueta>
        <H2>Vender, construir solo o aportar.</H2>
        <p data-entra className="mt-4 max-w-[60ch] text-[18px] leading-[1.5] font-normal opacity-85">Ninguno es «el mejor» para todos: depende de tu terreno y de lo que necesitas. Así se comparan, sin adornos.</p>
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {COMPARA.map((c, i) => (
            <div key={c.clave} data-entra className="flex flex-col rounded-[28px] p-6 sm:p-8" style={{ background: c.destacado ? C.noche : '#fff', color: c.destacado ? '#e8f3ff' : C.carbon, border: c.destacado ? '2px solid #ff5a00' : '1px solid rgba(21,23,15,.2)', boxShadow: c.destacado ? '0 0 60px rgba(255,90,0,.25)' : undefined, transitionDelay: `${i * 90}ms` }}>
              {c.destacado && <span className="mb-3 w-fit rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.16em] pp-lava" style={{ ...MONO, color: '#140600' }}>Lo que hacemos en 321</span>}
              <h3 className="text-[30px] leading-[1]" style={serif}>{c.titulo}</h3>
              <dl className="mt-5 space-y-4">
                {c.filas.map(([k, v]) => <div key={k}><dt className="text-[11px] uppercase tracking-[0.16em] opacity-60" style={MONO}>{k}</dt><dd className="mt-1 text-[16px] leading-[1.45] font-normal">{v}</dd></div>)}
              </dl>
              {c.destacado && <button type="button" onClick={() => abrir('reparto')} className="mt-auto pt-6 text-left text-[14px] underline underline-offset-4" style={{ color: C.lima }}>Ver las tres formas de recibir tu parte →</button>}
            </div>
          ))}
        </div>
      </section>

      {/* 5 · Recorrido de 5 pasos */}
      <Recorrido />

      {/* 6 · Todo lo que necesitas saber */}
      <section id="saber" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <Etiqueta>Para llegar a firmar sin dudas</Etiqueta>
        <H2>Todo lo que necesitas saber.</H2>
        <p data-entra className="mt-4 max-w-[62ch] text-[18px] leading-[1.5] font-normal opacity-85">Toca cada tema y míralo explicado, paso a paso. La idea: que cuando nos reunamos ya sepas todo y solo quede firmar.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {EXPLICACIONES.map((e, i) => <div key={e.id} data-entra style={{ transitionDelay: `${(i % 3) * 70}ms` }}><TarjetaSaber id={e.id} n={i + 1} /></div>)}
        </div>
        <div data-entra className="mt-10 flex justify-center"><Boton texto="Ya lo entendí: revisar mi terreno" className="w-full sm:w-auto" /></div>
      </section>

      {/* 7 · Quién está detrás */}
      <section id="equipo" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <Etiqueta>Quién está detrás</Etiqueta>
        <H2>{EMPRESA.director}</H2>
        <div className="mt-10 grid gap-5 lg:grid-cols-12 lg:items-stretch">
          <figure data-entra className="relative overflow-hidden rounded-[28px] lg:col-span-5" style={{ minHeight: 420 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={FOTOS.retrato} alt={`${EMPRESA.directorNombre}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          </figure>
          <div className="grid gap-5 lg:col-span-7">
            <div data-entra className="rounded-[28px] p-6 sm:p-8" style={{ background: C.noche, color: '#e8f3ff' }}>
              <p className="text-[clamp(28px,4vw,48px)] uppercase leading-[1]" style={ANTON}>{EMPRESA.directorCargo.replace(EMPRESA.nombre, EMPRESA.razonSocial)}</p>
              <p className="mt-4 text-[18px] leading-[1.5]" style={{ color: 'rgba(232,243,255,.88)' }}>{EMPRESA.directorApoyo}</p>
              <ul className="mt-5 space-y-2.5 text-[16px]" style={{ color: 'rgba(232,243,255,.88)' }}>
                {['Se le ve en obra, revisando planos y avance.', 'Cada paso se explica antes y queda por escrito.', 'Tu abogado revisa el contrato antes de cualquier firma.'].map((t) => <li key={t} className="flex gap-3"><Check size={19} className="mt-0.5 shrink-0" style={{ color: C.lima }} aria-hidden="true" />{t}</li>)}
              </ul>
            </div>
            <div className="grid grid-cols-3 gap-3 sm:gap-5">
              {[[FOTOS.planos, 'En obra, revisando planos'], [FOTOS.maestro, 'En obra, con el maestro'], [FOTOS.revision, 'En obra, revisando el avance']].map(([src, alt]) => (
                <figure key={src} data-entra className="relative aspect-[3/4] overflow-hidden rounded-[28px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                  <figcaption className="absolute inset-x-0 bottom-0 hidden p-3 text-[12px] uppercase tracking-[0.1em] sm:block" style={{ ...MONO, background: 'linear-gradient(to top, rgba(7,9,13,.9), rgba(7,9,13,0))', color: '#e8f3ff' }}>{alt}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8 · El camino hasta la firma */}
      <section id="camino" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <Etiqueta>Sin sorpresas</Etiqueta>
        <H2>La reunión es solo para firmar.</H2>
        <ol className="mt-10 grid gap-4 md:grid-cols-5">
          {CAMINO.map(([t, d], i) => (
            <li key={t} data-entra className="rounded-[28px] border p-5" style={{ borderColor: i === 4 ? '#ff5a00' : 'rgba(21,23,15,.2)', background: i === 4 ? C.noche : '#fff', color: i === 4 ? '#e8f3ff' : C.carbon, transitionDelay: `${i * 80}ms` }}>
              <span className="text-[13px]" style={{ ...MONO, color: C.brasa }}>0{i + 1}</span>
              <h3 className="mt-2 text-[24px] leading-[1.02]" style={serif}>{t}</h3>
              <p className="mt-2 text-[15px] leading-[1.45] font-normal opacity-80">{d}</p>
            </li>
          ))}
        </ol>
        <p data-entra className="mt-5 text-[16px]"><Saber id="camino">Ver el camino paso a paso</Saber> · <Saber id="papeles">qué papeles necesitas</Saber></p>
      </section>

      {/* 9 · Precalificación automática */}
      <Precalifica wa={WA('#califica')} />

      {/* 10 · Preguntas frecuentes */}
      <section id="preguntas" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Etiqueta>Preguntas frecuentes</Etiqueta>
            <h2 className="mt-3 uppercase text-[clamp(40px,6vw,76px)] leading-[0.95]" style={GIG}>Lo que todo dueño pregunta antes de aportar.</h2>
          </div>
          <div className="lg:col-span-8 divide-y" style={{ borderColor: 'rgba(21,23,15,.15)' }}>
            {PREGUNTAS.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[20px] sm:text-[22px] leading-[1.2] [&::-webkit-details-marker]:hidden">
                  {q}<Plus size={22} className="mt-1 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="mt-3 max-w-[70ch] text-[17px] leading-[1.55] font-normal opacity-85"><Respuesta texto={a} /></p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 11 · Cierre */}
      <section id="cierre" className="px-4 sm:px-8 pt-24 sm:pt-32 pb-16">
        <div data-entra className="rounded-[36px] px-6 py-14 sm:px-20 sm:py-24 text-center" style={{ background: C.noche, color: '#e8f3ff', boxShadow: '0 0 80px rgba(255,90,0,.25)' }}>
          <h2 className="mx-auto uppercase text-[clamp(44px,10vw,140px)] leading-[0.95]" style={{ ...GIG, color: '#ff7a00' }}>Antes de venderlo barato, mira lo que cabe.</h2>
          <p className="mx-auto mt-6 max-w-[48ch] text-[17px] sm:text-[19px] leading-[1.5] opacity-90">Revisa tu terreno ahora: en segundos sabes si pasa a reunión.</p>
          <div className="mt-9 flex justify-center"><Boton texto="Revisar mi terreno" className="w-full sm:w-auto" /></div>
        </div>
        <footer className="mt-10 text-[13px] leading-[1.5] font-normal opacity-70 max-w-[80ch]">
          <p>{EMPRESA.razonSocial} · {EMPRESA.ciudad}. Esta página no es una oferta ni promete ganancias: las condiciones de cada alianza se definen por escrito, dentro de un fideicomiso, y con los datos de cada terreno. La información de esta página es general y no sustituye la asesoría de tu abogado.</p>
          <p className="mt-2"><a href="/privacidad" className="underline underline-offset-2">Política de privacidad</a></p>
        </footer>
      </section>

      {/* Botón fijo en celular */}
      <div className={`fixed inset-x-0 bottom-0 z-40 px-4 pb-4 pt-3 sm:hidden transition-transform duration-300 ${fijo && !enPie ? 'translate-y-0' : 'translate-y-full'}`} style={{ background: 'linear-gradient(to top, rgba(233,231,223,.96) 60%, rgba(233,231,223,0))' }} aria-hidden={!(fijo && !enPie)}>
        <a href="#califica" tabIndex={fijo && !enPie ? 0 : -1} className="pp-lava ap-boton flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full px-6 text-[19px] uppercase tracking-[0.04em]" style={{ ...ANTON, color: '#140600' }}>
          Revisar mi terreno <ArrowRight size={19} />
        </a>
      </div>
    </div>
  )
}

export default function Pagina() {
  return <ProveedorExplicador wa="#califica"><Cuerpo /></ProveedorExplicador>
}
