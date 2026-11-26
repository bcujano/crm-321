'use client'

// Landing del programa de aliados (inmobiliarias, corredores, lotizadoras y arquitectos que traen clientes a 321).
// Orden: portada (el 3 % y sus dos mitades, animadas) → cinta → cómo ganas (3 pasos + las dos reglas) → qué vende 321 (enlaces a
// /cargotectura y /aportantes) → registro del aliado → registro del cliente referido → preguntas → cierre con WhatsApp.
// Mismo lenguaje visual que /aportantes. Sin montos de ejemplo (regla C): la comisión se dice como porcentaje del contrato firmado.
// Las reglas salen de src/data/aliados-programa.json; los registros, de lib/aliados.ts.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Check, HelpCircle, Plus, X } from 'lucide-react'
import { EMPRESA, whatsappRedes } from '@/lib/empresa'
import programa from '@/data/aliados-programa.json'
import { registrarLenis } from '@/lib/aportantes-scroll'

const C = { pino: '#5f7a00', carbon: '#15170f', papel: '#e9e7df', noche: '#07090d', lima: '#d4ff3a', brasa: '#ff5a00', luz: '#e8f3ff' }
const ANTON = { fontFamily: 'var(--font-anton), Impact, sans-serif', fontWeight: 400 as const }
const MONO = { fontFamily: 'var(--font-mono-cine), ui-monospace, monospace' }
const PCT = `${programa.comision_pct} %`
const IVA = programa.iva_incluido ? 'IVA incluido' : 'más IVA'
const [PAGO1, PAGO2] = programa.pagos
const WA = `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(programa.mensaje_whatsapp)}`
const mitad = (p: { parte_pct: number }) => `${(programa.comision_pct * p.parte_pct / 100).toLocaleString('es-EC', { maximumFractionDigits: 2 })} %`

// Cada término del programa con su explicación (qué es · de dónde sale · cómo te afecta · ejemplo), sin montos inventados.
const TERMINOS: Record<string, { titulo: string; que_es: string; de_donde: string; efecto: string; ejemplo: string }> = {
  comision: {
    titulo: `Comisión del ${PCT}`,
    que_es: `Lo que 321 te paga por cada cliente que refieres y que firma: el ${PCT} del valor del contrato firmado, ${IVA}.`,
    de_donde: 'Del contrato que firma tu cliente con 321. Es la misma cifra que está en ese contrato, no una estimación.',
    efecto: 'Mientras más grande el proyecto que firma tu cliente, mayor tu comisión. Si el cliente no firma o no paga su inicio, no hay comisión.',
    ejemplo: `Tu cliente firma la construcción de su cabaña: cobras el ${PCT} del valor de ese contrato, en dos mitades.`,
  },
  iva: {
    titulo: programa.iva_incluido ? 'IVA incluido' : 'Más IVA',
    que_es: programa.iva_incluido ? `El ${PCT} ya incluye el IVA: no se suma nada encima.` : `Al ${PCT} se le suma el IVA.`,
    de_donde: 'Regla del programa de aliados de 321.',
    efecto: programa.iva_incluido ? `El ${PCT} es el total que se paga por la comisión, con el impuesto dentro.` : 'El total que recibes es la comisión más el impuesto.',
    ejemplo: programa.iva_incluido ? `Si te corresponde el ${PCT}, ese ${PCT} es todo: comisión e IVA juntos.` : 'A la comisión se le agrega el IVA vigente.',
  },
  inicio: {
    titulo: 'Pago de inicio',
    que_es: `El primer pago que hace tu cliente al firmar con 321 para arrancar su proyecto. Con él se te paga la primera mitad de tu comisión (${mitad(PAGO1)} del contrato).`,
    de_donde: 'Del calendario de pagos que está en el contrato de tu cliente.',
    efecto: 'Sin este pago no hay comisión, aunque el cliente haya firmado.',
    ejemplo: 'Tu cliente firma y paga su inicio: ese mes recibes tu primera mitad.',
  },
  segundo: {
    titulo: 'Segundo pago (30 %)',
    que_es: `El siguiente pago del cliente, del 30 % del contrato. Con él se te paga la segunda mitad de tu comisión (${mitad(PAGO2)} del contrato).`,
    de_donde: 'Del calendario de pagos del contrato de tu cliente.',
    efecto: 'La segunda mitad llega solo cuando el cliente hace este pago.',
    ejemplo: 'Tu cliente paga su 30 %: recibes la segunda mitad y la comisión queda completa.',
  },
  primero: {
    titulo: 'El primero que lo registra',
    que_es: 'Cada cliente tiene un solo aliado: el primero que lo registra en el CRM de 321.',
    de_donde: 'De la fecha y hora en que el cliente entra al CRM. Si ya estaba (porque escribió antes por su cuenta o lo trajo otro aliado), no queda a tu nombre.',
    efecto: 'Registra a tu cliente apenas te diga que le interesa: así queda a tu nombre desde ese momento.',
    ejemplo: 'Hoy registras a tu cliente aquí y mañana él escribe a 321 por Instagram: sigue siendo tuyo, porque lo registraste primero.',
  },
}

