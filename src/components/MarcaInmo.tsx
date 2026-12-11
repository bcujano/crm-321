// Marca de la línea de suscripciones: «aiuda. INMO — un servicio de Aiuda Empresas» (la misma construcción que «aiuda. ADS»).
// Es la marca que ven las empresas que se suscriben. El sistema de 321 conserva la suya; solo los clientes del sistema a la medida llevan marca propia.
export default function MarcaInmo({ subtitulo = true, sobreOscuro = false, className = '' }: { subtitulo?: boolean; sobreOscuro?: boolean; className?: string }) {
  const principal = sobreOscuro ? 'text-white' : 'text-text'
  const suave = sobreOscuro ? 'text-white/60' : 'text-text-muted'
  return (
    <span className={`inline-flex flex-col leading-none ${className}`} aria-label="aiuda INMO, un servicio de Aiuda Empresas">
      <span className="flex items-baseline gap-1.5">
        <span className={`text-[1.4rem] font-extrabold tracking-[-0.04em] ${principal}`}>aiuda.</span>
        <span className={`text-[0.8rem] font-semibold tracking-wide ${suave}`}>INMO</span>
      </span>
      {subtitulo && <span className={`mt-1 text-[10px] ${suave}`}>un servicio de Aiuda Empresas</span>}
    </span>
  )
}
