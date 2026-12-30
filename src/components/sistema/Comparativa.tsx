// Suscripción vs sistema propio (plan Empresas): lo que las suscripciones no tienen y el sistema propio sí. Texto fijo de venta; los precios salen de los planes.
import { PRECIOS_BASE, dolares, type PreciosVitrina } from '@/lib/suscripciones/vitrina'
import { Check, Minus } from 'lucide-react'

type Celda = true | false | string
const FILAS: [string, Celda, Celda][] = [
  ['Tu marca, tu logo y tu dominio', 'Marca aiuda. INMO', true],
  ['Base de datos y servidores', 'Espacio propio dentro de la plataforma', 'Solo tuyos, aparte de todos'],
  ['Puesta en marcha', 'Tu cuenta lista en minutos', 'La instala nuestro equipo contigo'],
  ['Fábrica de reels y carruseles, con Higgsfield', 'Próximamente en la nube, con tus APIs (Leyenda)', 'En tu PC: costo casi cero'],
  ['Radar de referentes y medidor de viralidad', false, true],
  ['Academy y fábrica de cursos, ebooks y PDF por nivel', false, true],
  ['Clipping, yapping y calendario automático de contenido', false, true],
  ['Publicidad en Meta, diseño vectorial y landings', 'Con tus APIs y tu propia cuenta de Meta (Leyenda)', 'Con tus APIs o en tu PC'],
  ['Agente de redes (reemplaza ManyChat)', false, 'Incluido, instalado con tu Meta'],
  ['iAgente de WhatsApp con bandeja de conversaciones', 'Incluido en Leyenda: lo instalamos en 2 a 3 días', 'Incluido'],
  ['WhatsApp con tu propia Meta, sin instalación nuestra', 'Próximamente', 'Incluido'],
  ['Llamadas con IA, entrantes y salientes', false, true],
  ['Integraciones con tu web, portales o ERP', false, 'A la medida'],
  ['Agentes de IA con instrucciones propias', 'Los configuras en Leyenda', 'Totalmente tuyos'],
  ['Usuarios', 'Según el plan (1, 2, 10 o 25)', 'Sin tope'],
  ['Personalización', 'Desde tu sistema (Leyenda incluye 1 semana de ajustes)', 'A la medida: etapas, campos, reportes, agentes'],
  ['Actualizaciones y soporte', 'Automáticas · ayuda en línea y WhatsApp', 'Por versión y contrato con tiempos de respuesta'],
]
const Pinta = ({ v, destaca = false }: { v: Celda; destaca?: boolean }) =>
  v === true ? <Check size={18} className="mx-auto text-accent" /> : v === false ? <Minus size={18} className="mx-auto text-text-muted/40" /> : <span className={destaca ? 'font-medium text-text' : 'text-text-muted'}>{v}</span>

export default function Comparativa({ precios = PRECIOS_BASE }: { precios?: PreciosVitrina }) {
  const filas: typeof FILAS = [...FILAS, ['Precio', `Desde ${dolares(precios.basico)} al mes (y un demo gratis)`, `Desde ${dolares(precios.empresasInstalacion)} de instalación + desde ${dolares(precios.empresasMes)} al mes`]]
  return (
    <div data-rev className="overflow-x-auto rounded-3xl border border-border bg-surface">
      <table className="w-full min-w-[680px] text-sm">
        <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wider text-text-muted"><th className="px-5 py-4 font-medium">Qué necesitas</th><th className="px-4 py-4 font-medium">Suscripción</th><th className="px-4 py-4 font-medium text-accent">Sistema propio · Empresas</th></tr></thead>
        <tbody>
          {filas.map(([t, a, b]) => (
            <tr key={t} className="border-b border-border last:border-0">
              <td className="px-5 py-3.5 text-text">{t}</td>
              <td className="px-4 py-3.5 text-center sm:text-left"><Pinta v={a} /></td>
              <td className="bg-accent/5 px-4 py-3.5 text-center sm:text-left"><Pinta v={b} destaca /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
