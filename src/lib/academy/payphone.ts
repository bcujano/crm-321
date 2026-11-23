// Cobro con PayPhone. Cada etapa de precio puede tener su link fijo (respaldo manual); si hay token y
// tienda, el sistema crea un link NUEVO por inscripción con el monto exacto y lo reconoce solo al pagar.
// Variables de entorno (en Vercel, nunca en el repo): PAYPHONE_TOKEN, PAYPHONE_NOTIF_SECRET (y PAYPHONE_STORE_ID solo si PayPhone confirma el identificador de la tienda).
import { igualSeguro } from '@/lib/auth-sistema'
import { randomBytes } from 'crypto'
import { desglosePayphone } from './precios'

const BASE = 'https://pay.payphonetodoesposible.com/api'

/** El token de la app basta: `storeId` es opcional en la API de links y un valor que no sea el de la tienda hace que PayPhone responda 2088. */
export const payphoneConfigurado = () => !!process.env.PAYPHONE_TOKEN

/** Referencia única de máximo 15 caracteres (límite de PayPhone). */
export const nuevaReferencia = () => 'AC' + randomBytes(7).toString('hex').slice(0, 13)

export async function crearLinkPago(p: { referencia: string; precio: number; ivaPct: number; descripcion: string; adicional?: string; sinTienda?: boolean }): Promise<string> {
  const d = desglosePayphone(p.precio, p.ivaPct)
  const res = await fetch(`${BASE}/Links`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.PAYPHONE_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...d, service: 0, tip: 0, currency: 'USD',
      reference: p.descripcion.slice(0, 100), clientTransactionId: p.referencia,
      ...(p.sinTienda || !process.env.PAYPHONE_STORE_ID ? {} : { storeId: process.env.PAYPHONE_STORE_ID }), additionalData: (p.adicional || '').slice(0, 250),
      oneTime: true, expireIn: 24, // horas; el botón reutiliza el link solo 12 h. isAmountEditable se omite: exige autorización previa de PayPhone
    }),
    signal: AbortSignal.timeout(20000),
  })
  const texto = await res.text()
  let cuerpo: unknown = texto
  try { cuerpo = JSON.parse(texto) } catch { /* el éxito es un texto plano con la URL */ }
  if (!res.ok || typeof cuerpo !== 'string' || !/^https?:\/\//.test(cuerpo)) {
    const msg = typeof cuerpo === 'object' && cuerpo ? (cuerpo as { message?: string }).message : texto.slice(0, 200)
    throw new Error(`PayPhone ${res.status}: ${msg || ''} ${texto.slice(0, 400)}`)
  }
  return cuerpo
}

export interface VentaPayphone { statusCode?: number; transactionStatus?: string; amount?: number; clientTransactionId?: string; transactionId?: number; authorizationCode?: string }

/** Consulta la venta directamente a PayPhone: la notificación no trae firma, así que nunca se confía solo en ella. */
export async function consultarVenta(referencia: string): Promise<VentaPayphone | null> {
  return (await consultaVenta(referencia)).venta
}

/** Igual que consultarVenta, con la respuesta HTTP de PayPhone (null si no respondió): sirve para saber si la consulta llegó. */
export async function consultaVenta(referencia: string): Promise<{ http: number | null; venta: VentaPayphone | null }> {
  try {
    const res = await fetch(`${BASE}/Sale/client/${encodeURIComponent(referencia)}`, {
      headers: { Authorization: `Bearer ${process.env.PAYPHONE_TOKEN}` }, signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) return { http: res.status, venta: null }
    return { http: res.status, venta: (await res.json()) as VentaPayphone }
  } catch { return { http: null, venta: null } }
}

export const secretoNotificacionValido = (k: string | null) =>
  igualSeguro(k, process.env.PAYPHONE_NOTIF_SECRET)
