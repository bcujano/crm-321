// Semillas de la Biblioteca del Estudio: recetas de prompts y estilos/plantillas que trae el sistema. Son puntos de partida editables:
// nada de esto es obligatorio y el agente solo usa lo que se adjunta. Lo propio de Byron vive en la tabla estudio_biblioteca.

export interface ItemBiblioteca {
  id: string
  tipo: 'prompt' | 'estilo' | 'plantilla' | 'elemento' | 'sonido' | 'personaje' | 'marca' | 'archivo' | 'planta_real'
  motor: 'hyperframes' | 'remotion' | 'ambos'
  nombre: string
  descripcion?: string | null
  contenido: { texto?: string; url?: string; colores?: string[]; fuentes?: string[]; clase?: string; [k: string]: unknown }
  preview_url?: string | null
  tags?: string[]
  favorito?: boolean
  origen?: 'propio' | 'sistema'
}

const p = (id: string, nombre: string, descripcion: string, texto: string, tags: string[]): ItemBiblioteca =>
  ({ id: `sis-${id}`, tipo: 'prompt', motor: 'ambos', nombre, descripcion, contenido: { texto }, tags, origen: 'sistema' })

export const PROMPTS_SISTEMA: ItemBiblioteca[] = [
  p('historia', 'Historia corta con giro', 'Personaje con un deseo, un obstáculo, un giro y un final que deja una idea.',
    'Cuenta una historia corta de [TEMA] con un personaje que quiere algo concreto ahora, un obstáculo creíble, un giro inesperado y un final que deje UNA idea memorable. Personajes con rostro y expresiones; mundos con luz y profundidad. Gancho en el primer segundo.', ['historia', 'personajes']),
  p('explicativo', 'Explicativo con un ejemplo real', 'Una sola idea explicada con un caso concreto de principio a fin.',
    'Explica [TEMA] con UN ejemplo concreto que recorra el video de principio a fin. Nada de listas de viñetas: cada idea se ve. Termina con la frase que el espectador debe recordar.', ['educativo']),
  p('promo', 'Promoción de producto o servicio', 'El dolor, el antes y después, la prueba y la llamada a la acción.',
    'Promociona [PRODUCTO/SERVICIO] para [PÚBLICO]. Abre con el dolor en una escena real, muestra el antes y el después, una prueba concreta (dato o caso real) y cierra con la llamada a la acción: [CTA].', ['venta', 'anuncio']),
  p('mito', 'Mito vs. realidad', 'Desmiente una creencia común con evidencia y humor.',
    'Desmiente el mito «[MITO]» sobre [TEMA]: muestra por qué la gente lo cree, la evidencia que lo derrumba y qué hacer en su lugar. Tono ágil, con humor, sin burlarse del espectador.', ['educativo', 'humor']),
  p('pov', 'POV (punto de vista)', 'El espectador vive la situación en primera persona.',
    'POV: eres [PERSONA] y [SITUACIÓN]. Cámara en primera persona, reacciones rápidas, un momento de tensión y un remate que se pueda compartir.', ['humor', 'tendencia']),
  p('dato', 'Un número que impacta', 'Un dato real convertido en algo físico y memorable.',
    'Toma este dato real: [DATO + FUENTE]. Constrúyelo como el centro del video: ganado por una escena, mostrado de forma física (que se sienta su tamaño) y cerrado con qué significa para el espectador.', ['datos']),
  p('tipografia', 'Tipografía en movimiento', 'La frase manda: tipografía cinética al ritmo de la voz.',
    'Video de tipografía cinética sobre [IDEA/FRASE]. Palabras grandes al ritmo exacto de la voz, cambios de color con intención, transiciones con causa. Nada de iconos: la tipografía cuenta la historia.', ['tipografia']),
  p('tutorial', 'Tutorial paso a paso', 'Pasos claros con lo que se ve en cada uno.',
    'Tutorial de [TAREA] en [N] pasos. En cada paso se VE la acción (no solo el texto), con el error común que hay que evitar. Cierra con el resultado terminado.', ['educativo', 'tutorial']),
  p('testimonio', 'Testimonio / caso real', 'Un caso real contado como mini documental.',
    'Mini documental del caso de [CLIENTE/PERSONA]: dónde estaba, qué hizo, qué cambió (con el dato real) y qué aprendió. Sin exagerar ni inventar cifras.', ['venta', 'confianza']),
  p('serie', 'Episodio de una serie', 'Mantiene personajes, mundo y tono de una temporada.',
    'Episodio [N] de la serie «[NOMBRE]»: mismos personajes y mundo que los adjuntos de la Biblioteca. Conflicto propio del episodio, gancho al inicio y un cierre que invite al siguiente.', ['serie', 'historia']),
]

export const PLANTILLAS_REMOTION: ItemBiblioteca[] = [
  { id: 'sis-rm-tiktok', tipo: 'plantilla', motor: 'remotion', nombre: 'Subtítulos palabra por palabra (TikTok)', descripcion: 'Plantilla oficial de Remotion: subtítulos animados al ritmo de la voz.', contenido: { texto: 'Usa el patrón de la plantilla oficial TikTok de Remotion (@remotion/captions, createTikTokStyleCaptions).' }, origen: 'sistema' },
  { id: 'sis-rm-prompt', tipo: 'plantilla', motor: 'remotion', nombre: 'De una idea a una historia con imágenes', descripcion: 'Plantilla oficial «Prompt to Video»: historia con imágenes generadas y voz.', contenido: { texto: 'Sigue el enfoque de la plantilla oficial Prompt to Video de Remotion: escenas con imágenes generadas (usa la herramienta imagen) y voz.' }, origen: 'sistema' },
  { id: 'sis-rm-audiograma', tipo: 'plantilla', motor: 'remotion', nombre: 'Audiograma', descripcion: 'Plantilla oficial para voz o pódcast con forma de onda y texto.', contenido: { texto: 'Sigue el enfoque de la plantilla oficial Audiogram de Remotion: forma de onda, subtítulos y portada.' }, origen: 'sistema' },
  { id: 'sis-rm-3d', tipo: 'plantilla', motor: 'remotion', nombre: '3D con React Three Fiber', descripcion: 'Plantilla oficial 3D: objetos y cámara en tres dimensiones.', contenido: { texto: 'Usa @remotion/three (React Three Fiber) para escenas 3D, como la plantilla oficial 3D de Remotion.' }, origen: 'sistema' },
  { id: 'sis-rm-musica', tipo: 'plantilla', motor: 'remotion', nombre: 'Visualización de música', descripcion: 'Plantilla oficial: visuales que reaccionan al audio.', contenido: { texto: 'Usa visualización de audio (@remotion/media-utils) como la plantilla oficial Music Visualization.' }, origen: 'sistema' },
]
