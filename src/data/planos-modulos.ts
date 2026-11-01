// Planos de cada módulo de la calculadora, a escala real (todo en metros). Se dibujan en PlanoModulo.tsx.
// Medidas interiores de un contenedor (ISO 668): 40' High Cube 12,03 × 2,35 m · 20' 5,90 × 2,35 m. Los módulos que unen
// contenedores lado a lado abren el muro común con refuerzo de acero; los módulos de varias unidades van apilados
// (dos plantas) con corredor y escalera exterior de acero. Las áreas de cada espacio NO se escriben: se calculan de su
// rectángulo (regla C). Origen (0,0) = esquina noroeste del interior; x crece al este y y al sur.

export type Lado = 'n' | 's' | 'e' | 'o'
export type TipoMueble =
  | 'cama' | 'sofa' | 'poltrona' | 'cocina' | 'nevera' | 'mesa' | 'silla' | 'inodoro' | 'lavamanos' | 'ducha' | 'closet'
  | 'escritorio' | 'estante' | 'mostrador' | 'archivador' | 'lavadora' | 'lavadero'

export type Cuarto = { n: string; x: number; y: number; w: number; h: number; lx?: number; ly?: number }
export type Mueble = { t: TipoMueble; x: number; y: number; w: number; h: number; l?: Lado }
/** Puerta: `o` orientación del muro ('h' = muro horizontal, 'v' = vertical), `l` ancho libre, `a` hacia dónde abre (+1 sur/este, −1 norte/oeste), `b` bisagra al inicio o al final del vano. */
export type Puerta = { x: number; y: number; l: number; o: 'h' | 'v'; a: 1 | -1; b: 'i' | 'f' }
export type Ventana = { x: number; y: number; l: number; o: 'h' | 'v' }
export type Vano = { x: number; y: number; l: number; o: 'h' | 'v' }
export type Linea = { x1: number; y1: number; x2: number; y2: number }
export type Planta = {
  nombre: string; ancho: number; fondo: number
  cuartos: Cuarto[]; muebles: Mueble[]; puertas: Puerta[]; ventanas: Ventana[]; vanos: Vano[]
  /** Muros dobles entre contenedores (se cuentan como superficie ocupada, no útil). */
  muros: { x: number; y: number; w: number; h: number }[]
  /** Muro común abierto con refuerzo de acero: línea de puntos y postes. */
  abiertos: Linea[]; postes: { x: number; y: number }[]
  /** Planta alta: corredor de acero con la escalera en el extremo este; planta baja: pie de la escalera. */
  acceso?: 'corredor' | 'escalera'
}
export type Plano = { plantas: Planta[]; descripcion: string }

type Parte = { cuartos: Cuarto[]; muebles: Mueble[]; puertas: Puerta[]; ventanas: Ventana[]; vanos: Vano[] }

const A = 2.35      // ancho interior de un contenedor
const L40 = 12.03   // largo interior de un 40' HC
const L20 = 5.9     // largo interior de un 20'

const vacio = (): Parte => ({ cuartos: [], muebles: [], puertas: [], ventanas: [], vanos: [] })
const unir = (...ps: Parte[]): Parte => ({
  cuartos: ps.flatMap((p) => p.cuartos), muebles: ps.flatMap((p) => p.muebles), puertas: ps.flatMap((p) => p.puertas),
  ventanas: ps.flatMap((p) => p.ventanas), vanos: ps.flatMap((p) => p.vanos),
})
const voltea = (l?: Lado): Lado | undefined => (l === 'e' ? 'o' : l === 'o' ? 'e' : l)

/** Coloca una parte desplazada (ox, oy) y, si `espejo`, volteada de este a oeste dentro de su ancho. */
function colocar(p: Parte, ox: number, oy: number, ancho: number, espejo = false): Parte {
  const mx = (x: number, w: number) => (espejo ? ox + ancho - (x + w) : ox + x)
  const px = (x: number) => (espejo ? ox + ancho - x : ox + x)
  return {
    cuartos: p.cuartos.map((c) => ({ ...c, x: mx(c.x, c.w), y: c.y + oy, lx: c.lx == null ? undefined : px(c.lx), ly: c.ly == null ? undefined : c.ly + oy })),
    muebles: p.muebles.map((m) => ({ ...m, x: mx(m.x, m.w), y: m.y + oy, l: espejo ? voltea(m.l) : m.l })),
    puertas: p.puertas.map((d) => (d.o === 'h'
      ? { ...d, x: mx(d.x, d.l), y: d.y + oy, b: espejo ? (d.b === 'i' ? 'f' : 'i') : d.b }
      : { ...d, x: px(d.x), y: d.y + oy, a: (espejo ? -d.a : d.a) as 1 | -1 })),
    ventanas: p.ventanas.map((v) => (v.o === 'h' ? { ...v, x: mx(v.x, v.l), y: v.y + oy } : { ...v, x: px(v.x), y: v.y + oy })),
    vanos: p.vanos.map((v) => (v.o === 'h' ? { ...v, x: mx(v.x, v.l), y: v.y + oy } : { ...v, x: px(v.x), y: v.y + oy })),
  }
}

function planta(nombre: string, ancho: number, fondo: number, p: Parte, extra: Partial<Planta> = {}): Planta {
  return { nombre, ancho, fondo, ...p, muros: [], abiertos: [], postes: [], ...extra }
}

// ─────────────────────────── Piezas de un contenedor ───────────────────────────

