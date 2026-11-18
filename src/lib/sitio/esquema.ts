// Sitio web de la empresa (doc 40): qué se puede editar desde el panel y cómo se limpia lo que llega.
// Un solo lugar (regla E): el panel dibuja sus formularios con estas mismas listas y el servidor limpia con ellas,
// así no hay un campo que el panel muestre y el servidor descarte, ni al revés.
// Todo es dato de la empresa (producto replicable): otra inmobiliaria cambia esto, no el código.

export type TipoCampo = 'texto' | 'parrafo' | 'url' | 'foto' | 'numero' | 'si_no' | 'lista_textos'
export interface Campo { id: string; etiqueta: string; tipo: TipoCampo; max?: number; ayuda?: string; ejemplo?: string; opcional?: boolean }
export interface Lista { id: string; etiqueta: string; max: number; campos: Campo[]; titulo: string; ayuda?: string }
export type Valor = string | number | boolean | string[] | Record<string, unknown>[] | undefined
export type Bloque = Record<string, unknown>

/** Un apartado del panel: campos sueltos y listas de elementos (negocios, entregables…). */
export interface Apartado { id: string; titulo: string; descripcion: string; campos: Campo[]; listas: Lista[] }

const T = (id: string, etiqueta: string, max = 160, extra: Partial<Campo> = {}): Campo => ({ id, etiqueta, tipo: 'texto', max, ...extra })
const P = (id: string, etiqueta: string, max = 600, extra: Partial<Campo> = {}): Campo => ({ id, etiqueta, tipo: 'parrafo', max, ...extra })
const F = (id: string, etiqueta: string, extra: Partial<Campo> = {}): Campo => ({ id, etiqueta, tipo: 'foto', opcional: true, ...extra })
const U = (id: string, etiqueta: string, extra: Partial<Campo> = {}): Campo => ({ id, etiqueta, tipo: 'url', opcional: true, ...extra })

/** Capítulos del recorrido: cada uno con su rótulo, titular en dos tonos y bajada. */
export const CAPITULOS = [
  { id: 'paysage', nombre: 'Le Paysage (entrada 3D)' },
  { id: 'plano', nombre: 'Del plano a la obra' },
  { id: 'metodo', nombre: 'Desarrollo inteligente' },
  { id: 'negocios', nombre: 'Lo que nadie hace' },
  { id: 'proyectos', nombre: 'Proyectos' },
  { id: 'obra', nombre: 'Obra real' },
  { id: 'equipo', nombre: 'Equipo' },
  { id: 'entregables', nombre: 'Entregables' },
  { id: 'elige', nombre: '¿Qué quieres hacer?' },
  { id: 'todo', nombre: 'Todo 321' },
  { id: 'final', nombre: 'Hablemos (cierre)' },
] as const

const CAMPOS_CAPITULO: Campo[] = [
  { id: 'visible', etiqueta: 'Se muestra en el sitio', tipo: 'si_no' },
  T('rotulo', 'Rótulo pequeño', 60, { ejemplo: 'Lo que nadie hace' }),
  T('titulo', 'Titular (parte recta)', 120, { ejemplo: 'Las constructoras construyen.' }),
  T('acento', 'Titular (parte en cursiva)', 120, { ejemplo: 'Nosotros hacemos que el negocio exista.', opcional: true }),
  P('texto', 'Bajada', 500, { opcional: true }),
]

