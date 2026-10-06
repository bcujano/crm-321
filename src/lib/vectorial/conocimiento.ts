// Conocimiento de diseño de piezas vectoriales para anuncios. Es la ÚNICA fuente: lo lee la pantalla (lecturas), lo cumplen las
// plantillas (plantillas.ts) y lo recibe cualquier IA del sistema que redacte o proponga piezas (`promptDiseno()`).
// Documento hermano para personas: docs/16-diseno-vectorial.md. Si cambia una regla, cámbiala aquí y en el documento.

export interface ReglaDiseno { id: string; regla: string; porque: string }

export const REGLAS_DISENO: ReglaDiseno[] = [
  { id: 'una-idea', regla: 'Una pieza = una idea = una acción. Un titular, una cifra o un precio protagonista, y un solo botón.', porque: 'El feed se mira en menos de 2 segundos; dos mensajes compiten y ninguno gana.' },
  { id: 'jerarquia', regla: 'Tres niveles: 1) titular o cifra (lo más grande), 2) precio o dato de apoyo, 3) botón. Todo lo demás es secundario y más pequeño.', porque: 'El ojo recorre de lo más grande a lo más pequeño; si todo pesa igual no se lee nada.' },
  { id: 'titular', regla: 'Titular de 9 palabras o menos (máx. 70 caracteres), que empiece por el beneficio o por un verbo. Sin signos de exclamación seguidos ni frases en mayúsculas.', porque: 'Un titular corto se lee completo en el celular; el beneficio concreto vende más que el nombre del producto.' },
  { id: 'contraste', regla: 'Contraste mínimo 4,5:1 entre texto y fondo (el sistema lo calcula y avisa). Máximo 2 tipografías y 3 colores: fondo, texto y acento.', porque: 'Un texto que no se distingue no existe; pocos colores dan marca reconocible.' },
  { id: 'sin-texto-sobre-foto', regla: 'Nunca letras sobre una foto: la foto va sola en su zona y el texto sobre fondo plano.', porque: 'Decisión de marca (Byron, 2026-10-04): el texto sobre foto pierde legibilidad y ensucia ambas cosas.' },
  { id: 'zona-segura', regla: 'En historias y reels (1080×1920) no va texto en el 14 % superior ni inferior (270 px): ahí Meta pone su perfil y sus botones. En feed, margen de 76 px a cada lado.', porque: 'Lo que cae bajo la interfaz de Meta se tapa o se corta.' },
  { id: 'boton', regla: 'Un solo botón, con verbo y destino: «Escríbenos por WhatsApp», «Reserva tu lugar». Nunca «Click aquí».', porque: 'Decirle a la persona qué pasa al tocar sube la respuesta. En este sistema el contacto lo inicia la persona (WhatsApp primero).' },
  { id: 'numeros-reales', regla: 'Ningún número lo escribe la IA: precios, fechas, cupos y días salen de la base de datos. Una cifra de impacto siempre lleva su fuente visible; sin fuente no se genera.', porque: 'Reglas C y F del sistema: un dato inventado o sin origen destruye la confianza.' },
  { id: 'precio', regla: 'El precio publicado es el que paga la persona con tarjeta; el efectivo o la transferencia se presenta como descuento. Nunca la palabra «recargo».', porque: 'Decisión de Byron: el publicado manda y el efectivo es un beneficio.' },
  { id: 'vectorial', regla: 'Todo se dibuja con formas simples y el texto se convierte en trazados; sin sombras ni efectos de imagen. Se exporta a PNG 1080 px de ancho (JPG/PNG es lo que Meta acepta) y el SVG queda editable.', porque: 'El vector se ve nítido en cualquier tamaño y se puede cambiar el texto sin rehacer la pieza.' },
  { id: 'variantes', regla: 'Para probar: 3 titulares distintos × los formatos que se usen, con la misma estructura. Cambiar una sola cosa por prueba.', porque: 'Solo así se sabe qué funcionó.' },
  { id: 'estilo', regla: 'La pieza usa uno de los 10 estilos de las landings (misma paleta, tipografía y carácter): el anuncio y la página de destino deben parecer de la misma marca.', porque: 'La coherencia entre el anuncio y la landing sube la confianza y la conversión.' },
  { id: 'foto-foco', regla: 'Las fotos de personas se anclan arriba (que no se corte la cara); las de edificios, productos y espacios, al centro. Nunca un flyer con letras como foto.', porque: 'Un recorte que corta el rostro o muestra solo cielo desperdicia la foto.' },
  { id: 'idioma', regla: 'Español neutro con tildes y ñ, tuteo, sin jerga técnica: «tu negocio», no «tu funnel».', porque: 'Regla D: se escribe para quien lo lee, no para quien lo construyó.' },
]

/** Bloque de reglas para el mensaje de sistema de cualquier IA que proponga textos de piezas. */
export function promptDiseno(): string {
  return 'REGLAS DE DISEÑO DE PIEZAS (obligatorias):\n' + REGLAS_DISENO.map((r, i) => `${i + 1}. ${r.regla}`).join('\n')
    + '\nTú SOLO redactas textos cortos. No escribas precios, montos, fechas, cupos ni porcentajes: el sistema los coloca desde la base de datos. No uses la palabra «recargo». No prometas resultados garantizados.'
}