/** 40' HC con una suite o casa de 1 dormitorio: sala-cocina, baño, paso y dormitorio. */
function suite30(sala = 'Sala-cocina', dorm = 'Dormitorio'): Parte {
  return {
    cuartos: [
      { n: sala, x: 0, y: 0, w: 5.0, h: A }, { n: 'Baño', x: 5.0, y: 0, w: 2.0, h: 1.4 },
      { n: 'Paso', x: 5.0, y: 1.4, w: 2.0, h: 0.95 }, { n: dorm, x: 7.0, y: 0, w: L40 - 7.0, h: A },
    ],
    muebles: [
      { t: 'cocina', x: 0.12, y: 0.12, w: 2.8, h: 0.6 }, { t: 'nevera', x: 2.95, y: 0.12, w: 0.65, h: 0.65 },
      { t: 'sofa', x: 2.5, y: 1.4, w: 2.0, h: 0.85, l: 's' },
      { t: 'inodoro', x: 5.15, y: 0.12, w: 0.4, h: 0.7, l: 'n' }, { t: 'lavamanos', x: 5.15, y: 0.95, w: 0.4, h: 0.4 },
      { t: 'ducha', x: 6.0, y: 0.12, w: 0.9, h: 0.9 },
      { t: 'cama', x: 9.95, y: 0.38, w: 2.0, h: 1.6, l: 'e' }, { t: 'closet', x: 7.3, y: 0.12, w: 1.5, h: 0.6 },
    ],
    puertas: [
      { x: 0.6, y: A, l: 0.9, o: 'h', a: -1, b: 'i' }, { x: 5.4, y: 1.4, l: 0.8, o: 'h', a: 1, b: 'i' }, { x: 7.0, y: 1.4, l: 0.9, o: 'v', a: 1, b: 'i' },
    ],
    ventanas: [
      { x: 2.6, y: A, l: 1.8, o: 'h' }, { x: 3.9, y: 0, l: 0.9, o: 'h' }, { x: 5.9, y: 0, l: 0.8, o: 'h' },
      { x: 9.0, y: 0, l: 1.8, o: 'h' }, { x: L40, y: 0.6, l: 1.2, o: 'v' },
    ],
    vanos: [],
  }
}

/** 20' con un estudio (cocineta, cama y baño al fondo). */
function estudio20(): Parte {
  return {
    cuartos: [{ n: 'Estudio', x: 0, y: 0, w: 4.7, h: A }, { n: 'Baño', x: 4.7, y: 0, w: 1.2, h: A }],
    muebles: [
      { t: 'cocina', x: 0.12, y: 0.12, w: 1.8, h: 0.6 }, { t: 'nevera', x: 1.95, y: 0.12, w: 0.6, h: 0.6 },
      { t: 'mesa', x: 0.12, y: 1.3, w: 0.6, h: 0.6 }, { t: 'cama', x: 2.65, y: 0.12, w: 1.4, h: 1.9, l: 'n' },
      { t: 'ducha', x: 4.85, y: 0.12, w: 0.9, h: 0.9 }, { t: 'inodoro', x: 5.38, y: 1.25, w: 0.4, h: 0.65, l: 'e' },
      { t: 'lavamanos', x: 4.78, y: 1.15, w: 0.4, h: 0.5 },
    ],
    puertas: [{ x: 1.5, y: A, l: 0.8, o: 'h', a: -1, b: 'i' }, { x: 4.7, y: 1.72, l: 0.6, o: 'v', a: -1, b: 'i' }],
    ventanas: [{ x: 2.9, y: 0, l: 1.0, o: 'h' }, { x: 2.9, y: A, l: 1.2, o: 'h' }, { x: 0, y: 0.95, l: 0.8, o: 'v' }, { x: 5.0, y: 0, l: 0.6, o: 'h' }],
    vanos: [],
  }
}

/** 20' con un local comercial (exhibidor, mostrador y baño). */
function local20(): Parte {
  return {
    cuartos: [{ n: 'Local', x: 0, y: 0, w: 4.5, h: A }, { n: 'Baño', x: 4.5, y: 0, w: 1.4, h: A }],
    muebles: [
      { t: 'estante', x: 0.12, y: 0.12, w: 3.0, h: 0.4 }, { t: 'mostrador', x: 1.6, y: 1.0, w: 1.6, h: 0.55 },
      { t: 'inodoro', x: 5.38, y: 0.12, w: 0.4, h: 0.7, l: 'n' }, { t: 'lavamanos', x: 4.65, y: 1.2, w: 0.4, h: 0.5 },
    ],
    puertas: [{ x: 0.5, y: A, l: 0.9, o: 'h', a: -1, b: 'i' }, { x: 4.5, y: 1.55, l: 0.7, o: 'v', a: -1, b: 'i' }],
    ventanas: [{ x: 1.8, y: A, l: 2.0, o: 'h' }, { x: 3.4, y: 0, l: 0.9, o: 'h' }, { x: 4.8, y: 0, l: 0.6, o: 'h' }],
    vanos: [],
  }
}