function Termino({ id, children, oscuro = false }: { id: keyof typeof TERMINOS; children: React.ReactNode; oscuro?: boolean }) {
  const [abierto, setAbierto] = useState(false)
  const t = TERMINOS[id]
  return (
    <>
      <span role="button" tabIndex={0} onClick={() => setAbierto(true)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setAbierto(true) } }} className="cursor-pointer underline decoration-dotted underline-offset-4 hover:opacity-80" style={{ color: 'inherit' }} aria-label={`Qué es: ${t.titulo}`}>
        {children}<HelpCircle size={15} className="ml-1 inline align-[-2px]" style={{ color: oscuro ? C.lima : C.pino }} aria-hidden="true" />
      </span>
      {abierto && createPortal(
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={t.titulo} onClick={() => setAbierto(false)}>
          <div className="w-full max-w-[520px] rounded-t-[28px] sm:rounded-[28px] p-6 sm:p-8 text-left" style={{ background: C.papel, color: C.carbon }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <p className="uppercase text-[30px] leading-[1]" style={ANTON}>{t.titulo}</p>
              <button type="button" onClick={() => setAbierto(false)} className="rounded-full p-1.5 hover:bg-black/5" aria-label="Cerrar"><X size={22} /></button>
            </div>
            <dl className="mt-5 space-y-3.5 text-[16px] leading-[1.5] font-normal">
              {([['Qué es', t.que_es], ['De dónde sale', t.de_donde], ['Cómo te afecta', t.efecto], ['Ejemplo', t.ejemplo]] as const).map(([k, v]) => (
                <div key={k}><dt className="text-[11px] uppercase tracking-[0.16em]" style={{ ...MONO, color: C.pino }}>{k}</dt><dd className="mt-0.5">{v}</dd></div>
              ))}
            </dl>
          </div>
        </div>,
        document.querySelector('.al321') ?? document.body,
      )}
    </>
  )
}

const Etiqueta = ({ children, oscuro = false }: { children: React.ReactNode; oscuro?: boolean }) => <p className="text-[12px] uppercase tracking-[0.18em]" style={{ ...MONO, color: oscuro ? C.lima : C.pino }}>{children}</p>
const H2 = ({ children, oscuro = false }: { children: React.ReactNode; oscuro?: boolean }) => <h2 data-entra className="mt-3 uppercase text-[clamp(44px,9vw,128px)] leading-[0.95]" style={{ ...ANTON, color: oscuro ? C.luz : undefined }}>{children}</h2>
function Boton({ href, texto, claro = false }: { href: string; texto: string; claro?: boolean }) {
  return (
    <a href={href} className={`al-boton inline-flex min-h-[58px] items-center justify-center gap-2.5 rounded-full px-7 py-4 text-[19px] sm:text-[21px] uppercase tracking-[0.04em] ${claro ? '' : 'pp-lava'}`} style={{ ...ANTON, color: claro ? C.luz : '#140600', ...(claro ? { border: '1.5px solid rgba(232,243,255,.4)' } : {}) }}>
      {texto} <ArrowRight size={19} />
    </a>
  )
}

const VENDE: { titulo: string; para: string; texto: string; href?: string; enlace?: string }[] = [
  { titulo: 'Cargotectura', para: 'Para quien quiere una casa, cabaña, suite o local hecho con contenedores.', texto: 'Diseño, fabricación e instalación con precio de catálogo.', href: '/cargotectura', enlace: 'Ver cargotectura' },
  { titulo: 'Aportantes de terreno', para: 'Para el dueño de un terreno botado que quiere desarrollarlo sin venderlo barato.', texto: 'Aporta su terreno a un proyecto de 321, dentro de un fideicomiso.', href: '/aportantes', enlace: 'Ver aportantes' },
  { titulo: 'Construcción', para: 'Para quien quiere construir su casa o su proyecto.', texto: 'Diseño, permisos y obra con el equipo de 321.' },
]

