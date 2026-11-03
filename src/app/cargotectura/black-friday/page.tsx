// Condiciones completas de la oferta de la reserva (Black Friday 2026 y las que vengan). Todo sale de la oferta del Catálogo 321
// (lib/oferta-reserva.ts) y de los datos de la calculadora (plazos de fábrica, cuenta para transferir): aquí no se escribe ninguna
// cifra. Al vencer la oferta, la página dice que terminó y lleva a /cargotectura.
import type { Metadata } from 'next'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { leerReserva } from '@/lib/cobros/servidor'
import { EMPRESA, proyectosUrl } from '@/lib/empresa'
import { PortadaBlackFriday } from '@/components/proyectos/BlackFriday'
import datos from '@/data/calculadora-proyecto.json'

export const revalidate = 60

const NEGRO = '#0b0a0f', CALENDULA = '#fcbd1c', BLANCO = '#fdf8ec'
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { maximumFractionDigits: 0 })
const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' })

export async function generateMetadata(): Promise<Metadata> {
  const r = await leerReserva().catch(() => null)
  const o = r?.promo
  const titulo = o ? `${o.nombre} · condiciones · ${EMPRESA.nombre}` : `Condiciones de la reserva · ${EMPRESA.nombre}`
  const descripcion = o ? `Tu reserva de ${usd(o.monto_reserva)} vale ${usd(o.valor_reserva)} al firmar. Hasta el ${o.termina_texto}.` : 'Condiciones de la reserva de cargotectura.'
  return { title: titulo, description: descripcion, alternates: { canonical: `${proyectosUrl()}/black-friday` }, openGraph: { title: titulo, description: descripcion, url: `${proyectosUrl()}/black-friday`, type: 'website', locale: 'es_EC' } }
}

export default async function CondicionesBlackFriday() {
  const r = await leerReserva().catch(() => null)
  const o = r?.promo ?? null
  const t = datos.tiempos
  const c = datos.pago.cuenta
  const fabrica = Object.entries(t.semanas_por_tamano).filter(([m2]) => ['30', '60'].includes(m2)).map(([m2, s]) => `${m2} m² en ${s} semanas`).join(', ')

  return (
    <main className="min-h-screen font-light" style={{ background: NEGRO, color: BLANCO }}>
      <header className="flex items-center justify-between px-4 sm:px-8 py-5">
        <a href="/cargotectura" className="inline-flex items-center gap-2 text-[15px] opacity-80 hover:opacity-100"><ArrowLeft size={16} /> {EMPRESA.marca} cargotectura</a>
      </header>

      {o ? (
        <>
          <PortadaBlackFriday inicial={o} base="/cargotectura" />
          <section className="px-4 sm:px-8 pb-24">
            <div className="mx-auto max-w-[900px]">
              <h1 className="text-[34px] sm:text-[48px] leading-[1] tracking-[-0.03em]" style={{ fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800 }}>Condiciones completas</h1>
              <ol className="mt-10 space-y-7 text-[16px] sm:text-[18px] leading-relaxed">
                {[
                  ['Vigencia', `Desde el ${fecha(o.empieza)} hasta el ${o.termina_texto}. El ${fecha(o.termina)} a las 00:00 la reserva vuelve a sus condiciones normales.`],
                  ['La reserva', `Pagas ${usd(o.monto_reserva)}. Al firmar se descuentan ${usd(o.valor_reserva)} del valor total de tu proyecto.`],
                  ['Plazo, reembolso y cupo', o.texto_reserva],
                  ['Cupos', `${o.cupos} cupos de fabricación en ${o.cupos_mes}.${o.lleno ? ` Si se llenan: «${o.lleno}».` : ''}`],
                  ['Bono', o.bono],
                  ['Precio 2027', o.precio_siguiente],
                  ['Plazos', `${o.plazos} Tiempos de fábrica: ${fabrica}, más ${t.semanas_instalacion} semana de instalación y ${t.semanas_lanzamiento} de lanzamiento.`],
                  ['Cómo pagas', `Con tarjeta de crédito o débito por PayPhone, o por transferencia a ${c.banco} (${c.tipo.toLowerCase()} ${c.numero}, ${c.titular}, RUC ${c.ruc}).`],
                  ...o.condiciones.map((x) => ['', x]),
                ].filter(([, x]) => x).map(([titulo, x], i) => (
                  <li key={i} className="grid gap-1 border-t pt-6 sm:grid-cols-[220px_1fr] sm:gap-8" style={{ borderColor: 'rgba(253,248,236,.16)' }}>
                    <span className="text-[13px] font-semibold uppercase tracking-[0.22em]" style={{ color: CALENDULA }}>{titulo || 'Además'}</span>
                    <span className="opacity-90">{x}</span>
                  </li>
                ))}
              </ol>
              <a href="/cargotectura#arma" className="mt-12 inline-flex h-14 items-center gap-2 rounded-[14px] px-6 text-[17px] font-semibold" style={{ background: CALENDULA, color: NEGRO }}>Armar mi proyecto y reservar <ArrowRight size={17} /></a>
            </div>
          </section>
        </>
      ) : (
        <section className="mx-auto max-w-[760px] px-4 sm:px-8 py-32">
          <h1 className="text-[40px] sm:text-[56px] leading-[1] tracking-[-0.03em]" style={{ fontFamily: 'var(--font-bricolage), var(--font-inter), sans-serif', fontWeight: 800 }}>Esta oferta ya terminó.</h1>
          <p className="mt-6 text-[18px] opacity-80">La reserva sigue disponible con sus condiciones normales.</p>
          <a href="/cargotectura#reservar" className="mt-10 inline-flex h-14 items-center gap-2 rounded-[14px] px-6 text-[17px] font-semibold" style={{ background: CALENDULA, color: NEGRO }}>Ver la reserva <ArrowRight size={17} /></a>
        </section>
      )}
    </main>
  )
}