/** 40' HC con una oficina independiente: puestos de trabajo, baño, paso y cocineta. */
function oficina30(): Parte {
  return {
    cuartos: [
      { n: 'Zona de trabajo', x: 0, y: 0, w: 8.2, h: A }, { n: 'Baño', x: 8.2, y: 0, w: 1.8, h: 1.4 },
      { n: 'Paso', x: 8.2, y: 1.4, w: 1.8, h: 0.95 }, { n: 'Cocineta', x: 10.0, y: 0, w: L40 - 10.0, h: A },
    ],
    muebles: [
      { t: 'archivador', x: 0.12, y: 0.12, w: 0.5, h: 0.9 },
      { t: 'escritorio', x: 2.0, y: 0.12, w: 1.4, h: 0.7 }, { t: 'silla', x: 2.5, y: 0.88, w: 0.45, h: 0.45 },
      { t: 'escritorio', x: 4.0, y: 0.12, w: 1.4, h: 0.7 }, { t: 'silla', x: 4.5, y: 0.88, w: 0.45, h: 0.45 },
      { t: 'escritorio', x: 6.0, y: 0.12, w: 1.4, h: 0.7 }, { t: 'silla', x: 6.5, y: 0.88, w: 0.45, h: 0.45 },
      { t: 'inodoro', x: 8.35, y: 0.12, w: 0.4, h: 0.7, l: 'n' }, { t: 'lavamanos', x: 8.35, y: 0.95, w: 0.4, h: 0.4 },
      { t: 'cocina', x: 11.3, y: 0.12, w: 0.6, h: 1.45 }, { t: 'nevera', x: 11.3, y: 1.6, w: 0.65, h: 0.65 }, { t: 'mesa', x: 10.15, y: 0.5, w: 0.6, h: 0.6 },
    ],
    puertas: [{ x: 0.6, y: A, l: 0.9, o: 'h', a: -1, b: 'i' }, { x: 8.6, y: 1.4, l: 0.8, o: 'h', a: 1, b: 'i' }],
    ventanas: [
      { x: 2.2, y: 0, l: 1.0, o: 'h' }, { x: 4.2, y: 0, l: 1.0, o: 'h' }, { x: 6.2, y: 0, l: 1.0, o: 'h' },
      { x: 2.6, y: A, l: 3.4, o: 'h' }, { x: L40, y: 0.8, l: 1.0, o: 'v' }, { x: 8.6, y: 0, l: 0.6, o: 'h' },
    ],
    vanos: [{ x: 10.0, y: 1.4, l: 0.95, o: 'v' }],
  }
}

/** 40' HC con un local comercial: salón de ventas, baño, paso y bodega. */
function local30(): Parte {
  return {
    cuartos: [
      { n: 'Salón de ventas', x: 0, y: 0, w: 8.2, h: A }, { n: 'Baño', x: 8.2, y: 0, w: 1.8, h: 1.4 },
      { n: 'Paso', x: 8.2, y: 1.4, w: 1.8, h: 0.95 }, { n: 'Bodega', x: 10.0, y: 0, w: L40 - 10.0, h: A },
    ],
    muebles: [
      { t: 'estante', x: 0.12, y: 0.12, w: 6.5, h: 0.4 }, { t: 'mesa', x: 2.2, y: 1.0, w: 1.4, h: 0.7 }, { t: 'mostrador', x: 5.5, y: 1.3, w: 2.0, h: 0.6 },
      { t: 'inodoro', x: 8.35, y: 0.12, w: 0.4, h: 0.7, l: 'n' }, { t: 'lavamanos', x: 8.35, y: 0.95, w: 0.4, h: 0.4 },
      { t: 'estante', x: 10.15, y: 0.12, w: 1.8, h: 0.4 }, { t: 'estante', x: 11.5, y: 0.6, w: 0.4, h: 1.2 },
    ],
    puertas: [{ x: 0.5, y: A, l: 1.0, o: 'h', a: -1, b: 'i' }, { x: 8.6, y: 1.4, l: 0.8, o: 'h', a: 1, b: 'i' }, { x: 10.0, y: 1.4, l: 0.9, o: 'v', a: 1, b: 'i' }],
    ventanas: [{ x: 2.0, y: A, l: 4.5, o: 'h' }, { x: 7.0, y: 0, l: 0.9, o: 'h' }, { x: 8.6, y: 0, l: 0.6, o: 'h' }, { x: L40, y: 0.8, l: 1.0, o: 'v' }],
    vanos: [],
  }
}

// ─────────────────────────── Módulos de dos contenedores lado a lado (12,03 × 4,70) ───────────────────────────

const F2 = 2 * A
const sala2 = 'Sala · Comedor · Cocina'
const abrir2 = (hasta: number, postes: number[]) => ({ abiertos: [{ x1: 0, y1: A, x2: hasta, y2: A }], postes: postes.map((x) => ({ x, y: A })) })

