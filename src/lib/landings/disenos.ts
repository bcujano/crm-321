// Los 10 diseños de las landings. Cada uno es otra estructura, otra tipografía y otra experiencia (no el mismo diseño con otros colores), como en Academy.
// Son independientes del ÁNGULO (qué se quiere lograr: vender unidades, levantar fondos, presentar un proyecto…): cualquier ángulo se puede vestir con cualquier diseño.
export const DISENOS: { id: string; nombre: string; descripcion: string }[] = [
  { id: 'editorial', nombre: 'Editorial', descripcion: 'Revista impresa: titular enorme, ficha con precio, letra capital y preguntas como entrevista. Transmite seriedad.' },
  { id: 'conversion', nombre: 'Alta conversión', descripcion: 'Embudo directo: formulario en la primera pantalla, cinta de beneficios, pasos y WhatsApp flotante. Ideal para anuncios.' },
  { id: 'minimalista', nombre: 'Minimalista', descripcion: 'Estilo suizo: retícula limpia, cifras grandes y un solo color. Ideal para propiedades y proyectos de diseño.' },
  { id: 'lujo', nombre: 'Lujo', descripcion: 'Negro y dorado, serif elegante, foto a sangre y panel de compra. Para proyectos y propiedades premium.' },
  { id: 'corporativo', nombre: 'Corporativo', descripcion: 'Propuesta ejecutiva: navegación por secciones, ficha técnica y tablas. Ideal para inversionistas y empresas.' },
  { id: 'aurora', nombre: 'Aurora', descripcion: 'Lanzamiento tecnológico: fondo oscuro con luz suave, foto en ventana y cuadrícula bento. Para proyectos de nueva generación.' },
  { id: 'vibrante', nombre: 'Vibrante', descripcion: 'Pop de redes: bordes gruesos, polaroids y stickers. Para primera vivienda, lofts y proyectos jóvenes.' },
  { id: 'kraft', nombre: 'Kraft', descripcion: 'Cuaderno de taller: papel kraft, cinta adhesiva y notas a mano. Para construcción con containers y proyectos a medida.' },
  { id: 'tecnologico', nombre: 'Tecnológico', descripcion: 'Consola de ingeniería: terminal, árbol de archivos y pruebas que pasan. Para construcción industrializada y proptech.' },
  { id: 'sereno', nombre: 'Sereno', descripcion: 'Lectura tranquila en una columna, verdes suaves y mucho aire. Para casas de campo y proyectos sostenibles.' },
]
export const esDiseno = (id: string) => DISENOS.some((d) => d.id === id)
