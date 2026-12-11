import PixelInmo from '@/components/sistema/PixelInmo'

// Medición de la publicidad de aiuda. INMO (Pixel de Meta y origen de cada visita). El Pixel lo decide Byron: INMO_PIXEL_ID o, si falta, el de AiUDA.
export default function LayoutRegistro({ children }: { children: React.ReactNode }) {
  return (<>{children}<PixelInmo pixelId={process.env.INMO_PIXEL_ID || process.env.ACADEMY_PIXEL_ID || null} vista="Registro aiuda INMO" /></>)
}