/** Suite 60 de 2 dormitorios y 2 baños, o casa de 60 m². */
function dosDormitorios(): Planta {
  const sillas: Mueble[] = [1.45, 2.35].flatMap((x) => [1.45, 2.85].map((y) => ({ t: 'silla' as const, x, y, w: 0.4, h: 0.4 })))
  return planta('Planta', L40, F2, {
    cuartos: [
      { n: sala2, x: 0, y: 0, w: 6.0, h: F2 }, { n: '', x: 6.0, y: 0, w: 1.0, h: F2 },
      { n: 'Dormitorio 1', x: 7.0, y: 0, w: 3.2, h: A }, { n: 'Baño 1', x: 10.2, y: 0, w: L40 - 10.2, h: A },
      { n: 'Dormitorio 2', x: 7.0, y: A, w: 3.2, h: A }, { n: 'Baño 2', x: 10.2, y: A, w: L40 - 10.2, h: A },
    ],
    muebles: [
      { t: 'cocina', x: 0.12, y: 0.12, w: 3.0, h: 0.6 }, { t: 'nevera', x: 3.15, y: 0.12, w: 0.65, h: 0.65 },
      { t: 'mesa', x: 1.3, y: 1.9, w: 1.6, h: 0.9 }, ...sillas,
      { t: 'sofa', x: 0.6, y: 3.7, w: 2.2, h: 0.9, l: 's' }, { t: 'poltrona', x: 3.3, y: 3.6, w: 0.9, h: 0.9 },
      { t: 'cama', x: 8.15, y: 0.4, w: 2.0, h: 1.6, l: 'e' }, { t: 'closet', x: 7.15, y: 0.12, w: 0.9, h: 0.6 },
      { t: 'inodoro', x: 10.35, y: 0.12, w: 0.4, h: 0.65, l: 'n' }, { t: 'ducha', x: 10.95, y: 0.12, w: 0.9, h: 0.9 }, { t: 'lavamanos', x: 11.5, y: 1.25, w: 0.4, h: 0.5 },
      { t: 'cama', x: 8.15, y: 2.75, w: 2.0, h: 1.6, l: 'e' }, { t: 'closet', x: 7.15, y: 2.47, w: 0.9, h: 0.6 },
      { t: 'inodoro', x: 10.35, y: 2.47, w: 0.4, h: 0.65, l: 'n' }, { t: 'ducha', x: 10.95, y: 2.47, w: 0.9, h: 0.9 }, { t: 'lavamanos', x: 11.5, y: 3.6, w: 0.4, h: 0.5 },
    ],
    puertas: [
      { x: 4.4, y: F2, l: 0.9, o: 'h', a: -1, b: 'f' },
      { x: 7.0, y: 1.3, l: 0.9, o: 'v', a: 1, b: 'i' }, { x: 10.2, y: 1.5, l: 0.7, o: 'v', a: 1, b: 'i' },
      { x: 7.0, y: 3.6, l: 0.9, o: 'v', a: 1, b: 'i' }, { x: 10.2, y: 3.85, l: 0.7, o: 'v', a: 1, b: 'i' },
    ],
    ventanas: [
      { x: 0.5, y: F2, l: 2.2, o: 'h' }, { x: 4.4, y: 0, l: 1.2, o: 'h' }, { x: 0, y: 0.9, l: 1.2, o: 'v' }, { x: 0, y: 3.0, l: 1.2, o: 'v' },
      { x: 8.4, y: 0, l: 1.5, o: 'h' }, { x: 8.4, y: F2, l: 1.5, o: 'h' }, { x: L40, y: 0.7, l: 0.7, o: 'v' }, { x: L40, y: 3.0, l: 0.7, o: 'v' },
    ],
    vanos: [],
  }, abrir2(6.0, [0.1, 3.0, 5.9]))
}

/** Suite 60 de 1 dormitorio amplio. */
function dormitorioAmplio(): Planta {
  const sillas: Mueble[] = [1.5, 2.4].flatMap((x) => [1.45, 2.85].map((y) => ({ t: 'silla' as const, x, y, w: 0.4, h: 0.4 })))
  return planta('Planta', L40, F2, {
    cuartos: [
      { n: sala2, x: 0, y: 0, w: 7.2, h: F2 }, { n: 'Dormitorio', x: 7.2, y: 0, w: L40 - 7.2, h: 2.6 },
      { n: 'Estudio', x: 7.2, y: 2.6, w: 2.5, h: 2.1 }, { n: 'Baño', x: 9.7, y: 2.6, w: L40 - 9.7, h: 2.1 },
    ],
    muebles: [
      { t: 'cocina', x: 0.12, y: 0.12, w: 3.4, h: 0.6 }, { t: 'nevera', x: 3.55, y: 0.12, w: 0.65, h: 0.65 },
      { t: 'mesa', x: 1.3, y: 1.9, w: 1.8, h: 0.9 }, ...sillas, { t: 'sofa', x: 3.9, y: 3.7, w: 2.5, h: 0.9, l: 's' },
      { t: 'cama', x: 9.95, y: 0.5, w: 2.0, h: 1.6, l: 'e' }, { t: 'closet', x: 7.35, y: 0.12, w: 1.6, h: 0.6 },
      { t: 'escritorio', x: 8.0, y: 4.05, w: 1.4, h: 0.6 }, { t: 'silla', x: 8.5, y: 3.55, w: 0.45, h: 0.45 }, { t: 'estante', x: 9.2, y: 2.7, w: 0.45, h: 1.2 },
      { t: 'inodoro', x: 11.4, y: 2.75, w: 0.4, h: 0.65, l: 'n' }, { t: 'lavamanos', x: 9.85, y: 3.5, w: 0.4, h: 0.5 }, { t: 'ducha', x: 11.0, y: 3.7, w: 0.9, h: 0.9 },
    ],
    puertas: [
      { x: 0.8, y: F2, l: 0.9, o: 'h', a: -1, b: 'i' }, { x: 7.2, y: 1.2, l: 0.9, o: 'v', a: 1, b: 'i' },
      { x: 7.2, y: 2.8, l: 0.8, o: 'v', a: 1, b: 'i' }, { x: 9.9, y: 2.6, l: 0.8, o: 'h', a: 1, b: 'i' },
    ],
    ventanas: [
      { x: 3.9, y: F2, l: 2.5, o: 'h' }, { x: 4.4, y: 0, l: 1.5, o: 'h' }, { x: 0, y: 0.9, l: 1.2, o: 'v' }, { x: 0, y: 3.0, l: 1.2, o: 'v' },
      { x: 9.0, y: 0, l: 1.8, o: 'h' }, { x: L40, y: 0.8, l: 1.2, o: 'v' }, { x: L40, y: 3.0, l: 0.7, o: 'v' }, { x: 7.9, y: F2, l: 1.0, o: 'h' },
    ],
    vanos: [],
  }, abrir2(7.2, [0.1, 3.6, 7.1]))
}

