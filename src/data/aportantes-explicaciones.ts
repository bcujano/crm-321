// Explicaciones animadas de /aportantes (popups). Cada una es una escena: unos actores (íconos) que se mueven y se conectan paso a paso.
// El motor está en components/aportantes/Explicador.tsx. Otra empresa cambia este archivo, no el código.
// Reglas: ninguna cifra de lo que recibe el dueño (regla C) y ninguna promesa de ganancia. Lo legal se dice en general y siempre
// remite al contrato y al abogado del dueño; la redacción exacta del fideicomiso la confirma Byron con su abogado antes de publicar.

export type Icono = 'terreno' | 'tu' | 'fiduciaria' | 'empresa' | 'obra' | 'firma' | 'monedas' | 'torta' | 'casa' | 'regla' | 'balanza' | 'papel' | 'escudo' | 'apreton' | 'video' | 'agenda' | 'lupa' | 'casco' | 'predial' | 'llave' | 'capas' | 'sello' | 'mapa' | 'edificio' | 'reloj'
export type Tono = 'lava' | 'lima' | 'noche' | 'caqui'
export interface Actor { icono: Icono; etiqueta: string; tono?: Tono }
export interface Paso { titulo: string; texto: string; /** x, y en % de la escena; el actor que no aparece está oculto. */ pos: Record<string, [number, number]>; enlaces?: [string, string, string?][]; resalta?: string[] }
export interface Explicacion { id: string; icono: Icono; titulo: string; resumen: string; actores: Record<string, Actor>; pasos: Paso[]; /** Video explicativo (MP4/WebM) ya subido; mientras no exista, se ve la animación. */ video?: string; aviso?: string }

