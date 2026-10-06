// Color puro (sin dependencias del servidor): lo usan las plantillas y también la pantalla del navegador.
const rgb = (h: string): [number, number, number] => {
  const x = h.replace('#', '').padStart(6, '0')
  return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)]
}
const hex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
export const mezclar = (a: string, b: string, t: number) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)) }
export const luz = (h: string) => { const [r, g, b] = rgb(h).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
/** Texto negro o blanco, el que más contraste dé sobre `fondo` (WCAG). */
export const sobre = (fondo: string) => (luz(fondo) > 0.4 ? '#0f172a' : '#ffffff')
export const contraste = (a: string, b: string) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