const PREGUNTAS: [string, React.ReactNode][] = [
  ['¿Cuánto gano por cliente?', <>El <Termino id="comision">{PCT} del contrato firmado</Termino>, <Termino id="iva">{IVA}</Termino>. No te damos un monto de ejemplo porque depende de cada contrato: lo que cobras es exactamente ese porcentaje del valor que firma tu cliente.</>],
  ['¿Cuándo cobro?', <>En dos mitades: la primera ({mitad(PAGO1)} del contrato) {PAGO1.cuando} y la segunda ({mitad(PAGO2)}) {PAGO2.cuando}. Cada mitad se paga solo después de que el cliente hace ese pago. Si el cliente no paga el <Termino id="inicio">inicio</Termino>, no hay comisión.</>],
  ['¿Qué pasa si mi cliente ya estaba en el CRM de 321?', <>No queda a tu nombre. La regla es <Termino id="primero">el primero que lo registra</Termino>: si tu cliente ya había escrito a 321 o lo registró otro aliado antes, ese registro manda. Al registrarlo aquí te decimos en el momento si quedó a tu nombre o no.</>],
  ['¿Cómo sé que mi cliente quedó a mi nombre?', 'Al registrarlo en esta página te respondemos en el momento: «registrado a tu nombre», «ya lo habías registrado tú» o «ya estaba en contacto con 321».'],
  ['¿Hay un contrato de aliado?', 'Sí: las reglas de esta página van por escrito en un acuerdo de aliado con 321, que revisas antes de cobrar tu primera comisión. Escríbenos por WhatsApp y te lo enviamos.'],
  ['¿Tengo que acompañar al cliente en la venta?', 'No hace falta. Tú lo registras y 321 lo atiende: asesoría, propuesta, contrato y obra. Si quieres estar en la primera llamada, dínoslo al registrarlo.'],
  ['¿Qué clientes sirven?', `Personas o empresas en ${programa.zonas} que quieran un proyecto en contenedor, construir su casa o proyecto, o que tengan un terreno para aportar a un desarrollo.`],
  ['¿Quién puede ser aliado?', `${programa.tipos.filter((t) => t.clave !== 'otro').map((t) => t.nombre.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' y $1')}. Si trabajas con clientes que construyen o tienen terrenos, también.`],
  ['¿Mi cliente sabe que lo registré?', 'Debe saberlo: al registrarlo confirmas que tu cliente aceptó que 321 lo contacte por WhatsApp. Le escribimos diciendo que viene de tu parte.'],
]

const ESTILOS = `
@keyframes al321-corre{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes al321-llena{0%,8%{transform:scaleX(0)}38%,100%{transform:scaleX(1)}}
@keyframes al321-llena2{0%,46%{transform:scaleX(0)}76%,100%{transform:scaleX(1)}}
@keyframes al321-sube{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.al321 .al-boton svg{transition:transform .25s cubic-bezier(.2,.7,.2,1)}
.al321 .al-boton:hover svg{transform:translateX(4px)}
.al321 [data-entra]{opacity:0;transform:translateY(28px);transition:opacity .8s ease,transform .8s cubic-bezier(.2,.7,.2,1)}
.al321 [data-entra].ver{opacity:1;transform:none}
.al321 .cinta{animation:al321-corre 36s linear infinite}
.al321 .m1{transform-origin:left;animation:al321-llena 6s cubic-bezier(.6,0,.2,1) infinite}
.al321 .m2{transform-origin:left;animation:al321-llena2 6s cubic-bezier(.6,0,.2,1) infinite}
.al321 .h-sube{animation:al321-sube .9s cubic-bezier(.2,.7,.2,1) both}
@media (prefers-reduced-motion:reduce){
  .al321 [data-entra]{opacity:1;transform:none;transition:none}
  .al321 .cinta,.al321 .m1,.al321 .m2,.al321 .h-sube{animation:none}
}
`

const campo = 'w-full min-h-[54px] rounded-2xl border bg-white/70 px-4 text-[17px] font-normal outline-none focus:border-[#15170f] focus:bg-white'
const borde = { borderColor: 'rgba(21,23,15,.22)' }
async function enviar(url: string, cuerpo: Record<string, unknown>) {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) })
    return { ok: r.ok, json: await r.json().catch(() => ({})) as Record<string, string> }
  } catch { return { ok: false, json: { error: 'Sin conexión. Inténtalo de nuevo.' } as Record<string, string> } }
}
const utmDeUrl = () => { try { return Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => k.startsWith('utm_'))) } catch { return {} } }