export const EXPLICACIONES: Explicacion[] = [
  {
    id: 'fideicomiso', icono: 'escudo', titulo: 'Qué es el fideicomiso y cómo protege tu aporte',
    resumen: 'Tu terreno no se entrega «a ciegas»: entra a un fideicomiso, con reglas escritas.',
    aviso: 'Explicación general. Las condiciones exactas de tu fideicomiso quedan en el contrato, que revisas con tu abogado antes de firmar.',
    actores: { terreno: { icono: 'terreno', etiqueta: 'Tu terreno', tono: 'caqui' }, tu: { icono: 'tu', etiqueta: 'Tú', tono: 'lima' }, fidei: { icono: 'escudo', etiqueta: 'Fideicomiso', tono: 'lava' }, fiduc: { icono: 'fiduciaria', etiqueta: 'Fiduciaria', tono: 'noche' }, empresa: { icono: 'empresa', etiqueta: '321', tono: 'noche' }, proyecto: { icono: 'edificio', etiqueta: 'Proyecto', tono: 'caqui' }, parte: { icono: 'monedas', etiqueta: 'Tu parte', tono: 'lima' } },
    pasos: [
      { titulo: 'Hoy: tu terreno y tú', texto: 'Tienes un terreno que no te está dando nada. La pregunta es cómo ponerlo a trabajar sin perderlo de vista.', pos: { terreno: [30, 50], tu: [70, 50] }, enlaces: [['tu', 'terreno']], resalta: ['terreno'] },
      { titulo: 'Se crea el fideicomiso', texto: 'Un fideicomiso es un «recipiente» legal separado, con reglas escritas. Tu terreno entra ahí para el proyecto: queda aparte y con un único propósito.', pos: { terreno: [22, 50], fidei: [58, 50], tu: [84, 22] }, enlaces: [['terreno', 'fidei', 'entra']], resalta: ['fidei'] },
      { titulo: 'Lo administra una fiduciaria', texto: 'Una empresa fiduciaria, regulada, administra el fideicomiso y vela porque se cumpla lo firmado. No es 321 quien decide solo.', pos: { terreno: [20, 62], fidei: [50, 62], fiduc: [50, 24], tu: [84, 62] }, enlaces: [['fiduc', 'fidei', 'administra']], resalta: ['fiduc'] },
      { titulo: '321 desarrolla el proyecto', texto: '321 diseña, tramita los permisos, construye y vende el proyecto dentro de ese fideicomiso.', pos: { fidei: [24, 58], empresa: [24, 22], proyecto: [62, 40], tu: [86, 70] }, enlaces: [['empresa', 'fidei', 'gestiona'], ['fidei', 'proyecto', 'se construye']], resalta: ['empresa', 'proyecto'] },
      { titulo: 'Tú recibes tu parte', texto: 'Cuando el proyecto avanza y se vende, el fideicomiso entrega a cada parte lo acordado: a ti, tu parte (unidades, porcentaje de ventas o una mezcla).', pos: { proyecto: [22, 40], fidei: [50, 58], parte: [78, 40], tu: [82, 78] }, enlaces: [['proyecto', 'fidei'], ['fidei', 'parte', 'reparte'], ['parte', 'tu']], resalta: ['parte', 'tu'] },
      { titulo: 'Todo, por escrito', texto: 'Qué recibes, cuándo y qué pasa en cada caso queda en el contrato. Lo lees con calma y lo revisa tu abogado. En la reunión solo se firma lo que ya entendiste.', pos: { fidei: [50, 36], tu: [30, 70], fiduc: [70, 70] }, enlaces: [['tu', 'fidei', 'contrato'], ['fiduc', 'fidei']], resalta: ['fidei'] },
    ],
  },
  {
    id: 'reparto', icono: 'torta', titulo: 'Cómo recibes tu parte: tres formas',
    resumen: 'Unidades terminadas, un porcentaje de las ventas, o una mezcla de las dos.',
    aviso: 'No ponemos una cifra sin ver tu terreno: lo que recibes se define con el avalúo, lo que permite construir la normativa y el precio que esperas.',
    actores: { terreno: { icono: 'terreno', etiqueta: 'Tu terreno', tono: 'caqui' }, unidades: { icono: 'casa', etiqueta: 'Unidades', tono: 'lima' }, porcentaje: { icono: 'torta', etiqueta: '% de ventas', tono: 'lava' }, mixto: { icono: 'capas', etiqueta: 'Las dos', tono: 'noche' }, avaluo: { icono: 'balanza', etiqueta: 'Avalúo', tono: 'caqui' }, norma: { icono: 'regla', etiqueta: 'Lo que permite construir', tono: 'caqui' }, precio: { icono: 'monedas', etiqueta: 'Tu precio esperado', tono: 'caqui' }, acuerdo: { icono: 'firma', etiqueta: 'Acuerdo escrito', tono: 'lava' } },
    pasos: [
      { titulo: 'Opción 1 · Unidades terminadas', texto: 'Recibes parte del proyecto ya construido: departamentos, locales u otras unidades. Son tuyas para vivir, rentar o vender cuando quieras.', pos: { terreno: [24, 50], unidades: [72, 50] }, enlaces: [['terreno', 'unidades', 'se convierte en']], resalta: ['unidades'] },
      { titulo: 'Opción 2 · Un porcentaje de las ventas', texto: 'Participas de lo que se vende. No tienes que ocuparte de vender: tu parte llega según se vaya vendiendo el proyecto.', pos: { terreno: [24, 50], porcentaje: [72, 50] }, enlaces: [['terreno', 'porcentaje', 'participa de']], resalta: ['porcentaje'] },
      { titulo: 'Opción 3 · Las dos', texto: 'Una parte en unidades y otra en porcentaje de ventas. Sirve si quieres un patrimonio en mano y también participar de lo que se venda.', pos: { terreno: [22, 50], mixto: [72, 50] }, enlaces: [['terreno', 'mixto']], resalta: ['mixto'] },
      { titulo: 'Cómo se define cuál y cuánto', texto: 'Se mira el avalúo de tu terreno, lo que permite construir la normativa y el precio que esperas. Se negocia: no hay una cifra fija igual para todos.', pos: { avaluo: [20, 30], norma: [50, 30], precio: [80, 30], acuerdo: [50, 74] }, enlaces: [['avaluo', 'acuerdo'], ['norma', 'acuerdo'], ['precio', 'acuerdo']], resalta: ['acuerdo'] },
      { titulo: 'Y queda por escrito', texto: 'Lo acordado, con fechas y condiciones, va al contrato del fideicomiso. Tú decides si lo firmas; no antes de entenderlo.', pos: { acuerdo: [50, 50] }, resalta: ['acuerdo'] },
    ],
  },
  {
    id: 'quien', icono: 'apreton', titulo: 'Quién pone qué en la alianza',
    resumen: 'Tú pones el terreno. 321 valida, levanta fondos, consigue crédito, construye y vende. Una fiduciaria administra.',
    actores: { tu: { icono: 'tu', etiqueta: 'Tú', tono: 'lima' }, terreno: { icono: 'terreno', etiqueta: 'El terreno', tono: 'caqui' }, diseno: { icono: 'regla', etiqueta: 'Diseño', tono: 'noche' }, permisos: { icono: 'sello', etiqueta: 'Permisos', tono: 'noche' }, obra: { icono: 'casco', etiqueta: 'Construcción', tono: 'noche' }, venta: { icono: 'monedas', etiqueta: 'Venta', tono: 'noche' }, fiduc: { icono: 'fiduciaria', etiqueta: 'Fiduciaria', tono: 'lava' }, proyecto: { icono: 'edificio', etiqueta: 'Proyecto', tono: 'caqui' } },
    pasos: [
      { titulo: 'Tú: el terreno', texto: 'Tu aporte es el terreno. No tienes que dirigir una obra ni manejar permisos.', pos: { tu: [26, 50], terreno: [72, 50] }, enlaces: [['tu', 'terreno', 'aportas']], resalta: ['tu', 'terreno'] },
      { titulo: '321: validación y fondos', texto: '321 valida el proyecto, levanta los fondos con inversionistas y gestiona el crédito bancario.', pos: { terreno: [20, 50], diseno: [55, 28], permisos: [55, 72] }, enlaces: [['diseno', 'terreno'], ['permisos', 'terreno']], resalta: ['diseno', 'permisos'] },
      { titulo: '321: diseño y permisos', texto: '321 diseña el proyecto según lo que permite la normativa y tramita los permisos.', pos: { terreno: [20, 50], diseno: [55, 28], permisos: [55, 72] }, enlaces: [['diseno', 'terreno'], ['permisos', 'terreno']], resalta: ['diseno', 'permisos'] },
      { titulo: '321: construcción y ventas', texto: 'Después construye, y pone la fuerza de ventas y la estrategia comercial para vender.', pos: { terreno: [18, 50], obra: [50, 28], venta: [50, 72], proyecto: [82, 50] }, enlaces: [['obra', 'proyecto'], ['venta', 'proyecto']], resalta: ['obra', 'venta'] },
      { titulo: 'La fiduciaria: que se cumpla lo firmado', texto: 'Una fiduciaria administra el fideicomiso y cuida que cada parte reciba lo que se acordó.', pos: { proyecto: [24, 50], fiduc: [58, 50], tu: [86, 50] }, enlaces: [['proyecto', 'fiduc'], ['fiduc', 'tu', 'tu parte']], resalta: ['fiduc'] },
    ],
  },
  {
    id: 'fondos', icono: 'monedas', titulo: 'Cómo financiamos el proyecto: fondos, crédito y ventas',
    resumen: 'Tú pones el terreno. Nosotros validamos el proyecto, levantamos los fondos, gestionamos el crédito y vendemos.',
    aviso: 'Explicación general. Las condiciones de cada fuente de financiamiento quedan por escrito en la propuesta; nada de esto es una promesa de rentabilidad.',
    actores: { terreno: { icono: 'terreno', etiqueta: 'Tu terreno', tono: 'caqui' }, validar: { icono: 'lupa', etiqueta: 'Validamos el proyecto', tono: 'lima' }, fondos: { icono: 'monedas', etiqueta: 'Inversionistas', tono: 'lava' }, banco: { icono: 'fiduciaria', etiqueta: 'Crédito bancario', tono: 'noche' }, ventas: { icono: 'apreton', etiqueta: 'Fuerza de ventas', tono: 'lima' }, proyecto: { icono: 'edificio', etiqueta: 'Proyecto', tono: 'caqui' } },
    pasos: [
      { titulo: 'Validamos el proyecto', texto: 'Antes de construir, revisamos qué permite la normativa, qué conviene construir y a quién se le va a vender.', pos: { terreno: [24, 50], validar: [70, 50] }, enlaces: [['terreno', 'validar']], resalta: ['validar'] },
      { titulo: 'Levantamos los fondos', texto: 'Presentamos el proyecto a inversionistas para reunir el capital que la obra necesita. Es lo que más pesa, y lo hacemos nosotros.', pos: { fondos: [22, 50], proyecto: [70, 50] }, enlaces: [['fondos', 'proyecto', 'capital']], resalta: ['fondos'] },
      { titulo: 'Gestionamos el crédito bancario', texto: 'Cuando conviene, tramitamos el crédito de construcción con el banco.', pos: { banco: [22, 50], proyecto: [70, 50] }, enlaces: [['banco', 'proyecto', 'crédito']], resalta: ['banco'] },
      { titulo: 'Fuerza de ventas y estrategia comercial', texto: 'Armamos el equipo de ventas y la estrategia comercial para vender las unidades.', pos: { proyecto: [30, 50], ventas: [74, 50] }, enlaces: [['proyecto', 'ventas', 'vende']], resalta: ['ventas'] },
      { titulo: 'Tú pones el terreno', texto: 'De conseguir el resto nos encargamos nosotros. Las condiciones de cada financiamiento quedan por escrito.', pos: { terreno: [30, 50], proyecto: [70, 50] }, enlaces: [['terreno', 'proyecto', 'aportas']], resalta: ['terreno'] },
    ],
  },
  {
    id: 'normativa', icono: 'regla', titulo: 'Qué se puede construir en tu terreno',
    resumen: 'La normativa del Municipio decide pisos, altura y retiros. Lo revisamos contigo.',
    aviso: 'La revisión con datos del Municipio está disponible para terrenos de Quito. Para los valles, el equipo te dice en la llamada qué datos hacen falta.',
    actores: { terreno: { icono: 'terreno', etiqueta: 'Tu lote', tono: 'caqui' }, zona: { icono: 'mapa', etiqueta: 'Zonificación', tono: 'lava' }, pisos: { icono: 'capas', etiqueta: 'Pisos y altura', tono: 'noche' }, retiros: { icono: 'regla', etiqueta: 'Retiros', tono: 'noche' }, edificio: { icono: 'edificio', etiqueta: 'Lo que cabe', tono: 'lima' } },
    pasos: [
      { titulo: 'Tu lote tiene una zonificación', texto: 'El Municipio asigna a cada lote una zonificación: es la «regla de juego» de lo que se puede hacer ahí.', pos: { terreno: [28, 50], zona: [72, 50] }, enlaces: [['zona', 'terreno']], resalta: ['zona'] },
      { titulo: 'Define pisos y altura', texto: 'Esa regla dice cuántos pisos y qué altura máxima admite tu lote.', pos: { zona: [20, 50], pisos: [58, 50] }, enlaces: [['zona', 'pisos']], resalta: ['pisos'] },
      { titulo: 'Y cuánto hay que dejar libre', texto: 'Los retiros son las franjas que se dejan libres hacia la calle y los vecinos. Reducen la parte donde se puede construir.', pos: { terreno: [22, 50], retiros: [60, 50] }, enlaces: [['retiros', 'terreno']], resalta: ['retiros'] },
      { titulo: 'Resultado: lo que cabe', texto: 'Con eso se calcula qué proyecto cabe en tu terreno. Es lo primero que revisamos en tu videollamada, y con ese dato hablamos de cómo te pagarían.', pos: { terreno: [18, 50], pisos: [48, 24], retiros: [48, 76], edificio: [82, 50] }, enlaces: [['pisos', 'edificio'], ['retiros', 'edificio']], resalta: ['edificio'] },
    ],
  },
  {
    id: 'papeles', icono: 'papel', titulo: 'Qué papeles necesitas',
    resumen: 'Pocos y todos a la mano. Si algo falta, te decimos cómo conseguirlo.',
    aviso: 'Lista general. El equipo confirma cuáles aplican a tu caso (por ejemplo, si el terreno tiene varios dueños o está en proceso de herencia).',
    actores: { escrituras: { icono: 'papel', etiqueta: 'Escrituras', tono: 'lima' }, gravamen: { icono: 'sello', etiqueta: 'Certificado de gravámenes', tono: 'caqui' }, predial: { icono: 'predial', etiqueta: 'Impuesto predial al día', tono: 'caqui' }, cedula: { icono: 'tu', etiqueta: 'Cédula de los dueños', tono: 'caqui' }, listo: { icono: 'firma', etiqueta: 'Listo para firmar', tono: 'lava' } },
    pasos: [
      { titulo: 'Escrituras a tu nombre', texto: 'Las escrituras de tu terreno, inscritas, a nombre de quien aporta. Es el documento principal.', pos: { escrituras: [50, 50] }, resalta: ['escrituras'] },
      { titulo: 'Certificado de gravámenes', texto: 'Muestra si el terreno tiene deudas, hipotecas o prohibiciones. Se pide en el Registro de la Propiedad.', pos: { escrituras: [24, 50], gravamen: [72, 50] }, enlaces: [['escrituras', 'gravamen']], resalta: ['gravamen'] },
      { titulo: 'Impuesto predial al día', texto: 'Con el predial pagado se evitan sorpresas. Ahí también encuentras tu número de predio.', pos: { escrituras: [18, 50], gravamen: [50, 22], predial: [50, 78] }, enlaces: [['escrituras', 'predial']], resalta: ['predial'] },
      { titulo: 'Cédula de todos los dueños', texto: 'Si el terreno tiene varios dueños (por ejemplo, hermanos), todos participan y firman.', pos: { escrituras: [16, 50], cedula: [50, 50], listo: [84, 50] }, enlaces: [['escrituras', 'cedula'], ['cedula', 'listo']], resalta: ['cedula'] },
    ],
  },
  {
    id: 'camino', icono: 'agenda', titulo: 'Cómo llegas a la reunión solo a firmar',
    resumen: 'Todo se explica antes. La reunión es para firmar lo que ya entendiste.',
    actores: { precalifica: { icono: 'lupa', etiqueta: 'Precalificas aquí', tono: 'lima' }, video: { icono: 'video', etiqueta: 'Videollamada de 20 min', tono: 'noche' }, propuesta: { icono: 'papel', etiqueta: 'Propuesta por escrito', tono: 'noche' }, abogado: { icono: 'balanza', etiqueta: 'Tu abogado la revisa', tono: 'noche' }, firma: { icono: 'firma', etiqueta: 'Reunión: firma', tono: 'lava' } },
    pasos: [
      { titulo: '1 · Precalificas tu terreno', texto: 'En esta página pegas el enlace de Google Maps de tu terreno y el sistema consulta los datos del Municipio. Si tu terreno califica, sigues.', pos: { precalifica: [50, 50] }, resalta: ['precalifica'] },
      { titulo: '2 · Videollamada de 20 minutos', texto: 'Revisamos qué se puede construir en tu terreno y cómo te pagarían. Sin costo y sin compromiso.', pos: { precalifica: [20, 50], video: [60, 50] }, enlaces: [['precalifica', 'video']], resalta: ['video'] },
      { titulo: '3 · Propuesta por escrito', texto: 'Recibes la propuesta con todo lo acordado para leerla con calma.', pos: { video: [16, 50], propuesta: [50, 50] }, enlaces: [['video', 'propuesta']], resalta: ['propuesta'] },
      { titulo: '4 · Tu abogado la revisa', texto: 'Resuelves dudas y haces los ajustes que haga falta. Aquí no hay apuro.', pos: { propuesta: [16, 50], abogado: [50, 50] }, enlaces: [['propuesta', 'abogado']], resalta: ['abogado'] },
      { titulo: '5 · La reunión es solo para firmar', texto: 'Llegas sabiendo qué recibes, cuándo y cómo se protege tu aporte. Solo queda firmar.', pos: { abogado: [16, 50], firma: [56, 50] }, enlaces: [['abogado', 'firma']], resalta: ['firma'] },
    ],
  },
  {
    id: 'predio', icono: 'mapa', titulo: 'Cómo ubicar tu terreno: enlace de Google Maps o número de predio',
    resumen: 'Con solo la ubicación ya precalificamos. Lo más fácil: pegar el enlace de Google Maps.',
    actores: { mapa: { icono: 'mapa', etiqueta: 'Google Maps', tono: 'caqui' }, pin: { icono: 'terreno', etiqueta: 'Pin sobre tu terreno', tono: 'lava' }, enlace: { icono: 'papel', etiqueta: 'Compartir → Copiar enlace', tono: 'lima' }, formulario: { icono: 'lupa', etiqueta: 'La casilla de abajo', tono: 'noche' }, predial: { icono: 'predial', etiqueta: 'Carta del predial', tono: 'caqui' }, numero: { icono: 'lupa', etiqueta: 'Número de predio', tono: 'lima' } },
    pasos: [
      { titulo: 'Lo más fácil: Google Maps', texto: 'Abre Google Maps, toca y mantén el dedo sobre tu terreno hasta que aparezca un pin rojo.', pos: { mapa: [26, 50], pin: [72, 50] }, enlaces: [['mapa', 'pin', 'toca y mantén']], resalta: ['pin'] },
      { titulo: 'Copia el enlace', texto: 'Con el pin puesto, toca «Compartir» y luego «Copiar enlace». Sirve el enlace largo y también el corto (maps.app.goo.gl).', pos: { pin: [22, 50], enlace: [72, 50] }, enlaces: [['pin', 'enlace', 'compartir']], resalta: ['enlace'] },
      { titulo: 'Pégalo en la casilla', texto: 'Pega el enlace tal cual en la casilla de ubicación. Con eso consultamos el Municipio y precalificamos tu terreno.', pos: { enlace: [24, 50], formulario: [74, 50] }, enlaces: [['enlace', 'formulario', 'pega']], resalta: ['formulario'] },
      { titulo: 'Otras formas', texto: 'También sirve el número de predio (unas 7 cifras, está en tu carta del impuesto predial), las coordenadas o la dirección; la dirección es la menos exacta.', pos: { predial: [24, 34], numero: [24, 68], formulario: [76, 50] }, enlaces: [['predial', 'numero', 'aparece'], ['numero', 'formulario']], resalta: ['numero'] },
    ],
  },
  {
    id: 'construccion', icono: 'casa', titulo: 'Mi terreno ya tiene una casa o construcción',
    resumen: 'También se analiza: puede entrar a un análisis de demolición.',
    actores: { terreno: { icono: 'terreno', etiqueta: 'Tu terreno con construcción', tono: 'caqui' }, analisis: { icono: 'lupa', etiqueta: 'Análisis', tono: 'lava' }, demo: { icono: 'casco', etiqueta: 'Demolición', tono: 'noche' }, proyecto: { icono: 'edificio', etiqueta: 'Proyecto', tono: 'lima' } },
    pasos: [
      { titulo: 'Tu terreno no tiene que estar vacío', texto: 'Si hay una casa vieja o una construcción, el terreno igual puede entrar a un proyecto.', pos: { terreno: [50, 50] }, resalta: ['terreno'] },
      { titulo: 'Se analiza caso por caso', texto: 'El equipo revisa si conviene conservar lo que hay o demolerlo para aprovechar mejor el lote.', pos: { terreno: [20, 50], analisis: [52, 50], demo: [82, 30] }, enlaces: [['terreno', 'analisis'], ['analisis', 'demo', 'si conviene']], resalta: ['analisis'] },
      { titulo: 'Y se llega al proyecto', texto: 'Con el lote despejado o aprovechado, 321 desarrolla el proyecto como en cualquier otro aporte.', pos: { analisis: [20, 50], proyecto: [70, 50] }, enlaces: [['analisis', 'proyecto']], resalta: ['proyecto'] },
    ],
  },
]

