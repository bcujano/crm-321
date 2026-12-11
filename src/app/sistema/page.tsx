// LANDING PÚBLICA DEL SISTEMA (donde empieza la venta): explica qué es, para quién, cuánto cuesta y lleva a /registro.
// Los planes y precios salen en vivo de Dirección → Planes. Nada de cifras, clientes ni reseñas inventadas.
import type { Metadata } from 'next'
import Link from 'next/link'
import { BarChart3, CalendarCheck, Download, KanbanSquare, Sparkles, UserPlus, Users, CreditCard, Rocket } from 'lucide-react'
import PlanesLanding from '@/components/suscripcion/PlanesLanding'
import { EMPRESA } from '@/lib/empresa'

export const metadata: Metadata = {
  title: 'CRM con IA para inmobiliarias | Ordena tus ventas y cierra más',
  description: 'Leads, embudo de ventas, calificación con IA, citas y tablero en un solo sistema. Crea tu cuenta, elige tu plan y empieza hoy, sin instalaciones ni llamadas.',
}

const BENEFICIOS = [
  { icono: Users, titulo: 'Cada cliente en una ficha', texto: 'Quién es, qué busca, qué le dijiste y qué sigue. Se acabó buscar entre chats y hojas de Excel.' },
  { icono: KanbanSquare, titulo: 'Tu embudo de ventas a la vista', texto: 'Ves en qué etapa está cada cliente y lo mueves con un arrastre. Sabes dónde se atoran tus ventas.' },
  { icono: Sparkles, titulo: 'La IA te dice a quién llamar primero', texto: 'Cada lead que entra se califica solo. Tu equipo atiende primero al que más probabilidad tiene de comprar.' },
  { icono: CalendarCheck, titulo: 'Citas conectadas a tu calendario', texto: 'Agendas visitas y reuniones y aparecen en tu Google Calendar. Nadie se olvida de una cita.' },
  { icono: BarChart3, titulo: 'Un tablero que se entiende', texto: 'Cuánto vendes, cuánto tienes en proceso y qué asesor necesita ayuda, sin armar reportes a mano.' },
  { icono: Download, titulo: 'Tus datos son tuyos', texto: 'Los exportas cuando quieras y puedes pedir la baja en cualquier momento.' },
]

const PASOS = [
  { icono: UserPlus, titulo: 'Crea tu cuenta', texto: 'Pones el nombre de tu empresa y tu correo. Toma dos minutos.' },
  { icono: CreditCard, titulo: 'Elige tu plan y paga', texto: 'Mensual o anual, con PayPal o con tarjeta. Sin contratos largos.' },
  { icono: Rocket, titulo: 'Empieza a vender', texto: 'Entras a tu sistema, invitas a tu equipo y cargas tus primeros clientes.' },
]

const PREGUNTAS = [
  { p: '¿Necesito instalar algo?', r: 'No. Funciona desde el navegador, en computadora o celular. Creas tu cuenta y entras.' },
  { p: '¿Mis clientes y los de otra empresa se mezclan?', r: 'No. Cada empresa tiene su propio espacio y nadie más puede ver tus datos.' },
  { p: '¿Cómo pago?', r: 'Con PayPal el cobro es automático cada mes o cada año. Con tarjeta o transferencia, el sistema te muestra el enlace de pago antes de cada vencimiento.' },
  { p: '¿Puedo cancelar cuando quiera?', r: 'Sí. Pides la baja desde tu cuenta y sigues usando el sistema hasta el final del período que ya pagaste.' },
  { p: '¿Qué pasa si me atraso en un pago?', r: 'Tienes unos días de gracia con aviso dentro del sistema. Si no se regulariza, la cuenta se pausa; al pagar vuelve a abrirse con todos tus datos.' },
  { p: '¿Puedo llevarme mis datos?', r: 'Sí. Los exportas desde tu cuenta cuando quieras, aunque ya no seas cliente.' },
  { p: '¿Necesito más que esto: seguimientos automáticos por WhatsApp o agente con IA?', r: 'Esos módulos se instalan con ayuda de nuestro equipo. Escríbenos por WhatsApp y te armamos una propuesta.' },
]

