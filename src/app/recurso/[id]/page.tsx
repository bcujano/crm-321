// Recursos de entrega de «Líneas y ofertas»: crm.321archlab.com/recurso/<id> (retorno, renta, presupuesto). Los manda el agente después de
// las preguntas de calificación. Cifras del mismo motor y la misma fuente que /cargotectura (lib/recursos-publicos.ts); ninguna escrita a mano.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { GESTION, LISTA_PRESUPUESTO, OPERACION, RECURSOS_PUBLICOS, casoRetorno, rentaPorZona, type RecursoPublico } from '@/lib/recursos-publicos'
import { MERCADO } from '@/lib/calculadora-proyecto'
import { appUrl } from '@/lib/empresa'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ id: string }> }

const TITULO: Record<RecursoPublico, { t: string; b: string }> = {
  retorno: { t: 'Los números de un proyecto real', b: 'Una cabaña de lujo en contenedor para Airbnb en Olón: cuánto cuesta, cuánto renta y en cuánto tiempo se recupera. Con la fuente de cada cifra.' },
  renta: { t: 'Cuánto factura un departamento en Airbnb', b: 'Por zona y por número de dormitorios, con los anuncios activos de Airbnb. Solo zonas con dato y su fuente.' },
  presupuesto: { t: 'Qué revisar antes de construir', b: 'La lista para llegar al presupuesto con todo claro: terreno, permisos, servicios, diseño y dinero.' },
}
const usd = (n: number, d = 0) => `$${n.toLocaleString('es-EC', { minimumFractionDigits: d, maximumFractionDigits: d })}`
const pct = (n: number) => `${n.toLocaleString('es-EC', { maximumFractionDigits: 2 })} %`
const anios = (meses: number | null) => (meses ? `${(meses / 12).toLocaleString('es-EC', { maximumFractionDigits: 1 })} años` : 'no se recupera con estos datos')

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const r = TITULO[id as RecursoPublico]
  return r ? { title: `${r.t} · 321 Soluciones Inmobiliarias`, description: r.b } : { title: 'No disponible', robots: { index: false } }
}

