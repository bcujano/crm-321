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

/** Solo el dominio, para mostrarlo en mensajes («crm.ejemplo.com/ruta»). */
export const appHost = () => { try { return new URL(appUrl()).host } catch { return appUrl().replace(/^https?:\/\//, '') } }
