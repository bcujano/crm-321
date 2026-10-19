// Estudio de ebooks PRO: lo que comparten las pestañas del editor de un libro (estado, acciones y estilos).
import type { CapituloLibro, Esquema, Hecho, LibroFila, ProLibro } from '@/lib/ebook/estudio/tipos'
import type { PestanaLibro } from '@/lib/ebook/estudio/calidad'

export interface Est { tipico_usd: number; maximo_usd: number; detalle: string }
export interface Estimaciones { plan: Est; investigar_uno: Est; capitulo: Est; humanizar_1: Est; humanizar_5: Est; regalo: Est; imagen_baja_usd: number; extras: Est; imagen_usd: number; completo: Est }

/** Costo de reescribir n párrafos (interpolado entre las estimaciones de 1 y de 5). */
export function costoHumanizar(e: Estimaciones, n: number): Est {
  const k = Math.max(n, 1) - 1
  return { tipico_usd: e.humanizar_1.tipico_usd + ((e.humanizar_5.tipico_usd - e.humanizar_1.tipico_usd) / 4) * k, maximo_usd: e.humanizar_1.maximo_usd + ((e.humanizar_5.maximo_usd - e.humanizar_1.maximo_usd) / 4) * k, detalle: `${n} párrafos` }
}

export type Seccion = number | 'bienvenida' | 'cierre' | 'contraportada' | 'glosario'

export interface Ctx {
  libro: LibroFila
  est: Estimaciones
  /** Texto de lo que se está haciendo ahora (IA, archivos…); vacío si nada. */
  ocupado: string
  guardado: 'ok' | 'pendiente' | 'guardando' | 'error'
  /** Paso de IA o de archivos: muestra el costo antes, guarda lo pendiente y recarga el libro. */
  post: (cuerpo: Record<string, unknown>, etiqueta: string, costo?: Est, sinConfirmar?: boolean) => Promise<Record<string, unknown> | null>
  /** Cambios del libro: se ven al instante y se guardan solos unos segundos después (sin recargar, para no pisar lo que se está escribiendo). */
  editar: (c: { brief?: LibroFila['brief']; esquema?: Esquema; capitulos?: CapituloLibro[]; hechos?: Hecho[]; extras?: Partial<Pick<LibroFila['extras'], 'introduccion' | 'cierre' | 'contraportada' | 'glosario'>>; pro?: Partial<ProLibro> }) => void
  /** Guarda lo pendiente ya (antes de acciones que leen el libro en el servidor). */
  vaciar: () => Promise<void>
  recargar: () => Promise<void>
  ir: (p: PestanaLibro, seccion?: Seccion) => void
  seccionInicial: Seccion | null
  avisar: (t: string) => void
  fallar: (t: string) => void
  estructura: { mover: (i: number, d: -1 | 1) => void; agregar: () => void; quitar: (i: number) => void }
}

export const campo = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
export const boton = 'inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50'
export const botonSec = 'inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50'
export const tarjeta = 'rounded-xl border border-border bg-white p-5'
export const usd = (x: number) => `$${x < 0.01 ? x.toFixed(4) : x.toFixed(2)}`.replace('.', ',')
export const miles = (n: number) => n.toLocaleString('es-EC')
