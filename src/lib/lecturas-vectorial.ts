// Lecturas del generador de piezas (regla B). Cada una es una cuenta sobre la pieza que se está armando; ninguna la escribe un modelo.
import type { Lectura } from './hoy-lectura'
import { contraste } from './vectorial/color'
import type { DatosAnuncio, FormatoId, MarcaVec, PlantillaId } from './vectorial/tipos'

export function lecturasPieza(p: { plantilla: PlantillaId; formato: FormatoId; marca: MarcaVec; datos: DatosAnuncio; avisos: string[] }): Lectura[] {
  const c: Lectura[] = []
  const palabras = (p.datos.titular || '').trim().split(/\s+/).filter(Boolean).length
  if (palabras > 9) c.push({
    titulo: `El titular tiene ${palabras} palabras: se lee peor en el celular`,
    texto: 'Un titular de 9 palabras o menos se lee completo en menos de dos segundos. Si tienes más que decir, pásalo al subtítulo.',
    fuente: 'Conteo de palabras del titular de esta pieza y la regla «titular corto» del conocimiento de diseño.', tono: 'alerta', para: 'Quien arma la pieza',
  })
  const ct = contraste(p.marca.texto, p.marca.fondo)
  if (/^#[0-9a-f]{6}$/i.test(p.marca.texto) && /^#[0-9a-f]{6}$/i.test(p.marca.fondo) && ct < 4.5) c.push({
    titulo: 'El texto casi se confunde con el fondo',
    texto: 'Cambia el color del texto o del fondo hasta que el contraste pase de 4,5; si no, en un celular con poca luz no se lee.',
    fuente: `Contraste calculado entre los colores elegidos: ${ct.toFixed(1)} a 1.`, tono: 'alerta', para: 'Quien arma la pieza',
  })
  if (!p.datos.cta?.trim()) c.push({
    titulo: 'La pieza no tiene botón',
    texto: 'Sin una acción clara la gente mira y sigue. Agrega un botón con verbo y destino, por ejemplo «Escríbenos por WhatsApp».',
    fuente: 'La pieza no tiene texto de botón.', tono: 'alerta', para: 'Quien arma la pieza',
  })
  if (p.formato === 'historia') c.push({
    titulo: 'Esta pieza es para Stories y Reels: sácala también cuadrada o vertical',
    texto: 'La historia deja libre el 14 % de arriba y de abajo, así que el contenido queda más chico. Para el feed rinde más el formato vertical 4:5. Usa «Descargar los 3 formatos» y súbelos juntos en el anuncio.',
    fuente: 'Formato elegido y medidas de zona segura de Meta.', tono: 'dato', para: 'Marketing', cruzar: { texto: 'Lleva las piezas a Publicidad', href: '/marketing/publicidad' },
  })
  if (p.datos.precio && p.datos.nota_precio && /recargo/i.test(p.datos.nota_precio)) c.push({
    titulo: 'La nota del precio dice «recargo»',
    texto: 'Se presenta el efectivo o la transferencia como descuento, no la tarjeta como recargo. Cámbialo antes de publicar.',
    fuente: 'Texto de la nota de precio de esta pieza y la decisión de precio publicado = tarjeta.', tono: 'alerta', para: 'Quien arma la pieza',
  })
  for (const a of p.avisos) c.push({ titulo: a, texto: 'Corrígelo y la vista previa se actualiza sola.', fuente: 'Revisión automática al dibujar la pieza.', tono: 'alerta', para: 'Quien arma la pieza' })
  return c
}
