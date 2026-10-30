// Lecturas del panel del sitio web (regla B): qué decisión sale del estado del sitio. Todo es una cuenta sobre lo guardado.
import type { Lectura } from '@/lib/hoy-lectura'
import type { Contenido, Falta } from '@/lib/sitio/esquema'

export function lecturasSitio(borrador: Contenido, falta: Falta[], publicado: boolean, sinPublicar: boolean): Lectura[] {
  const out: Lectura[] = []
  const negocios = (borrador.negocios?.items || []) as Record<string, unknown>[]
  const conLanding = negocios.filter((n) => n.landing_publicada).length
  if (sinPublicar) out.push({
    titulo: publicado ? 'Hay cambios que el público todavía no ve' : 'El sitio aún no está publicado',
    texto: publicado ? 'Lo que guardaste está en el borrador. Revísalo y publica cuando esté listo, o descarta para volver a lo publicado.' : 'Todo lo de esta pantalla está en borrador. Cuando el dominio apunte al sitio, publica para que se vea.',
    fuente: 'Diferencia entre el borrador y la versión publicada', tono: 'alerta', para: 'Quien administra el sitio',
  })
  if (falta.length) out.push({
    titulo: `${falta.length} ${falta.length === 1 ? 'cosa pendiente' : 'cosas pendientes'} antes de que el sitio luzca completo`,
    texto: 'Las cifras que faltan no se muestran (el sitio nunca las rellena) y las fotos que faltan usan una provisional. La lista exacta está en Resumen.',
    fuente: 'Revisión automática del borrador', tono: 'dato', para: 'Gerencia y marketing',
    cruzar: { texto: 'Fotos de obra en Obras', href: '/obras' },
  })
  if (negocios.length && conLanding < negocios.length) out.push({
    titulo: `${negocios.length - conLanding} de ${negocios.length} negocios todavía llevan a WhatsApp en vez de a su landing`,
    texto: 'Cada landing publicada explica el negocio con precios, tiempos y calculadora, y el cliente llega al WhatsApp sabiendo qué pedir.',
    fuente: 'Negocios con «Landing publicada» marcada', tono: 'oportunidad', para: 'Ventas',
    cruzar: { texto: 'Landings de proyectos', href: '/marketing/landings' },
  })
  return out
}
