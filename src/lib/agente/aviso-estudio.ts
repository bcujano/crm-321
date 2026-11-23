// Aviso a dirección cuando el estudio local de reels se apaga (y cuando vuelve). Traído de montestechec (2026-11), adaptado a 321:
// el aviso sale por `notificar` (campana + WhatsApp a dirección, con plantilla si la ventana de 24 h está cerrada).
// El estudio deja su señal de vida en `estudio_estado` (clave «estudio_local»). La revisión corre cada hora de 7:00 a 21:00 de Ecuador
// (vercel.json → /api/cron/estudio). Reglas: un aviso por apagón y otro cuando vuelve; de noche no se escribe.
// Sin IA: los minutos son cuentas sobre la base. Se apaga en Automatizaciones con «aviso_estudio».
import { getServiceClient } from '@/lib/supabase'
import { notificar } from '@/lib/notificar'

export const APAGADO_MIN = 30
const CLAVE_LATIDO = 'estudio_local'
const CLAVE_AVISO = 'estudio_local_aviso'

/** Lo que se recuerda entre revisiones: de qué apagón ya se avisó (la hora de la última señal de vida de ese apagón). */
export type EstadoAviso = { avisado_latido?: string | null }
export type Decision = { accion: 'nada' | 'avisar_apagado' | 'avisar_volvio' | 'esperar_dia'; minutos: number; motivo: string }

/** Hora (0-23) en Ecuador. */
export const horaEc = (d: Date) => Number(d.toLocaleString('en-US', { hour: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })) % 24
const horaCorta = (iso: string) => new Date(iso).toLocaleString('es-EC', { weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })

/** Decide qué hacer. Pura: se prueba sin base. `latido` = última señal de vida (null si el estudio nunca se instaló). */
/** `cerrado` = el estudio se cerró ordenadamente (su señal dice «apagado»): cuenta como apagado desde esa señal. */
export function decidir(latido: string | null, estado: EstadoAviso, ahora: Date, cerrado = false): Decision {
  if (!latido) return { accion: 'nada', minutos: 0, motivo: 'el estudio local nunca dio señal de vida' }
  const minutos = Math.max(0, Math.floor((ahora.getTime() - new Date(latido).getTime()) / 60000))
  if (minutos < APAGADO_MIN && !cerrado) {
    if (estado.avisado_latido) return { accion: 'avisar_volvio', minutos, motivo: 'volvió después de un apagón avisado' }
    return { accion: 'nada', minutos, motivo: 'encendido' }
  }
  if (estado.avisado_latido === latido) return { accion: 'nada', minutos, motivo: 'ya se avisó de este apagón' }
  const h = horaEc(ahora)
  if (h < 7 || h >= 21) return { accion: 'esperar_dia', minutos, motivo: 'apagado, pero es de noche: se avisa desde las 7:00' }
  return { accion: 'avisar_apagado', minutos, motivo: 'apagado' }
}

const duracion = (min: number) => min < 120 ? `${min} min` : min < 2880 ? `${Math.floor(min / 60)} h` : `${Math.floor(min / 1440)} días`

export function textoApagado(latido: string, minutos: number, equipo: string | null) {
  return [`Última señal: ${horaCorta(latido)} (hace ${duracion(minutos)})${equipo ? `, en la PC ${equipo}` : ''}.`,
    'Mientras tanto los reels no se generan en el estudio local.', '',
    'Revisa en esa PC:',
    '1. Que esté prendida y con la sesión de Windows abierta (no en la pantalla de contraseña).',
    '2. Que la ventana del estudio local esté abierta.',
    '3. Que no esté en suspensión.', '',
    'En Marketing → Animaciones y Reels debe volver a decir «Estudio local: lista».'].join('\n')
}

export type Resultado = Decision & { latido: string | null; equipo: string | null; avisado: boolean }

/** Corre la revisión. Con `enviar: false` solo dice qué haría (vista previa, sin escribir nada). */
export async function revisarEstudio(opciones: { enviar: boolean; ahora?: Date } = { enviar: true }): Promise<Resultado> {
  const db = getServiceClient()
  const ahora = opciones.ahora || new Date()
  const [{ data: fila }, { data: aviso }] = await Promise.all([
    db.from('estudio_estado').select('valor,updated_at').eq('clave', CLAVE_LATIDO).maybeSingle(),
    db.from('estudio_estado').select('valor').eq('clave', CLAVE_AVISO).maybeSingle(),
  ])
  const latido = (fila?.updated_at as string) || null
  const valor = (fila?.valor as { equipo?: string; estado?: string } | null) || {}
  const equipo = valor.equipo || null
  const d = decidir(latido, ((aviso?.valor as EstadoAviso) || {}), ahora, valor.estado === 'apagado')
  const base: Resultado = { ...d, latido, equipo, avisado: false }
  if (!opciones.enviar || !latido || (d.accion !== 'avisar_apagado' && d.accion !== 'avisar_volvio')) return base

  // Primero se guarda lo avisado: si la revisión corre dos veces a la vez, la segunda ve el estado y no repite.
  const nuevo: EstadoAviso = d.accion === 'avisar_apagado' ? { avisado_latido: latido } : { avisado_latido: null }
  await db.from('estudio_estado').upsert({ clave: CLAVE_AVISO, valor: nuevo, updated_at: ahora.toISOString() }, { onConflict: 'clave' })
  if (d.accion === 'avisar_apagado') {
    await notificar({ nivel: 'importante', departamento: 'marketing', titulo: 'El estudio local de reels está apagado', detalle: textoApagado(latido, d.minutos, equipo), enlace: '/marketing/animaciones', clave: `estudio-apagado-${latido}` })
  } else {
    await notificar({ nivel: 'importante', departamento: 'marketing', titulo: 'El estudio local de reels volvió a encenderse', detalle: equipo ? `En la PC ${equipo}.` : undefined, clave: `estudio-volvio-${latido}` })
  }
  return { ...base, avisado: true }
}