export const APARTADOS: Apartado[] = [
  {
    id: 'marca', titulo: 'Marca y contacto',
    descripcion: 'Lo que aparece en todo el sitio: nombre, WhatsApp y el mensaje con que llega cada persona.',
    campos: [
      T('nombre', 'Nombre de la empresa', 80, { ejemplo: '321 Soluciones Inmobiliarias' }),
      T('dominio', 'Dominio del sitio', 80, { ejemplo: '321archlab.com', ayuda: 'Solo informativo hasta que el dominio apunte al sitio.' }),
      T('ciudad', 'Ciudad y país', 80, { ejemplo: 'Quito · Ecuador' }),
      T('whatsapp', 'WhatsApp (solo números, con código de país)', 20, { ejemplo: '593963970078' }),
      T('mensaje_whatsapp', 'Inicio del mensaje de WhatsApp', 120, { ejemplo: 'Hola 321, me interesa:', ayuda: 'Después va el tema que la persona eligió.' }),
      T('boton', 'Botón de la cabecera', 30, { ejemplo: 'Hablemos' }),
    ],
    listas: [],
  },
  {
    id: 'portada', titulo: 'Portada',
    descripcion: 'La entrada en 3D: el nombre gigante detrás del edificio y la frase de bienvenida.',
    campos: [
      T('gigante', 'Palabra gigante', 40, { ejemplo: 'LE PAYSAGE' }),
      T('presenta', 'Rótulo de presentación', 100, { ejemplo: '321 presenta · Edificio Le Paysage · Quito' }),
      T('frase', 'Frase', 120, { ejemplo: 'El hormigón más fotogénico de Quito.' }),
      T('frase_acento', 'Remate de la frase', 60, { ejemplo: 'Y lo sabe.', opcional: true }),
      F('foto_real', 'Foto del edificio terminado', { ayuda: 'Sale en «Del plano a la obra», junto a la elevación. Horizontal y de 2560 px o más.' }),
      F('elevacion', 'Elevación frontal (de Revit)', { ayuda: 'Vista de elevación exportada como SVG o PNG. Sin ella, el sitio dibuja la elevación desde el modelo 3D.' }),
      U('modelo_3d', 'Modelo 3D del edificio', { ayuda: 'Lo prepara el equipo técnico desde el archivo de Revit. Sin él, la portada muestra solo el nombre gigante.' }),
    ],
    listas: [{ id: 'secuencia', etiqueta: 'Proyectos de la portada (en orden)', titulo: 'gigante', max: 6,
      ayuda: 'Cada proyecto se dibuja en trazos y se levanta en 3D; luego pasa al siguiente. Modelos disponibles: paysage (el de Revit), cabina (Cargotectura de lujo), torre (desarrollo).',
      campos: [T('modelo', 'Modelo 3D', 20, { ejemplo: 'cabina' }), T('antes', 'Palabra gigante mientras se dibuja', 40, { opcional: true, ejemplo: 'CONSTRUCCIÓN LLAVE EN MANO', ayuda: 'Si la pones, sale primero y al terminar el dibujo se transforma en la palabra gigante de abajo.' }), T('gigante', 'Palabra gigante', 40, { ejemplo: 'CARGOTECTURA' }), T('presenta', 'Rótulo', 100),
        T('frase', 'Frase', 120), T('acento', 'Remate de la frase', 80, { opcional: true })] },
    { id: 'escenas', etiqueta: 'Escenas del recorrido 3D', titulo: 'titulo', max: 4, campos: [T('rotulo', 'Rótulo', 80), T('titulo', 'Titular', 80), T('acento', 'Cursiva', 60, { opcional: true }), P('texto', 'Texto', 300, { opcional: true })] }],
  },
  {
    id: 'capitulos', titulo: 'Capítulos',
    descripcion: 'Rótulo, titular y bajada de cada capítulo del recorrido. Puedes ocultar los que no quieras mostrar.',
    campos: [], listas: [],
  },
  {
    id: 'metodo', titulo: 'Desarrollo inteligente',
    descripcion: 'El método de 321 y las frases que corren de lado.',
    campos: [P('explicacion', 'Explicación del método', 400, { ejemplo: 'Diseñamos y construimos por encargo. Y cuando el proyecto es nuestro… primero vendemos, después construimos.' }), T('sello', 'Texto del sello giratorio', 60, { ejemplo: 'Primero vendemos · después construimos' })],
    listas: [{ id: 'frases', etiqueta: 'Frases', titulo: 'frase', max: 10, campos: [T('frase', 'Frase', 60), { id: 'estilo', etiqueta: 'Estilo (recta, cursiva, hueca, color, foto)', tipo: 'texto', max: 10, opcional: true }, F('foto', 'Foto dentro de la letra (estilo «foto»)')] }],
  },
  {
    id: 'negocios', titulo: 'Negocios',
    descripcion: 'Cada negocio de «Lo que nadie hace» y su landing. Las cifras que falten no se muestran: el sitio nunca las rellena.',
    campos: [],
    listas: [{
      id: 'items', etiqueta: 'Negocios', titulo: 'titulo', max: 12,
      ayuda: 'Destino: «landing» abre su página propia; un enlace https lleva ahí; vacío abre WhatsApp con el tema escrito.',
      campos: [
        T('slug', 'Dirección de la landing (sin espacios)', 40, { ejemplo: 'flipping' }),
        T('titulo', 'Nombre', 40, { ejemplo: 'Flipping' }), T('acento', 'Cursiva', 40, { ejemplo: 'llave en mano', opcional: true }),
        P('texto', 'Qué es, en una frase', 400), F('foto', 'Foto de la tarjeta'),
        T('destino', 'Destino', 300, { ejemplo: 'landing', opcional: true }),
        { id: 'landing_publicada', etiqueta: 'Landing publicada', tipo: 'si_no' },
        T('landing_titular', 'Landing: titular', 100, { opcional: true, ejemplo: 'Tú inviertes.' }), T('landing_acento', 'Landing: cursiva', 100, { opcional: true, ejemplo: 'Nosotros hacemos el resto.' }),
        P('landing_bajada', 'Landing: bajada', 500, { opcional: true }),
        T('honorarios', 'Honorarios', 80, { opcional: true, ejemplo: '8 % de la utilidad' }),
        T('tiempo', 'Tiempo típico', 80, { opcional: true, ejemplo: '6 a 9 meses' }),
        T('inversion_minima', 'Inversión mínima', 80, { opcional: true }),
        P('esquema_legal', 'Esquema legal', 400, { opcional: true, ejemplo: 'A nombre del inversionista o en fideicomiso.' }),
        { id: 'incluye', etiqueta: 'Qué incluye (una línea por punto)', tipo: 'lista_textos', max: 12, opcional: true },
      ],
    }],
  },
  {
    id: 'entregables', titulo: 'Entregables',
    descripcion: 'Servicios inmobiliarios concretos que se piden y se entregan con su informe: avalúos, estudios de mercado, factibilidad…',
    campos: [],
    listas: [{ id: 'items', etiqueta: 'Entregables', titulo: 'titulo', max: 16, campos: [T('titulo', 'Nombre', 60), P('texto', 'Qué recibe la persona', 300),
      T('codigo', 'Producto del catálogo', 40, { opcional: true, ejemplo: 'INFORME_LOTE', ayuda: 'El precio sale del catálogo de productos (un solo lugar). Si lo pones, manda sobre el precio escrito.' }),
      T('precio', 'Precio escrito', 60, { opcional: true, ayuda: 'Solo si el producto no está en el catálogo. Vacío = no se muestra precio.' }), { id: 'visible', etiqueta: 'Se muestra', tipo: 'si_no' }] }],
  },
  {
    id: 'proyectos', titulo: 'Proyectos',
    descripcion: 'Los proyectos del carrusel, en orden. La foto va a pantalla completa: mejor horizontal y de 2560 px o más.',
    campos: [U('todos', 'Enlace «Todos los proyectos»', { ejemplo: 'https://crm.321archlab.com/cargotectura' })],
    listas: [{ id: 'items', etiqueta: 'Proyectos', titulo: 'nombre', max: 16, campos: [T('nombre', 'Nombre', 60), T('lugar', 'Lugar o tipo', 40, { opcional: true }), F('foto', 'Foto'), U('enlace', 'Enlace de su ficha')] }],
  },
  {
    id: 'obra', titulo: 'Obra real',
    descripcion: 'Las fotos de obra que corren en tres columnas. Verticales y solo de obras propias: nada de fotos de stock.',
    campos: [],
    listas: [{ id: 'fotos', etiqueta: 'Fotos de obra', titulo: 'foto', max: 24, campos: [F('foto', 'Foto', { opcional: false }), T('pie', 'Qué se ve', 80, { opcional: true, ejemplo: 'Encofrado de losa, Le Paysage' })] }],
  },
  {
    id: 'equipo', titulo: 'Equipo',
    descripcion: 'Los roles del cuerpo técnico, operativo y la IA. Cada rol muestra su foto al pasar el cursor.',
    campos: [T('lider_nombre', 'Quién dirige', 60, { opcional: true, ejemplo: 'Byron Cujano' }), T('lider_cargo', 'Su cargo', 100, { opcional: true }),
      F('lider_foto', 'Su foto', { ayuda: 'Vertical. Sale grande al lado de los roles del equipo.' })],
    listas: [{ id: 'roles', etiqueta: 'Roles', titulo: 'nombre', max: 18, campos: [T('grupo', 'Grupo', 40, { ejemplo: 'Cuerpo técnico' }), T('nombre', 'Rol', 60), F('foto', 'Foto del rol')] },
      { id: 'testimonios', etiqueta: 'Testimonios de clientes reales', titulo: 'nombre', max: 6, campos: [T('nombre', 'Nombre del cliente', 60), T('detalle', 'Qué hizo con 321', 80, { opcional: true, ejemplo: 'Compró en Le Paysage' }), P('texto', 'Lo que dijo (textual y con su permiso)', 400), F('foto', 'Su foto (opcional)', { ayuda: 'Solo con su permiso.' })] }],
  },
  {
    id: 'elige', titulo: '¿Qué quieres hacer?',
    descripcion: 'Las opciones del final. Cada una abre WhatsApp con el tema ya escrito.',
    campos: [],
    listas: [{ id: 'opciones', etiqueta: 'Opciones', titulo: 'titulo', max: 8, campos: [T('titulo', 'Opción', 60), T('etiqueta', 'Etiqueta', 30, { opcional: true }), F('foto', 'Foto'), U('url', 'Enlace exacto (vacío = WhatsApp con el tema escrito)')] }],
  },
  {
    id: 'todo', titulo: 'Todo 321',
    descripcion: 'Los enlaces del centro de todo lo de 321. Las landings publicadas y los cursos inmobiliarios se agregan solos.',
    campos: [P('nucleo_texto', 'Texto de la tarjeta principal (el núcleo del negocio)', 300, { opcional: true, ejemplo: 'Desarrollamos proyectos propios con un método: primero vendemos, después construimos.' }), { id: 'academy_cursos', etiqueta: 'Cursos de Academy que se muestran (dirección de cada uno, una por línea)', tipo: 'lista_textos', max: 20, opcional: true, ayuda: 'Solo cursos de temas inmobiliarios.' }],
    listas: [{ id: 'enlaces', etiqueta: 'Enlaces', titulo: 'titulo', max: 30, campos: [T('grupo', 'Grupo', 40, { ejemplo: 'Proyectos 321' }), T('titulo', 'Título', 60), U('url', 'Enlace'), T('nota', 'Nota', 60, { opcional: true }), { id: 'menu', etiqueta: 'También en el menú y el pie', tipo: 'si_no', opcional: true, ayuda: 'Los marcados salen en el menú y en el pie del sitio (máximo 6). Si no marcas ninguno, salen los 3 primeros.' }] }],
  },
  {
    id: 'cierre', titulo: 'Cierre',
    descripcion: 'La pantalla final: la cuenta «3 · 2 · 1» y la invitación a hablar.',
    campos: [T('titulo', 'Titular', 60, { ejemplo: 'Tu proyecto' }), T('acento', 'Cursiva', 60, { ejemplo: 'empieza aquí.' }), T('boton', 'Botón principal', 40, { ejemplo: 'Escríbenos por WhatsApp' }), F('foto', 'Foto de fondo')],
    listas: [],
  },
]

