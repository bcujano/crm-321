// Embudo de las palabras clave (Byron, 2026-11-03: «el único éxito es la reserva o la compra; un chat que pasa a WhatsApp no cuenta»):
// de cada comentario con palabra clave hasta la reserva pagada, por palabra y por pieza. Cuentas sobre la Actividad del lead (origen
// «palabra_clave», que deja /api/meta/palabra-clave), sus leads y sus cobros de reserva pagados. Ningún número lo escribe un modelo.

export interface ComentarioPalabra { lead_id: string; palabra: string; pieza: string | null }
export interface LeadPalabra { id: string; telefono: string | null; stage: string; monto_cerrado: number | null }
export interface ReservaPagada { lead_id: string; monto: number }

export interface FilaEmbudo {
  clave: string // palabra, o «pieza · palabra»
  palabra: string
  pieza: string | null
  comentarios: number
  personas: number
  conTelefono: number // pasaron a WhatsApp o dejaron su teléfono (no es éxito: es el paso del medio)
  videollamada: number // llegaron a la videollamada o más allá
  reservas: number // personas con una reserva pagada: el éxito
  dolaresReserva: number
  ventas: number
  dolaresVenta: number
}

const MAS_ALLA = ['videollamada', 'negociacion', 'cerrado_ganado']

export function calcularEmbudoPalabras(comentarios: ComentarioPalabra[], leads: LeadPalabra[], reservas: ReservaPagada[]) {
  const lead = new Map(leads.map((l) => [l.id, l]))
  const reserva = new Map<string, number>()
  for (const r of reservas) reserva.set(r.lead_id, (reserva.get(r.lead_id) || 0) + (Number(r.monto) || 0))
  const armar = (clave: (c: ComentarioPalabra) => string) => {
    const filas = new Map<string, FilaEmbudo & { _p: Set<string> }>()
    for (const c of comentarios) {
      if (!lead.has(c.lead_id)) continue // lead de prueba o borrado
      const k = clave(c)
      const f = filas.get(k) || { clave: k, palabra: c.palabra, pieza: c.pieza, comentarios: 0, personas: 0, conTelefono: 0, videollamada: 0, reservas: 0, dolaresReserva: 0, ventas: 0, dolaresVenta: 0, _p: new Set<string>() }
      f.comentarios++
      if (!f._p.has(c.lead_id)) {
        f._p.add(c.lead_id); f.personas++
        const l = lead.get(c.lead_id)!
        if (l.telefono) f.conTelefono++
        if (MAS_ALLA.includes(l.stage)) f.videollamada++
        if (reserva.has(c.lead_id)) { f.reservas++; f.dolaresReserva += reserva.get(c.lead_id)! }
        if (l.stage === 'cerrado_ganado') { f.ventas++; f.dolaresVenta += Number(l.monto_cerrado) || 0 }
      }
      filas.set(k, f)
    }
    return [...filas.values()].map(({ _p, ...f }) => f).sort((a, b) => b.reservas - a.reservas || b.ventas - a.ventas || b.personas - a.personas)
  }
  const porPalabra = armar((c) => c.palabra)
  return {
    porPalabra,
    porPieza: armar((c) => `${c.pieza || 'sin pieza'} · ${c.palabra}`),
    comentarios: porPalabra.reduce((s, f) => s + f.comentarios, 0),
    personas: porPalabra.reduce((s, f) => s + f.personas, 0),
    reservas: porPalabra.reduce((s, f) => s + f.reservas, 0),
    dolaresReserva: porPalabra.reduce((s, f) => s + f.dolaresReserva, 0),
  }
}
export type EmbudoPalabras = ReturnType<typeof calcularEmbudoPalabras>