function RegistroAliado({ alListo }: { alListo: (tel: string) => void }) {
  const [d, setD] = useState({ nombre: '', empresa: '', tipo: '', telefono: '', email: '', sitio: '' })
  const [ok, setOk] = useState(false)
  const [estado, setEstado] = useState<{ enviando?: boolean; error?: string; listo?: boolean; nuevo?: boolean }>({})
  const cambiar = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value })
  async function mandar(e: React.FormEvent) {
    e.preventDefault()
    if (!d.tipo) return setEstado({ error: 'Elige qué tipo de aliado eres.' })
    setEstado({ enviando: true })
    const r = await enviar('/api/publico/aliados', { ...d, consentimiento: ok, origen: 'Formulario de registro', utm: utmDeUrl() })
    if (!r.ok) return setEstado({ error: r.json.error || 'No pudimos registrarte. Inténtalo de nuevo.' })
    setEstado({ listo: true, nuevo: String(r.json.nuevo) === 'true' })
    alListo(d.telefono)
  }
  if (estado.listo) return (
    <div className="rounded-[28px] p-7 sm:p-10" style={{ background: C.noche, color: C.luz }}>
      <Check size={34} style={{ color: C.lima }} />
      <p className="mt-3 uppercase text-[clamp(34px,5vw,56px)] leading-[0.95]" style={ANTON}>{estado.nuevo ? 'Ya eres aliado de 321.' : 'Ya estabas registrado.'}</p>
      <p className="mt-3 text-[17px] leading-[1.5] opacity-85">{estado.nuevo ? 'Te escribimos por WhatsApp para darte la bienvenida.' : 'Actualizamos lo que faltaba de tus datos.'} Ahora registra a tu primer cliente.</p>
      <div className="mt-6"><Boton href="#referir" texto="Registrar un cliente" /></div>
    </div>
  )
  return (
    <form onSubmit={mandar} className="grid gap-3 sm:grid-cols-2" noValidate>
      <input className={campo} style={borde} placeholder="Tu nombre" autoComplete="name" value={d.nombre} onChange={cambiar('nombre')} required />
      <input className={campo} style={borde} placeholder="Empresa o inmobiliaria (opcional)" autoComplete="organization" value={d.empresa} onChange={cambiar('empresa')} />
      <select className={campo} style={{ ...borde, color: d.tipo ? C.carbon : 'rgba(21,23,15,.55)' }} value={d.tipo} onChange={cambiar('tipo')} required aria-label="Tipo de aliado">
        <option value="" disabled>¿Qué eres?</option>
        {programa.tipos.map((t) => <option key={t.clave} value={t.clave}>{t.nombre}</option>)}
      </select>
      <input className={campo} style={borde} placeholder="Tu WhatsApp" type="tel" inputMode="tel" autoComplete="tel" value={d.telefono} onChange={cambiar('telefono')} required />
      <input className={`${campo} sm:col-span-2`} style={borde} placeholder="Tu correo (opcional)" type="email" autoComplete="email" value={d.email} onChange={cambiar('email')} />
      <input className="hidden" tabIndex={-1} autoComplete="off" value={d.sitio} onChange={cambiar('sitio')} aria-hidden="true" />
      <label className="sm:col-span-2 flex items-start gap-3 text-[14px] leading-[1.45] font-normal opacity-85">
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#15170f]" />
        <span>Autorizo que 321 me contacte por WhatsApp sobre el programa de aliados y trate mis datos según su <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="underline">política de privacidad</a>.</span>
      </label>
      {estado.error && <p className="sm:col-span-2 text-[15px] font-normal" style={{ color: '#b42318' }} role="alert">{estado.error}</p>}
      <button type="submit" disabled={estado.enviando || !ok || !d.nombre || !d.telefono} className="pp-lava al-boton sm:col-span-2 inline-flex min-h-[58px] items-center justify-center gap-2.5 rounded-full px-7 text-[20px] uppercase tracking-[0.04em] disabled:opacity-50" style={{ ...ANTON, color: '#140600' }}>
        {estado.enviando ? 'Registrando…' : <>Quiero ser aliado <ArrowRight size={19} /></>}
      </button>
    </form>
  )
}

const RESPUESTA_REFERIDO: Record<string, { titulo: string; texto: string; bien: boolean }> = {
  registrado: { titulo: 'Registrado a tu nombre.', texto: 'Tu cliente ya está en el CRM de 321 contigo como aliado. Le escribimos por WhatsApp diciendo que viene de tu parte.', bien: true },
  ya_tuyo: { titulo: 'Ya lo habías registrado tú.', texto: 'Ese cliente ya está a tu nombre. No hace falta registrarlo otra vez.', bien: true },
  ya_existia: { titulo: 'Ese cliente ya estaba en contacto con 321.', texto: 'Por la regla «el primero que lo registra», no queda a tu nombre. Si crees que es un error, escríbenos por WhatsApp.', bien: false },
}

