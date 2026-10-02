// Lecturas de Academy (regla B: cada pantalla se interpreta sola, sin repetir lo que ya está a la vista).
// Cada conclusión es una cuenta sobre datos de Academy; ninguna la escribe un modelo de lenguaje.
import type { Lectura } from './hoy-lectura'
import type { LeadAcademy } from './academy/tipos'

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
const dias = (d: string | null | undefined) => (d ? Math.floor((Date.now() - new Date(d).getTime()) / 86400000) : null)

export function lecturasPipelineAcademy(leads: (LeadAcademy & { academy_cursos?: { titulo: string } | null })[]): Lectura[] {
  const out: Lectura[] = []
  const abiertos = leads.filter((l) => !['perdido', 'sistema_ia'].includes(l.etapa))
  if (!leads.length) return out

  const asistieron = leads.filter((l) => l.etapa === 'asistio')
  if (asistieron.length) {
    const viejos = asistieron.filter((l) => (dias(l.updated_at) ?? 0) >= 3)
    out.push({
      titulo: viejos.length ? `${plural(viejos.length, 'persona asistió', 'personas asistieron')} y lleva más de 3 días sin pasar a consultoría` : 'Quienes asistieron están frescos: es el momento de ofrecer la consultoría',
      texto: 'Quien ya vino al curso te conoce y confía: es el cliente más barato de todo el embudo. Cada día que pasa sin proponerle la consultoría, se enfría.',
      fuente: 'Etapa «Asistió» y fecha del último cambio de cada persona.', tono: viejos.length ? 'alerta' : 'oportunidad', para: 'Administrador y asesores',
      cruzar: { texto: 'Mira su diagnóstico en la ficha para llegar con un enfoque ya armado' },
    })
  }

  const calientesSinPagar = abiertos.filter((l) => l.temperatura === 'caliente' && ['inscrito', 'contactado'].includes(l.etapa))
  if (calientesSinPagar.length) {
    out.push({
      titulo: `${plural(calientesSinPagar.length, 'persona con alto encaje', 'personas con alto encaje')} todavía no ha pagado`,
      texto: 'Son negocios con equipo y facturación: los que más sentido tienen para una consultoría después del curso. Vale la pena una llamada, no solo el mensaje automático.',
      fuente: 'Temperatura calculada del diagnóstico (perfil, equipo y facturación) y etapa actual.', tono: 'oportunidad', para: 'Asesores',
    })
  }

  const espera = leads.filter((l) => l.lista_espera)
  if (espera.length) {
    out.push({
      titulo: `${plural(espera.length, 'persona espera', 'personas esperan')} un cupo que no existe`,
      texto: 'Esa demanda ya está comprada por la pauta. Si pasa de unas 10 personas, abrir otra fecha cuesta menos que volver a conseguirlas.',
      fuente: 'Inscripciones en lista de espera.', tono: 'oportunidad', para: 'Administrador',
      cruzar: { texto: 'Agrega una fecha en el curso', href: '/academy/cursos' },
    })
  }

  const sinContacto = abiertos.filter((l) => l.etapa === 'inscrito' && !l.ultimo_contacto && (dias(l.created_at) ?? 0) >= 2 && !l.lista_espera)
  if (sinContacto.length) {
    out.push({
      titulo: `${plural(sinContacto.length, 'inscrito lleva', 'inscritos llevan')} más de 2 días sin que nadie les escriba`,
      texto: 'Se inscribieron y no hubo ninguna respuesta. Revisa si el WhatsApp del agente está funcionando o escríbeles tú.',
      fuente: 'Personas en «Inscrito» sin ningún contacto registrado.', tono: 'alerta', para: 'Administrador',
    })
  }
  return out
}

export interface ResumenAcademy { leads: number; pagados: number; ingresos: number; conversion: number | null; lista_espera: number; por_fuente: Record<string, number> }

