// Documentos: banco de plantillas del negocio + redacción con IA y descarga en .docx.
// Las plantillas viven en la tabla `documentos_plantillas` (SQL 038); si no existe todavía,
// se usan las plantillas base que vienen en el código para que la herramienta nunca quede vacía.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { EMPRESA } from '@/lib/empresa'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 120

/** Plantillas base del sector inmobiliario y de la operación de 321. */
export const PLANTILLAS_BASE = [
  { clave: 'promesa_compraventa', nombre: 'Promesa de compraventa', categoria: 'Corretaje', descripcion: 'Compromiso entre comprador y vendedor con precio, forma de pago, plazo y multa.', campos: ['vendedor', 'comprador', 'inmueble', 'precio', 'forma_pago', 'plazo', 'multa'] },
  { clave: 'contrato_corretaje', nombre: 'Contrato de corretaje (exclusividad)', categoria: 'Corretaje', descripcion: 'Encargo de venta con honorarios y plazo. Exigido por el Código de Comercio art. 504.', campos: ['propietario', 'inmueble', 'precio_venta', 'comision_pct', 'plazo_meses', 'exclusividad'] },
  { clave: 'contrato_arriendo', nombre: 'Contrato de arrendamiento', categoria: 'Administración', descripcion: 'Arriendo de vivienda o local con canon, garantía y plazo.', campos: ['arrendador', 'arrendatario', 'inmueble', 'canon', 'garantia', 'plazo_meses', 'inicio'] },
  { clave: 'contrato_construccion', nombre: 'Contrato de construcción', categoria: 'Construcción', descripcion: 'Obra a precio fijo o por administración, con cronograma de desembolsos.', campos: ['contratante', 'contratista', 'obra', 'alcance', 'presupuesto', 'plazo_dias', 'hitos_pago'] },
  { clave: 'acta_entrega', nombre: 'Acta de entrega-recepción', categoria: 'Construcción', descripcion: 'Entrega de obra o inmueble con observaciones y garantías.', campos: ['obra_o_inmueble', 'entrega', 'recibe', 'fecha', 'observaciones', 'garantia_meses'] },
  { clave: 'orden_compra', nombre: 'Orden de compra a proveedor', categoria: 'Construcción', descripcion: 'Pedido formal de materiales con precios, plazo y lugar de entrega.', campos: ['proveedor', 'obra', 'items', 'total', 'plazo_entrega', 'forma_pago'] },
  { clave: 'reserva_inmueble', nombre: 'Acuerdo de reserva', categoria: 'Corretaje', descripcion: 'Reserva con valor, plazo y condiciones de devolución.', campos: ['cliente', 'inmueble', 'valor_reserva', 'plazo_dias', 'condiciones'] },
  { clave: 'carta_oferta', nombre: 'Carta de oferta de compra', categoria: 'Corretaje', descripcion: 'Oferta formal del comprador con precio y condiciones.', campos: ['comprador', 'inmueble', 'precio_ofertado', 'forma_pago', 'vigencia_dias'] },
  { clave: 'autorizacion_datos', nombre: 'Autorización de tratamiento de datos (LOPDP)', categoria: 'Legal', descripcion: 'Consentimiento del titular para tratar sus datos, con finalidad y baja.', campos: ['titular', 'finalidades', 'canal_baja'] },
  { clave: 'contrato_airbnb', nombre: 'Contrato de administración de inmueble (Airbnb)', categoria: 'Administración', descripcion: 'Administración de alquiler corto: comisión, gastos y rendición de cuentas.', campos: ['propietario', 'inmueble', 'comision_pct', 'gastos', 'liquidacion'] },
  { clave: 'solicitud_credito', nombre: 'Solicitud de precalificación de crédito', categoria: 'Financiamiento', descripcion: 'Datos del cliente para banco o BIESS.', campos: ['cliente', 'ingresos', 'inmueble', 'monto_credito', 'plazo_anios'] },
  { clave: 'informe_avance', nombre: 'Informe de avance de obra al cliente', categoria: 'Construcción', descripcion: 'Avance, fotos, gastos y próximos pasos.', campos: ['obra', 'periodo', 'avance_pct', 'ejecutado', 'siguiente'] },
]

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const s = await clienteDe(auth)
  const [{ data: plantillas }, { data: generados }] = await Promise.all([
    s.from('documentos_plantillas').select('*').order('categoria'),
    s.from('documentos_generados').select('id,titulo,tipo,created_at,datos').order('created_at', { ascending: false }).limit(30),
  ])
  return NextResponse.json({
    plantillas: plantillas?.length ? plantillas : PLANTILLAS_BASE,
    base: !plantillas?.length,
    generados: generados || [],
  })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json()
  const s = await clienteDe(auth)

  const plantilla = PLANTILLAS_BASE.find((p) => p.clave === b.plantilla)
  const instrucciones = String(b.instrucciones || '').slice(0, 3000)
  if (!plantilla && !instrucciones) return NextResponse.json({ error: 'Elige una plantilla o describe el documento' }, { status: 400 })

  // Contexto real: la ficha del lead, la propiedad o la obra que se indique.
  const contexto: Record<string, unknown> = { empresa: `${EMPRESA.nombre} · ${EMPRESA.ciudad}`, fecha: new Date().toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'long', year: 'numeric' }) }
  if (b.lead_id) contexto.cliente = (await s.from('leads').select('nombre,telefono,email,cedula_ruc,servicio_detalle,presupuesto_estimado,ubicacion_proyecto').eq('id', b.lead_id).single()).data
  if (b.property_id) contexto.inmueble = (await s.from('properties').select('ref,tipo,ubicacion,direccion,metros_construidos,metros_terreno,dormitorios,banos,parqueaderos,precio_venta,precio_alquiler,propietario').eq('id', b.property_id).single()).data
  if (b.obra_id) contexto.obra = (await s.from('obras').select('nombre,ubicacion,metros_cuadrados,presupuesto_definitivo,presupuesto_preliminar,fecha_inicio,fecha_fin_estimada,descripcion').eq('id', b.obra_id).single()).data

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4.1', temperature: 0.2,
      messages: [
        { role: 'system', content: `Redactas documentos para ${EMPRESA.nombre} (Quito, Ecuador): corretaje, construcción, cargotectura y administración de inmuebles.
Solo documentos del sector inmobiliario y de la operación de la empresa. Si te piden algo fuera de eso, respóndelo en el título como "FUERA DE ALCANCE" y explica por qué.

REGLAS:
- Usa ÚNICAMENTE los datos que te paso. Lo que falte va entre corchetes, así: [PRECIO A CONFIRMAR]. Nunca inventes cifras, cédulas, direcciones ni fechas.
- Lenguaje jurídico ecuatoriano, claro y ejecutable. Cláusulas numeradas.
- Incluye, cuando corresponda: comparecientes con cédula o RUC, objeto, precio y forma de pago, plazos, obligaciones de cada parte, multa o cláusula penal, domicilio y jurisdicción, y firmas.
- No des asesoría legal definitiva: cierra con una línea recomendando revisión de un abogado antes de firmar.

Devuelve JSON: {"titulo":"…","secciones":[{"encabezado":"…","parrafos":["…"]}],"faltantes":["datos que el usuario debe completar"]}` },
        { role: 'user', content: `PLANTILLA: ${plantilla ? `${plantilla.nombre} — ${plantilla.descripcion} (campos: ${plantilla.campos.join(', ')})` : 'libre'}
PEDIDO DEL USUARIO: ${instrucciones || '(sin instrucciones extra)'}
DATOS DISPONIBLES: ${JSON.stringify(contexto).slice(0, 8000)}` },
      ],
      response_format: { type: 'json_object' },
    }),
  })
  const datos = await res.json()
  if (!res.ok) return NextResponse.json({ error: datos.error?.message || 'OpenAI' }, { status: 500 })
  const doc = JSON.parse(datos.choices[0].message.content)

  await s.from('ia_uso').insert({
    modulo: 'documentos', modelo: 'gpt-4.1', tokens_entrada: datos.usage?.prompt_tokens || 0, tokens_salida: datos.usage?.completion_tokens || 0,
    costo_usd: ((datos.usage?.prompt_tokens || 0) * 2 + (datos.usage?.completion_tokens || 0) * 8) / 1e6, agent_id: auth.agent.id,
  })
  const { data: guardado } = await s.from('documentos_generados').insert({
    titulo: doc.titulo, tipo: b.plantilla || 'libre', contenido: doc,
    datos: { lead_id: b.lead_id || null, property_id: b.property_id || null, obra_id: b.obra_id || null, instrucciones },
    creado_por: auth.agent.id,
  }).select().single()

  return NextResponse.json({ documento: doc, id: guardado?.id || null })
}
