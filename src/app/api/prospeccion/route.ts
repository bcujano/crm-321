// Prospección con IA: encuentra prospectos, los califica, los deduplica contra el CRM y los pasa a leads.
// Reglas: se busca en internet con fuentes citadas (nunca se raspa un portal), se guarda el origen del dato
// y la base legal (LOPDP), y el contacto sale por la cola supervisada de seguimientos.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { buscarWeb } from '@/lib/busqueda-web'
import { buscarPredios, consultarSRI } from '@/lib/municipio'
import { createLead } from '@/lib/leads-service'
import { EMPRESA } from '@/lib/empresa'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 300
const digitos = (t: unknown) => String(t || '').replace(/\D/g, '')

/** Deja el teléfono en formato ecuatoriano válido o lo descarta. Evita los números pegados que a veces devuelve la IA. */
function telefonoEC(valor: unknown): string | null {
  const d = digitos(String(valor || '').split(/[\/,;]/)[0])
  if (d.startsWith('593')) {
    const resto = d.slice(3)
    if (resto.length === 9 && resto.startsWith('9')) return '+593' + resto        // celular
    if (resto.length === 8) return '+593' + resto                                  // fijo con provincia
    return null
  }
  if (d.length === 10 && d.startsWith('09')) return '+593' + d.slice(1)
  if (d.length === 9 && d.startsWith('9')) return '+593' + d
  if (d.length === 9 && d.startsWith('0')) return '+593' + d.slice(1)              // fijo 0X XXXXXXX
  return null
}

