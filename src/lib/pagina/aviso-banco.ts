// Transferencia confirmada sola (doc 35 §20). Byron, 2026-10-28: «la transferencia puede confirmarse automáticamente con mi correo,
// el banco siempre notifica». Quien paga escribe el correo de aviso en su banco (el campo «correo del beneficiario») y el código de la
// compra en la descripción; su banco le manda el aviso a Byron, n8n lo pasa al CRM y aquí se lee. Sin IA: solo cuentas sobre el texto.
//
// Para dar una compra por pagada el aviso tiene que cumplir las cuatro cosas, o no se confirma nada:
//   1. viene de un banco de la lista y Gmail dice que la firma del correo (DKIM) es de ese mismo banco (un correo falso no pasa);
//   2. trae el código de la compra (PG + 6 letras o números);
//   3. el dinero fue a la cuenta de la empresa (aparecen los 4 últimos dígitos de la cuenta o el nombre del titular);
//   4. el aviso trae exactamente el monto de la compra (al centavo; el saldo u otras cifras del correo no cuentan).

/** Remitentes de avisos de transferencia de los bancos de Ecuador. Se cambia en Mi página → Cobro por transferencia. */
export const BANCOS_BASE = [
  'produbanco.com', 'pichincha.com', 'bancoguayaquil.com', 'bolivariano.com', 'bancodelpacifico.com', 'pacifico.fin.ec',
  'bancointernacional.com.ec', 'bancodelaustro.com', 'bgr.com.ec', 'bancodeloja.fin.ec', 'bmachala.com', 'coopjep.fin.ec', 'deuna.app',
]

export interface AjustesAviso {
  /** Correo que quien paga escribe en su banco para que le llegue el aviso a la empresa. Vacío = no se confirma solo. */
  correo: string
  bancos: string[]
}
export const AVISO_BASE: AjustesAviso = { correo: '', bancos: BANCOS_BASE }

export function avisoDe(v: unknown): AjustesAviso {
  const x = (v && typeof v === 'object' ? v : {}) as Partial<AjustesAviso>
  const correo = typeof x.correo === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.correo.trim()) ? x.correo.trim().toLowerCase().slice(0, 120) : ''
  const bancos = Array.isArray(x.bancos)
    ? [...new Set(x.bancos.map((b) => String(b).trim().toLowerCase().replace(/^@/, '')).filter((b) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(b)))].slice(0, 40)
    : BANCOS_BASE
  return { correo, bancos: bancos.length ? bancos : BANCOS_BASE }
}

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // sin 0/O, 1/I/L: se escribe a mano en el banco
/** Código de compra corto, fácil de escribir en la descripción de la transferencia: «PG7K4P2Q». */
export function codigoCompra(azar: (n: number) => Uint8Array) {
  return 'PG' + Array.from(azar(6), (b) => ALFABETO[b % ALFABETO.length]).join('')
}

const dominioDe = (correo: string) => (correo.match(/@([\w.-]+)/)?.[1] || '').toLowerCase()
const esDe = (dominio: string, banco: string) => dominio === banco || dominio.endsWith(`.${banco}`)
/**
 * El banco al que pertenece el remitente, solo si la firma DKIM que validó Gmail es de ese mismo banco.
 * `autenticacion` es la PRIMERA cabecera Authentication-Results del correo (la que escribe Gmail al recibirlo): las de más abajo
 * las puede escribir quien manda el correo, así que no cuentan.
 */
export function bancoVerificado(de: string, autenticacion: string, bancos: string[]): string | null {
  const banco = bancos.find((b) => esDe(dominioDe(de), b))
  if (!banco || !/^\s*mx\.google\.com;/i.test(autenticacion)) return null
  const firmas = [...autenticacion.matchAll(/dkim=pass[^;]*?header\.(?:d|i)=@?([\w.-]+)/gi)].map((m) => m[1].toLowerCase())
  return firmas.some((d) => esDe(d, banco)) ? banco : null
}

