'use client'

// Cifras hechas de puntos (estilo «matriz de señales»): cada dígito es una rejilla de 5×7 puntos que se encienden en cascada.
// Regla C: el número lo entrega quien llama, calculado sobre datos reales; este componente solo lo dibuja.
const FUENTE: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '.': ['0', '0', '0', '0', '0', '0', '1'],
  ',': ['0', '0', '0', '0', '0', '1', '1'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
}

export function NumeroPuntos({ texto, color = 'var(--color-accent-light)', punto = 7, retraso = 0, apagado = 'rgba(128,128,128,.18)', className = '' }: {
  texto: string | number; color?: string; punto?: number; retraso?: number; apagado?: string; className?: string
}) {
  const paso = punto * 2
  const celdas: { x: number; y: number; on: boolean; i: number }[] = []
  let x0 = 0
  let i = 0
  for (const ch of String(texto)) {
    const g = FUENTE[ch] || FUENTE[' ']
    const ancho = g[0].length
    g.forEach((fila, y) => fila.split('').forEach((c, x) => { celdas.push({ x: x0 + x, y, on: c === '1', i: i++ }) }))
    x0 += ancho + 1
  }
  const w = Math.max(0, x0 - 1) * paso
  const h = 7 * paso
  return (
    <svg role="img" aria-label={String(texto)} width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <style>{`@keyframes np-on{0%{opacity:0;transform:scale(.2)}60%{transform:scale(1.25)}100%{opacity:1;transform:scale(1)}}.np-p{transform-box:fill-box;transform-origin:center;animation:np-on .5s cubic-bezier(.2,.8,.2,1) both}@media (prefers-reduced-motion:reduce){.np-p{animation:none}}`}</style>
      {celdas.map((c) => (
        <circle key={c.i} className={c.on ? 'np-p' : undefined} cx={c.x * paso + punto} cy={c.y * paso + punto} r={punto * 0.62} fill={c.on ? color : apagado}
          style={c.on ? { animationDelay: `${retraso + c.i * 6}ms` } : undefined} />
      ))}
    </svg>
  )
}

// Medidor semicircular (indicador de prioridad, avance, uso del plan…). valor entre 0 y 100.
export function Medidor({ valor, etiqueta, color = 'var(--color-accent-light)', ancho = 220 }: { valor: number; etiqueta?: string; color?: string; ancho?: number }) {
  const v = Math.max(0, Math.min(100, valor))
  const r = 80
  const largo = Math.PI * r
  return (
    <div className="inline-flex flex-col items-center" style={{ width: ancho }}>
      <svg viewBox="0 0 200 118" width={ancho} role="img" aria-label={`${etiqueta || 'Valor'}: ${v}`}>
        <style>{`@keyframes md-llena{from{stroke-dashoffset:${largo}}}.md-v{animation:md-llena 1.4s cubic-bezier(.2,.8,.2,1) both}@media (prefers-reduced-motion:reduce){.md-v{animation:none}}`}</style>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="rgba(128,128,128,.2)" strokeWidth="16" strokeLinecap="round" />
        <path className="md-v" d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={color} strokeWidth="16" strokeLinecap="round" strokeDasharray={largo} strokeDashoffset={largo * (1 - v / 100)} />
      </svg>
      <div className="-mt-12"><NumeroPuntos texto={Math.round(v)} punto={4} color={color} /></div>
      {etiqueta && <span className="mt-3 text-xs text-text-muted">{etiqueta}</span>}
    </div>
  )
}
