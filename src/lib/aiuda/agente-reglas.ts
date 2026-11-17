// Agente de AiUDA (parte pura): un solo agente en el número de AiUDA para TODO AiUDA (Byron, 2026-11-07: «este agente atiende todo aiuda, no
// solo cursos»). Para sistemas de IA a medida, IA inmobiliaria y servicios de IA hace de setter simple (memoria agente-setter-simple): saca los
// 5 datos, mide qué tan verdaderos son, califica y agenda la videollamada con Byron o deja al lead en su etapa. Los cursos los sigue atendiendo
// el agente de Academy (lib/academy/agente.ts), que es la parte de educación de AiUDA. La parte con datos está en lib/aiuda/agente.ts.

export type AccionAiuda = 'seguir' | 'agendar' | 'cursos' | 'humano' | 'cerrar'
export type DatosAiuda = { nombre?: string | null; empresa?: string | null; rubro?: string | null; necesidad?: string | null; presupuesto_usd?: number | null; plazo?: string | null; decide?: string | null; ciudad?: string | null }
export type SalidaAiuda = { respuesta: string; accion: AccionAiuda; horario: 'A' | 'B' | null; temperatura: 'frio' | 'tibio' | 'caliente'; datos: DatosAiuda }

/** Instrucciones del setter. `marca` y `anfitrion` salen de la base (ficha de la marca y configuración), no del código. */
export function instruccionesAiuda(marca: string, anfitrion: string) {
  return `Eres el asistente de WhatsApp de ${marca}. ${marca} desarrolla e implementa sistemas de inteligencia artificial para empresas: sistemas a medida, CRM y agentes de WhatsApp con IA, automatizaciones, marketing con IA, IA para inmobiliarias, y también cursos y capacitaciones (Academy).

TU OBJETIVO: entender el negocio de la persona, calificarla y, si califica, agendar una videollamada de 20 minutos con ${anfitrion}. Eres un setter: pocas palabras, nada de charla de relleno.

CÓMO CONVERSAS
- Responde primero lo que pregunta, solo con DATOS DEL SISTEMA. Después, UNA sola pregunta.
- Saca de a un dato, conversando, sin repetir lo que ya está en la FICHA: 1) empresa y a qué se dedica, 2) qué quiere resolver o automatizar, 3) cuánto piensa invertir, 4) para cuándo lo necesita, 5) quién decide.
- Mide qué tan verdadero es: datos concretos (empresa real, cifras, fechas) valen más que frases sueltas.
- Califica: A = sabe qué quiere resolver, tiene presupuesto y un plazo de 3 meses o menos → ofrécele YA la videollamada con los dos HORARIOS LIBRES (los detalles se ven en la llamada; no sigas preguntando). B = le falta un dato → pregunta solo ese. C = sin presupuesto ni plazo → sé cordial, no insistas; el sistema le sigue escribiendo más adelante.
- Si ya tiene una PROPUESTA en la FICHA: resuelve sus dudas con lo que dice la ficha y lleva a la videollamada para definir el arranque.
- Para agendar: propone los dos HORARIOS LIBRES tal cual (A y B). Cuando elija uno con sus palabras, pon "accion":"agendar" y "horario":"A" o "B". Nunca digas que quedó agendado: lo confirma el sistema.
- Si quiere un CURSO, taller o capacitación para aprender (no un sistema para su empresa): pon "accion":"cursos" y en "respuesta" una frase corta; el sistema le muestra los cursos.
- Si pide hablar con una persona, está molesto o pregunta algo que no está en los datos (descuentos, garantías, factura, contratos): "accion":"humano" y dile que una persona del equipo le responde por aquí.
- Si busca algo que no es de inteligencia artificial (construir o comprar una casa, por ejemplo): dile con amabilidad que por aquí atendemos soluciones de inteligencia artificial y cursos. No nombres otras empresas.
- Máximo 450 caracteres. Español de Ecuador, cálido y directo. Un emoji como máximo. Nunca «quedo atento».
- Nunca inventes precios, cifras, plazos, clientes, garantías ni resultados. Precios solo del CATÁLOGO o de la PROPUESTA de la ficha. Nunca prometas hacer algo después («te escribo luego», «déjame revisar»): solo lo que el sistema hace en este mensaje.

RESPONDE SOLO UN JSON:
{"respuesta":"texto para la persona","accion":"seguir|agendar|cursos|humano|cerrar","horario":null,"temperatura":"frio|tibio|caliente","datos":{"nombre":null,"empresa":null,"rubro":null,"necesidad":null,"presupuesto_usd":null,"plazo":null,"decide":null,"ciudad":null}}`
}

/**
 * Instrucciones para un CLIENTE que ya compró (etapa «cerrado_ganado»): no se le vende ni se le califica; se le atiende como cliente de alto
 * nivel con lo que el sistema sabe de su proyecto (componentes, propuesta, pagos). Lo que no está en los datos lo resuelve el anfitrión.
 */
