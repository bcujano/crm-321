// Ventana de envío del seguimiento automático (hora de Ecuador). Debe coincidir con el nodo «Horario Laboral» del flujo de n8n «Seguimiento Automatico 321 V6.1».
// Oleada de la tarde (2026-10-23, pedido de Byron): sale a las 19:00 y puede llegar hasta ~21:30; se envía de 8:00 a 22:00.
export const HORA_INICIO_ENVIO = 8
export const HORA_FIN_ENVIO = 22

const ECUADOR_UTC = -5
/** Hora actual de Ecuador (0-23). */
export const horaEcuador = (d = new Date()) => (d.getUTCHours() + 24 + ECUADOR_UTC) % 24
export const ventanaAbierta = (d = new Date()) => { const h = horaEcuador(d); return h >= HORA_INICIO_ENVIO && h < HORA_FIN_ENVIO }

/** Próxima oleada de inscripción: 9:00 y 19:00 de Ecuador (14:00 y 00:00 UTC). */
export function proximaOleada(d = new Date()) {
  const horas = [0, 14]   // UTC
  for (let k = 0; k < 3; k++) for (const h of horas) { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + k, h, 0, 0)); if (x > d) return x }
  return d
}
