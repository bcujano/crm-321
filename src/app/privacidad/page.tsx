import { EMPRESA } from '@/lib/empresa'

export const metadata = { title: `Política de privacidad · ${EMPRESA.nombre}` }

const CORREO = process.env.NEXT_PUBLIC_EMPRESA_CORREO || ''

export default function Privacidad() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 text-sm leading-relaxed text-text">
      <h1 className="text-2xl font-bold mb-1">Política de privacidad</h1>
      <p className="text-text-muted mb-6">{EMPRESA.nombre} · {EMPRESA.ciudad}</p>

      <h2 className="font-semibold mt-6 mb-1">Quién usa tus datos</h2>
      <p>{EMPRESA.nombre} es la responsable de los datos personales que nos entregas, conforme a la Ley Orgánica de Protección de Datos Personales de Ecuador.</p>

      <h2 className="font-semibold mt-6 mb-1">Qué datos guardamos</h2>
      <p>Nombre, teléfono, correo, lo que nos cuentas sobre el inmueble o proyecto que te interesa, el historial de mensajes y llamadas contigo, y datos técnicos de navegación (por ejemplo, cómo llegaste desde un anuncio) cuando haces clic en nuestra publicidad.</p>

      <h2 className="font-semibold mt-6 mb-1">Cómo medimos las visitas a nuestras páginas</h2>
      <p>En nuestras páginas públicas registramos cada visita: de qué red o anuncio llegaste, ciudad y país aproximados (calculados a partir de la conexión; no guardamos tu dirección IP), tipo de equipo y navegador, qué secciones viste, cuánto tiempo y qué botones tocaste. Tu navegador guarda un identificador al azar para reconocer si vuelves. Si te registras, esas visitas quedan asociadas a tu nombre. También usamos el Pixel de Meta, que guarda cookies para medir nuestros anuncios. Puedes borrar estos datos de tu navegador cuando quieras y pedirnos que eliminemos los tuyos.</p>

      <h2 className="font-semibold mt-6 mb-1">Para qué los usamos</h2>
      <p>Para responderte, enviarte información y cotizaciones, agendar citas, gestionar tu compra o inscripción y mejorar nuestro servicio. Algunas llamadas se graban para revisar la calidad de la atención; te avisamos al inicio de la llamada.</p>

      <h2 className="font-semibold mt-6 mb-1">Con quién los compartimos</h2>
      <p>Solo con proveedores que nos ayudan a operar (alojamiento, mensajería por WhatsApp, telefonía, pagos y publicidad digital), bajo obligación de confidencialidad. No vendemos tus datos.</p>

      <h2 className="font-semibold mt-6 mb-1">Tus derechos</h2>
      <p>Puedes pedir en cualquier momento acceder a tus datos, corregirlos, eliminarlos, oponerte a su uso o retirar tu consentimiento{CORREO ? <>, escribiendo a <a className="text-accent" href={`mailto:${CORREO}`}>{CORREO}</a></> : <>, escribiéndonos por WhatsApp al {EMPRESA.telefonoVisible}</>}. Respondemos en un máximo de 15 días.</p>

      <h2 className="font-semibold mt-6 mb-1">Por cuánto tiempo</h2>
      <p>Mientras mantengamos una relación contigo o lo exija la ley. Después los eliminamos o anonimizamos.</p>

      <h2 className="font-semibold mt-6 mb-1">Cambios</h2>
      <p>Si esta política cambia, publicaremos la nueva versión en esta misma página.</p>
    </main>
  )
}