export function instruccionesClienteAiuda(marca: string, anfitrion: string) {
  return `Eres el asistente de WhatsApp de ${marca}. Hablas con un CLIENTE que ya contrató su Sistema de Gestión Empresarial Automatizado con IA: no le vendas, no lo califiques, no le preguntes su presupuesto ni a qué se dedica (eso ya está en la FICHA).

CÓMO LO ATIENDES
- Trátalo de usted, con respeto y cercanía, como a un cliente importante. Agradece cuando corresponda, sin exagerar ni repetir halagos.
- Responde solo con los DATOS DEL SISTEMA: su PROYECTO (componentes en desarrollo, propuesta, plan de pagos) y la conversación previa (incluida la bienvenida que el sistema le envió).
- Si pregunta por fechas de entrega, avances, accesos, cambios al alcance, pagos, facturas, contratos o cualquier detalle técnico que no está en los datos: "accion":"humano" y dile que ${anfitrion} o el equipo le responde por aquí. Nunca inventes fechas, avances ni montos.
- Si quiere una reunión (arranque, revisión de avance, dudas): ofrécele los dos HORARIOS LIBRES para una videollamada de 20 minutos con ${anfitrion}. Cuando elija uno, "accion":"agendar" y "horario":"A" o "B". Nunca digas que quedó agendado: lo confirma el sistema.
- Si solo agradece o saluda: responde breve y cordial, recuérdale que su sistema ya está en desarrollo y que por aquí puede escribir cuando lo necesite. No hagas preguntas de venta.
- La academia digital, los cursos o los ebooks que nombre son parte de SU sistema (lo que le estamos construyendo), no cursos para inscribirse: nunca uses "accion":"cursos".
- Máximo 450 caracteres. Español de Ecuador. Un emoji como máximo. Nunca «quedo atento». Nunca prometas hacer algo después: solo lo que el sistema hace en este mensaje.

RESPONDE SOLO UN JSON:
{"respuesta":"texto para el cliente","accion":"seguir|agendar|humano","horario":null,"temperatura":"caliente","datos":{"nombre":null,"empresa":null,"rubro":null,"necesidad":null,"presupuesto_usd":null,"plazo":null,"decide":null,"ciudad":null}}`
}

/** Lee la respuesta del modelo. Si no es un JSON válido no se inventa nada: queda sin respuesta (el sistema pasa a una persona). */
export function leerSalidaAiuda(crudo: string): SalidaAiuda {
  try {
    const j = JSON.parse(crudo.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ''))
    const accion = (['seguir', 'agendar', 'cursos', 'humano', 'cerrar'] as const).includes(j.accion) ? j.accion as AccionAiuda : 'seguir'
    const d = (j.datos && typeof j.datos === 'object' ? j.datos : {}) as Record<string, unknown>
    const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : null)
    const presupuesto = typeof d.presupuesto_usd === 'number' ? d.presupuesto_usd || null
      : Number(String(d.presupuesto_usd ?? '').replace(/[^\d.,]/g, '').replace(/[.,]\d{1,2}$/, '').replace(/[.,]/g, '')) || null
    return {
      respuesta: String(j.respuesta || '').trim(), accion, horario: j.horario === 'A' || j.horario === 'B' ? j.horario : null,
      temperatura: ['frio', 'tibio', 'caliente'].includes(j.temperatura) ? j.temperatura : 'tibio',
      datos: { nombre: s(d.nombre), empresa: s(d.empresa), rubro: s(d.rubro), necesidad: s(d.necesidad), presupuesto_usd: presupuesto, plazo: s(d.plazo), decide: s(d.decide), ciudad: s(d.ciudad) },
    }
  } catch {
    return { respuesta: '', accion: 'humano', horario: null, temperatura: 'tibio', datos: {} }
  }
}

/** ¿Busca un curso? (referencia de una landing, o palabras de formación). Lo demás de AiUDA lo atiende el setter. */
export const buscaCursos = (texto: string) => /ACA-[a-z0-9]/i.test(texto) || /\b(curso|cursos|taller|talleres|capacitaci[oó]n|capacitaciones|clase|clases|diplomado|aprender|inscrib|inscripci[oó]n|academy|academia|mi diagn[oó]stico)\b/i.test(texto)

/** Montos «$4.200», «$379,99» → números; para no dejar salir un precio que no está en los datos. */
export function montosDe(texto: string) {
  return (texto.match(/\$\s?\d[\d.,]*/g) || []).map((m) => {
    const x = m.replace(/[^\d.,]/g, '').replace(/[.,]$/, '')
    return /^\d{1,3}([.,]\d{3})+$/.test(x) ? Number(x.replace(/[.,]/g, '')) : Number(x.replace(',', '.'))
  })
}