function Marco({ id, children }: { id: RecursoPublico; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#f6f3ee] text-[#1f1d1a]">
      <div className="mx-auto max-w-3xl px-5 py-10 sm:py-16">
        <p className="text-xs uppercase tracking-[0.2em] text-[#8a7f70]">321 Soluciones Inmobiliarias</p>
        <h1 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">{TITULO[id].t}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#5b544a]">{TITULO[id].b}</p>
        <div className="mt-8 grid gap-6">{children}</div>
        <p className="mt-12 text-xs text-[#8a7f70]">¿Lo quieres ver con tu caso? Responde por el mismo chat donde te llegó este enlace.</p>
      </div>
    </main>
  )
}
const Tarjeta = ({ titulo, children }: { titulo?: string; children: React.ReactNode }) => (
  <section className="rounded-2xl border border-[#e4ddd2] bg-white p-5 sm:p-6">{titulo && <h2 className="mb-3 font-display text-xl">{titulo}</h2>}{children}</section>
)
const Fila = ({ k, v, f, fuerte }: { k: string; v: string; f?: string; fuerte?: boolean }) => (
  <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-[#efe9df] py-2 last:border-0">
    <span className={fuerte ? 'font-semibold' : ''}>{k}{f && <span className="block text-xs text-[#8a7f70]">{f}</span>}</span>
    <span className={`tabular-nums ${fuerte ? 'font-semibold' : ''}`}>{v}</span>
  </div>
)

export default async function RecursoPage({ params }: Props) {
  const { id } = await params
  if (!RECURSOS_PUBLICOS.includes(id as RecursoPublico)) notFound()
  const rid = id as RecursoPublico

  if (rid === 'retorno') {
    const caso = await casoRetorno()
    if (!caso) return <Marco id={rid}><Tarjeta><p>Sin dato por ahora: falta el precio o el dato de mercado de Olón. Escríbenos y te lo armamos con tu caso.</p></Tarjeta></Marco>
    return (
      <Marco id={rid}>
        {caso.casos.map((c) => {
          const r = c.con321.renta!, s = c.solo.renta!
          return (
            <Tarjeta key={c.producto} titulo={`${c.nombre} · lujo · ${caso.ciudad.label}`}>
              <Fila k="Precio del módulo puesto en la obra (sin IVA)" v={usd(c.con321.inversion, 2)} f="Catálogo 321 (cálculo de 321) y flete desde Guayaquil" />
              <Fila k={`IVA (${pct(c.con321.iva / c.con321.inversion * 100)})`} v={usd(c.con321.iva, 2)} f="SRI, tarifa general" />
              <Fila k="Inversión total sin terreno" v={usd(c.con321.inversionConIva, 2)} fuerte />
              <Fila k="Hasta la primera reserva" v={`${c.con321.semanaRenta} semanas`} f="Taller, instalación, fotos y publicación (321)" />
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[{ t: 'Administrada por 321', x: r, m: r.porTipo[0].mercado }, { t: 'Administrada por ti', x: s, m: s.porTipo[0].mercado }].map(({ t, x, m }) => (
                  <div key={t} className="rounded-xl bg-[#f6f3ee] p-4">
                    <p className="mb-1 text-sm font-semibold">{t}</p>
                    <Fila k="Ocupación" v={pct(m.ocupacion)} />
                    <Fila k="Tarifa por noche" v={usd(m.tarifa)} />
                    <Fila k="Ingreso bruto al año" v={usd(x.bruto * 12)} />
                    <Fila k="Ganancia neta al año" v={usd(x.ganancia * 12)} fuerte />
                    <Fila k="Retorno anual" v={pct(x.roi)} fuerte />
                    <Fila k="Recuperas la inversión" v={anios(x.mesRecupera)} />
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#8a7f70]">
                Mercado: {r.porTipo[0].medido.origen}, <a className="underline" href={caso.ciudad.url} target="_blank" rel="noopener noreferrer">AirROI</a> ({MERCADO.periodo}).
                Administrada por 321: {GESTION.fuente}; 321 cobra el {GESTION.pct} % de la ganancia de operación.
                Gastos: comisión de Airbnb {pct(OPERACION.comision_plataforma_pct)} (<a className="underline" href={OPERACION.comision_url} target="_blank" rel="noopener noreferrer">centro de ayuda de Airbnb</a>), limpieza ${OPERACION.limpieza_por_noche} por noche, servicios ${OPERACION.servicios_mes_unidad} y mantenimiento ${OPERACION.mantenimiento_mes_unidad} al mes por suite ({OPERACION.fuente.toLowerCase()}).
              </p>
            </Tarjeta>
          )
        })}
        <Tarjeta titulo="Antes de decidir">
          <ul className="list-disc space-y-1.5 pl-5 text-[15px] text-[#5b544a]">
            <li>La tarifa y la ocupación son el promedio de los anuncios de {caso.ciudad.label} en AirROI. No son de una cabaña de 321 en operación: de eso no hay dato.</li>
            <li>No incluye terreno, impuesto a la renta ni financiamiento.</li>
            <li>Son números de un año promedio. Ninguna cifra está estimada a mano.</li>
          </ul>
        </Tarjeta>
      </Marco>
    )
  }

  if (rid === 'renta') {
    const { zonas, fuente, periodo } = rentaPorZona()
    const grupos = [...new Set(zonas.map((z) => z.zona))]
    const quito = zonas.some((z) => z.zona === 'Quito y valles')
    return (
      <Marco id={rid}>
        {!quito && <Tarjeta><p>Quito y los valles: sin dato con fuente por ahora.</p></Tarjeta>}
        {grupos.map((g) => (
          <Tarjeta key={g} titulo={g}>
            {zonas.filter((z) => z.zona === g).map((z) => (
              <div key={z.id} className="border-b border-[#efe9df] py-3 last:border-0">
                <p className="font-semibold">{z.label} <a className="text-xs font-normal text-[#8a7f70] underline" href={z.url} target="_blank" rel="noopener noreferrer">fuente</a></p>
                <div className="mt-1 grid gap-1 text-sm">
                  {z.porDorm.map((x) => (
                    <div key={x.dorm} className="flex flex-wrap justify-between gap-x-3">
                      <span>{x.dorm} {x.dorm === 1 ? 'dormitorio' : 'dormitorios'} · {pct(x.medido.ocupacion)} ocupado · {usd(x.medido.tarifa)} por noche</span>
                      <span className="tabular-nums">{usd(x.brutoMes)} al mes <span className="text-[#8a7f70]">· con gestión profesional {usd(x.brutoMesCon)}</span></span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </Tarjeta>
        ))}
        <Tarjeta>
          <p className="text-xs leading-relaxed text-[#8a7f70]">
            Ingreso bruto al mes = 30 noches × ocupación × tarifa, antes de la comisión de Airbnb ({pct(OPERACION.comision_plataforma_pct)}), limpieza y gastos. Fuente: {fuente}, {periodo}, anuncios activos por número de dormitorios.
            «Con gestión profesional»: {GESTION.fuente}. Si tu zona no está, no hay dato con fuente: no lo estimamos.
          </p>
        </Tarjeta>
      </Marco>
    )
  }

  return (
    <Marco id={rid}>
      {LISTA_PRESUPUESTO.map((b) => (
        <Tarjeta key={b.titulo} titulo={b.titulo}>
          <ul className="space-y-2">{b.items.map((i) => <li key={i} className="flex gap-3 text-[15px] leading-relaxed"><span className="mt-1 h-4 w-4 shrink-0 rounded border border-[#c9bfae]" aria-hidden />{i}</li>)}</ul>
        </Tarjeta>
      ))}
      <p className="text-xs text-[#8a7f70]">Imprime esta lista o guárdala en PDF desde tu navegador. Enlace: {appUrl()}/recurso/presupuesto</p>
    </Marco>
  )
}
