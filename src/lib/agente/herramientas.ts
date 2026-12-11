// Herramientas de los gerentes IA y del Super Agente.
// Todo corre en el servidor con la llave de servicio, pero SIEMPRE filtrado por el rol de quien pregunta:
// un agente comercial solo ve sus leads y obras; admin y superadmin ven todo.
import { getServiceClient } from '@/lib/supabase'
import { clienteDe } from '@/lib/cliente-empresa'
import { esPlataforma } from '@/lib/ia-llaves'
import type { AuthContext } from '@/lib/auth-helpers'
import { cuentasMeta, cuentaValida } from '@/lib/meta-cuentas'
import { autoActivateSequence, createActivity, shouldActivateSequence, updateLead } from '@/lib/leads-service'

const ETAPAS = ['nuevo', 'contactado', 'calificado', 'cotizado', 'videollamada', 'negociacion', 'cerrado_ganado', 'cerrado_perdido']
const ABIERTAS = '(nuevo,contactado,calificado,cotizado,videollamada,negociacion)'
// Columnas que nunca salen hacia la IA (secretos, accesos, documentos de identidad).
const PROHIBIDAS = new Set(['instrucciones_acceso', 'token_publico', 'public_token', 'ical_url', 'propietario_cedula',
  'cedula', 'cedula_ruc', 'auth_user_id', 'contacto_emergencia_telefono'])
// Tablas que la consulta genérica puede leer (el agente las descubre solas con listar_tablas).
const TABLAS_LEGIBLES_EXCLUIDAS = new Set(['agents', 'agente_mensajes', 'agente_conversaciones', 'ia_uso'])

const db = () => getServiceClient()
const hoyEc = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
const limpiar = (fila: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(fila).filter(([k, v]) => !PROHIBIDAS.has(k) && v !== null && v !== '' && !(Array.isArray(v) && !v.length)))
const recortar = (v: unknown, n = 400) => (typeof v === 'string' && v.length > n ? v.slice(0, n) + '…' : v)

export type ResultadoAccion = { tipo: string; lead_id?: string; detalle: string }