/** Oficina 60 abierta: planta libre, sala de reuniones, cocineta y baño. */
function oficinaAbierta(): Planta {
  const puestos: Mueble[] = [0.5, 2.2, 3.9, 5.6].flatMap((x) => [
    { t: 'escritorio' as const, x, y: 0.12, w: 1.4, h: 0.7 }, { t: 'silla' as const, x: x + 0.5, y: 0.88, w: 0.45, h: 0.45 },
  ])
  const sillasMesa: Mueble[] = [9.3, 10.1, 10.9].flatMap((x) => [0.25, 1.75].map((y) => ({ t: 'silla' as const, x, y, w: 0.4, h: 0.4 })))
  return planta('Planta', L40, F2, {
    cuartos: [
      { n: 'Planta libre de trabajo', x: 0, y: 0, w: 8.0, h: F2 }, { n: 'Sala de reuniones', x: 8.0, y: 0, w: L40 - 8.0, h: 2.4 },
      { n: 'Paso', x: 8.0, y: 2.4, w: 1.8, h: 0.8 }, { n: 'Baño', x: 8.0, y: 3.2, w: 1.8, h: 1.5 }, { n: 'Cocineta', x: 9.8, y: 2.4, w: L40 - 9.8, h: 2.3 },
    ],
    muebles: [
      ...puestos,
      { t: 'escritorio', x: 0.5, y: 2.6, w: 1.4, h: 0.7 }, { t: 'silla', x: 1.0, y: 3.36, w: 0.45, h: 0.45 },
      { t: 'escritorio', x: 2.2, y: 2.6, w: 1.4, h: 0.7 }, { t: 'silla', x: 2.7, y: 3.36, w: 0.45, h: 0.45 },
      { t: 'mostrador', x: 3.9, y: 3.6, w: 1.6, h: 0.7 }, { t: 'archivador', x: 0.12, y: 4.1, w: 1.2, h: 0.5 },
      { t: 'mesa', x: 9.1, y: 0.7, w: 2.4, h: 1.0 }, ...sillasMesa,
      { t: 'ducha', x: 8.1, y: 3.9, w: 0.7, h: 0.7 }, { t: 'inodoro', x: 9.3, y: 4.05, w: 0.4, h: 0.6, l: 's' }, { t: 'lavamanos', x: 8.1, y: 3.3, w: 0.45, h: 0.4 },
      { t: 'cocina', x: 11.4, y: 2.52, w: 0.6, h: 1.4 }, { t: 'nevera', x: 11.35, y: 4.0, w: 0.65, h: 0.65 }, { t: 'mesa', x: 10.0, y: 3.3, w: 0.8, h: 0.8 },
    ],
    puertas: [
      { x: 5.5, y: F2, l: 0.9, o: 'h', a: -1, b: 'i' }, { x: 8.0, y: 1.3, l: 0.9, o: 'v', a: 1, b: 'i' }, { x: 9.0, y: 3.2, l: 0.8, o: 'h', a: 1, b: 'f' },
    ],
    ventanas: [
      { x: 0.7, y: F2, l: 3.0, o: 'h' }, { x: 0.8, y: 0, l: 5.5, o: 'h' }, { x: 9.0, y: 0, l: 2.5, o: 'h' }, { x: L40, y: 0.6, l: 1.2, o: 'v' },
      { x: L40, y: 3.0, l: 0.8, o: 'v' }, { x: 0, y: 1.2, l: 1.2, o: 'v' }, { x: 0, y: 3.0, l: 1.2, o: 'v' },
    ],
    vanos: [{ x: 8.0, y: 2.4, l: 0.8, o: 'v' }, { x: 9.8, y: 2.5, l: 0.7, o: 'v' }],
  }, abrir2(8.0, [0.1, 4.0, 7.9]))
}

// ─────────────────────────── Casas de dos plantas (90 y 120 m²) ───────────────────────────

const sillasMesa = (xs: number[], ys: number[]): Mueble[] => xs.flatMap((x) => ys.map((y) => ({ t: 'silla' as const, x, y, w: 0.4, h: 0.4 })))

/** Casa 90: planta baja de 2 contenedores lado a lado (sala-comedor-cocina, baño social y dormitorio con vestidor) y planta alta
 *  de 1 contenedor (estar, 2 dormitorios y baño) sobre el contenedor sur. Escalera exterior de acero. */
