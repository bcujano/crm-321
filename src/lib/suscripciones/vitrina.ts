// Los precios que la página de venta escribe en sus textos. Salen de Dirección → Planes según el país (vitrina-servidor.ts);
// PRECIOS_BASE solo se usa si la base no responde.
export interface PreciosVitrina { basico: number; empresasInstalacion: number; empresasMes: number; extras: string }
export const PRECIOS_BASE: PreciosVitrina = { basico: 19.9, empresasInstalacion: 2500, empresasMes: 150, extras: 'de $3 a $35' }
export const dolares = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })
