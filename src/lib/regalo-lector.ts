// Datos que la persona dejó al abrir un regalo de un ebook (nombre y WhatsApp), guardados solo en SU navegador. Los regalos y las landings de
// los cursos viven en el mismo dominio (academy…): la landing a la que lleva un regalo los usa para llenar su formulario y no volver a pedirlos.
// Nunca viajan en la dirección (URL) ni salen del navegador por aquí. Solo para el navegador.
export const LLAVE_LECTOR = 'regalo-lector'
export interface LectorRegalo { nombre: string; telefono: string }

export function leerLector(): LectorRegalo | null {
  try {
    const g = JSON.parse(localStorage.getItem(LLAVE_LECTOR) || 'null') as Partial<LectorRegalo> | null
    return g && typeof g.nombre === 'string' && typeof g.telefono === 'string' ? { nombre: g.nombre, telefono: g.telefono } : null
  } catch { return null }
}

export function guardarLector(l: LectorRegalo) {
  try { localStorage.setItem(LLAVE_LECTOR, JSON.stringify(l)) } catch { /* modo privado */ }
}
