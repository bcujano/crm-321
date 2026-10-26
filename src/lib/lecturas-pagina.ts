// Lecturas del panel de la página personal (regla R1). Cada una es una cuenta sobre los contadores y los registros
// de los últimos 30 días; si falta el dato, la lectura no aparece (regla C).
import type { Lectura } from '@/lib/hoy-lectura'

export interface Metrica { dia: string; red: string; evento: string; n: number }
export interface VisitanteResumen { califica: boolean; perfil: string; whatsapp_verificado_at: string | null; created_at: string; lead_id: string | null }

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0)

export function lecturasPagina(m: Metrica[], v: VisitanteResumen[], o: { verificacion: boolean; publicada: boolean }): Lectura[] {
  const out: Lectura[] = []
  const suma = (evento: string, red?: string) => m.filter((x) => x.evento === evento && (!red || x.red === red)).reduce((s, x) => s + x.n, 0)
  const vistas = suma('vista'), registros = suma('registro'), calificados = suma('calificado')

  if (!o.publicada) {
    out.push({ titulo: 'La página todavía no está publicada', texto: 'Nadie de afuera la puede ver. Revísala con la vista previa y publícala cuando tengas tu retrato y tus textos.', fuente: 'Estado de la página.', tono: 'alerta', para: 'Dirección' })
  }

  // Qué red trae registros y cuál solo trae visitas.
  const redes = [...new Set(m.map((x) => x.red))]
  const porRed = redes.map((r) => ({ red: r, vistas: suma('vista', r), registros: suma('registro', r), calificados: suma('calificado', r) })).filter((x) => x.vistas >= 20)
  const mejor = [...porRed].sort((a, b) => pct(b.calificados, b.vistas) - pct(a.calificados, a.vistas))[0]
  if (mejor && mejor.calificados > 0) {
    out.push({ titulo: `${mejor.red} es la red que más registros calificados trae por visita`, texto: `De cada 100 visitas que llegan de ${mejor.red}, ${pct(mejor.calificados, mejor.vistas)} terminan en un registro que califica. Ahí conviene poner el enlace más visible y la pauta.`, fuente: 'Contadores de la página de los últimos 30 días, por red de origen.', tono: 'oportunidad', para: 'Marketing', cruzar: { texto: 'Cruza con lo que gastas por red en Resultados', href: '/marketing/resultados' } })
  }
  const sinRegistros = porRed.filter((x) => x.registros === 0)
  if (sinRegistros.length) {
    out.push({ titulo: `${sinRegistros.map((x) => x.red).join(', ')} trae visitas pero ningún registro`, texto: 'La gente llega desde ahí y se va sin registrarse. Revisa si el mensaje de esa red promete lo mismo que dice la portada.', fuente: 'Contadores de la página de los últimos 30 días (redes con 20 visitas o más).', tono: 'alerta', para: 'Marketing' })
  }

  if (vistas >= 50 && registros === 0) {
    out.push({ titulo: 'Muchas visitas y ningún registro', texto: 'La portada no está convenciendo. Prueba otro titular o un retrato distinto y compara la semana siguiente.', fuente: 'Contadores de la página de los últimos 30 días.', tono: 'alerta', para: 'Marketing' })
  }

  if (registros >= 5) {
    const tasa = pct(calificados, registros)
    out.push({ titulo: tasa >= 50 ? 'La mayoría de los que se registran califican' : 'La mayoría de los que se registran no califican', texto: tasa >= 50 ? 'Tu público es el correcto: el siguiente paso es convertirlos en diagnósticos agendados.' : 'Llega gente que no es tu cliente ideal. Ajusta a quién le hablan tus anuncios o revisa si los cortes de calificación son los que quieres.', fuente: 'Registros de los últimos 30 días y los cortes de calificación de esta página.', tono: tasa >= 50 ? 'oportunidad' : 'alerta', para: 'Ventas' })
  }

  const calificadosSinVerificar = v.filter((x) => x.califica && !x.whatsapp_verificado_at)
  if (o.verificacion && calificadosSinVerificar.length >= 3) {
    out.push({ titulo: 'Hay calificados que no confirmaron su WhatsApp', texto: 'Se registraron, califican y no escribieron el código. Escríbeles tú primero: es el lead más caliente de la página.', fuente: 'Registros calificados sin código confirmado.', tono: 'oportunidad', para: 'Ventas', cruzar: { texto: 'Ábrelos en Leads', href: '/leads' } })
  }

  return out
}
