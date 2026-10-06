// Los 10 estilos de las landings de Academy (src/components/academy/landing/*, docs/14-diseno-landings.md §2d) llevados a las piezas:
// misma paleta, misma tipografía y el mismo carácter (decoración y forma del botón). Una marca elige un estilo y sus anuncios
// quedan en la misma línea gráfica que su landing. Los ids son idénticos a los de `ESTILOS_LANDING`.
import type { FuenteId } from './texto'

export type Decoracion = 'circulos' | 'aurora' | 'filetes' | 'rejilla' | 'bloques' | 'papel' | 'terminal' | 'tinta' | 'suizo' | 'hojas'
export type FormaBoton = 'pill' | 'cuadrado' | 'duro' | 'linea'

export interface Look {
  id: string; nombre: string; concepto: string
  fondo: string; texto: string; acento: string; panel: string
  titulo: FuenteId; medio: FuenteId; cuerpo: FuenteId; nota?: FuenteId
  deco: Decoracion; boton: FormaBoton
  mayus: boolean            // titular y etiqueta en mayúsculas (Anton, Kraft)
  escala: number            // ajusta el tamaño de letra a la tipografía (condensadas más grandes, monoespaciadas más chicas)
  degradado: boolean
}

export const ESTILOS: Record<string, Look> = {
  conversion: { id: 'conversion', nombre: 'Alta conversión', concepto: 'Contraste fuerte y urgencia. Para pauta.', fondo: '#0f172a', texto: '#ffffff', acento: '#e8501c', panel: '#1e293b', titulo: 'anton', medio: 'inter-semi', cuerpo: 'inter', deco: 'circulos', boton: 'pill', mayus: true, escala: 1.16, degradado: true },
  lujo: { id: 'lujo', nombre: 'Lujo', concepto: 'Negro profundo con dorado y serif. Alto valor.', fondo: '#0b0b0c', texto: '#f5efe0', acento: '#d4af37', panel: '#151517', titulo: 'cormorant-bold', medio: 'cormorant', cuerpo: 'inter', deco: 'filetes', boton: 'linea', mayus: false, escala: 1.14, degradado: true },
  corporativo: { id: 'corporativo', nombre: 'Corporativo', concepto: 'Azul marino y blanco, serio y limpio.', fondo: '#0b1b3a', texto: '#ffffff', acento: '#4f8cff', panel: '#143272', titulo: 'plex-bold', medio: 'plex', cuerpo: 'plex', deco: 'rejilla', boton: 'cuadrado', mayus: false, escala: 1, degradado: true },
  aurora: { id: 'aurora', nombre: 'Aurora', concepto: 'Oscuro con resplandores violeta. Moderno.', fondo: '#0a0716', texto: '#f4f1ff', acento: '#a78bfa', panel: '#1a1330', titulo: 'grotesk', medio: 'grotesk-medium', cuerpo: 'inter', deco: 'aurora', boton: 'pill', mayus: false, escala: 1, degradado: false },
  vibrante: { id: 'vibrante', nombre: 'Vibrante', concepto: 'Colores cálidos, bordes gruesos y sombra dura.', fondo: '#fff1d6', texto: '#1f1147', acento: '#ff5a1f', panel: '#ffffff', titulo: 'bricolage-bold', medio: 'bricolage', cuerpo: 'inter', deco: 'bloques', boton: 'duro', mayus: false, escala: 1.02, degradado: false },
  kraft: { id: 'kraft', nombre: 'Kraft', concepto: 'Papel de taller: Anton, trazo a mano y máquina de escribir.', fondo: '#d8bb92', texto: '#1b1410', acento: '#b3202a', panel: '#fffbf2', titulo: 'anton', medio: 'courier-bold', cuerpo: 'courier', nota: 'caveat', deco: 'papel', boton: 'duro', mayus: true, escala: 1.12, degradado: false },
  tecnologico: { id: 'tecnologico', nombre: 'Tecnológico', concepto: 'Consola: todo en monoespaciada.', fondo: '#0b1020', texto: '#e8ecff', acento: '#38e0b8', panel: '#131a33', titulo: 'mono-bold', medio: 'mono-bold', cuerpo: 'mono', deco: 'terminal', boton: 'cuadrado', mayus: false, escala: 0.8, degradado: false },
  editorial: { id: 'editorial', nombre: 'Editorial', concepto: 'Revista impresa: serif y filetes de tinta.', fondo: '#faf7f2', texto: '#1c1917', acento: '#b3202a', panel: '#f1ebe0', titulo: 'newsreader-bold', medio: 'newsreader', cuerpo: 'inter', deco: 'tinta', boton: 'cuadrado', mayus: false, escala: 1.06, degradado: false },
  minimalista: { id: 'minimalista', nombre: 'Minimalista', concepto: 'Diseño suizo: aire, filetes finos, un solo acento.', fondo: '#ffffff', texto: '#111111', acento: '#2457ff', panel: '#f6f6f7', titulo: 'inter-bold', medio: 'inter-semi', cuerpo: 'inter', deco: 'suizo', boton: 'cuadrado', mayus: false, escala: 1, degradado: false },
  sereno: { id: 'sereno', nombre: 'Sereno', concepto: 'Verdes suaves, mucho aire y serif.', fondo: '#eef3ec', texto: '#1c2b22', acento: '#3f7d58', panel: '#ffffff', titulo: 'fraunces-bold', medio: 'fraunces', cuerpo: 'inter', deco: 'hojas', boton: 'pill', mayus: false, escala: 1, degradado: false },
}
export const ESTILO_BASE = 'conversion'

/** Estilo «de la marca»: sin estilo elegido se usa la paleta de la propia marca con tipografía moderna (comportamiento anterior). */
export function lookDeMarca(m: { fondo: string; texto: string; acento: string; tipografia: 'inter' | 'fraunces' | 'grotesk' }): Look {
  const t = m.tipografia === 'fraunces' ? (['fraunces-bold', 'fraunces', 'inter'] as const) : m.tipografia === 'grotesk' ? (['grotesk', 'grotesk-medium', 'inter'] as const) : (['inter-bold', 'inter-semi', 'inter'] as const)
  return { id: 'marca', nombre: 'Colores de la marca', concepto: 'Tus colores con tipografía moderna.', fondo: m.fondo, texto: m.texto, acento: m.acento, panel: m.fondo, titulo: t[0], medio: t[1], cuerpo: t[2], deco: 'circulos', boton: 'pill', mayus: false, escala: 1, degradado: true }
}