export default function SistemaPage() {
  const wa = `https://wa.me/${EMPRESA.whatsapp}?text=${encodeURIComponent('Hola, quiero saber más del CRM con IA para inmobiliarias')}`
  return (
    <div className="min-h-screen bg-primary text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <span className="font-display text-xl">CRM IA <span className="text-white/60">para inmobiliarias</span></span>
        <nav className="flex items-center gap-4 text-sm">
          <a href="#planes" className="hidden text-white/80 hover:text-white sm:inline">Planes</a>
          <Link href="/login" className="text-white/80 hover:text-white">Iniciar sesión</Link>
          <Link href="/registro" className="rounded-lg bg-accent px-4 py-2 font-semibold text-white hover:bg-accent-light">Crear cuenta</Link>
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-5 pb-16 pt-12 text-center sm:pt-20">
        <p className="eyebrow">Hecho para inmobiliarias</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-6xl">Vende más propiedades con todo tu equipo en el mismo lugar</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-white/75">Clientes, embudo de ventas, citas y tablero en un solo sistema, con IA que te dice a quién atender primero. Creas tu cuenta y empiezas hoy.</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/registro" className="inline-flex min-h-14 w-full items-center justify-center rounded-lg bg-accent px-8 text-base font-semibold text-white hover:bg-accent-light sm:w-auto">Crear mi cuenta</Link>
          <a href="#planes" className="inline-flex min-h-14 w-full items-center justify-center rounded-lg border border-white/30 px-8 text-base text-white sm:w-auto">Ver planes y precios</a>
        </div>
        <p className="mt-4 text-sm text-white/60">Sin instalaciones ni llamadas. Cancelas cuando quieras.</p>
      </section>

      <section className="bg-white/[0.04] py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center font-display text-3xl">Lo que cambia en tu inmobiliaria</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFICIOS.map((b) => (
              <div key={b.titulo} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <b.icono className="text-accent" size={28} />
                <h3 className="mt-4 text-lg font-semibold">{b.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{b.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-16">
        <h2 className="text-center font-display text-3xl">Así de simple</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {PASOS.map((s, i) => (
            <div key={s.titulo} className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent/20 text-accent"><s.icono size={26} /></div>
              <p className="mt-4 text-xs uppercase tracking-wider text-white/50">Paso {i + 1}</p>
              <h3 className="mt-1 text-lg font-semibold">{s.titulo}</h3>
              <p className="mt-2 text-sm text-white/70">{s.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="planes" className="scroll-mt-4 bg-white/[0.04] py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center font-display text-3xl">Elige tu plan</h2>
          <p className="mx-auto mb-8 mt-3 max-w-xl text-center text-white/70">Precio claro, sin costos escondidos. Pagas por mes o ahorras pagando por año.</p>
          <PlanesLanding />
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-16">
        <h2 className="text-center font-display text-3xl">Preguntas frecuentes</h2>
        <div className="mt-8 divide-y divide-white/10 rounded-2xl border border-white/10">
          {PREGUNTAS.map((q) => (
            <details key={q.p} className="group p-5">
              <summary className="cursor-pointer list-none font-medium marker:hidden">{q.p}</summary>
              <p className="mt-2 text-sm leading-relaxed text-white/70">{q.r}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-28 text-center sm:pb-20">
        <h2 className="font-display text-3xl">¿Listo para ordenar tus ventas?</h2>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/registro" className="inline-flex min-h-14 w-full items-center justify-center rounded-lg bg-accent px-8 text-base font-semibold text-white hover:bg-accent-light sm:w-auto">Crear mi cuenta</Link>
          <a href={wa} className="inline-flex min-h-14 w-full items-center justify-center rounded-lg border border-white/30 px-8 text-base sm:w-auto">Hablar por WhatsApp</a>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-8 text-center text-xs text-white/50">
        <p>{EMPRESA.razonSocial} · {EMPRESA.ciudad}</p>
        <p className="mt-2"><Link href="/terminos" className="underline">Términos</Link> · <Link href="/privacidad" className="underline">Privacidad</Link></p>
      </footer>

      {/* Botón fijo en el celular: el CTA siempre a la mano. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-primary/95 p-3 backdrop-blur sm:hidden">
        <Link href="/registro" className="flex min-h-12 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-white">Crear mi cuenta</Link>
      </div>
    </div>
  )
}
