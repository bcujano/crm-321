// Datos de la empresa que opera este CRM: un solo lugar. Otra inmobiliaria cambia las variables de entorno, no el código.
// Los valores por defecto son los de 321 para que producción siga igual si no se define nada.

const sinBarra = (u: string) => u.replace(/\/+$/, '')

/** Dirección pública del CRM (landings, enlaces en WhatsApp, anuncios). */
export const appUrl = () => sinBarra(process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://crm.321archlab.com')

/** Dirección pública de la Academy. */
export const academyUrl = () => sinBarra(process.env.ACADEMY_URL || 'https://academy.321archlab.com')

/** Motor de contenido (postpro). */
export const postproUrl = () => sinBarra(process.env.POSTPRO_SERVICE_URL || process.env.NEXT_PUBLIC_POSTPRO_URL || 'https://postpro.321archlab.com')

/** Dirección de las landings; por defecto la misma del CRM. */
export const landingsUrl = () => sinBarra(process.env.LANDINGS_URL || appUrl())


/** Página pública de proyectos (fotos, modelos y «Arma el tuyo»): lo que se le envía al cliente en vez de carpetas de Drive. */
export const proyectosUrl = () => sinBarra(process.env.PROYECTOS_URL || `${appUrl()}/cargotectura`)

/** Solo el dominio, para mostrarlo en mensajes («crm.ejemplo.com/ruta»). */
export const appHost = () => { try { return new URL(appUrl()).host } catch { return appUrl().replace(/^https?:\/\//, '') } }

/**
 * Identidad de la empresa que usa el CRM. Son datos públicos (aparecen en PDF, landings y mensajes), por eso van en
 * variables NEXT_PUBLIC_*: se leen igual en servidor y navegador. Lo que no se defina queda con los valores de 321.
 */
export const EMPRESA = {
  nombre: process.env.NEXT_PUBLIC_EMPRESA_NOMBRE || '321 Soluciones Inmobiliarias',
  /** Nombre legal de la empresa (pie de página, cargos, contratos). */
  razonSocial: process.env.NEXT_PUBLIC_EMPRESA_RAZON_SOCIAL || '321 Soluciones Inmobiliarias S.A.S.',
  /** Nombre corto de marca, para logotipos de texto grande (landings). */
  marca: process.env.NEXT_PUBLIC_EMPRESA_MARCA || '321',
  ciudad: process.env.NEXT_PUBLIC_EMPRESA_CIUDAD || 'Quito, Ecuador',
  /** Solo dígitos con código de país, para enlaces wa.me. */
  whatsapp: (process.env.NEXT_PUBLIC_EMPRESA_WHATSAPP || '593963987124').replace(/\D/g, ''),
  /** Como se muestra impreso. */
  telefonoVisible: process.env.NEXT_PUBLIC_EMPRESA_TELEFONO_VISIBLE || '+593 963 987 124',
  sitio: process.env.NEXT_PUBLIC_EMPRESA_SITIO || 'www.321archlab.com',
  /** Quien atiende al cliente y cómo se le nombra en todos lados (Byron, 2026-11-03: nunca solo «constructor desde 2015»). */
  director: process.env.NEXT_PUBLIC_EMPRESA_DIRECTOR || 'CBR. Byron Cujano',
  /** Solo el nombre, sin título ni cargo (para frases simples: «agenda una videollamada con Byron Cujano»). */
  directorNombre: process.env.NEXT_PUBLIC_EMPRESA_DIRECTOR_NOMBRE || 'Byron Cujano',
  directorCargo: process.env.NEXT_PUBLIC_EMPRESA_DIRECTOR_CARGO || 'empresario, constructor y CEO de 321 Soluciones Inmobiliarias',
  /** Dato de apoyo (experiencia y licencia), nunca el titular. */
  directorApoyo: process.env.NEXT_PUBLIC_EMPRESA_DIRECTOR_APOYO || 'Construye desde 2015 y es corredor profesional de bienes raíces con licencia ACBR-B 280.',
}

/** WhatsApp de ventas que se da en redes (comentarios, DMs, palabra clave de los reels). Nunca el personal del dueño. */
export const whatsappRedes = () => (process.env.NEXT_PUBLIC_WHATSAPP_REDES || '593963970078').replace(/\D/g, '')

/** WhatsApp al que se avisa a dirección (alertas internas). */
export const telefonoDireccion = () => process.env.DIRECCION_TELEFONO || `+${EMPRESA.whatsapp}`
