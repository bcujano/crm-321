// Estudio de ebooks: números y revisión de calidad del libro. Todo es CUENTA sobre lo que el libro ya tiene (regla C): nada lo estima un modelo.
// Se usa en el navegador (panel del libro, Calidad) y en el servidor (lista). No importa nada del servidor.
import { analizarLibro } from './humanidad'
import { NIVELES_LIBRO, type Bloque, type CapituloLibro, type LibroFila } from './tipos'

const contar = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0)

export function palabrasBloque(b: Bloque): number {
  switch (b.t) {
    case 'p': case 'h': return contar(b.texto)
    case 'lista': case 'checklist': case 'pasos': return b.items.reduce((a, x) => a + contar(x), 0) + (b.t === 'pasos' ? contar(b.titulo || '') : 0)
    case 'destacado': return contar(b.texto) + contar(b.titulo || '')
    case 'cita': return contar(b.texto)
    case 'cifras': return b.items.reduce((a, x) => a + contar(x.etiqueta), 0)
    case 'grafico': return contar(b.titulo)
    case 'tabla': return b.filas.reduce((a, f) => a + f.reduce((z, c) => z + contar(c), 0), 0)
    case 'caso': return contar(b.contexto) + contar(b.accion) + contar(b.resultado) + contar(b.aprendizaje)
    case 'ejercicio': return contar(b.consigna)
    case 'imagen': return 0
    case 'boton': return 0
  }
}
export const palabrasCapitulo = (c: CapituloLibro) => contar(c.bajada) + c.bloques.reduce((a, b) => a + palabrasBloque(b), 0)

const PALABRAS_POR_PAGINA = 230 // página de lectura 4×6 in con ilustraciones y espacios; sirve para planear, el número exacto sale al maquetar
export const MINUTOS_POR_1000 = 4.5 // lectura de no ficción: ~220 palabras por minuto

export interface Numeros {
  capitulos: number; redactados: number; palabras: number; minutos: number; paginas_aprox: number
  por_capitulo: { palabras: number; redactado: boolean; bloques: number; con_ejercicio: boolean; con_caso: boolean; con_imagen: boolean }[]
  datos_aprobados: number; datos_total: number; fuentes: number
}

export function numerosDe(f: Pick<LibroFila, 'capitulos' | 'hechos' | 'extras'>): Numeros {
  const por = f.capitulos.map((c) => ({ palabras: palabrasCapitulo(c), redactado: c.redactado, bloques: c.bloques.length, con_ejercicio: c.bloques.some((b) => b.t === 'ejercicio'), con_caso: c.bloques.some((b) => b.t === 'caso'), con_imagen: !!c.imagen_url || c.bloques.some((b) => b.t === 'imagen') }))
  const extra = contar(f.extras?.introduccion || '') + contar(f.extras?.cierre || '') + contar(f.extras?.contraportada || '') + (f.extras?.glosario || []).reduce((a, g) => a + contar(g.termino) + contar(g.definicion), 0)
  const palabras = por.reduce((a, c) => a + c.palabras, 0) + extra
  const hechos = f.hechos || []
  return {
    capitulos: f.capitulos.length, redactados: f.capitulos.filter((c) => c.redactado).length, palabras,
    minutos: Math.max(0, Math.round((palabras / 1000) * MINUTOS_POR_1000 * 10) / 10), paginas_aprox: Math.ceil(palabras / PALABRAS_POR_PAGINA) + (f.capitulos.length ? 6 + f.capitulos.length : 0),
    por_capitulo: por, datos_aprobados: hechos.filter((h) => h.aprobado).length, datos_total: hechos.length, fuentes: new Set(hechos.filter((h) => h.aprobado).map((h) => h.url)).size,
  }
}