/** «1.234,56», «1,234.56», «150,00», «150» → número. */
export function numeroDe(s: string): number | null {
  const t = s.replace(/\s/g, '')
  if (!/^\d[\d.,]*$/.test(t)) return null
  const coma = t.lastIndexOf(','), punto = t.lastIndexOf('.')
  const dec = Math.max(coma, punto)
  // Dos decimales después del último separador = decimales; si no, todo son miles.
  const limpio = dec >= 0 && t.length - dec - 1 === 2 ? t.slice(0, dec).replace(/[.,]/g, '') + '.' + t.slice(dec + 1) : t.replace(/[.,]/g, '')
  const n = Number(limpio)
  return Number.isFinite(n) ? n : null
}

/** Montos que aparecen en el aviso: «$150.00», «USD 150,00», «Monto: 150.00», «Valor: $ 150». */
export function montosDe(texto: string): number[] {
  const out: number[] = []
  const patrones = [/(?:US\$|USD|\$)\s?(\d[\d.,]*)/gi, /(?:monto|valor|importe|cantidad)[^\d\n]{0,25}(\d[\d.,]*)/gi]
  for (const p of patrones) for (const m of texto.matchAll(p)) {
    const n = numeroDe(m[1].replace(/[.,]$/, ''))
    if (n != null && n > 0) out.push(n)
  }
  return [...new Set(out)]
}

/** Códigos de compra que aparecen en el aviso (en mayúsculas, aunque el banco los muestre en minúsculas). */
export const codigosDe = (texto: string) => [...new Set([...texto.toUpperCase().matchAll(/\bPG[A-Z0-9]{6}\b/g)].map((m) => m[0]))]

const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
/** ¿El aviso dice que el dinero fue a la cuenta de la empresa? Últimos 4 dígitos de la cuenta, o todas las palabras del titular. */
export function vaALaCuenta(texto: string, cuenta: { numero: string; titular: string }) {
  const ult = cuenta.numero.replace(/\D/g, '').slice(-4)
  if (ult.length === 4 && texto.replace(/[^\d]/g, ' ').split(/\s+/).some((g) => g.endsWith(ult))) return true
  const palabras = sinTildes(cuenta.titular).split(/[^A-Z0-9]+/).filter((p) => p.length > 2 && !['SAS', 'S.A.S', 'CIA', 'LTDA'].includes(p))
  const t = sinTildes(texto)
  return palabras.length >= 2 && palabras.every((p) => t.includes(p))
}

export interface Aviso { id: string; de: string; asunto: string; texto: string; autenticacion: string }
export interface Lectura { banco: string | null; codigos: string[]; montos: number[]; cuenta: boolean }
export function leerAviso(a: Aviso, ajustes: AjustesAviso, cuenta: { numero: string; titular: string }): Lectura {
  const texto = `${a.asunto}\n${a.texto}`
  return { banco: bancoVerificado(a.de, a.autenticacion, ajustes.bancos), codigos: codigosDe(texto), montos: montosDe(texto), cuenta: vaALaCuenta(texto, cuenta) }
}

/** La decisión, para una compra pendiente con ese código: confirmar o por qué no. */
export function decidir(l: Lectura, compra: { monto: number }): { ok: true } | { ok: false; motivo: string } {
  if (!l.banco) return { ok: false, motivo: 'El correo no viene firmado por un banco de la lista.' }
  if (!l.cuenta) return { ok: false, motivo: 'El aviso no muestra que el dinero llegó a tu cuenta.' }
  if (!l.montos.length) return { ok: false, motivo: 'No se encontró el monto en el aviso.' }
  if (!l.montos.some((m) => Math.abs(m - compra.monto) < 0.005)) return { ok: false, motivo: `El aviso trae ${l.montos.map((m) => `$${m}`).join(', ')} y la compra es de $${compra.monto}.` }
  return { ok: true }
}