function casa90(): Planta[] {
  const baja = planta('Planta baja', L40, F2, {
    cuartos: [
      { n: sala2, x: 0, y: 0, w: 7.2, h: F2 }, { n: 'Dormitorio', x: 7.2, y: 0, w: L40 - 7.2, h: 2.6 },
      { n: 'Baño social', x: 7.2, y: 2.6, w: 2.4, h: 2.1 }, { n: 'Vestidor', x: 9.6, y: 2.6, w: L40 - 9.6, h: 2.1 },
    ],
    muebles: [
      { t: 'cocina', x: 0.12, y: 0.12, w: 3.4, h: 0.6 }, { t: 'nevera', x: 3.55, y: 0.12, w: 0.65, h: 0.65 },
      { t: 'mesa', x: 1.4, y: 1.9, w: 1.8, h: 0.9 }, ...sillasMesa([1.6, 2.5], [1.45, 2.85]), { t: 'sofa', x: 3.9, y: 3.7, w: 2.5, h: 0.9, l: 's' },
      { t: 'cama', x: 9.95, y: 0.5, w: 2.0, h: 1.6, l: 'e' }, { t: 'closet', x: 7.35, y: 0.12, w: 1.6, h: 0.6 },
      { t: 'inodoro', x: 8.9, y: 2.75, w: 0.4, h: 0.65, l: 'n' }, { t: 'lavamanos', x: 7.35, y: 4.1, w: 0.5, h: 0.4 }, { t: 'ducha', x: 8.65, y: 3.75, w: 0.9, h: 0.9 },
      { t: 'closet', x: 11.4, y: 2.75, w: 0.6, h: 1.8 }, { t: 'closet', x: 9.7, y: 3.5, w: 0.6, h: 1.1 },
    ],
    puertas: [
      { x: 0.5, y: F2, l: 0.9, o: 'h', a: -1, b: 'i' }, { x: 7.2, y: 1.2, l: 0.9, o: 'v', a: 1, b: 'i' },
      { x: 7.2, y: 3.0, l: 0.8, o: 'v', a: 1, b: 'i' }, { x: 10.4, y: 2.6, l: 0.8, o: 'h', a: 1, b: 'i' },
    ],
    ventanas: [
      { x: 3.9, y: F2, l: 2.5, o: 'h' }, { x: 4.4, y: 0, l: 1.5, o: 'h' }, { x: 0, y: 0.9, l: 1.2, o: 'v' }, { x: 0, y: 3.0, l: 1.2, o: 'v' },
      { x: 9.0, y: 0, l: 1.8, o: 'h' }, { x: L40, y: 0.8, l: 1.2, o: 'v' }, { x: 8.3, y: F2, l: 0.8, o: 'h' }, { x: L40, y: 3.0, l: 0.7, o: 'v' },
    ],
    vanos: [],
  }, { ...abrir2(7.2, [0.1, 3.6, 7.1]), acceso: 'escalera' })
  const alta = planta('Planta alta', L40, A, {
    cuartos: [
      { n: 'Dormitorio 1', x: 0, y: 0, w: 3.6, h: A }, { n: 'Estar', x: 3.6, y: 0, w: 3.4, h: A },
      { n: 'Baño', x: 7.0, y: 0, w: 1.9, h: 1.35 }, { n: 'Paso', x: 7.0, y: 1.35, w: 1.9, h: 1.0 }, { n: 'Dormitorio 2', x: 8.9, y: 0, w: L40 - 8.9, h: A },
    ],
    muebles: [
      { t: 'cama', x: 0.15, y: 0.38, w: 2.0, h: 1.6, l: 'o' }, { t: 'closet', x: 2.3, y: 0.12, w: 1.1, h: 0.6 },
      { t: 'sofa', x: 4.0, y: 0.12, w: 2.0, h: 0.85, l: 'n' },
      { t: 'inodoro', x: 7.1, y: 0.12, w: 0.4, h: 0.65, l: 'n' }, { t: 'lavamanos', x: 7.1, y: 0.88, w: 0.4, h: 0.4 }, { t: 'ducha', x: 7.95, y: 0.12, w: 0.85, h: 0.85 },
      { t: 'cama', x: 9.95, y: 0.38, w: 2.0, h: 1.6, l: 'e' }, { t: 'closet', x: 9.0, y: 0.12, w: 0.8, h: 0.6 },
    ],
    puertas: [
      { x: 4.6, y: A, l: 0.9, o: 'h', a: -1, b: 'i' }, { x: 3.6, y: 1.4, l: 0.9, o: 'v', a: -1, b: 'i' },
      { x: 7.3, y: 1.35, l: 0.7, o: 'h', a: 1, b: 'i' }, { x: 8.9, y: 1.4, l: 0.9, o: 'v', a: 1, b: 'i' },
    ],
    ventanas: [
      { x: 0, y: 0.6, l: 1.2, o: 'v' }, { x: 1.0, y: 0, l: 1.4, o: 'h' }, { x: 4.2, y: 0, l: 1.6, o: 'h' }, { x: 7.95, y: 0, l: 0.6, o: 'h' },
      { x: 9.6, y: 0, l: 1.6, o: 'h' }, { x: L40, y: 0.6, l: 1.2, o: 'v' }, { x: 5.6, y: A, l: 1.0, o: 'h' },
    ],
    vanos: [{ x: 7.0, y: 1.35, l: 1.0, o: 'v' }],
  }, { acceso: 'corredor' })
  return [alta, baja]
}

/** Casa 120: planta baja de 2 contenedores lado a lado (sala-comedor amplia con cocina abierta, estudio, baño social y lavandería)
 *  y planta alta de otros 2 lado a lado (3 dormitorios y 2 baños alrededor de un estar). Escalera exterior de acero. */
