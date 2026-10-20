// Qué poner como recurso en cada botón de una plantilla. Son sugerencias de contenido (el sistema no escribe nada por ti): por tipo de botón,
// qué grabar o subir y cómo cerrarlo para que el agente continúe. «auto» dice qué hace el sistema solo con ese botón.
export interface SugerenciaBoton { tipo: 'audio' | 'texto' | 'imagen' | 'documento' | 'mixto' | 'ninguno'; que: string; auto?: string }

const RE = {
  baja: /ya no me interesa|no m[aá]s mensajes/i,
  larga: /ya no lo har[eé]/i,
  pausa: /^(ahora no|m[aá]s adelante|m[aá]s tarde|a[uú]n no|ya no por ahora|necesito m[aá]s tiempo|lo paus[eé])$/i,
  audio: /escuchar audio|m[aá]ndalo|env[ií]alo|cu[eé]ntame|cu[eé]ntamelo|mejor un audio|ll[aá]mame/i,
  archivo: /env[ií]amela|te la env[ií]o|s[ií], env[ií]al[ao]s?|env[ií]alas/i,
  ver: /ver(lo|las)|mu[eé]strame|mu[eé]stramelo|quiero verl[ao]s?|s[ií], quiero verlo/i,
  avanzar: /la quiero|s[ií], veamos|reactivemos|retomemos|sigue en pie|sigo con ustedes|listo para avanzar|s[ií], avancemos|todo bien|lo revisamos hoy|ya la revis[eé]/i,
  agenda: /reservar videollamada|hoy o ma[nñ]ana|esta semana|la pr[oó]xima semana|prefiero una llamada/i,
  agente: /prefiero (chat|texto|escribir)|por chat|otra cosa|tengo (otra )?dudas?|quiero ajustar|cambi[oó] algo|tiempos o dise[nñ]o|el dise[nñ]o o alcance/i,
  objecion: /^(el precio|los tiempos|la confianza|el presupuesto|el terreno|los tr[aá]mites|el plazo|presupuesto|terreno o permisos|ya tengo terreno|busco terreno|solo estoy cotizando)$/i,
}

export function sugerenciaBoton(boton: string, objetivo?: string): SugerenciaBoton {
  const b = boton.trim()
  if (RE.baja.test(b)) return { tipo: 'texto', que: 'Solo un texto breve y cálido: «Entendido, no te escribiré más. Gracias por tu tiempo; si algún día lo retomas, aquí estoy.» Sin audio ni oferta.', auto: 'El sistema lo da de baja solo: no vuelve a recibir seguimientos.' }
  if (RE.larga.test(b)) return { tipo: 'texto', que: 'Un texto empático, sin insistir: «Gracias por contármelo, a veces los planes cambian. Si algún día lo retomas, aquí estoy.»', auto: 'El sistema lo deja descansar 90 días y luego sigue la nutrición (no se le suelta).' }
  if (RE.pausa.test(b)) return { tipo: 'texto', que: 'Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.»', auto: 'El sistema pausa los seguimientos 45 días.' }
  if (RE.agente.test(b)) return { tipo: 'ninguno', que: 'No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)' }
  if (RE.agenda.test(b)) return { tipo: 'texto', que: 'Un texto con tu disponibilidad real y cómo reservar (enlace de agenda o dos horarios concretos). Opcional: un audio de 15 s confirmando que tú mismo la tendrás.' }
  if (RE.audio.test(b)) return { tipo: 'audio', que: `Un audio tuyo de 30 a 60 s, natural y sin guion leído. ${objetivo ? `Objetivo de esta plantilla: ${objetivo} ` : ''}Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.` }
  if (RE.archivo.test(b)) return { tipo: 'documento', que: 'El documento que prometió la plantilla (PDF de una o dos páginas) y un texto de una línea: «Aquí lo tienes. Cuando lo leas, ¿qué fue lo que más te llamó la atención?».' }
  if (RE.ver.test(b)) return { tipo: 'mixto', que: 'Dos o tres fotos reales del caso o proyecto (las mejores primero) y, si tienes, un video de 15 a 30 s del recorrido. Cierra con un texto: «Este es el más parecido a lo tuyo. ¿Qué te gustaría que se parezca?».' }
  if (RE.objecion.test(b)) return { tipo: 'audio', que: `Un audio de 20 a 40 s que responda justo esa duda («${b}») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.` }
  if (RE.avanzar.test(b)) return { tipo: 'audio', que: 'Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.' }
  return { tipo: 'audio', que: 'Un audio corto (20 a 40 s) que responda a lo que este botón promete y cierre con una pregunta fácil.' }
}
