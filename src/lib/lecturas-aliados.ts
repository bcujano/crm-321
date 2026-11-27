// Lecturas de Ventas → Aliados (regla R1). Cuentas sobre los aliados, sus referidos, contratos aceptados y cobros del CRM.
// Si falta el dato, la lectura no aparece (regla C).
import type { Lectura } from '@/lib/hoy-lectura'
import type { ResumenAliado } from '@/lib/aliados-comision'

const usd = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const DIA = 864e5

export function lecturasAliados(aliados: ResumenAliado[], ahora = Date.now()): Lectura[] {
  const out: Lectura[] = []
  const refs = aliados.flatMap((a) => a.referidos.map((r) => ({ a, r })))

  const listas = refs.filter(({ r }) => r.mitades.some((m) => m.habilitada))
  const totalListo = aliados.reduce((s, a) => s + a.habilitada, 0)
  if (totalListo > 0) out.push({
    titulo: `${usd(totalListo)} en comisiones listas para pagar`,
    texto: `${listas.length} cliente(s) ya pagaron la parte del contrato que habilita la comisión de su aliado. Revisa si ya les pagaste y, si no, coordina el pago: un aliado que cobra a tiempo vuelve a referir.`,
    fuente: 'Cotizaciones aceptadas y cobros pagados de los clientes referidos.', tono: 'oportunidad', para: 'Administración',
  })

  const sinInicio = refs.filter(({ r }) => r.estado === 'esperando_inicio')
  if (sinInicio.length) out.push({
    titulo: `${sinInicio.length} cliente(s) referido(s) firmaron y no completan su inicio`,
    texto: 'Tienen cotización aceptada pero sus cobros pagados no llegan al 50 % del contrato. Sin ese pago no hay obra ni comisión: cobra el inicio y avísale al aliado para que empuje.',
    fuente: 'Cotizaciones aceptadas comparadas con los cobros pagados.', tono: 'alerta', para: 'Ventas', cruzar: { texto: 'Abre cada cliente en Leads para enviar el cobro', href: '/leads' },
  })

  const dormidos = aliados.filter((a) => a.estado !== 'pausado' && !a.referidos.length && ahora - new Date(a.created_at).getTime() > 14 * DIA)
  if (dormidos.length) out.push({
    titulo: `${dormidos.length} aliado(s) registrados hace más de 2 semanas sin referir a nadie`,
    texto: 'Se inscribieron y no han traído clientes. Escríbeles: recuérdales qué vende 321 y mándales las páginas de cargotectura y aportantes para que las compartan.',
    fuente: 'Fecha de registro de cada aliado y sus clientes referidos.', tono: 'dato', para: 'Ventas',
  })

  const nuevos = aliados.filter((a) => a.estado === 'nuevo')
  if (nuevos.length) out.push({
    titulo: `${nuevos.length} aliado(s) sin revisar`,
    texto: 'Están como «Nuevo»: nadie del equipo los ha confirmado. Llámalos, revisa que sean quienes dicen ser y pásalos a «Activo».',
    fuente: 'Estado de cada aliado.', tono: 'dato', para: 'Ventas',
  })

  const conRefs = aliados.filter((a) => a.referidos.length >= 3)
  const mejor = [...conRefs].sort((x, y) => y.firmados / y.referidos.length - x.firmados / x.referidos.length)[0]
  if (mejor && mejor.firmados > 0) out.push({
    titulo: `${mejor.nombre} es el aliado cuyos clientes más firman`,
    texto: `${mejor.firmados} de sus ${mejor.referidos.length} clientes referidos tienen contrato. Pregúntale cómo los elige y qué les cuenta antes de pasarlos: eso sirve para los demás aliados.`,
    fuente: 'Aliados con 3 o más clientes referidos: firmados sobre referidos.', tono: 'oportunidad', para: 'Dirección',
  })
  return out
}