function casa120(): Planta[] {
  const baja = planta('Planta baja', L40, F2, {
    cuartos: [
      { n: sala2, x: 0, y: 0, w: 7.6, h: F2 }, { n: 'Estudio', x: 7.6, y: 0, w: L40 - 7.6, h: A },
      { n: 'Baño social', x: 7.6, y: A, w: 2.4, h: A }, { n: 'Lavandería', x: 10.0, y: A, w: L40 - 10.0, h: A },
    ],
    muebles: [
      { t: 'cocina', x: 0.12, y: 0.12, w: 3.6, h: 0.6 }, { t: 'nevera', x: 3.75, y: 0.12, w: 0.65, h: 0.65 }, { t: 'mostrador', x: 1.3, y: 1.4, w: 2.2, h: 0.8 },
      { t: 'mesa', x: 1.4, y: 2.9, w: 1.8, h: 0.9 }, ...sillasMesa([1.9, 2.5], [2.45, 3.85]), { t: 'sofa', x: 4.4, y: 3.6, w: 2.6, h: 0.9, l: 's' },
      { t: 'escritorio', x: 8.2, y: 0.12, w: 1.6, h: 0.65 }, { t: 'silla', x: 8.8, y: 0.82, w: 0.45, h: 0.45 }, { t: 'estante', x: 11.5, y: 0.12, w: 0.45, h: 2.0 }, { t: 'poltrona', x: 10.4, y: 1.3, w: 0.8, h: 0.8 },
      { t: 'inodoro', x: 8.9, y: 2.5, w: 0.4, h: 0.65, l: 'n' }, { t: 'lavamanos', x: 7.75, y: 4.15, w: 0.5, h: 0.4 }, { t: 'ducha', x: 9.0, y: 3.7, w: 0.9, h: 0.9 },
      { t: 'lavadora', x: 10.15, y: 3.5, w: 0.6, h: 0.6 }, { t: 'lavadora', x: 10.85, y: 3.5, w: 0.6, h: 0.6 }, { t: 'lavadero', x: 11.5, y: 3.5, w: 0.45, h: 0.9 },
    ],
    puertas: [
      { x: 0.5, y: F2, l: 0.9, o: 'h', a: -1, b: 'i' }, { x: 7.6, y: 1.2, l: 0.9, o: 'v', a: 1, b: 'i' },
      { x: 7.6, y: 3.0, l: 0.8, o: 'v', a: 1, b: 'i' }, { x: 10.6, y: A, l: 0.8, o: 'h', a: 1, b: 'i' },
    ],
    ventanas: [
      { x: 4.4, y: F2, l: 2.6, o: 'h' }, { x: 0.5, y: 0, l: 1.2, o: 'h' }, { x: 5.0, y: 0, l: 1.8, o: 'h' }, { x: 0, y: 0.9, l: 1.2, o: 'v' }, { x: 0, y: 3.0, l: 1.2, o: 'v' },
      { x: 9.0, y: 0, l: 1.8, o: 'h' }, { x: L40, y: 0.6, l: 1.0, o: 'v' }, { x: 8.4, y: F2, l: 0.7, o: 'h' }, { x: L40, y: 3.0, l: 0.7, o: 'v' },
    ],
    vanos: [],
  }, { ...abrir2(7.6, [0.1, 3.8, 7.5]), acceso: 'escalera' })
  const alta = planta('Planta alta', L40, F2, {
    cuartos: [
      { n: 'Dormitorio 1', x: 0, y: 0, w: 4.0, h: A }, { n: 'Dormitorio 2', x: 0, y: A, w: 4.0, h: A },
      { n: 'Estar · acceso', x: 4.0, y: 0, w: 3.8, h: F2 },
      { n: 'Dormitorio 3', x: 7.8, y: 0, w: 2.9, h: A }, { n: 'Vestidor', x: 10.7, y: 0, w: L40 - 10.7, h: A },
      { n: 'Baño 1', x: 7.8, y: A, w: 2.0, h: A }, { n: 'Baño 2', x: 9.8, y: A, w: L40 - 9.8, h: A },
    ],
    muebles: [
      { t: 'cama', x: 0.15, y: 0.38, w: 2.0, h: 1.6, l: 'o' }, { t: 'closet', x: 2.5, y: 0.12, w: 1.3, h: 0.6 },
      { t: 'cama', x: 0.15, y: 2.75, w: 2.0, h: 1.6, l: 'o' }, { t: 'closet', x: 2.5, y: 2.47, w: 1.3, h: 0.6 },
      { t: 'sofa', x: 4.2, y: 0.12, w: 2.2, h: 0.85, l: 'n' }, { t: 'poltrona', x: 6.6, y: 0.2, w: 0.8, h: 0.8 }, { t: 'mesa', x: 5.1, y: 1.5, w: 1.2, h: 0.6 },
      { t: 'cama', x: 9.0, y: 0.15, w: 1.6, h: 2.0, l: 'n' }, { t: 'closet', x: 7.9, y: 0.12, w: 1.0, h: 0.6 }, { t: 'closet', x: 11.35, y: 0.12, w: 0.6, h: 1.1 },
      { t: 'inodoro', x: 8.9, y: 2.5, w: 0.4, h: 0.65, l: 'n' }, { t: 'lavamanos', x: 7.95, y: 4.15, w: 0.5, h: 0.4 }, { t: 'ducha', x: 8.85, y: 3.7, w: 0.9, h: 0.9 },
      { t: 'inodoro', x: 9.95, y: 2.5, w: 0.4, h: 0.65, l: 'n' }, { t: 'lavamanos', x: 9.95, y: 4.0, w: 0.5, h: 0.4 }, { t: 'ducha', x: 11.05, y: 3.7, w: 0.9, h: 0.9 },
    ],
    puertas: [
      { x: 4.9, y: F2, l: 0.9, o: 'h', a: -1, b: 'i' }, { x: 4.0, y: 1.3, l: 0.9, o: 'v', a: -1, b: 'i' }, { x: 4.0, y: 3.6, l: 0.9, o: 'v', a: -1, b: 'i' },
      { x: 7.8, y: 1.3, l: 0.9, o: 'v', a: 1, b: 'i' }, { x: 7.8, y: 3.0, l: 0.8, o: 'v', a: 1, b: 'i' },
      { x: 10.4, y: A, l: 0.8, o: 'h', a: 1, b: 'i' }, { x: 10.7, y: 1.3, l: 0.8, o: 'v', a: 1, b: 'i' },
    ],
    ventanas: [
      { x: 1.0, y: 0, l: 1.5, o: 'h' }, { x: 0, y: 0.6, l: 1.2, o: 'v' }, { x: 1.0, y: F2, l: 1.5, o: 'h' }, { x: 0, y: 3.0, l: 1.2, o: 'v' },
      { x: 4.5, y: 0, l: 1.8, o: 'h' }, { x: 6.4, y: F2, l: 0.9, o: 'h' }, { x: 9.0, y: 0, l: 1.6, o: 'h' }, { x: L40, y: 0.6, l: 0.8, o: 'v' },
      { x: 8.4, y: F2, l: 0.7, o: 'h' }, { x: 10.2, y: F2, l: 0.7, o: 'h' },
    ],
    vanos: [],
  }, { abiertos: [{ x1: 4.0, y1: A, x2: 7.8, y2: A }], postes: [{ x: 4.1, y: A }, { x: 5.9, y: A }, { x: 7.7, y: A }], acceso: 'corredor' })
  return [alta, baja]
}

