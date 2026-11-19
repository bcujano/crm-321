// Comentario con palabra clave → lead (parte con base de datos). Ver lib/redes-lead.ts.
import { getServiceClient } from '@/lib/supabase'
import { createActivity, findLeadByPhone, upsertLeadByPhone } from '@/lib/leads-service'
import { etiquetaPersona, extraerRefPersonal, nombreDeRed, refPersonal, type Red } from '@/lib/redes-lead'

type Db = ReturnType<typeof getServiceClient>
type LeadRed = { id: string; nombre: string; telefono: string | null; tags: string[] | null; pieza_codigo?: string | null }

async function leadDePersona(db: Db, etiqueta: string | null): Promise<LeadRed | null> {
  if (!etiqueta) return null
  const { data } = await db.from('leads').select('id,nombre,telefono,tags,pieza_codigo').contains('tags', [etiqueta]).order('created_at').limit(1)
  return (data?.[0] as LeadRed | undefined) ?? null
}

/** El código personal de la persona: el que ya tiene (si comentó antes) o uno nuevo. Se decide antes de mandar el mensaje privado. */
export async function refDePersona(db: Db, red: Red, deId: string | null, usuario: string): Promise<string> {
  return (await estadoDePersona(db, red, deId, usuario)).ref
}

/** Código personal y si ya usó la calculadora (su lead tiene un precio armado en el simulador o una cotización). */
export async function estadoDePersona(db: Db, red: Red, deId: string | null, usuario: string): Promise<{ ref: string; usoCalculadora: boolean }> {
  const previo = await leadDePersona(db, etiquetaPersona(red, deId, usuario)).catch(() => null)
  const ref = previo?.tags?.find((t) => t.startsWith('ref:'))?.slice(4) || refPersonal(red)
  if (!previo) return { ref, usoCalculadora: false }
  const { data } = await db.from('leads').select('presupuesto_origen,cotizacion_numero').eq('id', previo.id).maybeSingle()
  return { ref, usoCalculadora: data?.presupuesto_origen === 'simulador' || !!data?.cotizacion_numero }
}

/** Crea o actualiza el lead de quien comentó, con su origen (pieza y palabra). Nunca duplica a la misma persona de la misma red. */
export async function registrarLeadDeComentario(db: Db, a: {
  red: Red; deId: string | null; usuario: string; palabra: string; recurso?: string | null; codigoPieza?: string | null; comentario: string; comentarioId: string
  ref: string; servicio?: string | null; dm: string; dmTexto?: string; prueba?: boolean
}): Promise<{ leadId: string; nuevo: boolean }> {
  const etiqueta = etiquetaPersona(a.red, a.deId, a.usuario)
  // Por su id y por su usuario: el privado puede llegar con otro id que el comentario, y así se la reconoce igual.
  const marcas = [etiqueta, a.deId && a.usuario ? etiquetaPersona(a.red, null, a.usuario) : null, `palabra:${a.palabra.toUpperCase()}`, `ref:${a.ref}`, a.servicio ? `servicio:${a.servicio}` : null, a.recurso ? `recurso:${a.recurso}` : null].filter(Boolean) as string[]
  const donde = a.red === 'instagram' ? 'Instagram' : 'Facebook'
  const actividad = `💬 Comentó «${a.comentario.replace(/\s+/g, ' ').slice(0, 200)}» en ${donde}${a.codigoPieza ? ` (pieza ${a.codigoPieza})` : ''}, palabra ${a.palabra.toUpperCase()}. Mensaje privado: ${a.dm}.`
  const metadata = { origen: 'palabra_clave', red: a.red, palabra: a.palabra.toUpperCase(), recurso: a.recurso || null, pieza: a.codigoPieza || null, comentario_id: a.comentarioId, ref: a.ref, dm: a.dm, dm_texto: a.dmTexto || null }
  const previo = await leadDePersona(db, etiqueta)
  if (previo) {
    const tags = [...new Set([...(previo.tags || []), ...marcas.filter((m) => !m.startsWith('ref:') || !(previo.tags || []).some((t) => t.startsWith('ref:')))])]
    await db.from('leads').update({ tags, ultimo_contacto: new Date().toISOString() }).eq('id', previo.id)
    await createActivity({ lead_id: previo.id, type: 'nota', description: actividad, metadata })
    return { leadId: previo.id, nuevo: false }
  }
  const { lead } = await upsertLeadByPhone({
    nombre: nombreDeRed(a.red, a.usuario), telefono: null, tiene_terreno: null, source: a.red, stage: 'nuevo', temperature: 'tibio',
    ...(a.servicio ? { service_type: a.servicio, servicio_detalle: a.servicio === 'cargotectura' ? 'Proyecto en contenedor' : a.servicio } : {}), tags: marcas, es_prueba: !!a.prueba,
    pieza_codigo: a.codigoPieza || undefined, pieza_via: 'palabra_clave',
    notas: [['Origen', `Comentario «${a.palabra.toUpperCase()}» en ${donde}`], ['Pieza', a.codigoPieza || ''], ['Usuario', nombreDeRed(a.red, a.usuario)]]
      .filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n'),
  })
  await createActivity({ lead_id: lead.id, type: 'nota', description: actividad, metadata })
  return { leadId: lead.id, nuevo: true }
}

