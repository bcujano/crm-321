// Datos ficticios de las empresas demo (docs/35 §5: «una demo nunca envía nada real»). La base solo acepta, en los leads de una
// empresa demo, teléfonos que empiezan con 999 (código de país que no existe) y correos @demo.invalid (dominio reservado que nunca
// entrega): migración 094. Aquí está la misma regla para el código: quien envía un WhatsApp, una plantilla o una llamada lo mira
// antes de gastar nada, y quien arma datos de demo los genera con estas funciones.

/** Prefijo de los teléfonos ficticios. */
export const PREFIJO_DEMO = '999'
/** Dominio de los correos ficticios. */
export const DOMINIO_DEMO = 'demo.invalid'

/** ¿Es un teléfono de demo (nunca existe de verdad)? */
export const esTelefonoDemo = (telefono: string | null | undefined) => !!telefono && telefono.replace(/\D/g, '').startsWith(PREFIJO_DEMO)

/** ¿Es un correo de demo? */
export const esCorreoDemo = (correo: string | null | undefined) => !!correo && correo.trim().toLowerCase().endsWith(`@${DOMINIO_DEMO}`)

/** Teléfono ficticio n.º `n` (siempre el mismo para el mismo n): «+999 0000 0001». */
export const telefonoDemo = (n: number) => `+${PREFIJO_DEMO} ${String(Math.abs(Math.trunc(n)) % 1e8).padStart(8, '0').replace(/(\d{4})(\d{4})/, '$1 $2')}`

/** Correo ficticio a partir de un nombre: «maria.lopez@demo.invalid». */
export const correoDemo = (nombre: string) => `${nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') || 'contacto'}@${DOMINIO_DEMO}`

/** Respuesta común de los envíos que se detienen por ser de demo: no es un error del canal, es la regla. */
export const ENVIO_DEMO = { ok: false as const, error: 'Teléfono ficticio de una empresa demo: no se envía nada real.', demo: true as const }