export type PestanaLibro = 'idea' | 'esquema' | 'datos' | 'escribir' | 'diseno' | 'regalos' | 'calidad' | 'publicar'
export interface ItemCalidad { id: string; nivel: 'ok' | 'aviso' | 'falta'; texto: string; ir?: PestanaLibro; capitulo?: number }

/** Revisión antes de publicar. «falta» bloquea publicar con confianza; «aviso» conviene mirarlo; «ok» está bien. */
export function revisarCalidad(f: LibroFila): ItemCalidad[] {
  const n = numerosDe(f), b = f.brief, nivel = NIVELES_LIBRO[b.nivel], out: ItemCalidad[] = []
  const add = (id: string, ok: boolean, nivelFalla: 'aviso' | 'falta', okTxt: string, malTxt: string, ir?: PestanaLibro, capitulo?: number) => out.push({ id, nivel: ok ? 'ok' : nivelFalla, texto: ok ? okTxt : malTxt, ir, capitulo })

  add('esquema', !!f.esquema && f.capitulos.length >= 4, 'falta', 'El libro tiene su esquema de capítulos.', 'Falta armar el esquema de capítulos.', 'idea')
  add('redactados', n.capitulos > 0 && n.redactados === n.capitulos, 'falta', `Los ${n.capitulos} capítulos están redactados.`, `Faltan ${n.capitulos - n.redactados} capítulos por redactar.`, 'escribir', f.capitulos.findIndex((c) => !c.redactado))
  // Largo por capítulo: dentro de ±40 % del objetivo del nivel
  f.capitulos.forEach((c, i) => {
    if (!c.redactado) return
    const p = n.por_capitulo[i].palabras
    if (p < nivel.palabras * 0.6) out.push({ id: `corto-${i}`, nivel: 'aviso', texto: `El capítulo ${i + 1} («${c.titulo}») tiene ${p} palabras; el nivel ${nivel.nombre} apunta a unas ${nivel.palabras}.`, ir: 'escribir', capitulo: i })
    else if (p > nivel.palabras * 1.9) out.push({ id: `largo-${i}`, nivel: 'aviso', texto: `El capítulo ${i + 1} («${c.titulo}») tiene ${p} palabras, mucho más que las ${nivel.palabras} del nivel ${nivel.nombre}: quizá convenga dividirlo.`, ir: 'escribir', capitulo: i })
    if (b.nivel >= 3 && !n.por_capitulo[i].con_ejercicio) out.push({ id: `sin-ejercicio-${i}`, nivel: 'aviso', texto: `El capítulo ${i + 1} no tiene ejercicio: los libros que se aplican se recuerdan más.`, ir: 'escribir', capitulo: i })
    if (b.imagenes && !c.imagen_url) out.push({ id: `sin-imagen-${i}`, nivel: 'aviso', texto: `El capítulo ${i + 1} no tiene ilustración de apertura (la pediste en la idea).`, ir: 'escribir', capitulo: i })
  })
  const titulos = f.capitulos.map((c) => c.titulo.trim().toLowerCase())
  if (new Set(titulos).size !== titulos.length) out.push({ id: 'titulos-repetidos', nivel: 'aviso', texto: 'Hay capítulos con el mismo título.', ir: 'esquema' })
  // Humanidad del texto (muletillas, ritmo, detalle concreto)
  if (n.redactados) {
    const h = analizarLibro(f.capitulos)
    add('humanidad', h.global >= 75, 'aviso', `El texto suena a una persona (Humanidad ${h.global}/100).`, `El texto suena a plantilla en varios pasajes (Humanidad ${h.global}/100): quita muletillas y agrega tus casos.`, 'calidad')
    h.porCapitulo.forEach((a, i) => { if (f.capitulos[i]?.redactado && a.palabras >= 60 && a.puntaje < 60) out.push({ id: `humanidad-${i}`, nivel: 'aviso', texto: `El capítulo ${i + 1} suena a plantilla (${a.puntaje}/100): ${a.motivos[0]?.toLowerCase() || 'revisa el ritmo'}.`, ir: 'escribir', capitulo: i }) })
  }
  // Datos y fuentes (regla C y F)
  const sinComprobar = (f.hechos || []).filter((h) => h.aprobado && h.verificado !== true)
  add('datos-comprobados', sinComprobar.length === 0, 'aviso', n.datos_aprobados ? `Los ${n.datos_aprobados} datos aprobados están comprobados en su fuente o son tuyos.` : 'No hay datos aprobados: el libro se escribe sin estadísticas (es lo correcto si no hay datos).', `Hay ${sinComprobar.length} dato(s) aprobado(s) que el sistema no pudo comprobar en su página: ábrelos y confírmalos tú.`, 'datos')
  const rechazados = (f.hechos || []).filter((h) => h.aprobado && h.verificado === false)
  if (rechazados.length) out.push({ id: 'datos-no-aparecen', nivel: 'falta', texto: `${rechazados.length} dato(s) aprobado(s) NO aparecen en la página que citan. Quítalos o corrígelos.`, ir: 'datos' })
  const ilustrativos = f.capitulos.reduce((a, c) => a + c.bloques.filter((x) => x.t === 'caso' && x.tipo === 'ilustrativo').length, 0)
  if (ilustrativos) out.push({ id: 'casos-ilustrativos', nivel: 'ok', texto: `${ilustrativos} caso(s) están rotulados como «ilustrativo» en la página (no se presentan como reales).`, ir: 'escribir' })
  // Textos de apertura y cierre
  const ex = f.extras || {}
  add('extras', !!(ex.introduccion && ex.cierre && ex.contraportada), 'falta', 'Bienvenida, cierre y contraportada redactados.', 'Faltan la bienvenida, el cierre o la contraportada.', 'publicar')
  if (b.nivel >= 3) add('glosario', (ex.glosario || []).length >= 6, 'aviso', `El glosario tiene ${(ex.glosario || []).length} términos.`, 'El glosario está vacío o es muy corto (nivel Pro y Premium lo incluyen).', 'publicar')
  // Autoría y llamada a la acción
  add('autor', !!(b.autor_nombre && b.autor_bio), 'aviso', 'El autor tiene nombre y biografía.', 'Faltan el nombre o la biografía del autor (la página «Sobre el autor» sale vacía).', 'idea')
  add('cta', !!(b.cta_texto), 'aviso', 'El libro termina con una acción clara para el lector.', 'No definiste qué hará el lector al terminar (botón final).', 'idea')
  // Ficha de venta
  const v = ex.pro?.venta || {}
  add('venta-titulo', !!(v.titulo_venta || f.titulo), 'aviso', 'Hay título para vender el libro.', 'Falta el título de venta.', 'publicar')
  add('venta-descripcion', (v.descripcion || '').length >= 300, 'aviso', 'La descripción de venta tiene el largo recomendado.', 'La descripción de venta es corta (menos de 300 caracteres): en las tiendas pesa mucho.', 'publicar')
  add('venta-claves', (v.palabras_clave || []).length >= 5, 'aviso', `Hay ${(v.palabras_clave || []).length} palabras clave.`, 'Amazon KDP admite 7 palabras clave; tienes menos de 5.', 'publicar')
  // Archivos
  add('archivos', (f.archivos || []).length > 0, 'aviso', 'Ya generaste los archivos definitivos.', 'Todavía no generaste los archivos definitivos.', 'publicar')
  return out
}

export function puntajeCalidad(items: ItemCalidad[]) {
  const total = items.filter((i) => !i.id.startsWith('casos-')).length || 1
  const peso = (i: ItemCalidad) => (i.nivel === 'ok' ? 1 : i.nivel === 'aviso' ? 0.5 : 0)
  return Math.round((items.filter((i) => !i.id.startsWith('casos-')).reduce((a, i) => a + peso(i), 0) / total) * 100)
}