export function lecturasPanelAcademy(r: ResumenAcademy): Lectura[] {
  const out: Lectura[] = []
  if (r.leads === 0) return out
  const fuentes = Object.entries(r.por_fuente).sort((a, b) => b[1] - a[1])
  if (fuentes.length > 1 && fuentes[0][1] / r.leads >= 0.7) {
    out.push({
      titulo: `Casi todo viene de un solo origen: ${fuentes[0][0]}`,
      texto: `${fuentes[0][1]} de ${r.leads} personas llegaron por ahí. Si esa fuente falla o se encarece, Academy se queda sin inscritos; vale la pena probar otra a pequeña escala.`,
      fuente: 'Origen registrado en cada inscripción.', tono: 'alerta', para: 'Marketing', cruzar: { texto: 'Cruza con el gasto en Resultados de marketing', href: '/marketing/resultados' },
    })
  }
  if (r.conversion != null && r.leads >= 20) {
    out.push({
      titulo: r.conversion < 5 ? 'Menos de 1 de cada 20 inscritos paga' : 'La conversión a pago está en un nivel sano',
      texto: r.conversion < 5
        ? 'Una conversión baja con buen volumen suele decir que el precio vigente o el seguimiento no está cerrando, no que falte tráfico. Revisa los mensajes de recordatorio y la etapa de precio.'
        : 'Con este nivel, aumentar la pauta tiene sentido: cada inscrito adicional se convierte en una proporción estable.',
      fuente: `Pagados (${r.pagados}) sobre inscritos (${r.leads}).`, tono: r.conversion < 5 ? 'alerta' : 'oportunidad', para: 'Administrador',
    })
  }
  if (r.lista_espera > 0) out.push({
    titulo: 'Hay demanda por encima del cupo',
    texto: 'Cuando un curso se llena y sigue habiendo gente, el límite es la sala, no la demanda. Una segunda fecha capta esa gente sin gastar más en anuncios.',
    fuente: 'Personas en lista de espera.', tono: 'oportunidad', para: 'Administrador',
  })
  return out
}

export interface FilaEconomia {
  id: string; titulo: string; estado: string; objetivo: string; cupo: number
  conCostos: boolean; vendidos: number; ingresos: number; utilidadReal: number
  utilidadEsperada: number; utilidadLleno: number | null; valorObjetivo: number; equilibrio: number | null
}

export function lecturasEconomia(filas: FilaEconomia[]): Lectura[] {
  const out: Lectura[] = []
  const sinCostos = filas.filter((f) => !f.conCostos && f.estado !== 'archivado')
  if (sinCostos.length) out.push({
    titulo: `${plural(sinCostos.length, 'curso no tiene', 'cursos no tienen')} costos cargados`,
    texto: 'Sin costos, la ganancia que ves es solo ingreso. Carga al menos el lugar y el speaker antes de decidir precios o pauta.',
    fuente: 'Cursos sin lugar, speaker ni otros costos en su pestaña Economía.', tono: 'alerta', para: 'Administrador',
    cruzar: { texto: 'Abre el curso y completa su pestaña Economía', href: '/academy/cursos' },
  })
  const imposibles = filas.filter((f) => f.conCostos && f.cupo > 0 && (f.equilibrio == null || f.equilibrio > f.cupo))
  if (imposibles.length) out.push({
    titulo: `${plural(imposibles.length, 'curso no cubre', 'cursos no cubren')} sus costos ni llenando la sala`,
    texto: 'Con ese lugar y esos costos, el aforo no alcanza al precio actual. O sube el precio, o baja un costo (por ejemplo, negociar el lugar como porcentaje de las ventas), o piensa un lugar más grande.',
    fuente: 'Punto de equilibrio contra el aforo de cada curso.', tono: 'alerta', para: 'Administrador',
  })
  const conObjetivo = filas.filter((f) => f.valorObjetivo > 0 && f.utilidadEsperada < f.valorObjetivo)
  if (conObjetivo.length) out.push({
    titulo: 'En algunos cursos lo que vale el objetivo supera la ganancia del curso',
    texto: 'Ahí las entradas son la puerta y no el negocio: lo que importa es lograr lo que viene después (consultorías, aportes, ventas). Mide cuántos asistentes pasan realmente al siguiente paso para confirmar la conversión que supusiste.',
    fuente: 'Valor del objetivo (alumnos × conversión × valor) contra la ganancia proyectada.', tono: 'dato', para: 'Dirección',
  })
  return out
}
