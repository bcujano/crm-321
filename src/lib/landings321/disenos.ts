// Diseños disponibles para las landings de 321. Cada uno es otra estructura y otra tipografía (no el mismo diseño con otros colores), como en Academy.
// Los demás estilos de Academy (Lujo, Corporativo, Aurora, Vibrante, Kraft, Tecnológico, Sereno) se irán portando: ver docs/21-landings-321.md.
export const DISENOS_321: { id: string; nombre: string; descripcion: string }[] = [
  { id: 'editorial', nombre: 'Editorial claro', descripcion: 'Revista impresa: titular enorme, ficha con precio, letra capital y preguntas como entrevista. Transmite seriedad.' },
  { id: 'conversion', nombre: 'Alta conversión', descripcion: 'Embudo directo: formulario en la primera pantalla, cinta de beneficios, pasos y WhatsApp flotante. Ideal para anuncios.' },
  { id: 'minimalista', nombre: 'Minimalista suizo', descripcion: 'Retícula limpia, cifras grandes y un solo color. Ideal para propiedades y proyectos de diseño.' },
]
export const esDiseno321 = (id: string) => DISENOS_321.some((d) => d.id === id)