/** Carpeta pública de los videos explicativos (`<id>.mp4` y su portada `<id>.jpg`). Por defecto, los del propio sitio
 *  (public/aportantes/videos, 720p, ~7 MB los nueve); si se mueven a Storage o R2, basta poner NEXT_PUBLIC_APORTANTES_VIDEOS_URL. */
export const BASE_VIDEOS = (process.env.NEXT_PUBLIC_APORTANTES_VIDEOS_URL || '/aportantes/videos').replace(/\/$/, '')
export const videoDe = (e: Explicacion) => e.video || (BASE_VIDEOS ? `${BASE_VIDEOS}/${e.id}.mp4` : null)
/** Duración de cada video en segundos (medida con ffprobe; si se regeneran, se actualiza aquí). */
export const DURACION: Record<string, number> = { fideicomiso: 44, reparto: 36, quien: 26, fondos: 34, normativa: 26, papeles: 27, camino: 28, predio: 24, construccion: 18 }
export const duracionTexto = (id: string) => { const s = DURACION[id]; return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '' }
export const portadaDe = (e: Explicacion) => (e.video ? undefined : `${BASE_VIDEOS}/${e.id}.jpg`)

export const EXPLICACION_POR_ID = Object.fromEntries(EXPLICACIONES.map((e) => [e.id, e])) as Record<string, Explicacion>
