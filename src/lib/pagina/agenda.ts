// Agenda automática de la página personal (doc 35 §19). Byron, 2026-10-28: «lo quiero todo automático: desde mi página agendas
// todo, no quiero cobrar ni nada, solo asistir a las reuniones». Quien compra (o pide, si el precio está en $0) elige su horario
// entre los huecos libres del calendario de Byron; se crea el evento, la cita del CRM y le llega la confirmación. Byron solo asiste.
// Hora de Ecuador fija (UTC−5, sin horario de verano).

/** Lo que se agenda solo y cómo. `sesiones` > 1: la persona elige la primera y las demás se agendan solas cada `cada_dias`. */
export interface Agendable { tipo: 'videollamada' | 'presencial'; minutos: number; es: string; en: string; sesiones: number; cada_dias: number }
export const AGENDABLES: Record<string, Agendable> = {
  // El diagnóstico ahora es gratis y con IA (CREATOR, doc 35 §21); con Byron se habla en la revisión pagada o al arrancar el paquete.
  REVISION_DIAGNOSTICO: { tipo: 'videollamada', minutos: 60, es: 'Revisión de tu diagnóstico', en: 'Check-up review', sesiones: 1, cada_dias: 0 },
  PAQUETE_AIUDA: { tipo: 'videollamada', minutos: 60, es: 'Arranque de tu proyecto', en: 'Project kickoff', sesiones: 1, cada_dias: 0 },
  VISITA_PRESENCIAL: { tipo: 'presencial', minutos: 90, es: 'Visita presencial', en: 'On-site visit', sesiones: 1, cada_dias: 0 },
  // Byron, 2026-10-28: «todo debe ser automático, mentoría también». 6 sesiones de 90 min cada 2 semanas (SQL 073).
  MENTORIA_1A1: { tipo: 'videollamada', minutos: 90, es: 'Mentoría 1 a 1', en: '1-on-1 mentoring', sesiones: 6, cada_dias: 14 },
}

export interface HorarioAgenda {
  /** Días de la semana con citas: 1 lunes … 7 domingo. */
  dias: number[]
  /** Desde y hasta, hora de Ecuador («09:00», «18:00»). La última cita termina a «hasta». */
  desde: string
  hasta: string
  /** Horas mínimas entre ahora y la cita. */
  anticipacion_horas: number
  /** Cuántos días hacia adelante se ofrecen. */
  dias_adelante: number
  /** Enlace fijo de la videollamada (sala de Meet o Zoom de Byron). */
  enlace_reunion: string
}
export const HORARIO_BASE: HorarioAgenda = { dias: [1, 2, 3, 4, 5], desde: '09:00', hasta: '18:00', anticipacion_horas: 24, dias_adelante: 21, enlace_reunion: '' }

const OFFSET_MS = 5 * 3600_000 // Ecuador = UTC−5
const minutos = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return (h || 0) * 60 + (m || 0) }
const dos = (n: number) => String(n).padStart(2, '0')

/** Fecha y hora local de Ecuador («2026-11-03T10:00:00») → instante. */
export const instanteDeLocal = (local: string) => new Date(Date.parse(`${local.slice(0, 19)}Z`) + OFFSET_MS)
/** Instante → fecha y hora local de Ecuador. */
export function localDeInstante(d: Date) {
  const x = new Date(d.getTime() - OFFSET_MS)
  return `${x.getUTCFullYear()}-${dos(x.getUTCMonth() + 1)}-${dos(x.getUTCDate())}T${dos(x.getUTCHours())}:${dos(x.getUTCMinutes())}:00`
}