export const DEFINICIONES = [
  {
    name: 'resumen_negocio',
    description: 'Foto actual del negocio: leads por etapa y temperatura, valor del pipeline, urgencias (calientes sin contacto, seguimientos vencidos, sin agente), citas próximas, obras activas, Airbnb y marketing. Úsala primero para preguntas generales.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'buscar_leads',
    description: 'Busca leads por texto (nombre, teléfono, servicio, notas), etapa, temperatura u origen. Devuelve hasta 25.',
    parameters: {
      type: 'object',
      properties: {
        texto: { type: 'string' }, etapa: { type: 'string', enum: ETAPAS }, temperatura: { type: 'string', enum: ['frio', 'tibio', 'caliente'] },
        sin_contacto_dias: { type: 'number', description: 'Solo leads abiertos sin contacto en al menos N días' },
        orden: { type: 'string', enum: ['recientes', 'presupuesto', 'ultimo_contacto'] }, limite: { type: 'number' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'detalle_lead',
    description: 'Ficha completa de un lead con sus últimas actividades (llamadas IA, mensajes, notas), seguimientos pendientes y citas.',
    parameters: { type: 'object', properties: { lead_id: { type: 'string' } }, required: ['lead_id'], additionalProperties: false },
  },
  {
    name: 'agenda',
    description: 'Citas y seguimientos programados en un rango de fechas (por defecto hoy y los próximos 7 días).',
    parameters: { type: 'object', properties: { desde: { type: 'string', description: 'YYYY-MM-DD' }, hasta: { type: 'string', description: 'YYYY-MM-DD' } }, additionalProperties: false },
  },
  {
    name: 'inventario',
    description: 'Busca en el inventario: propiedades en venta o arriendo, propiedades Airbnb administradas o productos y servicios del Catálogo 321.',
    parameters: {
      type: 'object',
      properties: { tipo: { type: 'string', enum: ['propiedades', 'airbnb', 'catalogo'] }, texto: { type: 'string' } },
      required: ['tipo'], additionalProperties: false,
    },
  },
  {
    name: 'obras',
    description: 'Estado de las obras: avance global y por fase, fechas, presupuesto, pagos y retrasos. Con obra_id da el detalle de una.',
    parameters: { type: 'object', properties: { obra_id: { type: 'string' } }, additionalProperties: false },
  },
  {
    name: 'airbnb',
    description: 'Administración Airbnb: propiedades, reservas próximas y del mes, ocupación, ingresos, gastos y tareas pendientes.',
    parameters: { type: 'object', properties: { propiedad_id: { type: 'string' } }, additionalProperties: false },
  },
  {
    name: 'marketing',
    description: 'Marketing iA: publicaciones programadas y por aprobar, plan del mes, métricas de Instagram propias y de la competencia.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'anuncios_meta',
    description: 'Métricas de Meta Ads (Publicidad iA / AdsBoom): inversión, resultados, costo por resultado, CTR y campañas principales de una cuenta publicitaria. Sin cuenta, la predeterminada; siempre devuelve la lista de cuentas disponibles.',
    parameters: { type: 'object', properties: { rango: { type: 'string', enum: ['last_7d', 'last_30d', 'last_90d', 'this_month', 'maximum'] }, cuenta: { type: 'string', description: 'Nombre o id (act_…) de la cuenta publicitaria' } }, additionalProperties: false },
  },
  {
    name: 'listar_tablas',
    description: 'Lista todas las tablas de la base del CRM con sus columnas (sirve para descubrir datos nuevos que no cubren las otras herramientas). Solo administradores.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'consultar_tabla',
    description: 'Lectura genérica de cualquier tabla del CRM (solo administradores). Filtros en formato PostgREST, ej. {"estado":"eq.activo","monto":"gt.100"}.',
    parameters: {
      type: 'object',
      properties: {
        tabla: { type: 'string' }, columnas: { type: 'string', description: 'separadas por coma; por defecto todas' },
        filtros: { type: 'object', additionalProperties: { type: 'string' } }, orden: { type: 'string', description: 'ej. created_at.desc' }, limite: { type: 'number' },
      },
      required: ['tabla'], additionalProperties: false,
    },
  },
  {
    name: 'mover_etapa',
    description: 'ACCIÓN: cambia la etapa de un lead (activa la secuencia de seguimiento que corresponda; al cerrar corta los seguimientos). Úsala solo si el usuario lo pide o lo aprueba.',
    parameters: {
      type: 'object',
      properties: { lead_id: { type: 'string' }, etapa: { type: 'string', enum: ETAPAS }, motivo: { type: 'string' } },
      required: ['lead_id', 'etapa', 'motivo'], additionalProperties: false,
    },
  },
  {
    name: 'registrar_nota',
    description: 'ACCIÓN: agrega una nota a la bitácora del lead.',
    parameters: { type: 'object', properties: { lead_id: { type: 'string' }, texto: { type: 'string' } }, required: ['lead_id', 'texto'], additionalProperties: false },
  },
  {
    name: 'programar_whatsapp',
    description: 'ACCIÓN: programa un mensaje de WhatsApp para un lead (lo envía el sistema de seguimientos entre 8:00 y 20:00). Úsala solo si el usuario lo pide o aprueba el texto exacto.',
    parameters: {
      type: 'object',
      properties: { lead_id: { type: 'string' }, mensaje: { type: 'string' }, fecha_hora: { type: 'string', description: 'YYYY-MM-DDTHH:MM hora de Ecuador; vacío = lo antes posible' } },
      required: ['lead_id', 'mensaje'], additionalProperties: false,
    },
  },
] as const

async function leadPermitido(auth: AuthContext, leadId: string) {
  const { data } = await (await clienteDe(auth)).from('leads').select('id,nombre,stage,agent_id').eq('id', leadId).single()
  if (!data) throw new Error('Lead no encontrado')
  if (!auth.isAdmin && data.agent_id !== auth.agent.id) throw new Error('Ese lead no está asignado a ti')
  return data
}

/** Pausa de plantillas de seguimiento de 321 (interruptor «plantillas_seguimiento_321» apagado) y cuántos seguimientos vencidos retiene. */
export async function estadoPausaPlantillas(): Promise<{ activa: boolean; retenidos: number }> {
  const { activa } = await import('@/lib/automatizaciones')
  if (await activa('plantillas_seguimiento_321', true)) return { activa: false, retenidos: 0 }
  const { count } = await db().from('scheduled_follow_ups').select('id', { count: 'exact', head: true }).eq('status', 'pending').lte('scheduled_at', new Date().toISOString())
  return { activa: true, retenidos: count || 0 }
}

export async function ejecutar(nombre: string, args: any, auth: AuthContext, acciones: ResultadoAccion[]): Promise<unknown> {
  // Aislamiento: toda consulta pasa por el cliente de la empresa de la sesión. Una empresa cliente nunca toca datos de otra ni los canales de la plataforma.
  const s = await clienteDe(auth)
  if (!esPlataforma(auth.agent.empresa_id) && ['consultar_tabla', 'listar_tablas', 'anuncios_meta', 'programar_whatsapp'].includes(nombre)) {
    throw new Error('Esa función todavía no está disponible para tu empresa.')
  }
  const propio = <T,>(q: T): T => (auth.isAdmin ? q : (q as any).eq('agent_id', auth.agent.id))

  switch (nombre) {
    case 'resumen_negocio': {
      const ahora = new Date()
      const hace48 = new Date(ahora.getTime() - 48 * 3600e3).toISOString()
      const en7 = new Date(ahora.getTime() + 7 * 86400e3).toISOString()
      const [{ data: leads }, { data: citas }, { data: obras }, { data: pubs }, { data: reservas }] = await Promise.all([
        propio(s.from('leads').select('id,nombre,stage,temperature,presupuesto_estimado,ultimo_contacto,proximo_seguimiento,agent_id,created_at,source').filter('stage', 'in', ABIERTAS)),
        propio(s.from('citas').select('fecha_hora,tipo,estado,lead_id').gte('fecha_hora', ahora.toISOString()).lte('fecha_hora', en7).order('fecha_hora')),
        propio(s.from('obras').select('nombre,estado,avance_global,fecha_fin_estimada').neq('estado', 'completada')),
        auth.isAdmin ? s.from('publicaciones_programadas').select('estado,fecha_programada').gte('fecha_programada', ahora.toISOString()).lte('fecha_programada', en7) : Promise.resolve({ data: [] as any[] }),
        auth.isAdmin ? s.from('reservas').select('check_in,check_out,monto_total,estado').gte('check_out', hoyEc()).gt('monto_total', 0) : Promise.resolve({ data: [] as any[] }),
      ])
      const L = leads || []
      const cuenta = (f: (l: any) => string) => L.reduce((m: Record<string, number>, l) => ((m[f(l)] = (m[f(l)] || 0) + 1), m), {})
      const calientesSinContacto = L.filter((l) => l.temperature === 'caliente' && (!l.ultimo_contacto || l.ultimo_contacto < hace48))
      return {
        fecha_hoy: hoyEc(),
        leads_abiertos: L.length,
        por_etapa: cuenta((l) => l.stage), por_temperatura: cuenta((l) => l.temperature), por_origen: cuenta((l) => l.source),
        valor_pipeline_usd: L.reduce((t, l) => t + (Number(l.presupuesto_estimado) || 0), 0),
        nuevos_7_dias: L.filter((l) => l.created_at > new Date(ahora.getTime() - 7 * 86400e3).toISOString()).length,
        urgencias: {
          calientes_sin_contacto_48h: calientesSinContacto.slice(0, 10).map((l) => ({ id: l.id, nombre: l.nombre, ultimo_contacto: l.ultimo_contacto })),
          total_calientes_sin_contacto: calientesSinContacto.length,
          seguimientos_vencidos: L.filter((l) => l.proximo_seguimiento && l.proximo_seguimiento < ahora.toISOString()).length,
          sin_agente: auth.isAdmin ? L.filter((l) => !l.agent_id).length : undefined,
        },
        citas_7_dias: (citas || []).length,
        obras_activas: (obras || []).map((o) => ({ nombre: o.nombre, estado: o.estado, avance: o.avance_global, fin: o.fecha_fin_estimada })),
        publicaciones_7_dias: (pubs || []).reduce((m: Record<string, number>, p: any) => ((m[p.estado] = (m[p.estado] || 0) + 1), m), {}),
        reservas_airbnb_vigentes: (reservas || []).length,
      }
    }

    case 'buscar_leads': {
      let q = propio(s.from('leads').select('id,nombre,telefono,stage,temperature,source,servicio_detalle,presupuesto_estimado,ultimo_contacto,proximo_seguimiento,created_at', { count: 'exact' }))
      if (args.texto) {
        const t = String(args.texto).replace(/[,()%]/g, ' ').trim()
        q = q.or(`nombre.ilike.%${t}%,telefono.ilike.%${t}%,servicio_detalle.ilike.%${t}%,notas.ilike.%${t}%`)
      }
      if (args.etapa) q = q.eq('stage', args.etapa)
      if (args.temperatura) q = q.eq('temperature', args.temperatura)
      if (args.sin_contacto_dias) {
        const limite = new Date(Date.now() - Number(args.sin_contacto_dias) * 86400e3).toISOString()
        q = q.filter('stage', 'in', ABIERTAS).or(`ultimo_contacto.is.null,ultimo_contacto.lt.${limite}`)
      }
      const orden = args.orden === 'presupuesto' ? 'presupuesto_estimado' : args.orden === 'ultimo_contacto' ? 'ultimo_contacto' : 'created_at'
      const { data, error, count } = await q.order(orden, { ascending: args.orden === 'ultimo_contacto', nullsFirst: false }).limit(Math.min(Number(args.limite) || 15, 25))
      if (error) throw error
      // El total real va aparte: el modelo no debe confundir "cuántos mostré" con "cuántos hay".
      return { total_que_cumplen: count ?? data?.length ?? 0, mostrados: data?.length ?? 0, leads: data }
    }

    case 'detalle_lead': {
      const lead = await leadPermitido(auth, args.lead_id)
      const [{ data: ficha }, { data: acts }, { data: fus }, { data: citas }] = await Promise.all([
        s.from('leads').select('*').eq('id', lead.id).single(),
        s.from('lead_activities').select('created_at,type,description').eq('lead_id', lead.id).order('created_at', { ascending: false }).limit(12),
        s.from('scheduled_follow_ups').select('scheduled_at,status,sequence_id,step_number,message_template').eq('lead_id', lead.id).eq('status', 'pending').order('scheduled_at').limit(5),
        s.from('citas').select('fecha_hora,tipo,estado,notas').eq('lead_id', lead.id).order('fecha_hora', { ascending: false }).limit(5),
      ])
      return {
        ficha: limpiar(Object.fromEntries(Object.entries(ficha || {}).map(([k, v]) => [k, recortar(v, 1500)]))),
        actividades: (acts || []).map((a) => ({ ...a, description: recortar(a.description, 500) })),
        seguimientos_pendientes: fus, citas,
      }
    }

    case 'agenda': {
      const desde = args.desde || hoyEc()
      const hasta = args.hasta || new Date(Date.now() + 7 * 86400e3).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
      const ini = `${desde}T00:00:00-05:00`, fin = `${hasta}T23:59:59-05:00`
      const [{ data: citas }, { data: fus }] = await Promise.all([
        propio(s.from('citas').select('fecha_hora,tipo,estado,notas,leads(nombre,telefono)').gte('fecha_hora', ini).lte('fecha_hora', fin).order('fecha_hora')),
        s.from('scheduled_follow_ups').select('scheduled_at,sequence_id,step_number,leads!inner(nombre,agent_id,ultimo_inbound_at)').eq('status', 'pending').gte('scheduled_at', ini).lte('scheduled_at', fin).order('scheduled_at').limit(60),
      ])
      // Veracidad (control fijo): con la pausa de plantillas activa, lo que saldría por plantilla NO sale. Se marca en cada seguimiento.
      const pausa = await estadoPausaPlantillas()
      const enVentana = (f: any) => !!f.leads?.ultimo_inbound_at && Date.parse(f.scheduled_at) - Date.parse(f.leads.ultimo_inbound_at) < 24 * 3600e3
      return {
        citas,
        ...(pausa.activa ? { pausa_plantillas: { retenidos_vencidos: pausa.retenidos, aviso: `Plantillas de seguimiento EN PAUSA hasta que se pague Meta: ${pausa.retenidos} seguimientos vencidos retenidos. Los marcados «en pausa» NO salen hasta reanudar.` } } : {}),
        seguimientos: (fus || []).filter((f: any) => auth.isAdmin || f.leads?.agent_id === auth.agent.id)
          .map((f: any) => ({ cuando: f.scheduled_at, lead: f.leads?.nombre, secuencia: f.sequence_id, paso: f.step_number,
            ...(pausa.activa ? { estado: enVentana(f) ? 'sale (dentro de 24 h, sin plantilla)' : 'en pausa hasta que se pague Meta' } : {}) })),
      }
    }

    case 'inventario': {
      const t = String(args.texto || '').replace(/[,()%]/g, ' ').trim()
      if (args.tipo === 'propiedades') {
        let q = s.from('properties').select('id,ref,titulo,tipo,operacion,estado,ubicacion,sector,precio_venta,precio_alquiler,metros_construidos,metros_terreno,dormitorios,banos,parqueaderos')
        if (t) q = q.or(`titulo.ilike.%${t}%,ubicacion.ilike.%${t}%,sector.ilike.%${t}%,tipo.ilike.%${t}%,ref.ilike.%${t}%`)
        return (await q.limit(25)).data
      }
      if (args.tipo === 'airbnb') {
        let q = s.from('propiedades_admin').select('id,nombre,tipo_admin,ciudad,estado,num_habitaciones,capacidad_huespedes,renta_mensual,comision_porcentaje')
        if (t) q = q.ilike('nombre', `%${t}%`)
        return (await q.limit(25)).data
      }
      let q = s.from('catalogo_321').select('id,nombre,categoria,subcategoria,descripcion_corta,precio,precio_desde,precio_hasta,tiempo_entrega,activo')
      if (t) q = q.or(`nombre.ilike.%${t}%,categoria.ilike.%${t}%,descripcion_corta.ilike.%${t}%`)
      return (await q.limit(25)).data
    }

    case 'obras': {
      if (args.obra_id) {
        const { data: obra } = await propio(s.from('obras').select('*').eq('id', args.obra_id)).single()
        if (!obra) throw new Error('Obra no encontrada o no asignada a ti')
        const [{ data: fases }, { data: pagos }, { data: registros }] = await Promise.all([
          s.from('obra_fases').select('nombre,orden,avance,estado,fecha_inicio,fecha_fin_estimada,fecha_fin_real').eq('obra_id', obra.id).order('orden'),
          s.from('obra_pagos').select('concepto,monto,fecha,estado,fecha_vencimiento').eq('obra_id', obra.id).order('fecha', { ascending: false }).limit(20),
          s.from('obra_registros').select('*').eq('obra_id', obra.id).order('created_at', { ascending: false }).limit(10),
        ])
        return { obra: limpiar(obra), fases, pagos, bitacora: (registros || []).map((r: any) => limpiar(r)) }
      }
      const { data } = await propio(s.from('obras').select('id,nombre,estado,avance_global,presupuesto_definitivo,presupuesto_preliminar,fecha_inicio,fecha_fin_estimada,ubicacion')).order('created_at', { ascending: false })
      return (data || []).map((o: any) => ({ ...o, atrasada: o.fecha_fin_estimada && o.fecha_fin_estimada < hoyEc() && Number(o.avance_global) < 100 }))
    }

    case 'airbnb': {
      if (!auth.isAdmin) throw new Error('Solo administradores ven Admin Airbnb')
      const inicioMes = hoyEc().slice(0, 8) + '01'
      let props = s.from('propiedades_admin').select('id,nombre,estado,tipo_admin,comision_porcentaje,renta_mensual')
      if (args.propiedad_id) props = props.eq('id', args.propiedad_id)
      const [{ data: P }, { data: R }, { data: G }, { data: T }] = await Promise.all([
        props,
        s.from('reservas').select('propiedad_id,huesped_nombre,check_in,check_out,noches,monto_total,monto_comision_321,estado,plataforma').gte('check_out', inicioMes).gt('monto_total', 0).order('check_in'),
        s.from('gastos_propiedad').select('propiedad_id,tipo,monto,fecha').gte('fecha', inicioMes),
        s.from('tareas_propiedad').select('propiedad_id,tipo,descripcion,fecha_programada,completada').eq('completada', false).order('fecha_programada').limit(30),
      ])
      const ids = new Set((P || []).map((p) => p.id))
      return {
        propiedades: P,
        reservas_desde_inicio_de_mes: (R || []).filter((r) => ids.has(r.propiedad_id)),
        gastos_del_mes: (G || []).filter((g) => ids.has(g.propiedad_id)),
        tareas_pendientes: (T || []).filter((t) => ids.has(t.propiedad_id)),
        nota: 'Las reservas con monto 0 (bloqueos de calendario importados por iCal) ya están excluidas.',
      }
    }

    case 'marketing': {
      if (!auth.isAdmin) throw new Error('Solo administradores ven Marketing iA')
      const ahora = new Date().toISOString()
      const [{ data: prox }, { data: aprobar }, { data: planes }, { data: metricas }] = await Promise.all([
        s.from('publicaciones_programadas').select('tipo,estado,fecha_programada,propiedad_nombre').gte('fecha_programada', ahora).neq('estado', 'cancelado').order('fecha_programada').limit(15),
        s.from('publicaciones_programadas').select('tipo,estado,fecha_programada,propiedad_nombre').in('estado', ['propuesta', 'por_aprobar', 'error_generacion']).limit(20),
        s.from('marketing_planes').select('mes,estado,resumen,creditos_estimados').order('mes', { ascending: false }).limit(2),
        s.from('marketing_metricas').select('cuenta,fecha,seguidores,engagement_rate,posts_por_semana').order('fecha', { ascending: false }).limit(40),
      ])
      return { proximas: prox, pendientes_de_aprobar: aprobar, planes: (planes || []).map((p) => ({ ...p, resumen: recortar(p.resumen, 600) })), metricas_instagram: metricas }
    }

    case 'anuncios_meta': {
      if (!auth.isAdmin) throw new Error('Solo administradores ven Meta Ads')
      const token = process.env.META_PAGE_ACCESS_TOKEN
      const disponibles = await cuentasMeta().catch(() => [])
      const pedida = String(args.cuenta || '').trim().toLowerCase()
      const cuenta = await cuentaValida(pedida ? disponibles.find((c) => c.id === pedida || c.id === `act_${pedida}` || c.nombre.toLowerCase().includes(pedida))?.id || pedida : null)
      const rango = args.rango || 'last_30d'
      const campos = 'spend,impressions,reach,inline_link_clicks,ctr,cpm,frequency,actions'
      const leer = async (params: Record<string, string>) =>
        (await (await fetch(`https://graph.facebook.com/v22.0/${cuenta}/insights?${new URLSearchParams({ ...params, access_token: token || '' })}`)).json())
      const [total, campanas] = await Promise.all([
        leer({ date_preset: rango, fields: campos }),
        leer({ date_preset: rango, level: 'campaign', fields: `campaign_name,${campos}`, limit: '10' }),
      ])
      if (total.error) throw new Error(total.error.message)
      const resultados = (f: any) => (f?.actions || []).filter((a: any) => ['onsite_conversion.messaging_conversation_started_7d', 'lead'].includes(a.action_type)).reduce((t: number, a: any) => t + Number(a.value), 0)
      const r = (f: any) => ({ gasto: Number(f?.spend || 0), impresiones: Number(f?.impressions || 0), alcance: Number(f?.reach || 0), clics: Number(f?.inline_link_clicks || 0), ctr: Number(f?.ctr || 0), cpm: Number(f?.cpm || 0), frecuencia: Number(f?.frequency || 0), resultados: resultados(f) })
      return { cuenta: disponibles.find((c) => c.id === cuenta)?.nombre || cuenta, cuentas_disponibles: disponibles.map((c) => `${c.nombre} (${c.estado})`), rango, total: r(total.data?.[0]), campanas: (campanas.data || []).map((c: any) => ({ nombre: c.campaign_name, ...r(c) })) }
    }

    case 'listar_tablas': {
      if (!auth.isAdmin) throw new Error('Solo administradores')
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
      // Las llaves nuevas (sb_secret_…) no son JWT: van solo en «apikey». Las antiguas (JWT) también en Authorization.
      const spec = await (await fetch(`${url}/rest/v1/`, { headers: { apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}) } })).json()
      return Object.entries(spec.definitions || {})
        .filter(([t]) => !TABLAS_LEGIBLES_EXCLUIDAS.has(t))
        .map(([t, d]: [string, any]) => `${t}: ${Object.keys(d.properties || {}).filter((c) => !PROHIBIDAS.has(c)).join(', ')}`)
    }

    case 'consultar_tabla': {
      if (!auth.isAdmin) throw new Error('Solo administradores')
      if (TABLAS_LEGIBLES_EXCLUIDAS.has(args.tabla)) throw new Error('Tabla no disponible')
      const cols = String(args.columnas || '*').split(',').map((c) => c.trim()).filter((c) => c && !PROHIBIDAS.has(c)).join(',') || '*'
      let q = s.from(args.tabla).select(cols)
      for (const [k, v] of Object.entries(args.filtros || {})) {
        const [op, ...resto] = String(v).split('.')
        q = q.filter(k, op, resto.join('.'))
      }
      if (args.orden) {
        const [col, dir] = String(args.orden).split('.')
        q = q.order(col, { ascending: dir !== 'desc' })
      }
      const { data, error } = await q.limit(Math.min(Number(args.limite) || 30, 100))
      if (error) throw error
      return (data || []).map((f: any) => limpiar(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, recortar(v)]))))
    }

    case 'mover_etapa': {
      const lead = await leadPermitido(auth, args.lead_id)
      if (lead.stage === args.etapa) return { ok: true, nota: 'Ya estaba en esa etapa' }
      await updateLead(lead.id, { stage: args.etapa } as any, s)
      if (shouldActivateSequence(lead.stage, args.etapa)) await autoActivateSequence(lead.id, args.etapa)
      await createActivity({ lead_id: lead.id, type: 'cambio_etapa', description: `Gerente IA movió de ${lead.stage} a ${args.etapa}: ${args.motivo}`, metadata: { agente_ia: true, por: auth.agent.nombre, desde: lead.stage } } as any, s)
      acciones.push({ tipo: 'mover_etapa', lead_id: lead.id, detalle: `${lead.nombre}: ${lead.stage} → ${args.etapa}` })
      return { ok: true }
    }

    case 'registrar_nota': {
      const lead = await leadPermitido(auth, args.lead_id)
      await createActivity({ lead_id: lead.id, type: 'nota', description: `[Gerente IA] ${args.texto}`, metadata: { agente_ia: true, por: auth.agent.nombre } } as any, s)
      acciones.push({ tipo: 'registrar_nota', lead_id: lead.id, detalle: `Nota en ${lead.nombre}` })
      return { ok: true }
    }

    case 'programar_whatsapp': {
      const lead = await leadPermitido(auth, args.lead_id)
      const cuando = args.fecha_hora ? new Date(`${args.fecha_hora}:00-05:00`).toISOString() : new Date().toISOString()
      const { error } = await s.from('scheduled_follow_ups').insert({
        lead_id: lead.id, sequence_id: null, scheduled_at: cuando, message_template: String(args.mensaje).slice(0, 1000),
        message_type: 'whatsapp', status: 'pending', step_number: 0,
      })
      if (error) throw error
      await createActivity({ lead_id: lead.id, type: 'seguimiento_auto', description: `WhatsApp programado por el Gerente IA: "${String(args.mensaje).slice(0, 80)}"`, metadata: { agente_ia: true, por: auth.agent.nombre } } as any, s)
      acciones.push({ tipo: 'programar_whatsapp', lead_id: lead.id, detalle: `WhatsApp a ${lead.nombre} (${args.fecha_hora || 'lo antes posible'})` })
      return { ok: true, nota: 'Se envía en horario 8:00–20:00' }
    }
  }
  throw new Error(`Herramienta desconocida: ${nombre}`)
}
