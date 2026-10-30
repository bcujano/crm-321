// Landing de un producto de la página personal (crm.321archlab.com/<slug>/<producto>): dirección y cuentas de precio.
// Regla C: todo número que se muestra es una cuenta sobre el catálogo (catalogo_aiuda) y los descuentos del panel. Si la cuenta
// no ayuda (por ejemplo, lo que trae un nivel cuesta menos por separado), esa lectura no aparece.
import { instalacionConDescuento, descuentoInstalacion, type Contrato } from './precios'
import type { Descuentos, ItemCatalogo } from './tipos'

/** CRM_OPERATIVO → crm-operativo (lo que va en la dirección). */
export const rutaProducto = (codigo: string) => codigo.toLowerCase().replace(/_/g, '-')
/** crm-operativo → CRM_OPERATIVO. */
export const codigoDeRuta = (ruta: string) => decodeURIComponent(ruta).toUpperCase().replace(/-/g, '_').replace(/[^A-Z0-9_]/g, '')

const red = (n: number) => Math.round(n * 100) / 100

export interface Ganga {
  /** Lo que cuesta la mensualidad dividida en 30 días. */
  mensualDia: number | null
  /** Instalación + 12 meses, dividido en 365 días. */
  primerAnioDia: number | null
  /** Instalación según el contrato (el de 3 años es el que más baja). */
  contratos: { contrato: Contrato; pct: number; instalacion: number }[]
  /** Los módulos que trae un nivel, con lo que costarían comprados uno por uno. Solo si por separado cuesta más. */
  separado: { modulos: ItemCatalogo[]; instalacion: number; mensual: number; ahorroInstalacion: number } | null
  /** Servicio de pago único con duración: lo que cuesta cada día que dura (precio ÷ semanas × 7). */
  servicioDia: { dia: number; semanas: number } | null
  /** Producto suelto: precio normal y precio para quien se registra. */
  suelto: { normal: number; registrado: number; promo: boolean } | null
}

export function ganga(x: ItemCatalogo, catalogo: ItemCatalogo[], d: Descuentos): Ganga {
  const g: Ganga = { mensualDia: null, primerAnioDia: null, contratos: [], separado: null, servicioDia: null, suelto: null }
  if (x.tipo === 'suelto') {
    const normal = x.precio_unitario ?? 0
    const promo = x.precio_promo != null && x.precio_promo >= 0 && x.precio_promo < normal
    g.suelto = { normal, registrado: promo ? Math.min(x.precio_promo!, x.precio_registrado ?? normal) : x.precio_registrado ?? normal, promo }
    return g
  }
  if (x.precio_mensual > 0) g.mensualDia = red(x.precio_mensual / 30)
  if (x.tipo === 'servicio' && x.precio_setup > 0 && !x.precio_mensual && x.semanas && x.semanas > 1) g.servicioDia = { dia: red(x.precio_setup / (x.semanas * 7)), semanas: x.semanas }
  if (x.precio_setup > 0 || x.precio_mensual > 0) g.primerAnioDia = red((x.precio_setup + x.precio_mensual * 12) / 365)
  // Los contratos largos solo tienen sentido con mensualidad (es lo que se compromete).
  if (x.precio_setup > 0 && x.precio_mensual > 0) {
    g.contratos = (['anual', 'bienal', 'trienal'] as const)
      .map((c) => ({ contrato: c, pct: descuentoInstalacion(c, false, d), instalacion: instalacionConDescuento(x.precio_setup, c, false, d) }))
      .filter((c) => c.pct > 0)
  }
  const codigos = x.incluye || []
  if (x.tipo === 'paquete' && codigos.length) {
    const modulos = codigos.map((c) => catalogo.find((y) => y.codigo === c)).filter((y): y is ItemCatalogo => !!y)
    const instalacion = modulos.reduce((a, y) => a + y.precio_setup, 0)
    const mensual = modulos.reduce((a, y) => a + y.precio_mensual, 0)
    if (modulos.length && instalacion > x.precio_setup) g.separado = { modulos, instalacion, mensual, ahorroInstalacion: instalacion - x.precio_setup }
  }
  return g
}

/** Los otros productos del mismo grupo, en orden (para pasar al siguiente sin volver a la página). */
export function vecinos(x: ItemCatalogo, catalogo: ItemCatalogo[]) {
  const grupo = catalogo.filter((y) => y.tipo === x.tipo && (x.tipo !== 'suelto' || y.categoria === x.categoria))
  const i = grupo.findIndex((y) => y.codigo === x.codigo)
  return { grupo, i, anterior: i > 0 ? grupo[i - 1] : null, siguiente: i >= 0 && i < grupo.length - 1 ? grupo[i + 1] : null }
}

/** Nombre de la categoría para mostrar (en el catálogo se guarda sin tildes, como clave). */
const CATEGORIAS: Record<string, [string, string]> = {
  atencion: ['Atención', 'Customer service'], crm: ['CRM', 'CRM'], vertical: ['Por industria', 'By industry'], voz: ['Voz', 'Voice'],
  direccion: ['Dirección', 'Management'], ventas: ['Ventas', 'Sales'], marketing: ['Marketing', 'Marketing'], operacion: ['Operación', 'Operations'],
  inmobiliario: ['Inmobiliario', 'Real estate'], consultoria: ['Consultoría', 'Consulting'], municipio: ['Municipio', 'Zoning'], ebooks: ['Ebooks', 'Ebooks'],
}
export const nombreCategoria = (c: string, idioma: 'es' | 'en') => CATEGORIAS[c]?.[idioma === 'es' ? 0 : 1] || c.charAt(0).toUpperCase() + c.slice(1)