function RegistroReferido({ telAliado }: { telAliado: string }) {
  const vacio = { nombre: '', telefono: '', email: '', interes: '', detalle: '', sitio: '' }
  const [aliado, setAliado] = useState(telAliado)
  const [d, setD] = useState(vacio)
  const [ok, setOk] = useState(false)
  const [estado, setEstado] = useState<{ enviando?: boolean; error?: string; resultado?: string }>({})
  useEffect(() => { if (telAliado) setAliado(telAliado) }, [telAliado])
  const cambiar = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD({ ...d, [k]: e.target.value })
  async function mandar(e: React.FormEvent) {
    e.preventDefault()
    if (!d.interes) return setEstado({ error: 'Elige qué busca tu cliente.' })
    setEstado({ enviando: true })
    const r = await enviar('/api/publico/aliados/referido', { ...d, aliado_telefono: aliado, consentimiento: ok, utm: utmDeUrl() })
    if (!r.ok) return setEstado({ error: r.json.error || 'No pudimos registrar a tu cliente. Inténtalo de nuevo.' })
    setEstado({ resultado: r.json.estado })
  }
  const res = estado.resultado ? RESPUESTA_REFERIDO[estado.resultado] : null
  if (res) return (
    <div className="rounded-[28px] p-7 sm:p-10" style={{ background: res.bien ? C.noche : '#fff', color: res.bien ? C.luz : C.carbon, border: res.bien ? 'none' : '1.5px solid rgba(21,23,15,.2)' }}>
      {res.bien ? <Check size={34} style={{ color: C.lima }} /> : <X size={34} style={{ color: C.brasa }} />}
      <p className="mt-3 uppercase text-[clamp(32px,5vw,54px)] leading-[0.95]" style={ANTON}>{res.titulo}</p>
      <p className="mt-3 max-w-[52ch] text-[17px] leading-[1.5] opacity-85">{res.texto}</p>
      <button type="button" onClick={() => { setD(vacio); setOk(false); setEstado({}) }} className="al-boton mt-6 inline-flex min-h-[54px] items-center gap-2.5 rounded-full px-6 text-[18px] uppercase tracking-[0.04em]" style={{ ...ANTON, border: `1.5px solid ${res.bien ? 'rgba(232,243,255,.4)' : 'rgba(21,23,15,.3)'}` }}>
        Registrar otro cliente <ArrowRight size={18} />
      </button>
    </div>
  )
  return (
    <form onSubmit={mandar} className="grid gap-3 sm:grid-cols-2" noValidate>
      <label className="sm:col-span-2 text-[13px] uppercase tracking-[0.14em]" style={{ ...MONO, color: C.pino }}>Tú</label>
      <input className={`${campo} sm:col-span-2`} style={borde} placeholder="Tu WhatsApp de aliado (con el que te registraste)" type="tel" inputMode="tel" value={aliado} onChange={(e) => setAliado(e.target.value)} required />
      <label className="sm:col-span-2 mt-3 text-[13px] uppercase tracking-[0.14em]" style={{ ...MONO, color: C.pino }}>Tu cliente</label>
      <input className={campo} style={borde} placeholder="Nombre de tu cliente" value={d.nombre} onChange={cambiar('nombre')} required />
      <input className={campo} style={borde} placeholder="WhatsApp de tu cliente" type="tel" inputMode="tel" value={d.telefono} onChange={cambiar('telefono')} required />
      <fieldset className="sm:col-span-2 mt-1">
        <legend className="text-[15px] font-normal opacity-80">¿Qué busca?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {programa.intereses.map((i) => {
            const elegido = d.interes === i.clave
            return (
              <button key={i.clave} type="button" onClick={() => setD({ ...d, interes: i.clave })} aria-pressed={elegido} className="flex min-h-[54px] items-center gap-3 rounded-2xl border px-4 text-left text-[16px] font-normal transition-colors" style={{ borderColor: elegido ? C.carbon : 'rgba(21,23,15,.22)', background: elegido ? C.carbon : 'rgba(255,255,255,.7)', color: elegido ? C.luz : C.carbon }}>
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border" style={{ borderColor: elegido ? C.lima : 'rgba(21,23,15,.35)' }}>{elegido && <span className="h-2.5 w-2.5 rounded-full" style={{ background: C.lima }} />}</span>
                {i.nombre}
              </button>
            )
          })}
        </div>
      </fieldset>
      <textarea className={`${campo} sm:col-span-2 min-h-[96px] py-3`} style={borde} placeholder={d.interes === 'otro' ? 'Cuéntanos qué busca' : 'Algo más que debamos saber (sector, plazo, presupuesto; opcional)'} value={d.detalle} onChange={cambiar('detalle')} maxLength={400} />
      <input className="hidden" tabIndex={-1} autoComplete="off" value={d.sitio} onChange={cambiar('sitio')} aria-hidden="true" />
      <label className="sm:col-span-2 flex items-start gap-3 text-[14px] leading-[1.45] font-normal opacity-85">
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#15170f]" />
        <span>Mi cliente aceptó que 321 lo contacte por WhatsApp. Sus datos se tratan según la <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="underline">política de privacidad</a>.</span>
      </label>
      {estado.error && <p className="sm:col-span-2 text-[15px] font-normal" style={{ color: '#b42318' }} role="alert">{estado.error}</p>}
      <button type="submit" disabled={estado.enviando || !ok || !aliado || !d.nombre || !d.telefono} className="pp-lava al-boton sm:col-span-2 inline-flex min-h-[58px] items-center justify-center gap-2.5 rounded-full px-7 text-[20px] uppercase tracking-[0.04em] disabled:opacity-50" style={{ ...ANTON, color: '#140600' }}>
        {estado.enviando ? 'Registrando…' : <>Registrar a mi cliente <ArrowRight size={19} /></>}
      </button>
    </form>
  )
}

