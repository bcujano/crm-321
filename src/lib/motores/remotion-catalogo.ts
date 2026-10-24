// Lo que el motor Remotion del Estudio sabe hacer de verdad (motor/remotion_plantilla en postpro-321). Si algo no está aquí, el motor no lo usa.
// Solo Remotion: nada de esto se mezcla con HyperFrames.

export interface OpcionRemotion { id: string; nombre: string; detalle: string }

export const RM_TRANSICIONES: OpcionRemotion[] = [
  { id: 'fade', nombre: 'Fundido', detalle: 'Una escena se disuelve en la siguiente.' },
  { id: 'slide', nombre: 'Deslizar', detalle: 'La escena nueva empuja a la anterior desde un lado.' },
  { id: 'wipe', nombre: 'Barrido', detalle: 'Una cortina diagonal cubre la escena.' },
  { id: 'flip', nombre: 'Volteo', detalle: 'La escena gira como una tarjeta.' },
  { id: 'clockWipe', nombre: 'Reloj', detalle: 'Barrido circular como manecillas de reloj.' },
  { id: 'pushCut', nombre: 'Empuje con corte', detalle: 'Empuje rápido que termina en corte seco.' },
]
// Transiciones de cine con shaders (WebGL). Necesitan GPU: en los servidores de GitHub no hay, así que si el render falla con ellas el motor repite con transiciones simples y lo avisa.
export const RM_TRANSICIONES_CINE: OpcionRemotion[] = [
  { id: 'blurSlide', nombre: 'Deslizar con desenfoque', detalle: 'Deslizamiento con estela de movimiento.' },
  { id: 'crossZoom', nombre: 'Zoom cruzado', detalle: 'Zoom con desenfoque radial entre escenas.' },
  { id: 'filmBurn', nombre: 'Quemado de película', detalle: 'Destello cálido de película quemada.' },
  { id: 'dreamyZoom', nombre: 'Zoom de sueño', detalle: 'Acercamiento suave y luminoso.' },
  { id: 'zoomBlur', nombre: 'Zoom con desenfoque', detalle: 'Golpe de zoom con estela.' },
  { id: 'linearBlur', nombre: 'Desenfoque lineal', detalle: 'Barrido desenfocado.' },
  { id: 'ripple', nombre: 'Onda', detalle: 'La imagen ondula como agua.' },
  { id: 'dissolve', nombre: 'Disolución en grano', detalle: 'La escena se deshace en puntos.' },
  { id: 'crosswarp', nombre: 'Deformación cruzada', detalle: 'Una escena se estira hacia la otra.' },
  { id: 'swap', nombre: 'Intercambio 3D', detalle: 'Las dos escenas se cruzan en perspectiva.' },
  { id: 'zoomInOut', nombre: 'Zoom adentro-afuera', detalle: 'Entra en una y sale en la otra.' },
]

export const RM_SUBTITULOS: OpcionRemotion[] = [
  { id: 'tiktok', nombre: 'TikTok', detalle: 'Frases cortas en una caja oscura; la palabra que suena se pinta del color de acento (@remotion/captions).' },
  { id: 'palabra', nombre: 'Una palabra gigante', detalle: 'Solo la palabra que suena, muy grande, con entrada de resorte.' },
  { id: 'karaoke', nombre: 'Karaoke limpio', detalle: 'La frase completa sin caja; lo dicho cambia de gris a blanco.' },
  { id: 'ninguno', nombre: 'Sin subtítulos', detalle: 'Solo la voz.' },
]

export const RM_FUENTES: OpcionRemotion[] = [
  { id: 'Montserrat', nombre: 'Montserrat', detalle: 'Geométrica, firme: titulares comerciales.' },
  { id: 'Oswald', nombre: 'Oswald', detalle: 'Condensada: mucho texto grande en vertical.' },
  { id: 'Anton', nombre: 'Anton', detalle: 'Impacto: ganchos y cifras.' },
  { id: 'BebasNeue', nombre: 'Bebas Neue', detalle: 'Cine y tráiler.' },
  { id: 'Poppins', nombre: 'Poppins', detalle: 'Amable y redonda: tutoriales.' },
  { id: 'PlayfairDisplay', nombre: 'Playfair Display', detalle: 'Serif elegante: historias y lujo.' },
]

export const RM_EFECTOS: OpcionRemotion[] = [
  { id: 'luz', nombre: 'Destello de luz en los cortes', detalle: 'Light leak de @remotion/effects sobre cada cambio de escena.' },
  { id: 'grano', nombre: 'Grano de película', detalle: 'Textura fina que cambia cada cuadro (determinista).' },
  { id: 'vineta', nombre: 'Viñeta', detalle: 'Bordes levemente oscurecidos para centrar la mirada.' },
]

export interface ConfigRemotion { transiciones: string[]; cine: string[]; subtitulos: string; fuente: string; efectos: string[]; transicionCuadros: number }
export const CONFIG_REMOTION_INICIAL: ConfigRemotion = { transiciones: ['fade', 'slide', 'wipe'], cine: [], subtitulos: 'tiktok', fuente: 'Montserrat', efectos: ['grano'], transicionCuadros: 9 }
