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

      <h2 className="font-semibold mt-6 mb-1">Suscripción al sistema</h2>
      <p>Quien contrata el sistema paga el plan elegido cada mes o cada año, según haya escogido, por el precio que vio al registrarse (un cambio posterior de precios no lo afecta mientras no cambie de plan). Con PayPal, el cobro es automático en cada fecha de renovación y se puede cancelar en cualquier momento desde PayPal o desde «Mi suscripción». Con tarjeta (PayPhone) o transferencia, el sistema muestra el enlace de pago antes de cada vencimiento.</p>
      <p className="mt-2">Si el pago no se recibe en la fecha de vencimiento, la cuenta sigue funcionando con un aviso durante 5 días; pasado ese plazo se suspende hasta que se pague. La suspensión no borra datos. Quien pide la baja sigue usando el sistema hasta el final del período ya pagado y no se le vuelve a cobrar. Los períodos ya pagados no se reembolsan, salvo error de cobro. En cualquier momento, incluso con la cuenta suspendida o cancelada, el administrador puede exportar los datos de su empresa desde «Mi suscripción».</p>
      <p className="mt-2">Los datos de cada empresa están separados de los de las demás y solo los ve su personal autorizado. La empresa que contrata es la responsable de los datos de sus propios clientes; nosotros los tratamos por su encargo, únicamente para prestar el servicio.</p>

      <h2 className="font-semibold mt-6 mb-1">Uso de los datos</h2>
      <p>El tratamiento de tus datos personales se explica en nuestra <a className="text-accent" href="/privacidad">política de privacidad</a>.</p>

      <h2 className="font-semibold mt-6 mb-1">Contacto</h2>
      <p>{EMPRESA.nombre} · {EMPRESA.ciudad} · {EMPRESA.telefonoVisible} · {EMPRESA.sitio}</p>
    </main>
  )
}
