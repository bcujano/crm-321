// Calificación del plan Empresas (sistema propio): dónde está el interés y qué tan listo viene. Es una cuenta sobre sus respuestas, nada inventado.
export interface RespuestasEmpresas { empresa: string; cargo: string; equipo: string; leads_mes: string; quiere: string[]; cuando: string; inversion: string }

export const OPCIONES_EQUIPO = ['Solo yo', '2 a 5 personas', '6 a 15 personas', 'Más de 15'] as const
export const OPCIONES_LEADS = ['Menos de 50', '50 a 200', '200 a 1.000', 'Más de 1.000'] as const
export const OPCIONES_CUANDO = ['Esta semana', 'Este mes', 'En 1 a 3 meses', 'Solo estoy mirando'] as const
export const OPCIONES_INVERSION = ['Sí, tengo el presupuesto', 'Lo estoy reuniendo', 'Necesito ver opciones', 'Prefiero la suscripción'] as const
export const OPCIONES_QUIERE = [
  'Mi marca y mi dominio', 'Mi propia base de datos', 'Agente de WhatsApp con mi número', 'Llamadas con IA',
  'Fábrica de reels y carruseles en local', 'Academy y fábrica de cursos y ebooks', 'Integraciones con mi web o ERP', 'Procesos a la medida',
] as const

export function clasificarInteresEmpresas(r: RespuestasEmpresas): { temperatura: 'caliente' | 'tibio' | 'frio'; resumen: string } {
  const listo = r.cuando === 'Esta semana' || r.cuando === 'Este mes'
  const conPresupuesto = r.inversion === 'Sí, tengo el presupuesto'
  const prefiereSuscripcion = r.inversion === 'Prefiero la suscripción'
  const mirando = r.cuando === 'Solo estoy mirando'
  const temperatura = listo && conPresupuesto ? 'caliente' : mirando || prefiereSuscripcion ? 'frio' : 'tibio'
  const partes = [
    r.empresa && `Empresa: ${r.empresa}`, r.cargo && `Cargo: ${r.cargo}`, r.equipo && `Equipo: ${r.equipo}`, r.leads_mes && `Leads al mes: ${r.leads_mes}`,
    r.quiere.length ? `Quiere: ${r.quiere.join(', ')}` : '', r.cuando && `Cuándo: ${r.cuando}`, r.inversion && `Inversión: ${r.inversion}`,
  ].filter(Boolean)
  return { temperatura, resumen: partes.join(' · ') }
}