/** Lugares del banco de fotos (public/sitio/fotos/LEEME.md): el panel permite subir cada una. */
export const FOTOS_BANCO: { id: string; nombre: string; detalle: string }[] = [
  { id: 'paysage_dia', nombre: 'Le Paysage de día', detalle: 'Fachada completa, horizontal' },
  { id: 'paysage_noche', nombre: 'Le Paysage de noche', detalle: 'Con luces encendidas' },
  { id: 'plano_elevacion', nombre: 'Elevación frontal (Revit)', detalle: 'SVG o PNG exportado de Revit' },
  { id: 'obra', nombre: 'Fotos de obra', detalle: 'Verticales; se suben en «Obra real»' },
]

/** Contenido del sitio: un bloque por apartado; `capitulos` guarda un bloque por capítulo. */
export type Contenido = Record<string, Bloque>
export interface Sitio { id: string; empresa_id: string; publicado: boolean; contenido: Contenido; borrador: Contenido; publicado_at: string | null; updated_at: string | null }

// ---------- limpieza (servidor) ----------
const txt = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const esUrl = (v: unknown) => { const u = txt(v, 600); return /^https?:\/\//i.test(u) ? u : '' }

function limpiarCampo(c: Campo, v: unknown): Valor {
  switch (c.tipo) {
    case 'si_no': { const si = v === true || v === 'true'; return c.opcional && !si ? undefined : si } // opcional: solo se guarda cuando está marcado
    case 'numero': { const n = Number(v); return Number.isFinite(n) ? n : undefined }
    case 'url': case 'foto': return esUrl(v) || undefined
    case 'lista_textos': return (Array.isArray(v) ? v : String(v ?? '').split('\n')).map((x) => txt(x, 200)).filter(Boolean).slice(0, c.max || 20)
    default: { const s = txt(v, c.max || 200); return s || undefined }
  }
}

function limpiarBloque(campos: Campo[], b: Record<string, unknown> | undefined): Bloque {
  const out: Bloque = {}
  for (const c of campos) { const v = limpiarCampo(c, b?.[c.id]); if (v !== undefined && !(Array.isArray(v) && !v.length)) out[c.id] = v }
  return out
}

/** Limpia todo el contenido con lista blanca: lo que no está en el esquema no se guarda. */
export function limpiarContenido(x: unknown): Contenido {
  const c = (x && typeof x === 'object' ? x : {}) as Record<string, Record<string, unknown>>
  const out: Contenido = {}
  for (const a of APARTADOS) {
    if (a.id === 'capitulos') continue
    const b: Bloque = limpiarBloque(a.campos, c[a.id])
    for (const l of a.listas) {
      const items = Array.isArray(c[a.id]?.[l.id]) ? (c[a.id][l.id] as Record<string, unknown>[]) : []
      const limpios = items.slice(0, l.max).map((it) => limpiarBloque(l.campos, it)).filter((it) => it[l.titulo])
      if (limpios.length) b[l.id] = limpios
    }
    if (Object.keys(b).length) out[a.id] = b
  }
  const caps: Bloque = {}
  for (const k of CAPITULOS) { const b = limpiarBloque(CAMPOS_CAPITULO, c.capitulos?.[k.id] as Bloque | undefined); if (Object.keys(b).length) caps[k.id] = b }
  if (Object.keys(caps).length) out.capitulos = caps
  return out
}
export { CAMPOS_CAPITULO }

// ---------- lo que falta (lo calcula el sistema, no un modelo) ----------
export interface Falta { donde: string; que: string }
export function queFalta(c: Contenido): Falta[] {
  const f: Falta[] = []
  const marca = c.marca || {}
  if (!marca.whatsapp) f.push({ donde: 'Marca y contacto', que: 'Falta el número de WhatsApp: todos los botones del sitio dependen de él.' })
  const negocios = (c.negocios?.items || []) as Bloque[]
  for (const n of negocios) {
    if (!n.foto) f.push({ donde: `Negocio «${n.titulo}»`, que: 'Sin foto propia: usa una provisional.' })
    if (n.landing_publicada) for (const [k, nom] of [['honorarios', 'honorarios'], ['tiempo', 'tiempo típico'], ['inversion_minima', 'inversión mínima'], ['esquema_legal', 'esquema legal']] as const)
      if (!n[k]) f.push({ donde: `Landing «${n.titulo}»`, que: `Falta ${nom}: la landing no lo muestra hasta que lo pongas.` })
  }
  const proyectos = (c.proyectos?.items || []) as Bloque[]
  const sinFoto = proyectos.filter((p) => !p.foto).length
  if (sinFoto) f.push({ donde: 'Proyectos', que: `${sinFoto} de ${proyectos.length} proyectos sin foto en alta.` })
  const roles = (c.equipo?.roles || []) as Bloque[]
  const rolesSin = roles.filter((r) => !r.foto).length
  if (rolesSin) f.push({ donde: 'Equipo', que: `${rolesSin} de ${roles.length} roles sin foto.` })
  return f
}
