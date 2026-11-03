'use client'

// Preguntas frecuentes de /cargotectura: resuelven las dudas que frenan una compra y alimentan a los buscadores (datos estructurados
// FAQPage). Los números salen de los mismos datos que la calculadora (regla C); lo que no está definido (garantía, formas de pago) no se
// promete: se dice que queda por escrito en la cotización o el contrato.
import { ArrowRight, Plus } from 'lucide-react'
import calc from '@/data/calculadora-proyecto.json'
import { techoPromesa } from '@/lib/cargotectura-promesa'
import costos from '@/data/cargotectura-costos.json'

const t = calc.tiempos as { semanas_por_tamano: Record<string, number>; semanas_instalacion: number; unidades_a_la_vez: number }
const sem = (m2: number) => t.semanas_por_tamano[String(m2)] + t.semanas_instalacion
const honorarios = calc.gestion_321.pct
const pago = calc.pago
const usd = (v: number) => '$' + Math.round(v).toLocaleString('es-EC')

const PREGUNTAS: [string, string][] = [
  ['¿Necesito permisos para construir con contenedores?',
    'Sí. Es una construcción como cualquier otra y necesita los permisos municipales de tu ciudad, que cambian de un municipio a otro. En la cotización formal te decimos cuáles hacen falta en tu terreno.'],
  ['¿Cuánto tarda la obra?',
    `Un módulo de 30 m² se termina en unas ${sem(30)} semanas, con la instalación en tu terreno incluida, y uno de 60 m² en unas ${sem(60)}. El taller arma varios módulos a la vez (hasta ${t.unidades_a_la_vez}), así que sumar unidades casi no alarga la obra. A eso se suman los permisos, que dependen de cada ciudad.`],
  ['¿Por qué es más barato que construir tradicional?',
    `El acero estructural ya viene hecho, la obra apoya solo en plintos (sin cimientos corridos) y se termina en semanas. Nuestro precio por metro cuadrado sale del presupuesto por partidas de cada módulo : lujo a menos de ${usd(techoPromesa())} por m², cuando la construcción tradicional de lujo cuesta alrededor de ${usd(costos.topes.sierra.lujo)} en la Sierra. En la calculadora ves la comparación con tu proyecto.`],
  ['¿Qué incluye el precio?',
    'La obra completa y terminada en tu terreno: estructura, bases, aislamiento, instalaciones y los acabados del nivel que elijas (Alto o Lujo). Aparte van los extras que tú agregues y, fuera de Quito y los valles, el transporte, la logística y las maniobras de instalación (en Quito y los valles ya están incluidos); el total exacto lo ves en la calculadora y en tu cotización. Lo propio de tu terreno (acceso, suelo y distancia a la red) se confirma en la cotización formal.'],
  ['¿Aguanta la humedad, el óxido y el calor?',
    'Cada región se construye distinto. En la Sierra, espuma aislante pegada al acero y pintura anticorrosiva. En la Costa, pintura marina reforzada, techo que refleja el sol y base elevada. En la Amazonía, aleros amplios, protección contra la humedad y un segundo techo para la lluvia. En Galápagos la ley pide mano de obra local, por eso se cotiza aparte.'],
  ['¿Quién administra mi suite si la quiero para rentar?',
    `Lo puedes administrar tú, o lo administramos nosotros: publicamos tus suites, atendemos a los huéspedes, limpiamos y damos mantenimiento. Nuestros honorarios son del ${honorarios} % de la ganancia y tú recibes el depósito cada mes.`],
  ['¿Qué tan segura es la rentabilidad que muestra la calculadora?',
    'Es una proyección con datos publicados de tu ciudad (ocupación y precio por noche de los anuncios de Airbnb), no una garantía. La calculadora arranca con números de una suite de lujo bien gestionada, sin pasar lo que logran los mejores anuncios de esa ciudad, y te dice si en tu ciudad no alcanza. Puedes cambiar el precio por noche y la ocupación para ver tu propio escenario.'],
  ['¿Cómo pago?',
    `Puedes pagar en ${pago.medios.slice(0, 2).join(' o ').toLowerCase()} sin recargo, o con ${pago.medios[2].toLowerCase()} con un recargo de ${pago.recargo_tarjeta_pct} %. El pago se entrega en cuatro desembolsos: ${pago.desembolsos.join(' - ')} % del valor, ${pago.hitos[0].toLowerCase()} el primero, contra el avance de la obra los intermedios y a la entrega el último.`],
  ['¿Qué garantía tiene?', `${calc.garantia.texto}`],
]

export const PREGUNTAS_JSON_LD = {
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: PREGUNTAS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
}

export default function Preguntas({ onCotizar }: { onCotizar: () => void }) {
  return (
    <section id="preguntas" className="px-4 sm:px-8 pt-28 sm:pt-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PREGUNTAS_JSON_LD) }} />
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="text-[13px] font-normal uppercase" style={{ color: '#006434' }}>Preguntas frecuentes</p>
          <h2 className="mt-3 text-[38px] sm:text-[52px] leading-[0.98] tracking-[-0.03em]" style={{ fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 300 }}>Lo que todos preguntan antes de construir.</h2>
          <button type="button" onClick={onCotizar} className="boton mt-8 inline-flex items-center gap-2 rounded-[16px] px-6 py-3.5 text-[18px] font-normal" style={{ background: '#fcbd1c', color: '#23212c' }}>
            Arma tu cotización <ArrowRight size={18} />
          </button>
        </div>
        <div className="lg:col-span-8 divide-y" style={{ borderColor: 'rgba(35,33,44,.15)' }}>
          {PREGUNTAS.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[21px] leading-[1.2] [&::-webkit-details-marker]:hidden">
                {q}<Plus size={22} className="mt-1 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="mt-3 max-w-[70ch] text-[17px] leading-[1.55] font-normal opacity-80">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
