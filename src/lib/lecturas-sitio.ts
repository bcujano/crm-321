// Lecturas del panel del sitio web (regla B): qué decisión sale del estado del sitio. Todo es una cuenta sobre lo guardado.
import type { Lectura } from '@/lib/hoy-lectura'
import type { Contenido, Falta } from '@/lib/sitio/esquema'
import type { Mapa } from '@/lib/sitio/mapa'

/** Lecturas del mapa de enlaces: qué destino queda suelto, qué no mide y a dónde no lleva el sitio. Cuentas sobre el mapa. */
export function lecturasMapa(m: Mapa): Lectura[] {
  const out: Lectura[] = []
  const llegan = new Set(m.enlaces.filter((e) => e.de !== e.a).map((e) => e.a))
  const privados = new Set(['obra', 'admin'])
  const vacio = (n: Mapa['nodos'][number]) => !!n.items && !n.items.length   // p. ej. landings: hoy ninguna publicada
  const sueltas = m.nodos.filter((n) => n.columna === 'pagina' && !privados.has(n.id) && !vacio(n) && !llegan.has(n.id))
  if (sueltas.length) out.push({
    titulo: `${sueltas.length} ${sueltas.length === 1 ? 'página pública no recibe' : 'páginas públicas no reciben'} enlaces de ninguna otra`,
    texto: `${sueltas.map((n) => n.nombre).join(', ')}: solo se llega con el enlace directo (anuncio, mensaje o bio). Si deben venderse, conviene ponerlas en Todo 321 del sitio.`,
    fuente: 'Enlaces entre las páginas públicas', tono: 'oportunidad', para: 'Marketing',
    cruzar: { texto: 'Todo 321 en este panel', href: '/marketing/sitio-web' },
  })
  const de321 = m.nodos.filter((n) => (n.marca === '321' || n.marca === '321 Cargotectura') && n.columna === 'pagina' && !privados.has(n.id) && !vacio(n))
  const desdeSitio = new Set(m.enlaces.filter((e) => e.de === 'sitio').map((e) => e.a))
  const faltan = de321.filter((n) => !desdeSitio.has(n.id))
  if (faltan.length) out.push({
    titulo: `El sitio de 321 no lleva a ${faltan.length} ${faltan.length === 1 ? 'destino propio' : 'destinos propios'}`,
    texto: `${faltan.map((n) => n.nombre).join(', ')}. El sitio es la puerta de todo lo de 321: lo que no está ahí, el visitante no lo encuentra.`,
    fuente: 'Enlaces publicados del sitio comparados con las páginas de 321', tono: 'alerta', para: 'Marketing',
  })
  const sinPixel = de321.filter((n) => n.pixel === false)
  if (sinPixel.length) out.push({
    titulo: `${sinPixel.length} ${sinPixel.length === 1 ? 'página de 321 no mide' : 'páginas de 321 no miden'} visitas para los anuncios`,
    texto: `${sinPixel.map((n) => n.nombre).join(', ')}: quien entra ahí no se puede volver a alcanzar con publicidad ni contar como resultado de una campaña.`,
    fuente: 'Páginas sin el Pixel de Meta', tono: 'dato', para: 'Publicidad',
    cruzar: { texto: 'Anuncios', href: '/ads-manager' },
  })
  const vuelven = new Set(m.enlaces.filter((e) => e.a === 'sitio').map((e) => e.de))
  if (de321.length && !de321.some((n) => vuelven.has(n.id))) out.push({
    titulo: 'Ninguna página de 321 lleva de vuelta al sitio',
    texto: 'Cargotectura, el catálogo y la calculadora terminan en WhatsApp. Un enlace de vuelta al sitio deja que el visitante conozca el resto de lo que hace 321.',
    fuente: 'Enlaces que llegan al sitio', tono: 'oportunidad', para: 'Marketing',
  })
  return out
}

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
