// Precio según desde dónde entra la persona (Byron, 2026-12-29). Estados Unidos y Canadá: `precio_usa` del catálogo, en dólares y sin IVA.
// El resto: `precio_unitario` (+ IVA). El país lo pone Vercel en la cabecera: nunca se toma de lo que mande el navegador.
export const esMercadoUsa = (h: Headers) => ['US', 'CA'].includes(String(h.get('x-vercel-ip-country') || '').toUpperCase())