/** Huecos libres: cada día permitido, de «desde» a «hasta», cada `duracion` minutos, sin cruzarse con lo ocupado. */
export function huecos(h: HorarioAgenda, duracion: number, ocupado: { inicio: Date; fin: Date }[], ahora = new Date()) {
  const limite = ahora.getTime() + h.anticipacion_horas * 3600_000
  const hoyLocal = localDeInstante(ahora).slice(0, 10)
  const out: string[] = []
  for (let k = 0; k <= h.dias_adelante; k++) {
    const dia = new Date(Date.parse(`${hoyLocal}T00:00:00Z`) + k * 86400_000)
    const dow = dia.getUTCDay() || 7
    if (!h.dias.includes(dow)) continue
    const fecha = dia.toISOString().slice(0, 10)
    for (let m = minutos(h.desde); m + duracion <= minutos(h.hasta); m += duracion) {
      const local = `${fecha}T${dos(Math.floor(m / 60))}:${dos(m % 60)}:00`
      const ini = instanteDeLocal(local), fin = new Date(ini.getTime() + duracion * 60_000)
      if (ini.getTime() < limite) continue
      if (ocupado.some((o) => o.inicio < fin && o.fin > ini)) continue
      out.push(local)
    }
  }
  return out
}

/**
 * Las sesiones que siguen a `primero`, cada `cadaDias`: la misma hora si está libre; si no, el hueco libre más cercano a esa fecha
 * (hasta 4 días antes o después) y siempre al menos 7 días después de la anterior. Si una no encuentra hueco, la serie se corta ahí
 * y la persona elige esa sesión después desde sus compras.
 */
export function serie(h: HorarioAgenda, duracion: number, ocupado: { inicio: Date; fin: Date }[], ahora: Date, primero: string, sesiones: number, cadaDias: number) {
  const out = [primero]
  const tomado = [...ocupado, { inicio: instanteDeLocal(primero), fin: new Date(instanteDeLocal(primero).getTime() + duracion * 60_000) }]
  const largo = { ...h, dias_adelante: Math.ceil((instanteDeLocal(primero).getTime() - ahora.getTime()) / 86400_000) + sesiones * cadaDias + 5 }
  for (let k = 1; k < sesiones; k++) {
    const meta = instanteDeLocal(primero).getTime() + k * cadaDias * 86400_000
    const previa = instanteDeLocal(out[out.length - 1]).getTime()
    const elegido = huecos(largo, duracion, tomado, ahora)
      .map((x) => ({ x, t: instanteDeLocal(x).getTime() }))
      .filter((c) => Math.abs(c.t - meta) <= 4 * 86400_000 && c.t >= previa + 7 * 86400_000)
      .sort((a, b) => Math.abs(a.t - meta) - Math.abs(b.t - meta) || a.t - b.t)[0]
    if (!elegido) break
    out.push(elegido.x)
    tomado.push({ inicio: new Date(elegido.t), fin: new Date(elegido.t + duracion * 60_000) })
  }
  return out
}

export type CitaGuardada = { inicio: string; evento: string; cita: string | null; direccion: string | null }
/** Las sesiones ya agendadas de una compra (las compras de antes guardaban una sola en `detalle.cita`). */
export function citasDe(detalle: Record<string, unknown> | null | undefined): CitaGuardada[] {
  const d = detalle || {}
  if (Array.isArray(d.citas)) return d.citas as CitaGuardada[]
  const una = d.cita as CitaGuardada | undefined
  return una?.inicio ? [una] : []
}

/** Limpia el horario que viene del panel. */
export function horarioDe(v: unknown): HorarioAgenda {
  const x = (v && typeof v === 'object' ? v : {}) as Partial<HorarioAgenda>
  const hora = (s: unknown, def: string) => (typeof s === 'string' && /^\d{2}:\d{2}$/.test(s) ? s : def)
  const dias = Array.isArray(x.dias) ? [...new Set(x.dias.map(Number).filter((n) => n >= 1 && n <= 7))].sort() : HORARIO_BASE.dias
  return {
    dias: dias.length ? dias : HORARIO_BASE.dias,
    desde: hora(x.desde, HORARIO_BASE.desde), hasta: hora(x.hasta, HORARIO_BASE.hasta),
    anticipacion_horas: Math.min(168, Math.max(1, Number(x.anticipacion_horas) || HORARIO_BASE.anticipacion_horas)),
    dias_adelante: Math.min(60, Math.max(3, Number(x.dias_adelante) || HORARIO_BASE.dias_adelante)),
    enlace_reunion: typeof x.enlace_reunion === 'string' && /^https:\/\//.test(x.enlace_reunion) ? x.enlace_reunion.slice(0, 300) : '',
  }
}
