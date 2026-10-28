// Tipografías guardadas en el repositorio (antes se bajaban de Google Fonts en cada build y la verificación fallaba
// cuando Google no respondía: Byron, 2026-10-28, «sí, déjalas guardadas»). Archivos latinos de Fontsource (fuentes de
// Google con licencia SIL Open Font License 1.1). Mismas variables CSS que antes: ningún componente cambia.
import localFont from 'next/font/local'

// Página personal (/p)
export const anton = localFont({ src: './anton-latin-400-normal.woff2', weight: '400', variable: '--font-anton', display: 'swap' })
export const serifCine = localFont({ src: [{ path: './instrument-serif-latin-400-normal.woff2', weight: '400', style: 'normal' }, { path: './instrument-serif-latin-400-italic.woff2', weight: '400', style: 'italic' }], variable: '--font-serif-cine', display: 'swap', preload: false })
export const mano = localFont({ src: './caveat-brush-latin-400-normal.woff2', weight: '400', variable: '--font-mano', display: 'swap', preload: false })
export const monoCine = localFont({ src: './jetbrains-mono-latin-wght-normal.woff2', weight: '100 800', variable: '--font-mono-cine', display: 'swap', preload: false })
export const montserrat = localFont({ src: './montserrat-latin-wght-normal.woff2', weight: '100 900', variable: '--font-montserrat', display: 'swap', preload: false })

// Landings y Academy (/l, /a)
export const caveat = localFont({ src: './caveat-latin-wght-normal.woff2', weight: '400 700', variable: '--font-caveat', display: 'swap', preload: false })
export const cormorant = localFont({
  src: [
    { path: './cormorant-garamond-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './cormorant-garamond-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { path: './cormorant-garamond-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './cormorant-garamond-latin-500-italic.woff2', weight: '500', style: 'italic' },
    { path: './cormorant-garamond-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './cormorant-garamond-latin-600-italic.woff2', weight: '600', style: 'italic' },
  ],
  variable: '--font-cormorant', display: 'swap', preload: false,
})
export const plex = localFont({ src: [{ path: './ibm-plex-sans-latin-400-normal.woff2', weight: '400', style: 'normal' }, { path: './ibm-plex-sans-latin-500-normal.woff2', weight: '500', style: 'normal' }, { path: './ibm-plex-sans-latin-600-normal.woff2', weight: '600', style: 'normal' }, { path: './ibm-plex-sans-latin-700-normal.woff2', weight: '700', style: 'normal' }], variable: '--font-plex', display: 'swap', preload: false })
export const grotesk = localFont({ src: './space-grotesk-latin-wght-normal.woff2', weight: '300 700', variable: '--font-grotesk', display: 'swap', preload: false })
export const bricolage = localFont({ src: './bricolage-grotesque-latin-wght-normal.woff2', weight: '200 800', variable: '--font-bricolage', display: 'swap', preload: false })
export const monoTec = localFont({ src: './jetbrains-mono-latin-wght-normal.woff2', weight: '100 800', variable: '--font-mono-tec', display: 'swap', preload: false })
export const maquina = localFont({ src: [{ path: './courier-prime-latin-400-normal.woff2', weight: '400', style: 'normal' }, { path: './courier-prime-latin-700-normal.woff2', weight: '700', style: 'normal' }], variable: '--font-maquina', display: 'swap', preload: false })
export const fraunces = localFont({ src: [{ path: './fraunces-latin-wght-normal.woff2', weight: '100 900', style: 'normal' }, { path: './fraunces-latin-wght-italic.woff2', weight: '100 900', style: 'italic' }], variable: '--font-fraunces', display: 'swap', preload: false })

// CRM (layout raíz)
// Nota: next/font exige opciones literales (sin .map ni variables) para leerlas al compilar.
export const inter = localFont({ src: './inter-latin-wght-normal.woff2', weight: '100 900', variable: '--font-inter', display: 'swap' })
export const newsreader = localFont({ src: './newsreader-latin-wght-normal.woff2', weight: '200 800', variable: '--font-newsreader', display: 'swap' })
