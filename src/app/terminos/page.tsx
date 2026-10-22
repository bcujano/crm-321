import { EMPRESA } from '@/lib/empresa'

export const metadata = { title: `Términos de uso · ${EMPRESA.nombre}` }

export default function Terminos() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 text-sm leading-relaxed text-text">
      <h1 className="text-2xl font-bold mb-1">Términos de uso</h1>
      <p className="text-text-muted mb-6">{EMPRESA.nombre} · {EMPRESA.ciudad}</p>

      <h2 className="font-semibold mt-6 mb-1">Información de referencia</h2>
      <p>Los cálculos, simulaciones, avalúos y precios publicados son estimaciones con fines informativos. No constituyen una oferta vinculante ni asesoría financiera, legal o tributaria. Los valores finales se confirman por escrito.</p>

      <h2 className="font-semibold mt-6 mb-1">Cotizaciones y reservas</h2>
      <p>Las cotizaciones tienen la vigencia que indican. Los precios y la disponibilidad pueden cambiar antes de firmar un contrato o realizar un pago.</p>

      <h2 className="font-semibold mt-6 mb-1">Cursos y productos digitales</h2>
      <p>Las condiciones de cada curso (fechas, cupos, precio y devoluciones) se muestran en su página antes de pagar.</p>

      <h2 className="font-semibold mt-6 mb-1">Uso de los datos</h2>
      <p>El tratamiento de tus datos personales se explica en nuestra <a className="text-accent" href="/privacidad">política de privacidad</a>.</p>

      <h2 className="font-semibold mt-6 mb-1">Contacto</h2>
      <p>{EMPRESA.nombre} · {EMPRESA.ciudad} · {EMPRESA.telefonoVisible} · {EMPRESA.sitio}</p>
    </main>
  )
}