/** Perfiles que compra 321: sirven para orientar la búsqueda. */
export const TIPOS = [
  { clave: 'comprador', etiqueta: 'Comprador de vivienda' },
  { clave: 'inversionista', etiqueta: 'Inversionista' },
  { clave: 'propietario', etiqueta: 'Propietario que vende (captación)' },
  { clave: 'empresa_cargotectura', etiqueta: 'Empresa para cargotectura' },
]

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const s = await clienteDe(auth)
  const url = new URL(request.url)
  let q = s.from('prospectos').select('*').order('puntaje', { ascending: false }).order('created_at', { ascending: false }).limit(200)
  const estado = url.searchParams.get('estado')
  if (estado && estado !== 'todos') q = q.eq('estado', estado)
  const { data, error } = await q
  if (error) return NextResponse.json({ prospectos: [], falta_sql: true, tipos: TIPOS })

  const todos = data || []
  const stats = {
    total: todos.length,
    nuevos: todos.filter((p) => p.estado === 'nuevo').length,
    contactados: todos.filter((p) => p.estado === 'contactado').length,
    respondieron: todos.filter((p) => p.estado === 'respondio').length,
    convertidos: todos.filter((p) => p.estado === 'convertido').length,
    puntaje_promedio: todos.length ? Math.round(todos.reduce((t, p) => t + Number(p.puntaje || 0), 0) / todos.length) : 0,
  }
  return NextResponse.json({ prospectos: todos, stats, tipos: TIPOS })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  const s = await clienteDe(auth)

  // ── Buscar prospectos en internet a partir de una orden en lenguaje natural.
  if (b.accion === 'buscar') {
    const pedido = String(b.pedido || '').trim()
    if (!pedido) return NextResponse.json({ error: 'Dime a quién buscas' }, { status: 400 })
    const tipo = TIPOS.some((t) => t.clave === b.tipo) ? b.tipo : 'comprador'

    const { texto, fuentes } = await buscarWeb(
      `Busca en internet prospectos reales para una inmobiliaria y constructora de Quito, Ecuador.
PEDIDO: ${pedido}
Devuelve SOLO JSON: {"prospectos":[{"nombre":"","empresa":"","telefono":"","email":"","ciudad":"","por_que":"1 frase de por qué encaja","origen_url":"enlace donde aparece el dato","confianza":0-100}]}
- Máximo 12. Solo datos que estén PÚBLICOS en la fuente que cites (directorios de empresas, páginas oficiales, notas de prensa, redes corporativas).
- No inventes teléfonos ni correos: si no aparece en la fuente, deja el campo vacío.
- Prioriza empresas y personas con actividad verificable en el último año.`,
      { modulo: 'prospeccion', agentId: auth.agent.id, contexto: 'Eres el prospector de ' + EMPRESA.nombre + '.' },
    )
    let encontrados: any[] = []
    try { encontrados = JSON.parse((texto.match(/\{[\s\S]*\}/) || ['{}'])[0]).prospectos || [] } catch { encontrados = [] }

    // Deduplicación contra leads y prospectos ya guardados.
    for (const p of encontrados) p.telefono = telefonoEC(p.telefono)
    const [{ data: leads }, { data: previos }] = await Promise.all([
      s.from('leads').select('telefono').limit(1000),
      s.from('prospectos').select('telefono,nombre').limit(1000),
    ])
    const yaExiste = new Set([...(leads || []), ...(previos || [])].map((x: any) => digitos(x.telefono).slice(-9)).filter(Boolean))
    const nombresPrevios = new Set((previos || []).map((p: any) => String(p.nombre || '').toLowerCase()))

    const nuevos = encontrados.filter((p) => {
      const tel = digitos(p.telefono).slice(-9)
      if (tel && yaExiste.has(tel)) return false
      if (!tel && nombresPrevios.has(String(p.nombre || '').toLowerCase())) return false
      return !!(p.nombre || p.empresa)
    })

    const filas = nuevos.map((p) => ({
      nombre: p.nombre || p.empresa, empresa: p.empresa || null,
      telefono: p.telefono || null,
      email: p.email || null, tipo, origen: 'web', origen_url: p.origen_url || null,
      base_legal: 'interes_legitimo',
      datos: { por_que: p.por_que, ciudad: p.ciudad, pedido, confianza: p.confianza },
      puntaje: Math.max(0, Math.min(100, Number(p.confianza) || 50)),
      estado: 'nuevo',
    }))
    if (filas.length) {
      const { error } = await s.from('prospectos').insert(filas)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ encontrados: encontrados.length, guardados: filas.length, descartados_por_duplicado: encontrados.length - nuevos.length, prospectos: filas, fuentes })
  }

  // ── Motor de CATASTRO: dueños de lotes que encajan con un perfil de desarrollo.
  //
  // Es el motor más fuerte de los tres y el único que **no cuesta nada ni depende de una IA**: sale
  // del catastro del Municipio (1.014.714 predios, dato oficial y abierto) y se completa con el SRI
  // cuando el dueño es una compañía. Frente a la búsqueda web, aquí el dato es verificable uno por
  // uno: cada prospecto queda con su clave catastral y su enlace al IRM oficial.
  //
  // LOPDP: el catastro es una **base de acceso público** (Art. 7.7), que es la base legal con la que
  // se guarda cada prospecto. **La cédula de una persona natural no se guarda ni se muestra.**
  if (b.accion === 'catastro') {
    const f = b.filtros || {}
    const r = await buscarPredios({
      parroquia: f.parroquia || undefined,
      destino: f.destino || undefined,
      tipo_propietario: f.solo_empresas ? 'JUR' : undefined,
      terreno_min: Number(f.terreno_min) || undefined,
      terreno_max: Number(f.terreno_max) || undefined,
      solo_sin_construir: !!f.solo_sin_construir,
      avaluo_min: Number(f.avaluo_min) || undefined,
      // Los predios en derechos y acciones son copropiedades sin división material: negociar uno es
      // ponerse de acuerdo con varios dueños a la vez, y casi nunca vale la pena como prospecto.
      excluir_derechos_acciones: true,
      limite: Math.min(60, Number(f.limite) || 30),
    }).catch((e) => { throw new Error(`El servicio del Municipio no respondió: ${e.message}`) })

    const previos = await Promise.all([
      s.from('prospectos').select('nombre,origen_url').limit(2000),
      s.from('leads').select('nombre').limit(2000),
    ])
    const claves = new Set((previos[0].data || []).map((x: any) => String(x.origen_url || '')).filter(Boolean))
    const nombres = new Set([...(previos[0].data || []), ...(previos[1].data || [])].map((x: any) => String(x.nombre || '').toLowerCase().trim()).filter(Boolean))

    const filas: any[] = []
    const enriquecidos: any[] = []
    for (const pr of r.predios) {
      if (!pr.propietario) continue
      const irm = `https://pam.quito.gob.ec/mdmq_web_irm/irm/buscarPredio.jsf?clave=${pr.clave_catastral}`
      if (claves.has(irm) || nombres.has(pr.propietario.toLowerCase().trim())) continue
      // Solo a las compañías se les puede completar el contacto: el SRI publica su representante
      // legal y las direcciones de sus establecimientos. De una persona natural no hay nada público.
      let sri: any = null
      if (pr.ruc && enriquecidos.length < 12) {
        sri = await consultarSRI(pr.ruc).catch(() => null)
        if (sri) enriquecidos.push(sri.ruc)
      }
      const porQue = [
        pr.area_terreno_m2 ? `${Math.round(pr.area_terreno_m2).toLocaleString('es-EC')} m² de terreno` : null,
        pr.area_construccion_m2 === 0 ? 'sin construir' : null,
        pr.destino ? `destino ${String(pr.destino).toLowerCase()}` : null,
        pr.parroquia,
      ].filter(Boolean).join(' · ')
      filas.push({
        nombre: pr.propietario,
        empresa: pr.tipo_propietario === 'JURIDICA' || pr.ruc ? pr.propietario : null,
        telefono: null, email: null,
        tipo: 'propietario_suelo',
        origen: 'catastro_municipio',
        origen_url: irm,
        base_legal: 'fuente_publica',
        datos: {
          por_que: porQue,
          clave_catastral: pr.clave_catastral,
          direccion: pr.direccion, parroquia: pr.parroquia,
          area_terreno_m2: pr.area_terreno_m2, area_construccion_m2: pr.area_construccion_m2,
          avaluo_total: pr.avaluo_total, valor_m2_terreno_municipal: pr.valor_m2_terreno_municipal,
          ruc: pr.ruc || null,
          sri: sri ? { razon_social: sri.razon_social, estado: sri.estado, actividad: sri.actividad, fantasma: sri.fantasma,
            representantes: sri.representantes, direccion: sri.establecimientos?.[0]?.direccion || null } : null,
          fuente: 'Municipio de Quito · catastro (ArcGIS REST público)' + (sri ? ' + SRI · consulta pública' : ''),
        },
        // El puntaje es una cuenta, no una opinión: terreno grande, sin construir y con dueño
        // empresa es el perfil que más veces termina en una conversación de desarrollo.
        puntaje: Math.min(100, 40
          + (pr.area_terreno_m2 > 1000 ? 20 : pr.area_terreno_m2 > 500 ? 10 : 0)
          + (pr.area_construccion_m2 === 0 ? 20 : 0)
          + (pr.ruc ? 10 : 0)
          + (sri?.representantes?.length ? 10 : 0)),
        estado: 'nuevo',
      })
    }
    if (filas.length) {
      const { error } = await s.from('prospectos').insert(filas)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({
      encontrados: r.predios.length, total_en_catastro: r.total, guardados: filas.length,
      descartados_por_duplicado: r.predios.length - filas.length,
      enriquecidos_con_sri: enriquecidos.length,
      costo_usd: 0,
    })
  }

  // ── Perfil de comprador a partir de una propiedad captada: a quién le sirve este inmueble.
  if (b.accion === 'perfil') {
    const { data: prop } = b.property_id
      ? await s.from('properties').select('*').eq('id', b.property_id).single()
      : { data: null }
    const descripcion = b.descripcion || (prop ? `${prop.tipo} en ${prop.ubicacion}, ${prop.metros_construidos} m², $${prop.precio_venta}` : '')
    if (!descripcion) return NextResponse.json({ error: 'Elige una propiedad o descríbela' }, { status: 400 })

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4.1', temperature: 0.4, response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `Eres el estratega comercial de ${EMPRESA.nombre} (Quito). Dado un inmueble, defines a QUIÉN venderlo.
Devuelve JSON {"perfiles":[{"perfil":"","por_que":"","donde_encontrarlos":"","busqueda_sugerida":"orden lista para pegar en el buscador de prospectos","mensaje_gancho":"1 frase para el primer contacto"}],"precio_comentario":""}
Máximo 4 perfiles, concretos y accionables para Ecuador. Nada genérico.` },
          { role: 'user', content: `INMUEBLE: ${descripcion}\n${prop ? `FICHA: ${JSON.stringify({ tipo: prop.tipo, ubicacion: prop.ubicacion, metros: prop.metros_construidos, dormitorios: prop.dormitorios, precio: prop.precio_venta, estado: prop.estado })}` : ''}` },
        ],
      }),
    })
    const d = await res.json()
    if (!res.ok) return NextResponse.json({ error: d.error?.message || 'OpenAI' }, { status: 500 })
    await s.from('ia_uso').insert({ modulo: 'prospeccion_perfil', modelo: 'gpt-4.1', tokens_entrada: d.usage?.prompt_tokens || 0, tokens_salida: d.usage?.completion_tokens || 0,
      costo_usd: ((d.usage?.prompt_tokens || 0) * 2 + (d.usage?.completion_tokens || 0) * 8) / 1e6, agent_id: auth.agent.id })
    return NextResponse.json(JSON.parse(d.choices[0].message.content))
  }

  // ── Pasar un prospecto a lead del CRM (queda trazado el origen para la LOPDP).
  if (b.accion === 'convertir') {
    const { data: p } = await s.from('prospectos').select('*').eq('id', b.id).single()
    if (!p) return NextResponse.json({ error: 'Prospecto no encontrado' }, { status: 404 })
    const lead = await createLead({
      nombre: p.nombre, telefono: p.telefono ? p.telefono.replace('+', '') : null, email: p.email,
      source: 'referido', service_type: p.tipo === 'empresa_cargotectura' ? 'cargotectura' : 'corretaje_venta',
      servicio_detalle: `Prospección: ${p.datos?.por_que || p.tipo}`,
      notas: `Prospecto captado por el sistema. Origen: ${p.origen}${p.origen_url ? ` (${p.origen_url})` : ''}. Base legal: ${p.base_legal}.`,
      stage: 'nuevo', temperature: p.puntaje >= 70 ? 'tibio' : 'frio',
    } as any)
    await s.from('prospectos').update({ estado: 'convertido', lead_id: lead.id, updated_at: new Date().toISOString() }).eq('id', p.id)
    return NextResponse.json({ lead_id: lead.id })
  }

  // ── Descartar o marcar baja (derecho de oposición de la LOPDP).
  if (b.accion === 'descartar') {
    await s.from('prospectos').update({ estado: 'descartado', motivo_descarte: String(b.motivo || 'No encaja').slice(0, 200), baja_solicitada: !!b.baja, updated_at: new Date().toISOString() }).eq('id', b.id)
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 })
}
