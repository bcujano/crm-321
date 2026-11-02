// Lecturas de los COBROS y los DOCUMENTOS de un cliente (regla R1). Cuentas sobre los cobros y documentos guardados; si falta el
// dato, la lectura no aparece. Ninguna la escribe un modelo de lenguaje.
import type { Lectura } from './hoy-lectura'
import { usd, type Cobro, type DocumentoCliente } from './cobros/reglas'

const DIA = 86400e3

export function lecturasCobros(cobros: Cobro[], lead: { id: string; monto_cerrado?: number | null; cotizacion_monto?: number | null }, ahora = Date.now()): Lectura[] {
  const out: Lectura[] = []
  const pagados = cobros.filter((c) => c.estado === 'pagado')
  const cobrado = pagados.reduce((s, c) => s + Number(c.monto), 0)

  const viejos = cobros.filter((c) => c.estado === 'pendiente' && ahora - new Date(c.created_at).getTime() > 2 * DIA && c.tipo !== 'cuota')
  if (viejos.length) out.push({
    titulo: `${viejos.length === 1 ? 'Un enlace lleva' : `${viejos.length} enlaces llevan`} más de 2 días sin pagarse`,
    texto: 'Pregúntale si tuvo algún problema con el pago o si prefiere transferencia. El mismo enlace sigue sirviendo.',
    fuente: 'Cobros por pagar creados hace más de 48 horas.', tono: 'alerta', para: 'Quien cobra',
  })

  const porVerificar = cobros.filter((c) => c.estado === 'por_verificar')
  if (porVerificar.length) out.push({
    titulo: 'Hay un pago avisado que no cuadra',
    texto: 'PayPhone avisó un pago con otro monto o que no pudo confirmar. Revísalo en PayPhone antes de entregar nada.',
    fuente: 'Cobros en «Por verificar».', tono: 'alerta', para: 'Quien cobra', cruzar: { texto: 'PayPhone', href: 'https://pay.payphonetodoesposible.com' },
  })

  const vencidas = cobros.filter((c) => c.tipo === 'cuota' && c.estado === 'pendiente' && c.vence_el && new Date(`${c.vence_el}T23:59:59`).getTime() < ahora)
  if (vencidas.length) out.push({
    titulo: `${vencidas.length === 1 ? 'Una cuota está vencida' : `${vencidas.length} cuotas están vencidas`}`,
    texto: `Suman ${usd(vencidas.reduce((s, c) => s + Number(c.monto), 0))}. Manda el enlace de la cuota con el texto de WhatsApp.`,
    fuente: 'Cuotas por pagar con fecha anterior a hoy.', tono: 'alerta', para: 'Quien cobra',
  })

  const cot = Number(lead.cotizacion_monto) || 0
  if (cot > 0 && cobrado > 0 && cobrado < cot) out.push({
    titulo: `Falta cobrar ${usd(cot - cobrado)} de la cotización`,
    texto: 'Lo cobrado todavía no cubre lo cotizado. Si hay hitos de pago, crea el cobro del siguiente.',
    fuente: `Cotización (${usd(cot)}) contra los cobros pagados (${usd(cobrado)}).`, tono: 'oportunidad', para: 'Quien cobra',
  })

  const fuera = Number(lead.monto_cerrado) || 0
  if (fuera > 0 && Math.round(fuera * 100) !== Math.round(cobrado * 100)) out.push({
    titulo: 'La venta de la ficha no coincide con los cobros',
    texto: `La ficha dice ${usd(fuera)} y los cobros pagados suman ${usd(cobrado)}. Si hubo un pago por fuera del sistema, regístralo como cobro para que se mida igual.`,
    fuente: 'Venta cerrada de la ficha contra los cobros pagados.', tono: 'dato', para: 'Quien lleva los reportes', cruzar: { texto: 'Reportes', href: '/reportes' },
  })
  return out
}

export function lecturasDocumentos(docs: DocumentoCliente[], caso: { publicable: boolean; faltan: string[] }, lead: { id: string }): Lectura[] {
  const out: Lectura[] = []
  if (caso.publicable) {
    const aut = docs.find((d) => d.tipo === 'autorizacion' && (d.datos.alcance || []).length)
    out.push({
      titulo: 'Este cliente ya es un caso publicable',
      texto: `Muestra solo lo que autorizó: ${(aut?.datos.alcance || []).join(', ')}. Úsalo en el sitio, en propuestas y en un reel de caso.`,
      fuente: 'Acta firmada, autorización con alcance y métricas con fuente cargadas.', tono: 'oportunidad', para: 'Marketing y ventas',
      cruzar: { texto: 'Sitio web', href: '/marketing/sitio-web' },
    })
  } else if (docs.length) out.push({
    titulo: `Para publicarlo como caso falta${caso.faltan.length > 1 ? 'n' : ''} ${caso.faltan.length}`,
    texto: `Pide ${caso.faltan.join(', ')}. Aunque haya dicho que sí de palabra, sin esto no se publica.`,
    fuente: 'Documentos cargados del cliente.', tono: 'alerta', para: 'Quien entrega el proyecto',
  })
  const sinRuc = !docs.some((d) => d.tipo === 'razon_social')
  if (docs.length && sinRuc) out.push({
    titulo: 'Falta la razón social y el RUC',
    texto: 'Sin eso no se puede facturar ni escribir el acta a su nombre. Pídelo junto con el acta.',
    fuente: 'Documentos cargados del cliente.', tono: 'alerta', para: 'Quien factura', cruzar: { texto: 'Ficha del cliente', href: `/leads/${lead.id}` },
  })
  return out
}
