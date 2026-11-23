// Lecturas de Dirección → Decisiones (regla R1): qué hacer con la lista. Cuentas sobre las decisiones; sin datos, no aparecen.
import type { Lectura } from './hoy-lectura'
import { resuelta, type Decision } from './direccion/decisiones'

const dias = (iso: string, ahora: number) => Math.floor((ahora - Date.parse(iso)) / 86400e3)

export function lecturasDecisiones(ds: Decision[], ahora = Date.now()): Lectura[] {
  const out: Lectura[] = []
  const fuente = 'Decisiones registradas por las sesiones y tus respuestas.'
  const hoyViejas = ds.filter((d) => d.estado === 'pendiente' && d.urgencia === 'hoy' && dias(d.creada, ahora) >= 1)
  if (hoyViejas.length) out.push({ tono: 'alerta', titulo: `${hoyViejas.length} de «Hoy» llevan más de un día esperando`, para: 'Byron',
    texto: `Empieza por ${hoyViejas.slice(0, 3).map((d) => `#${d.numero}`).join(', ')}: lo demás espera por estas.`, fuente })
  const despues = ds.filter((d) => d.estado === 'despues')
  if (despues.length >= 5) out.push({ tono: 'dato', titulo: `${despues.length} decisiones dejadas para después`, para: 'Byron',
    texto: 'Revísalas una vez por semana: las que ya no importan, márcalas No para que salgan de la lista.', fuente })
  const conRec = ds.filter((d) => d.estado === 'pendiente' && d.recomendacion)
  if (conRec.length) out.push({ tono: 'oportunidad', titulo: `${conRec.length} pendientes traen recomendación`, para: 'Byron',
    texto: 'Si estás de acuerdo con la recomendación, toca Sí y sigue: dirección se encarga del resto.', fuente })
  const resueltasSemana = ds.filter((d) => resuelta(d) && d.respondida && dias(d.respondida, ahora) < 7).length
  if (resueltasSemana) out.push({ tono: 'dato', titulo: `${resueltasSemana} resueltas en los últimos 7 días`, para: 'Byron', texto: 'Dirección pasa cada respuesta a la sesión que la pidió.', fuente })
  return out
}