/** Quien escribe por privado sin haber comentado una palabra clave (Byron, 2026-11-11: «lo mete al CRM como lead bien completo»): nace
 *  su lead en el primer mensaje, con su usuario y su red, sin teléfono todavía (el setter se lo pide). Nunca duplica a la misma persona. */
export async function registrarLeadDePrivado(db: Db, a: { red: Red; deId: string; usuario: string; texto: string; prueba?: boolean }): Promise<{ leadId: string; nuevo: boolean }> {
  const etiqueta = etiquetaPersona(a.red, a.deId, a.usuario)
  const previo = await leadDePersona(db, etiqueta) || (a.usuario ? await leadDePersona(db, etiquetaPersona(a.red, null, a.usuario)) : null)
  if (previo) return { leadId: previo.id, nuevo: false }
  const donde = a.red === 'instagram' ? 'Instagram' : 'Facebook'
  const tags = [etiqueta, a.usuario ? etiquetaPersona(a.red, null, a.usuario) : null, 'origen:privado', `ref:${refPersonal(a.red)}`].filter(Boolean) as string[]
  const { lead } = await upsertLeadByPhone({
    nombre: nombreDeRed(a.red, a.usuario), telefono: null, tiene_terreno: null, source: a.red, stage: 'nuevo', temperature: 'tibio', tags: [...new Set(tags)], es_prueba: !!a.prueba,
    notas: [['Origen', `Mensaje privado de ${donde}`], ['Usuario', nombreDeRed(a.red, a.usuario)]].map(([k, v]) => `${k}: ${v}`).join('\n'),
  })
  await createActivity({ lead_id: lead.id, type: 'nota', description: `💬 Escribió por privado de ${donde}: «${a.texto.replace(/\s+/g, ' ').slice(0, 200)}». Lo atiende el agente de redes.`, metadata: { origen: 'redes_privado', red: a.red } })
  return { leadId: lead.id, nuevo: true }
}

/** Cuando escribe por WhatsApp con su código personal, el lead de la red recibe el teléfono y sigue siendo el mismo lead.
 *  Si ese teléfono ya era otro lead, no se toca ninguno: se anotan los dos como la misma persona para que Byron decida. */
export async function unirTelefonoDeRedes(telefono: string, texto: string, db: Db = getServiceClient()): Promise<string | null> {
  const ref = extraerRefPersonal(texto)
  const tel = String(telefono || '').replace(/\D/g, '')
  if (!ref || !tel) return null
  const { data } = await db.from('leads').select('id,nombre,telefono,tags').contains('tags', [`ref:${ref}`]).limit(1)
  const redes = data?.[0] as LeadRed | undefined
  if (!redes || redes.telefono) return null
  const otro = await findLeadByPhone(tel)
  if (!otro) {
    await db.from('leads').update({ telefono: tel }).eq('id', redes.id)
    await createActivity({ lead_id: redes.id, type: 'nota', description: `📲 Escribió por WhatsApp desde el mensaje privado: su lead de redes queda con el teléfono ${tel}.`, metadata: { origen: 'redes_union', ref } })
    return redes.id
  }
  if (otro.id === redes.id) return redes.id
  await db.from('leads').update({ tags: [...new Set([...(redes.tags || []), `mismo:${otro.id}`])] }).eq('id', redes.id)
  for (const [id, cual] of [[redes.id, otro.id], [otro.id, redes.id]] as const) {
    await createActivity({ lead_id: id, type: 'nota', description: `🔗 Es la misma persona que el lead ${cual} (llegó por redes con ${ref} y escribió por WhatsApp). Revisa y une a mano si corresponde.`, metadata: { origen: 'redes_union', ref, otro: cual } }).catch(() => undefined)
  }
  return otro.id
}