// ─────────────────────────── Módulos apilados (dos plantas) ───────────────────────────

/** Dos unidades por planta o una por planta: la planta alta se llega por un corredor de acero con escalera exterior. */
function apilado(base: Parte, ancho: number, muros: Planta['muros'] = []): Planta[] {
  const baja = planta('Planta baja', ancho, A, base, { muros, acceso: 'escalera' })
  const alta = planta('Planta alta', ancho, A, base, { muros, acceso: 'corredor' })
  return [alta, baja]
}

/** Dos estudios (o locales) de 20' en un mismo 40': el segundo se espeja para que los baños queden pegados. */
function dobles20(unidad: () => Parte): { parte: Parte; muros: Planta['muros'] } {
  const mid = L40 - 2 * L20
  return { parte: unir(colocar(unidad(), 0, 0, L20), colocar(unidad(), L20 + mid, 0, L20, true)), muros: [{ x: L20, y: 0, w: mid, h: A }] }
}

const un40 = "1 contenedor de 40' HC"
const apilados40 = "2 contenedores de 40' HC apilados"

function construir(): Record<string, Plano> {
  const d4 = dobles20(estudio20)
  const l4 = dobles20(local20)
  return {
    'm30-suite': { plantas: [planta('Planta', L40, A, suite30())], descripcion: un40 },
    'm60-4x15': { plantas: apilado(d4.parte, L40, d4.muros), descripcion: `${apilados40}, cada uno con 2 estudios de 15 m²` },
    'm60-2x30': { plantas: apilado(suite30(), L40), descripcion: `${apilados40}, una suite por planta` },
    's60-2d': { plantas: [dosDormitorios()], descripcion: "2 contenedores de 40' HC unidos lado a lado" },
    's60-1d': { plantas: [dormitorioAmplio()], descripcion: "2 contenedores de 40' HC unidos lado a lado" },
    'c30-1d': { plantas: [planta('Planta', L40, A, suite30('Sala · Comedor · Cocina', 'Dormitorio'))], descripcion: un40 },
    'c60-2d': { plantas: [dosDormitorios()], descripcion: "2 contenedores de 40' HC unidos lado a lado" },
    'c90-3d': { plantas: casa90(), descripcion: "3 contenedores de 40' HC: 2 unidos en planta baja y 1 en planta alta" },
    'c120-3d': { plantas: casa120(), descripcion: "4 contenedores de 40' HC: 2 unidos en planta baja y 2 unidos en planta alta" },
    'o30': { plantas: [planta('Planta', L40, A, oficina30())], descripcion: un40 },
    'o60-2x30': { plantas: apilado(oficina30(), L40), descripcion: `${apilados40}, una oficina por planta` },
    'o60': { plantas: [oficinaAbierta()], descripcion: "2 contenedores de 40' HC unidos lado a lado" },
    'l30': { plantas: [planta('Planta', L40, A, local30())], descripcion: un40 },
    'l60-2x30': { plantas: apilado(local30(), L40), descripcion: `${apilados40}, un local por planta` },
    'l60-4x15': { plantas: apilado(l4.parte, L40, l4.muros), descripcion: `${apilados40}, cada uno con 2 locales de 15 m²` },
  }
}

export const PLANOS: Record<string, Plano> = construir()

// ─────────────────────────── Cuentas sobre el plano (regla C: nada escrito a mano) ───────────────────────────

export const areaCuarto = (c: Cuarto) => c.w * c.h
export const areaPlanta = (p: Planta) => p.cuartos.reduce((s, c) => s + areaCuarto(c), 0)
export const areaUtil = (pl: Plano) => pl.plantas.reduce((s, p) => s + areaPlanta(p), 0)
export const metros = (n: number, d = 1) => n.toLocaleString('es-EC', { minimumFractionDigits: d, maximumFractionDigits: d })