export default function Pagina() {
  const [telAliado, setTelAliado] = useState('')

  // Scroll suave y entradas, igual que /aportantes.
  useEffect(() => {
    const limpiar: (() => void)[] = []
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ver'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' })
    document.querySelectorAll('.al321 [data-entra]').forEach((el) => io.observe(el))
    limpiar.push(() => io.disconnect())
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let vivo = true
      import('lenis').then((m) => {
        if (!vivo) return
        const lenis = new m.default({ lerp: 0.1, smoothWheel: true, anchors: true, prevent: (n: HTMLElement) => !!n.closest?.('[role="dialog"]') })
        let raf = 0
        const tic = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(tic) }
        raf = requestAnimationFrame(tic)
        registrarLenis(lenis)
        limpiar.push(() => { cancelAnimationFrame(raf); registrarLenis(null); lenis.destroy() })
      }).catch(() => undefined)
      limpiar.push(() => { vivo = false })
    }
    return () => limpiar.forEach((f) => f())
  }, [])

  const palabras = ['Inmobiliarias', 'Corredores', 'Lotizadoras', 'Arquitectos', `${PCT} del contrato`, programa.zonas, 'Dos mitades', 'Un aliado por cliente']
  return (
    <div className="al321 min-h-screen font-light tracking-[-0.01em]" style={{ background: C.papel, color: C.carbon }}>
      <style>{ESTILOS}</style>

      {/* 1 · Portada: el 3 % y sus dos mitades */}
      <section id="portada" className="relative overflow-hidden px-4 sm:px-8 pt-8 pb-16 sm:pt-10 sm:pb-24" style={{ background: C.noche, color: C.luz }}>
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full opacity-40 blur-[120px]" style={{ background: 'radial-gradient(circle, #ff5a00, transparent 65%)' }} aria-hidden="true" />
        <div className="relative flex items-center justify-between text-[12px] uppercase tracking-[0.18em]" style={MONO}>
          <span>{EMPRESA.nombre}</span><span style={{ color: C.lima }}>Programa de aliados · {programa.zonas}</span>
        </div>
        <h1 className="h-sube relative mt-14 sm:mt-20 uppercase text-[clamp(64px,15vw,230px)] leading-[0.86]" style={ANTON}>
          Trae un cliente.<br /><span className="pp-texto-lava">Gana el {PCT}.</span>
        </h1>
        <p className="h-sube relative mt-7 max-w-[46ch] text-[19px] sm:text-[23px] leading-[1.35]" style={{ animationDelay: '.15s' }}>
          Inmobiliarias, corredores, lotizadoras y arquitectos: refiere a quien quiere construir o tiene un terreno, y cobra el <Termino id="comision" oscuro>{PCT} del contrato firmado</Termino>, <Termino id="iva" oscuro>{IVA}</Termino>.
        </p>
        <div className="h-sube relative mt-9 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: '.3s' }}>
          <Boton href="#registro" texto="Quiero ser aliado" />
          <Boton href="#referir" texto="Ya soy aliado: registrar cliente" claro />
        </div>

        {/* Las dos mitades, llenándose en el orden en que se pagan */}
        <div className="relative mt-14 sm:mt-20 max-w-[980px]" aria-label={`Tu comisión se paga en dos mitades: ${PAGO1.cuando} y ${PAGO2.cuando}.`}>
          <p className="text-[12px] uppercase tracking-[0.18em]" style={{ ...MONO, color: C.lima }}>Tu {PCT}, en dos mitades</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[{ p: PAGO1, cls: 'm1', n: 'Mitad 1' }, { p: PAGO2, cls: 'm2', n: 'Mitad 2' }].map(({ p, cls, n }) => (
              <div key={cls}>
                <div className="h-4 sm:h-5 overflow-hidden rounded-full" style={{ background: 'rgba(232,243,255,.12)' }}><div className={`${cls} h-full w-full rounded-full pp-lava`} /></div>
                <p className="mt-3 uppercase text-[26px] sm:text-[40px] leading-none" style={ANTON}>{n} · {mitad(p)}</p>
                <p className="mt-1.5 text-[14px] sm:text-[16px] leading-[1.4] opacity-80">{p.cuando.charAt(0).toUpperCase() + p.cuando.slice(1)}.</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cinta */}
      <div className="overflow-hidden py-5" style={{ background: C.noche, color: C.luz, borderTop: '1px solid rgba(232,243,255,.12)' }} aria-hidden="true">
        <div className="cinta flex w-max gap-10 whitespace-nowrap text-[44px] sm:text-[80px] uppercase leading-none" style={ANTON}>
          {[0, 1].flatMap((k) => palabras.map((t, i) => <span key={`${k}-${i}`} className="flex gap-10">{t}<span style={{ color: C.brasa }}>◆</span></span>))}
        </div>
      </div>

      {/* 2 · Cómo ganas */}
      <section id="como-ganas" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <Etiqueta>Cómo ganas</Etiqueta>
        <H2>Tres pasos. Tú solo registras.</H2>
        <ol className="mt-12 grid gap-4 lg:grid-cols-3">
          {[
            ['Registras a tu cliente', <>Aquí mismo, con su nombre, su WhatsApp y qué busca. Queda en el CRM de 321 a tu nombre: cuenta <Termino id="primero">el primero que lo registra</Termino>.</>],
            ['321 lo atiende y firma', 'Asesoría, propuesta, contrato y obra los pone 321. Tú no tienes que vender ni acompañar, salvo que quieras.'],
            ['Cobras en dos mitades', <>La primera cuando tu cliente paga el <Termino id="inicio">50 % de inicio</Termino>; la segunda cuando paga el <Termino id="segundo">30 %</Termino>.</>],
          ].map(([t, x], i) => (
            <li key={i} data-entra className="rounded-[28px] p-7 sm:p-9" style={{ background: i === 2 ? C.noche : '#fff', color: i === 2 ? C.luz : C.carbon, transitionDelay: `${i * 90}ms` }}>
              <span className="text-[13px] uppercase tracking-[0.18em]" style={{ ...MONO, color: i === 2 ? C.lima : C.pino }}>Paso {i + 1}</span>
              <p className="mt-4 uppercase text-[clamp(34px,4vw,52px)] leading-[0.95]" style={ANTON}>{t}</p>
              <p className="mt-4 text-[17px] leading-[1.55] font-normal opacity-85">{x}</p>
            </li>
          ))}
        </ol>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div data-entra className="rounded-[28px] border p-7 sm:p-9" style={{ borderColor: 'rgba(21,23,15,.18)' }}>
            <p className="uppercase text-[30px] sm:text-[38px] leading-[0.95]" style={ANTON}>Un aliado por cliente</p>
            <p className="mt-3 text-[17px] leading-[1.55] font-normal opacity-85">El primero que lo registra en el CRM. Si tu cliente ya estaba en contacto con 321, no queda a tu nombre: por eso conviene registrarlo apenas te diga que le interesa.</p>
          </div>
          <div data-entra className="rounded-[28px] border p-7 sm:p-9" style={{ borderColor: 'rgba(21,23,15,.18)' }}>
            <p className="uppercase text-[30px] sm:text-[38px] leading-[0.95]" style={ANTON}>Sin inicio, no hay comisión</p>
            <p className="mt-3 text-[17px] leading-[1.55] font-normal opacity-85">La comisión nace del dinero que entra: si el cliente firma pero no paga su <Termino id="inicio">inicio</Termino>, no se paga comisión. Cada mitad se paga después del pago del cliente que le corresponde.</p>
          </div>
        </div>
      </section>

      {/* 3 · Qué vende 321 */}
      <section id="que-vende" className="mt-24 sm:mt-32 px-4 sm:px-8 py-24 sm:py-32" style={{ background: C.noche, color: C.luz }}>
        <Etiqueta oscuro>Qué puedes referir</Etiqueta>
        <H2 oscuro>Tres cosas que 321 hace de principio a fin.</H2>
        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {VENDE.map((v, i) => (
            <article key={v.titulo} data-entra className="flex flex-col rounded-[28px] p-7 sm:p-9" style={{ background: 'rgba(232,243,255,.06)', border: '1px solid rgba(232,243,255,.12)', transitionDelay: `${i * 90}ms` }}>
              <p className="uppercase text-[clamp(36px,4vw,56px)] leading-[0.95]" style={{ ...ANTON, color: i === 1 ? C.lima : C.luz }}>{v.titulo}</p>
              <p className="mt-4 text-[18px] leading-[1.45]">{v.para}</p>
              <p className="mt-2 text-[16px] leading-[1.5] font-normal opacity-75">{v.texto}</p>
              {v.href && <a href={v.href} target="_blank" rel="noopener" className="al-boton mt-auto pt-7 inline-flex items-center gap-2 text-[15px] uppercase tracking-[0.14em]" style={{ ...MONO, color: C.lima }}>{v.enlace} <ArrowRight size={16} /></a>}
            </article>
          ))}
        </div>
        <p className="mt-8 max-w-[70ch] text-[15px] leading-[1.5] opacity-70">Mándale a tu cliente la página que le toca: ahí entiende todo antes de hablar con 321. Igual regístralo aquí primero para que quede a tu nombre.</p>
      </section>

      {/* 4 · Registro del aliado */}
      <section id="registro" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Etiqueta>Paso 0</Etiqueta>
            <h2 className="mt-3 uppercase text-[clamp(44px,7vw,96px)] leading-[0.95]" style={ANTON}>Hazte aliado.</h2>
            <p className="mt-5 max-w-[40ch] text-[18px] leading-[1.5] font-normal opacity-85">Un minuto. Con tu WhatsApp te identificamos cada vez que registras a un cliente: no necesitas usuario ni clave.</p>
          </div>
          <div className="lg:col-span-7"><RegistroAliado alListo={setTelAliado} /></div>
        </div>
      </section>

      {/* 5 · Registro del cliente referido */}
      <section id="referir" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Etiqueta>Ya soy aliado</Etiqueta>
            <h2 className="mt-3 uppercase text-[clamp(44px,7vw,96px)] leading-[0.95]" style={ANTON}>Registra a tu cliente.</h2>
            <p className="mt-5 max-w-[40ch] text-[18px] leading-[1.5] font-normal opacity-85">Te decimos en el momento si quedó a tu nombre. Cuenta <Termino id="primero">el primero que lo registra</Termino>.</p>
          </div>
          <div className="lg:col-span-7"><RegistroReferido telAliado={telAliado} /></div>
        </div>
      </section>

      {/* 6 · Preguntas */}
      <section id="preguntas" className="px-4 sm:px-8 pt-24 sm:pt-32">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Etiqueta>Preguntas frecuentes</Etiqueta>
            <h2 className="mt-3 uppercase text-[clamp(40px,6vw,76px)] leading-[0.95]" style={ANTON}>Lo que todo aliado pregunta.</h2>
          </div>
          <div className="lg:col-span-8 divide-y" style={{ borderColor: 'rgba(21,23,15,.15)' }}>
            {PREGUNTAS.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[20px] sm:text-[22px] leading-[1.2] [&::-webkit-details-marker]:hidden">
                  {q}<Plus size={22} className="mt-1 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="mt-3 max-w-[70ch] text-[17px] leading-[1.55] font-normal opacity-85">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 7 · Cierre con WhatsApp */}
      <section id="cierre" className="px-4 sm:px-8 pt-24 sm:pt-32 pb-16">
        <div data-entra className="rounded-[36px] px-6 py-14 sm:px-20 sm:py-24 text-center" style={{ background: C.noche, color: C.luz, boxShadow: '0 0 80px rgba(255,90,0,.25)' }}>
          <h2 className="mx-auto uppercase text-[clamp(44px,9vw,128px)] leading-[0.95]" style={{ ...ANTON, color: '#ff7a00' }}>Tu cartera ya tiene clientes para 321.</h2>
          <p className="mx-auto mt-6 max-w-[46ch] text-[17px] sm:text-[19px] leading-[1.5] opacity-90">¿Dudas sobre el programa? Escríbenos por WhatsApp y te respondemos.</p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Boton href={WA} texto="Escribir por WhatsApp" />
            <Boton href="#registro" texto="Hazte aliado" claro />
          </div>
        </div>
        <footer className="mt-10 text-[13px] leading-[1.5] font-normal opacity-70 max-w-[80ch]">
          <p>{EMPRESA.razonSocial} · {EMPRESA.ciudad}. La comisión es el {PCT} del valor del contrato firmado por el cliente referido, {IVA}, y se paga en dos mitades después de los pagos del cliente indicados en esta página. Sin pago de inicio no hay comisión. Un aliado por cliente: el primero que lo registra en el CRM de 321.</p>
          <p className="mt-2"><a href="/privacidad" className="underline underline-offset-2">Política de privacidad</a></p>
        </footer>
      </section>
    </div>
  )
}
