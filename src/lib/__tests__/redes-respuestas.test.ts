import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cuentasPropias, destino, filtrar, marcaDeCuenta, marcasRedes, mensajesIA, noResponder, sinProhibidas, whatsappAjeno, type MarcaRedes } from '@/lib/redes-respuestas'

const marca = (nombre: string, pagina: string, ig: string, extra: Partial<MarcaRedes['redes']> = {}): MarcaRedes => ({
  id: nombre, nombre, empresa_id: 'e1',
  redes: { activo: true, pagina_id: pagina, ig_id: ig, ig_usuario: nombre.toLowerCase(), quien_habla: 'Eres X.', que_hace: 'Vende Y.', tono: 'Cálido.', cierre: 'WhatsApp wa.me/593111111111', enlaces: ['wa.me/593111111111'], prohibido: ['ven a visitarnos'], ...extra },
})
const choch = marca('Chocheria', 'P1', 'I1')
const aiuda = marca('Aiuda', 'P2', 'I2')

describe('marca de cada evento', () => {
  it('reconoce la marca por la página o por el Instagram', () => {
    expect(marcaDeCuenta([choch, aiuda], 'I2')?.nombre).toBe('Aiuda')
    expect(marcaDeCuenta([choch, aiuda], 'P1')?.nombre).toBe('Chocheria')
    expect(marcaDeCuenta([choch, aiuda], 'otra')).toBeNull()
  })
  it('las cuentas propias incluyen páginas, Instagram y usuarios', () => {
    expect(cuentasPropias([choch])).toEqual(['P1', 'I1', 'chocheria'])
  })
  it('el DM sale por la página de esa marca, no por la de 321', () => {
    expect(destino('IG_DM', aiuda, 'u9', 'hola').url).toContain('/P2/messages')
    expect(destino('IG_CMT', aiuda, 'c9', 'hola').url).toContain('/c9/replies')
  })
  it('el prompt lleva la voz de la marca y sus hermanas', () => {
    const { mensajes, max } = mensajesIA({ ...aiuda, redes: { ...aiuda.redes, derivar: 'Lo inmobiliario a Byron.' } }, { canal: 'FB_CMT', texto: '¿precio?' }, [choch])
    expect(max).toBe(280)
    expect(mensajes[0].content).toContain('Vende Y.')
    expect(mensajes[0].content).toContain('Chocheria')
  })
})

describe('control fijo antes de enviar', () => {
  it('quita la autocorrección narrada de la IA al abrir (Byron Cujano, IG DM 2026-12-19)', () => {
    const r = filtrar('Hola no, perdón, arranco distinto: qué tal! Me interesa saber cuál de esas 6 estrategias te hace más falta ahorita.', choch, '', 500, 'de las 6 estrategias cual sentís que necesitas más?')
    expect(r.texto).toBe('Me interesa saber cuál de esas 6 estrategias te hace más falta ahorita.')
    expect(r.texto).not.toMatch(/arranco/i)
  })
  it('IGNORAR no se envía', () => {
    expect(filtrar('IGNORAR', choch, '', 280).texto).toBe('')
  })
  it('quita el saludo de apertura y las frases prohibidas', () => {
    const r = filtrar('¡Hola! El seco de chivo sale hoy. Ven a visitarnos cuando quieras.', choch, '', 280)
    expect(r.texto).toBe('El seco de chivo sale hoy.')
    expect(r.quitado.length).toBe(2)
  })
  it('borra el precio que no está en la publicación y deja el que sí', () => {
    expect(filtrar('El almuerzo cuesta $4,50. Pídelo por aquí.', choch, '', 280).texto).toBe('Pídelo por aquí.')
    expect(filtrar('El almuerzo cuesta $4,50. Pídelo por aquí.', choch, 'Almuerzo completo a $4,50', 280).texto).toBe('El almuerzo cuesta $4,50. Pídelo por aquí.')
  })
  it('solo deja los enlaces y números de la ficha', () => {
    expect(filtrar('Escríbenos a wa.me/593111111111 y listo.', choch, '', 280).texto).toBe('Escríbenos a wa.me/593111111111 y listo.')
    expect(filtrar('Mira www.otra.com. Escríbenos.', choch, '', 280).texto).toBe('Escríbenos.')
    expect(filtrar('Llama al 0999 123 456. Te esperamos.', choch, '', 280).texto).toBe('Te esperamos.')
  })
  it('el spam de promoción no se responde aunque la IA conteste', () => {
    expect(filtrar('¡Gracias por escribir!', choch, '', 280, 'WOW🔥Dm your pic @royal.fitness.point').texto).toBe('')
  })
  it('la promoción de servicios propios de otra cuenta (escríbeme TERAPIA) no se responde', () => {
    // Caso real 2026-12-09, Byron Cujano IG DM: psicoterapeuta invitando a escribirle TERAPIA; el agente le contestó con cortesía
    const promo = 'Por cierto 🤩\nSoy Montse, psicoterapeuta Gestalt y doy sesiones de psicoterapia online.\n\nSi te da curiosidad, escríbeme TERAPIA y te cuento cómo trabajo y cómo agendar.'
    expect(filtrar('Qué gusto leerte por aquí.', choch, '', 500, promo).texto).toBe('')
    // Una persona que pide una palabra normal sí se responde
    expect(filtrar('Claro, te cuento.', choch, '', 500, 'Hola, ¿me escribes por favor? quiero información').texto).toBe('Claro, te cuento.')
  })
  it('el mensaje frío de otro negocio que ofrece su guía no se responde', () => {
    expect(filtrar('Hola, me interesa la guía.', choch, '', 280, 'Buenas! por aquí Jose. Pulsa el botón y te envio la guía que he creado para vender tu SaaS').texto).toBe('')
    expect(filtrar('Hola', choch, '', 280, 'Hola, te envío la guía gratis para tu negocio').texto).toBe('')
  })
  it('el bot automático de otra cuenta (la guía pedida en su video) no se responde', () => {
    // Caso real 2026-11-03, Byron Cujano IG DM: el flujo automático de otra cuenta mandó la guía de su video y el agente le contestó 4 veces
    for (const bot of [
      'Hola vi que comentaste en el video de claude-ads que te pase la guia?\n\nSi no ves la opcion escribe: Si por favor',
      'Por favor, toca una de las siguientes opciones 👇',
      'Muchas gracias por todo el apoyo aquí te paso la guia: \n\nhttp://www.tododeia.com/community/claude-ads',
      'Cualquier duda que tengas aqui estoy para ayudarte.',
    ]) expect(filtrar('Claro, ya tienes la guía.', choch, '', 500, bot).texto).toBe('')
    // Una persona que pide la guía sí se responde
    expect(filtrar('Te la paso por aquí.', choch, '', 500, '¿Me pasas la guía por favor?').texto).toBe('Te la paso por aquí.')
  })
  it('los bots de otras cuentas que responden a un comentario nuestro tampoco se responden', () => {
    // Casos reales 2026-11-03: 321 IG DM (dos setters automáticos) y Byron Cujano IG DM (invitación a comentar una palabra)
    for (const bot of [
      'como vas? ahi vi tu comentario\n\ncontame asi te guio mejor\n\nque estas vendiendo con ig?',
      'Como estas? Este es rama bot escribiéndote porque comentaste alguno de mis reels.\n\nDecime que recurso buscás, y aparece Rama (la versión real, no la automatización) y te lo manda!',
      '¡Hola! Byron Comenta: “SISTEMA” y aprende esta nueva estrategia',
    ]) expect(filtrar('Claro, cuéntame más.', choch, '', 500, bot).texto).toBe('')
    // Caso real 2026-11-03, Byron Cujano IG DM: el setter de otra cuenta pregunta por el nicho de la marca para venderle
    for (const setter of [
      'Contame un poco más sobre tu nicho y qué tipo de contenido estás creando?',
      '¿Cuál es tu nicho?',
      '¿Qué estás vendiendo con IG?',
    ]) expect(filtrar('Claro, cuéntame en qué área te enfocas.', choch, '', 500, setter).texto).toBe('')
    // Quien pregunta por su propio nicho o por el contenido de la marca sí se responde
    expect(filtrar('Sí, sirve para tu caso.', choch, '', 500, '¿Esto me sirve para mi nicho de odontología?').texto).toBe('Sí, sirve para tu caso.')
    // Quien cuenta lo que comentó sí se responde
    expect(filtrar('Te cuento por aquí.', choch, '', 500, 'Comenté SUITE en tu reel, ¿cuánto cuesta?').texto).toBe('Te cuento por aquí.')
  })
  it('una respuesta que la IA dejó cortada a la mitad pierde la frase incompleta', () => {
    // Caso real 2026-11-03, Byron Cujano IG DM: «…escríbeme por WhatsApp wa.me/593985663057 y vemos cómo ay»
    const r = filtrar('Con esta estrategia conecto a inversionistas con oportunidades reales. Si quieres un diagnóstico escríbeme por WhatsApp wa.me/593111111111 y vemos cómo ay', choch, '', 500, '¿Cómo funciona?')
    expect(r.texto).toBe('Con esta estrategia conecto a inversionistas con oportunidades reales.')
    expect(r.quitado).toContain('frase cortada a la mitad')
    // Terminar en un enlace o un emoji no es estar cortada
    expect(filtrar('Claro. Escríbenos a wa.me/593111111111', choch, '', 500, '¿Info?').texto).toBe('Claro. Escríbenos a wa.me/593111111111')
    expect(filtrar('Gracias. Te esperamos 😊', choch, '', 500, '¿Info?').texto).toBe('Gracias. Te esperamos 😊')
  })
  it('a un emoji o una felicitación no se le vende', () => {
    const r = filtrar('¡Gracias por el cariño! Escríbenos a wa.me/593111111111 para tu pedido.', choch, '', 280, '❤️❤️❤️')
    expect(r.texto).toBe('¡Gracias por el cariño!')
    expect(filtrar('Qué rico ver tanto cariño 😋 Si quieres pedir, escríbenos por mensaje directo.', choch, '', 280, '😋😋❤️').texto).toBe('Qué rico ver tanto cariño 😋')
    expect(filtrar('Claro. Escríbenos a wa.me/593111111111.', choch, '', 280, 'Info por favor').texto).toContain('wa.me')
  })
  it('si pidió que lo contacten, avisa y deja solo el «te escribo»', () => {
    const r = filtrar('[AVISAR] Te escribo por mensaje directo. Mientras tanto mira wa.me/593111111111.', choch, '', 280, 'Escríbeme es importante')
    expect(r.avisar).toBe(true)
    expect(r.texto).toBe('Te escribo por mensaje directo.')
  })
  it('[AVISAR] en un DM: si la primera frase no dice quién responde, sale que responde una persona (caso Stelar Suites, 2026-11-04)', () => {
    const r = filtrar('[AVISAR] Gracias por escribirnos. Revisaremos de inmediato la publicación. En breve te respondo por este medio.', choch, '', 500,
      'Buen dia soy el dueño de Stelar Suites, por favor quitar nuestro nombre de la publicación que acaban de subir, nosotros no hicimos la casa con ustedes. Gracias')
    expect(r.avisar).toBe(true)
    expect(r.texto).toBe('Gracias por avisarnos. En un momento te responde una persona del equipo.')
  })
  it('pedir que se retire una publicación o fotos es un reclamo: no se promete nada y responde una persona', () => {
    const r = filtrar('Entendido, procedemos a retirar las imágenes de su casa inmediatamente. Lamentamos cualquier inconveniente.', choch, '', 500,
      'Adicional las imágenes de nuestra casa por favor las retira.')
    expect(r.avisar).toBe(true)
    expect(r.texto).toBe('Gracias por avisarnos. En un momento te responde una persona del equipo.')
    expect(filtrar('Claro, te paso las fotos.', choch, '', 280, '¿Tienen más fotos de la casa?').avisar).toBe(false)
    expect(filtrar('Te lo paso por el cierre.', choch, '', 280, '¿Baja el precio de la casa?').avisar).toBe(false)
  })
  it('decir que no autorizó que usen su casa es un reclamo (caso Stelar Suites, 2026-11-05)', () => {
    const r = filtrar('Lamentamos mucho la situación. Vamos a revisar internamente para evitar que esto vuelva a suceder.', choch, '', 500,
      'De nuevo por favor no usen nuestra casa para promocionar nosotros no los hemos autorizado:')
    expect(r.avisar).toBe(true)
    expect(r.texto).toBe('Gracias por avisarnos. En un momento te responde una persona del equipo.')
    expect(filtrar('Ok.', choch, '', 500, 'No usen nuestra foto sin avisar').avisar).toBe(true)
    expect(filtrar('Claro.', choch, '', 280, '¿Usan materiales buenos en la casa?').avisar).toBe(false)
    expect(filtrar('Claro.', choch, '', 280, 'No sé si me autorizan el crédito').avisar).toBe(false)
  })
  // Caso real 2026-11-07 (321, comentario y DM de Hawkay Ecostays): «la eliminen» (pronombre), «fotografía» y «ni autorizamos su uso»
  // no entraban en RECLAMO; salieron «Revisaremos el caso… para tomar acciones» y «Revisaremos de inmediato… tomaremos las acciones».
  it('«no autorizamos su uso, exigimos que la eliminen» es un reclamo (caso Hawkay Ecostays, 2026-11-07)', () => {
    const t = 'La fotografía que están usando es de las habitaciones ecológicas de Hawkay Ecostays. No tenemos ninguna relación con ustedes ni autorizamos su uso. Exigimos que la eliminen de inmediato.'
    const c = filtrar('Entendemos su preocupación. Revisaremos el caso con nuestro equipo para tomar acciones.', choch, '', 280, t)
    expect(c.avisar).toBe(true)
    expect(c.texto).toBe('Gracias por avisarnos, te escribo por mensaje directo.')
    expect(filtrar('Ok.', choch, '', 500, t.replace('La fotografía', 'Las fotografías')).avisar).toBe(true)
    expect(filtrar('Ok.', choch, '', 500, 'Esa foto es nuestra, no autorizamos su uso').avisar).toBe(true)
    expect(filtrar('Ok.', choch, '', 500, 'Por favor las retiren hoy mismo').avisar).toBe(true)
    // Mismo día, comentario de otra persona en la publicación (llegó a n8n): «Publicidad falsa! Fotos robadas de @hawkay_yambo»
    expect(filtrar('Ok.', choch, '', 280, 'Publicidad falsa! Fotos robadas de @hawkay_yambo').avisar).toBe(true)
    expect(filtrar('Ok.', choch, '', 280, 'Estas imágenes son plagiadas').avisar).toBe(true)
    expect(filtrar('Claro.', choch, '', 280, 'Me robaron el corazón esas fotos 😍').avisar).toBe(false)
    expect(filtrar('Claro.', choch, '', 280, '¿Me pasan la fotografía del plano?').avisar).toBe(false)
    expect(filtrar('Claro.', choch, '', 280, '¿La cocina la eliminan en la remodelación?').avisar).toBe(false)
  })
  // Casos reales 2026-11-07 tarde (321, misma publicación): «No pueden utilizar las fotos de Hawkay sin autorización.» salió con
  // «trabajamos con contenido propio o autorizado» (afirmación que el agente no puede sostener) y sin aviso; «Esas fotos son de
  // @hawkay_yambo» no llegó al CRM (caída de Vercel) pero es el mismo reclamo
  it('«no pueden utilizar las fotos sin autorización» y «esas fotos son de @cuenta» son reclamos (Hawkay, 2026-11-07)', () => {
    const c = filtrar('Entendemos tu preocupación sobre el uso de imágenes. En 321 Soluciones Inmobiliarias trabajamos con contenido propio o autorizado.', choch, '', 280,
      'No pueden utilizar las fotos de Hawkay sin autorización.')
    expect(c.avisar).toBe(true)
    expect(c.texto).toBe('Gracias por avisarnos, te escribo por mensaje directo.')
    expect(filtrar('Ok.', choch, '', 280, 'Esas fotos son de @hawkay_yambo').avisar).toBe(true)
    expect(filtrar('Ok.', choch, '', 280, 'Están usando imágenes de otro proyecto sin permiso').avisar).toBe(true)
    expect(filtrar('Ok.', choch, '', 500, 'No deben publicar nuestro logo').avisar).toBe(true)
    expect(filtrar('Claro.', choch, '', 280, '¿Se puede construir sin autorización municipal?').avisar).toBe(false)
    expect(filtrar('Claro.', choch, '', 280, '¿Puedo usar las fotos para mi proyecto?').avisar).toBe(false)
    expect(filtrar('Claro.', choch, '', 280, 'Esas fotos son de la casa de Cumbayá?').avisar).toBe(false)
  })
  // Caso real 2026-11-05 (321, IG DM «Hola en la playa»): un saludo con tema en un privado es alguien que busca algo; la cortesía lo
  // dejó en «Bienvenido a 321 Soluciones Inmobiliarias.» sin preguntarle nada
  it('en un DM, un saludo que trae un tema no es solo cortesía', () => {
    const ia = 'Bienvenido. ¿Buscas propiedad cerca de la playa? Cuéntame qué tipo te interesa.'
    expect(filtrar(ia, choch, '', 500, 'Hola en la playa').texto).toBe(ia)
    expect(filtrar('Gracias a ti. Si quieres, escríbeme.', choch, '', 500, 'Hola, muchas gracias 🙌').texto).toBe('Gracias a ti.')
    expect(filtrar('Gracias. Si quieres, escríbeme.', choch, '', 280, 'Hermosa casa 😍').texto).toBe('Gracias.')
    // Caso real 2026-11-05 (321, DM): «Algo asi» tras «Hola en la playa» tampoco es cortesía
    expect(filtrar(ia, choch, '', 500, 'Algo asi').texto).toBe(ia)
  })
  // Caso real 2026-11-15 (Byron Cujano, IG DM «Jaja»): una risa es cortesía, no un tema; salió «Me alegra… aplicamos inteligencia
  // artificial… escribirme al WhatsApp… ¡Seguimos en contacto!» (4 frases de venta a una risa)
  it('en un DM, una risa es cortesía: una frase y sin venta', () => {
    const ia = '😄 Me alegra que te haya gustado el mensaje. Si tienes alguna consulta, aquí estoy para ayudarte. Recuerda que puedes escribirme al WhatsApp wa.me/593111111111. ¡Seguimos en contacto!'
    expect(filtrar(ia, choch, '', 500, 'Jaja').texto).toBe('😄 Me alegra que te haya gustado el mensaje.')
    expect(filtrar(ia, choch, '', 500, 'jajaja 😂').texto).toBe('😄 Me alegra que te haya gustado el mensaje.')
    expect(filtrar(ia, choch, '', 500, 'JSJSJS').texto).toBe('😄 Me alegra que te haya gustado el mensaje.')
    // Risa con algo más sigue siendo un tema
    const tema = 'Sí, hacemos casas de contenedor. ¿Para dónde la buscas?'
    expect(filtrar(tema, choch, '', 500, 'jaja y hacen casas?').texto).toBe(tema)
  })
  it('«el costo varía según…» es lo mismo que «depende»: no sale (caso 321, 2026-11-05)', () => {
    const ia = 'El costo varía según el proyecto y el tipo de propiedad que te interese. Para darte una cifra exacta, escríbeme por WhatsApp wa.me/593111111111.'
    const r = filtrar(ia, choch, '', 500, 'Cuál es el costo')
    expect(r.texto).toBe('Para darte una cifra exacta, escríbeme por WhatsApp wa.me/593111111111.')
    expect(filtrar('Los precios dependen del tamaño. Te paso el detalle por WhatsApp.', choch, '', 500).texto).toBe('Te paso el detalle por WhatsApp.')
    expect(filtrar('El almuerzo varía cada día. Te paso el menú.', choch, '', 500).texto).toBe('El almuerzo varía cada día. Te paso el menú.')
  })
  // Caso real 2026-11-07/08 (321, IG): «😎😎😎» → la cortesía dejó solo «¡Así es!», que no responde a nada y se repitió tres veces
  it('a un comentario de solo emojis no le queda un «¡Así es!» suelto', () => {
    const emoji = '😎😎😎'
    expect(filtrar('¡Así es! El contenedor es tu base segura y el diseño interior queda a tu total gusto. Si quieres saber más, escríbenos por WhatsApp wa.me/593111111111.', choch, '', 280, emoji).texto)
      .toBe('El contenedor es tu base segura y el diseño interior queda a tu total gusto.')
    expect(filtrar('¡Así es! Si quieres saber más, escríbenos por WhatsApp wa.me/593111111111.', choch, '', 280, emoji).texto).toBe('¡Gracias por comentar!')
    expect(filtrar('¡Qué buena energía! Si quieres saber más, escríbenos.', choch, '', 280, emoji).texto).toBe('¡Qué buena energía!')
    // Con palabras, «¡Así es!» sí responde («Totalmente de acuerdo»)
    expect(filtrar('¡Así es! Si quieres, escríbenos.', choch, '', 280, 'Totalmente de acuerdo').texto).toBe('¡Así es!')
  })
  // Caso real 2026-11-08 (321, IG comentario «Que? No se entiende nada XD, (no es hate)»): salieron 3 frases
  it('un comentario público lleva máximo 2 frases y conserva el cierre', () => {
    const ia = 'Es como dice el texto: antes de enamorarte del departamento, calcula si la renta te deja ganancia real después de gastos. Si no, mejor buscar otra opción. Si quieres te explico mejor, escríbeme al WhatsApp wa.me/593111111111.'
    const r = filtrar(ia, choch, '', 280, 'Que? No se entiende nada XD, (no es hate)', false)
    expect(r.texto).toBe('Es como dice el texto: antes de enamorarte del departamento, calcula si la renta te deja ganancia real después de gastos. Si quieres te explico mejor, escríbeme al WhatsApp wa.me/593111111111.')
    expect(filtrar('Uno. Dos. Tres.', choch, '', 280, '¿Y?', false).texto).toBe('Uno. Dos.')
    // En un privado no aplica
    expect(filtrar('Uno. Dos. Tres.', choch, '', 500, '¿Y?', true).texto).toBe('Uno. Dos. Tres.')
  })
  // Caso real 2026-11-11 (321, FB, anuncio de Black Friday «Escríbenos TERRENO y te mandamos el precio para tu terreno.»): comentaron
  // «terreno» y la cortesía dejó «Perfecto, te envío la info completa por» (cortado en la palabra «WhatsApp»)
  describe('comentario con la palabra que pide la publicación', () => {
    const anuncio = 'Te ahorras $4.081 si reservas antes del viernes 27 de noviembre, 23:59.\nReservas con $600, que se descuentan completos del total. En 2027 el precio sube.\nEscríbenos TERRENO y te mandamos el precio para tu terreno.'
    const ia = 'Perfecto, te envío la info completa por WhatsApp para tu terreno en Quito o los Valles. Escríbeme al wa.me/593111111111 y te paso el precio con el descuento Black Friday.'
    it('no es cortesía: sale la respuesta completa con el cierre', () => {
      const r = filtrar(ia, choch, anuncio, 280, 'terreno', false)
      expect(r.texto).toBe(ia)
      expect(r.quitado).toEqual([])
      expect(filtrar(ia, choch, anuncio, 280, 'Terreno 🙌', false).texto).toBe(ia)
    })
    it('otra palabra suelta o un emoji en esa publicación siguen siendo cortesía', () => {
      expect(filtrar('¡Qué bueno que te gustó! Escríbeme al wa.me/593111111111.', choch, anuncio, 280, 'Hermoso', false).texto).toBe('¡Qué bueno que te gustó!')
      expect(filtrar('¡Qué bueno que te gustó! Escríbeme al wa.me/593111111111.', choch, anuncio, 280, '😍', false).texto).toBe('¡Qué bueno que te gustó!')
    })
    it('una publicación que no pide ninguna palabra en mayúsculas no cambia nada', () => {
      // «Comenta qué te parece» no es una palabra clave: «Que lindo» sigue siendo cortesía
      expect(filtrar('¡Gracias! Escríbeme al wa.me/593111111111.', choch, 'Comenta qué te parece esta casa.', 280, 'Que lindo', false).texto).toBe('¡Gracias!')
    })
    it('la cortesía nunca deja una frase cortada en «por», «al», «de»…', () => {
      const r = filtrar(ia, choch, '', 280, '😍', false)
      expect(r.texto).toBe('Perfecto, te envío la info completa')
      expect(filtrar('Qué gusto leerte, cuéntanos más al WhatsApp wa.me/593111111111.', choch, '', 280, '😍', false).texto).toBe('Qué gusto leerte, cuéntanos más')
    })
  })
  it('recorta al máximo en una frase completa', () => {
    const r = filtrar('Uno dos tres cuatro. Cinco seis siete ocho nueve diez once doce.', choch, '', 30)
    expect(r.texto).toBe('Uno dos tres cuatro.')
  })
})

describe('antes del setter (privados de 321)', () => {
  // Caso real 2026-11-05: el bot de otra cuenta preguntó «¿De que rubro es tu negocio?» y 3 s después «Por favor, toca una de las
  // siguientes opciones 👇». El setter vio «RUBRO» (palabra de un reel de Byron Cujano) y le entregó ese privado con el WhatsApp de Byron.
  it('el setter de otra cuenta que pregunta por el rubro de la marca no se responde', () => {
    expect(noResponder('¿De que rubro es tu negocio?')).toBe('mensaje automático de otra cuenta')
    expect(filtrar('Somos desarrolladora.', choch, '', 500, '¿De que rubro es tu negocio?').texto).toBe('')
    expect(noResponder('RUBRO')).toBe(null)
    expect(noResponder('¿Cuánto cuesta el rubro de pintura?')).toBe(null)
  })
  // Casos reales 2026-11-07: la respuesta automática de otro negocio (Hawkay Ecostays mandó su lista de precios a 321; otra cuenta
  // mandó su mensaje de ausencia a Byron Cujano) se contestó como si fuera un cliente: «Cada estadía incluye desayuno…» desde 321.
  it('la respuesta automática de otro negocio (precios o ausencia) no se responde', () => {
    expect(noResponder('gracias por tu interés ✨  Disponemos de 3 opciones de hospedaje, nuestros precios varían dependiendo el tipo de cabañas, la temporada y el numero de personas. Sin embargo aquí te envío nuestros precios base:')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Hola, soybyroncujano. Gracias por tu mensaje. En este momento no podemos responderte, pero pronto nos pondremos en contacto contigo.')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Gracias por escribirnos, te responderemos a la brevedad posible.')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Gracias por tu mensaje, ¿cuánto cuesta la suite?')).toBe(null)
    expect(noResponder('¿Me envían sus precios?')).toBe(null)
    expect(noResponder('Gracias por la info, me interesa')).toBe(null)
  })
  // Caso real 2026-11-19 17:39 UTC (321, IG DM): otra cuenta mandó en frío su recurso con enlace («Aquí tienes cómo tengo montado el
  // equipo de IA… y la plantilla para que hagas tu cuenta https://…») y una pregunta de enganche; llegó a la IA (fallo por OpenAI sin créditos).
  it('el recurso con enlace que otra cuenta manda en frío no se responde', () => {
    expect(noResponder('Muy buenas crack!! Aquí tienes cómo tengo montado el equipo de IA en la oficina, qué hace cada uno y la plantilla para que hagas tu cuenta\nhttps://ericgorriz.com/recursos/ahorro/\n\nY tú si pudieras quitarte un trabajo de encima mañana, cuál sería?')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Te dejo mi plantilla gratis: https://ejemplo.com/plantilla')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('¿Tienen una plantilla de contrato de arriendo?')).toBe(null)
    expect(noResponder('Aquí tienes la foto de mi terreno https://maps.app.goo.gl/abc')).toBe(null)
    expect(noResponder('Quiero algo como esto https://instagram.com/p/xyz')).toBe(null)
  })
  // Caso real 2026-11-19 19:40 UTC (Byron Cujano, IG DM): llegó «¡Hola! ¿Cómo podemos ayudarte?», el saludo automático de otro negocio
  // (un cliente no le ofrece ayuda a la marca); llegó a la IA, falló por OpenAI sin créditos y el aviso le pidió a Byron responderle a un bot.
  it('el saludo automático de otro negocio que ofrece ayuda no se responde', () => {
    expect(noResponder('¡Hola! ¿Cómo podemos ayudarte?')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Hola, ¿en qué te podemos ayudar?')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Gracias por comunicarte con nosotros. ¿En qué podemos servirte?')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('¿Me pueden ayudar con información?')).toBe(null)
    expect(noResponder('¿Cómo podemos hacer para construir en mi terreno?')).toBe(null)
    expect(noResponder('¿Ustedes cómo me pueden ayudar con un crédito?')).toBe(null)
  })
  // Caso real 2026-11-18 22:39 UTC (Byron Cujano, IG DM): el setter de otra cuenta escribió «Acabo de ver que comentaste mi reel…»; la
  // ruta llamó a la IA antes del control fijo, OpenAI estaba sin créditos y quedó como «fallo» con aviso a Byron de responderle a un bot.
  // `/api/meta/responder` ahora mira `noResponder` antes de la IA; esto fija que el mensaje real se reconoce sin IA.
  it('el setter que pregunta si es la cuenta que se quiere crecer no se responde, y un saludo sí', () => {
    expect(noResponder('Acabo de ver que comentaste mi reel, por las dudas. \nEs esta la cuenta que queres crecer o tenés otra?')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Hola Byron que tal estás?')).toBe(null)
  })
  it('un privado con el WhatsApp de otra marca no sale', () => {
    const dm = 'Hola, soy CBR. Byron Cujano. Cuéntame por WhatsApp cómo presupuestas hoy:\n\n👉 https://wa.me/593985663057?text=Hola'
    expect(whatsappAjeno(dm, choch)).toBe('wa.me/593985663057')
    expect(whatsappAjeno('Escríbenos: https://wa.me/593111111111?text=SUITE', choch)).toBe(null)
    expect(whatsappAjeno('Arma tu proyecto aquí: https://crm.321archlab.com/proyectos', choch)).toBe(null)
  })
  // Caso real 2026-11-16 11:04 UTC (321, IG DM): el setter de otra cuenta prospectó a la marca («estas captando propiedades por
  // referidos, prospección en frio o anuncios») y el setter de 321 le contestó «¡Gracias por tu interés!…» pidiéndole su terreno
  it('quien pregunta cómo capta clientes la marca (prospección) no se responde', () => {
    expect(noResponder('cuentame para ver como te puedo ayudar\n\nestas captando propiedades por referidos, prospección en frio o anuncios')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('¿Cómo estás consiguiendo clientes hoy?')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Quiero vender mi propiedad, ¿me ayudan a captar clientes?')).toBe(null)
    expect(noResponder('Estoy buscando propiedades en Cumbayá')).toBe(null)
  })
  // Mismo caso: el setter de 321 no pasa por `filtrar` y dejó salir una frase prohibida («¡Gracias por tu interés!»)
  it('al privado del setter se le quitan las frases prohibidas', () => {
    const s = '¡Gracias por tu interés! Soy el asistente de 321. ¿Me compartes tu nombre y tu número de WhatsApp?'
    expect(sinProhibidas(s, choch)).toEqual({ texto: 'Soy el asistente de 321. ¿Me compartes tu nombre y tu número de WhatsApp?', quitado: ['frase prohibida «gracias por tu interés»'] })
    expect(sinProhibidas('¿En qué ciudad está tu terreno?', choch)).toEqual({ texto: '¿En qué ciudad está tu terreno?', quitado: [] })
    // Si todo era prohibido, se deja como estaba: mejor eso que un privado vacío
    expect(sinProhibidas('Gracias por tu interés.', choch).texto).toBe('Gracias por tu interés.')
  })
})

// Caso real 2026-11-10 23:17 UTC: la base no contestó, el CRM le dijo a n8n que no había cuentas propias (lista vacía) y un comentario
// de Facebook en 321 se quedó sin atender. Una base que falla no es lo mismo que «no hay marcas»
describe('lista de marcas cuando la base falla', () => {
  const fila = { id: 'm1', nombre: 'Chocheria', empresa_id: 'e1', contenido: { redes: choch.redes } }
  const base = (respuestas: { data: unknown; error: unknown }[]) => {
    let n = 0
    const db = { from: () => ({ select: () => ({ eq: () => ({ limit: async () => respuestas[Math.min(n++, respuestas.length - 1)] }) }) }) }
    return { db: db as unknown as SupabaseClient, veces: () => n }
  }
  it('si la primera lectura falla, reintenta y devuelve las marcas', async () => {
    const b = base([{ data: null, error: { message: 'timeout' } }, { data: [fila], error: null }])
    expect((await marcasRedes(b.db, 0)).map((m) => m.nombre)).toEqual(['Chocheria'])
    expect(b.veces()).toBe(2)
  })
  it('si sigue fallando, da error: nunca una lista vacía que parezca «sin marcas»', async () => {
    const b = base([{ data: null, error: { message: 'timeout' } }])
    await expect(marcasRedes(b.db, 0)).rejects.toThrow(/marcas/)
  })
  it('sin error y sin fichas, lista vacía y una sola lectura', async () => {
    const b = base([{ data: [], error: null }])
    expect(await marcasRedes(b.db, 0)).toEqual([])
    expect(b.veces()).toBe(1)
  })
})

// Casos reales 321, 2026-11-21 (revisión de redes)
describe('presentación de IA y razonamiento interno', () => {
  const m321 = marca('321 Negocios Inmobiliario', 'P3', 'I3', { enlaces: ['wa.me/593963970078'] })
  it('comentario: la presentación de IA no se come la respuesta («En Guayaquil ??», 01:54 UTC)', () => {
    const pub = 'Una oficina de lujo de 60 m² en planta libre, con baño y cocineta, cuesta $34.015 + IVA en Quito y los valles: 4 semanas de fábrica y 1 de instalación.'
    const r = filtrar('Hola, soy el asistente de IA de 321 Negocios Inmobiliario: aquí te atiendo con inteligencia artificial para ver si una oficina en contenedor encaja con lo que buscas. Sobre Guayaquil: por ahora trabajamos en Quito y los valles, así que para confirmar si llegamos hasta allá escríbenos al wa.me/593963970078.', m321, pub, 280, 'En Guayaquil ??', false)
    expect(r.texto).toBe('Sobre Guayaquil: por ahora trabajamos en Quito y los valles, así que para confirmar si llegamos hasta allá escríbenos al wa.me/593963970078.')
  })
  it('comentario: con 3 frases sale la respuesta y el cierre, no la presentación («Información», 03:24 UTC)', () => {
    const r = filtrar('Hola Camila, soy el asistente de IA de 321 Negocios Inmobiliario. Te cuento que Le Paysage en Puente 5 tiene 4 departamentos con acabados premium y plusvalía. Para la información completa escríbenos al wa.me/593963970078 o mándanos un mensaje directo.', m321, 'Le Paysage es un edificio de 709 m² con 4 departamentos', 280, 'Información', false)
    expect(r.texto).toBe('Te cuento que Le Paysage en Puente 5 tiene 4 departamentos con acabados premium y plusvalía. Para la información completa escríbenos al wa.me/593963970078 o mándanos un mensaje directo.')
  })
  it('comentario corto: la presentación se queda si cabe', () => {
    const r = filtrar('Soy el asistente de IA de 321, aquí te ayudo. Escríbenos al wa.me/593963970078 y te paso los detalles.', m321, '', 280, '¿Dónde queda?', false)
    expect(r.texto).toContain('asistente de IA')
  })
  it('privado: no sale el razonamiento de la IA sobre el mensaje («si estas abiert a escuchar te cuento como», 04:16 UTC)', () => {
    const r = filtrar('Canal: mensaje directo. El mensaje dice: "si estas abiert a escuchar te cuento como". Respondo como asesor de 321, sin mencionar "interno" y sin dar datos que no tengo.\n\nClaro que sí, con gusto te cuento. Cuéntame primero qué tienes en mente: ¿buscas comprar, vender, arrendar, o te interesa un proyecto con contenedores habitables? Según lo que me digas te explico cómo trabajamos. Si prefieres que lo veamos con más detalle, escríbenos directo al WhatsApp wa.me/593963970078 y una persona del equipo te responde.', m321, '', 500, 'si estas abiert a escuchar te cuento como', true)
    expect(r.texto).toMatch(/^Claro que sí, con gusto te cuento\./)
    expect(r.texto).not.toMatch(/Canal:|El mensaje dice|Respondo como|interno/)
    expect(r.texto).toContain('wa.me/593963970078')
    expect(r.quitado).toContain('razonamiento interno de la IA')
  })
  it('privado: un DM de solo emoji no sale con la descripción de la tarea («Mensaje solo con emoji: una frase corta…», 2026-12-06)', () => {
    const r = filtrar('Mensaje solo con emoji: una frase corta y cálida, sin vender ni enlaces. Como ya están en el chat privado, no hace falta derivar.\n\n¡Jaja, buena energía! 😎', m321, '', 500, '😎', true)
    expect(r.texto).toMatch(/^¡Jaja, buena energía!/)
    expect(r.texto).not.toMatch(/Mensaje solo|sin vender|derivar/)
    expect(r.quitado).toContain('razonamiento interno de la IA')
  })
  it('una respuesta normal que habla de un mensaje no se toca', () => {
    const r = filtrar('Respondo tus dudas por aquí. El canal de pedidos es el WhatsApp wa.me/593963970078.', m321, '', 500, '¿Cómo pido?', true)
    expect(r.texto).toBe('Respondo tus dudas por aquí. El canal de pedidos es el WhatsApp wa.me/593963970078.')
  })
})

describe('revisión 2026-11-22: inglés y cierre recortado', () => {
  const m321 = marca('321', 'P3', 'I3', { enlaces: ['wa.me/593963970078'], cierre: 'WhatsApp wa.me/593963970078' })
  it('la cuenta que ofrece mandar su masterclass por correo no se responde (Byron Cujano, 22:40 UTC)', () => {
    expect(noResponder("Awesome! What's the best email address for me to send you the masterclass link?")).not.toBeNull()
    expect(noResponder('¿Me pueden mandar la información a mi correo?')).toBeNull()
  })
  it('una respuesta en inglés no sale (Byron Cujano, 22:40 UTC)', () => {
    const r = filtrar("Hi! Thanks for your message. We're on private chat right now, so there's no need for an email. Send me your question here and someone from the team will reply shortly.", m321, '', 500, 'Hello, how much is it?', true)
    expect(r.texto).toBe('')
    expect(r.quitado).toContain('respuesta en inglés')
  })
  it('una respuesta en español con alguna palabra en inglés sí sale', () => {
    const r = filtrar('Te paso la info del Black Friday por WhatsApp: wa.me/593963970078', m321, '', 500, 'info', true)
    expect(r.texto).toContain('Black Friday')
  })
  it('comentario largo: al recortar no se pierde el cierre con el WhatsApp («Cangrejera», 22:49 UTC)', () => {
    const crudo = 'Eliseo, ojo con esa columna: si tapas la cangrejera sin picar hasta el hormigón sano, el problema queda escondido y la carga de la losa va a encontrar el punto débil. Escribe CANGREJERA por el mensaje directo o al WhatsApp wa.me/593963970078 y te cuento cómo lo atendemos desde el equipo de 321 Negocios Inmobiliario.'
    const r = filtrar(crudo, m321, 'Columna hueca y mañana se funde la losa: ¿la tapas o paras la obra? … Comenta CANGREJERA y te escribimos por WhatsApp', 280, 'Cangrejera', false)
    expect(r.texto).toContain('hormigón sano')
    expect(r.texto).toContain('wa.me/593963970078')
    expect(r.texto.length).toBeLessThanOrEqual(280)
  })
})

describe('revisión 2026-11-23 noche: recurso en frío con enlace y razonamiento', () => {
  const mByron = marca('Byron Cujano', 'P2', 'I2', { enlaces: ['wa.me/593985663057'] })
  it('la masterclass que otra cuenta entrega en inglés con su enlace no se responde (Byron Cujano, 19:35 UTC)', () => {
    expect(noResponder('Awesome Byron, here is access to the agent inforpreneur masterclass starting here shortly. If you can’t make it register and I’ll send a copy of the replay! \nhttps://agentinfopreneur.com/leverage')).not.toBeNull()
  })
  it('el tutorial que otra cuenta manda en frío con su enlace no se responde (Byron Cujano, 00:13 UTC)', () => {
    expect(noResponder('¡Hola! Acá te explico cómo aplicar a Claude for Open Source paso a paso:\n\n1. Entra a este link 👇\nhttps://claude.ai/open-source\n\n2. Inicia sesión con tu cuenta de Claude')).not.toBeNull()
  })
  it('un cliente que manda su enlace o pide el paso a paso sí se responde', () => {
    expect(noResponder('Here is the listing I like https://example.com/casa, how much would it cost?')).toBeNull()
    expect(noResponder('¿Me explicas paso a paso cómo construir en mi terreno?')).toBeNull()
    expect(noResponder('Aquí te paso la foto de mi terreno https://example.com/foto.jpg')).toBeNull()
  })
  it('privado: no sale la IA narrando cómo va a responder («Como esto es un chat privado…»)', () => {
    const r = filtrar('Te paso el paso a paso que tienes en el mensaje, sin cambiarlo. Como esto es un chat privado, la respuesta va directa a la persona: confirmo que el proceso es el que está descrito y que cualquier duda la resolvemos aquí mismo, sin pedirte que busques otro canal. Si quieres ver cómo aplicar IA en tu negocio, escríbeme al wa.me/593985663057.', mByron, '', 500, 'Acá te explico cómo aplicar', true)
    expect(r.texto).not.toMatch(/chat privado|la respuesta va|otro canal|que tienes en el mensaje/)
    expect(r.quitado).toContain('razonamiento interno de la IA')
  })
})

describe('revisión 2026-12-07: «permisos» como parte del servicio no es afirmar legalidad', () => {
  it('«ponemos diseño, permisos, obra y venta» se queda (caso 321, Andy)', () => {
    const t = 'Entiendo la idea, pero en 321 el dueño entra como socio y nosotros ponemos diseño, permisos, obra y venta. Si quieres ver si tu terreno encaja, escríbenos a wa.me/593111111111.'
    const r = filtrar(t, choch, '', 400)
    expect(r.texto).toContain("diseño, permisos, obra y venta")
    expect(r.quitado).not.toContain('habla de permisos o legalidad')
  })
  it('afirmar que algo está autorizado o con permisos sigue quitándose', () => {
    const r = filtrar('Todo está legal y con todos los permisos. Escríbenos.', choch, '', 280)
    expect(r.quitado).toContain('habla de permisos o legalidad')
  })
})

describe('revisión 2026-12-07 noche: RAZONA con límites de palabra reales', () => {
  it('«no hace falta derivar» y «sin vender» dentro de una frase son razonamiento, no respuesta', () => {
    const m = marca('321', 'P3', 'I3', { enlaces: ['wa.me/593963970078'] })
    const r = filtrar('Como es un privado, no hace falta derivar a nadie. Cuéntame qué buscas.', m, '', 400, 'hola', true)
    expect(r.quitado).toContain('razonamiento interno de la IA')
    expect(r.texto).toContain('Cuéntame qué buscas')
  })
})

describe('revisión 2026-12-10: grupo ajeno y negativa del modelo', () => {
  it('invitación a un grupo de WhatsApp de otra cuenta no se responde (Byron Cujano, IG DM)', () => {
    const msg = '¡Hola! Muchas gracias por seguirme. Como agradecimiento he creado un grupo privado en WhatsApp para aprender sobre el mercado bursátil. Si te interesa, responde Sí.'
    expect(noResponder(msg)).toBe('spam de promoción')
    expect(noResponder('Quiero comprar un terreno')).toBe(null)
  })
  it('la verificación de edad del grupo de trading tampoco se responde (Byron Cujano, 2026-12-14)', () => {
    expect(noResponder('De acuerdo. Para garantizar que los menores de edad no participen en actividades de trading, ¿podría facilitarnos la siguiente información? 1. Qué edad tiene? 2. En qué tipos de criptomonedas o acciones ha invertido hasta ahora?')).toBe('spam de promoción')
  })
  it('«Info» que la IA marcó IGNORAR recibe el cierre de la marca (321, 2026-12-14)', () => {
    const m = marca('321', 'P5', 'I5', { enlaces: ['wa.me/593963970078'] })
    const r = filtrar('IGNORAR', m, '', 280, 'Info')
    expect(r.texto).toContain('wa.me/593963970078')
    expect(filtrar('IGNORAR', m, '', 280, 'Bueno no creo que sea así').texto).toBe('')
  })
  it('«No puedo responder a este mensaje como…» es razonamiento de la IA y no sale', () => {
    const m = marca('321', 'P4', 'I4', { enlaces: ['wa.me/593963970078'] })
    const r = filtrar('No puedo responder a este mensaje como Byron Cujano: no tengo datos sobre ese grupo.', m, '', 400, 'hola', true)
    expect(r.quitado).toContain('razonamiento interno de la IA')
    expect(r.texto).not.toMatch(/No puedo responder/)
  })
})

describe('revisión 2026-12-12: prospector que dice lo que necesitas', () => {
  it('«lo que necesitas es un sistema de adquisición» y «para potenciar tu programa hay que» no se responden (Byron Cujano, IG DM)', () => {
    expect(noResponder('vos lo que necesitas es un sistema de adquisición predecible')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('para potenciar tu programa hay que hacer lo siguiente')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Necesito un sistema para captar propiedades, ¿me ayudan?')).toBe(null)
  })
})

describe('revisión 2026-12-13: bots de otras cuentas y razonamiento de la IA que llegó al cliente', () => {
  it('prospector de otra empresa («Gracias por comentar en el video… te paso el precio») no se responde (321, IG DM)', () => {
    expect(noResponder('Hola, soy Alan, de Nerigma. Gracias por comentar en el video «Compañía de remodelación». Te paso el precio y cómo funciona; antes, ¿dónde está tu negocio?')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Si tienes una compañía de remodelación, cuéntame: ¿dónde está tu negocio y cuántas personas trabajan contigo?')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Hola, ¿cuánto cuesta una casa de 120 m2?')).toBe(null)
  })
  it('«¡Aquí tienes el video!» y «Here is the link to the … SKILL» son automáticos de otra cuenta (Byron Cujano, IG DM)', () => {
    expect(noResponder('¡Aquí tienes el video! 👇\n\nHay algo que muchos confunden en el mundo inmobiliario: desarrollar no es lo mismo que construir.')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Hey\n\nHere is the link to the Real Estate Video Maker SKILL👇\n\nhttps://aipbi.gumroad.com/l/real-estate-video-creator-AIPBI')).toBe('mensaje automático de otra cuenta')
  })
  it('«Escribe la palabra Ebook y reclámalo ahora» es la promoción de otra cuenta y no se responde (Byron Cujano, IG DM)', () => {
    expect(noResponder('Escribe la palabra Ebook y reclamalo ahora')).toBe('spam de promoción')
    expect(noResponder('Escribí la palabra SUITE y no me llegó nada')).toBe(null)
  })
  it('si la IA responde sobre «este DM» o «el mensaje original», no sale nada y se avisa a una persona', () => {
    const m = marca('Byron', 'P5', 'I5', { enlaces: ['wa.me/593985663057'] })
    const a = filtrar('Es un DM, así que respondo directo al chat privado, sin mencionar lo de "interno". Te paso la respuesta lista para enviar:\n\n¡Qué bueno que ya lo viste por aquí! 🙌', m, '', 600, 'Hola, me interesa', true)
    expect(a.texto).toBe('')
    expect(a.avisar).toBe(true)
    const b = filtrar('Entiendo que quieres una respuesta para este DM, pero no tengo el mensaje original de la persona. Puedes contestarle algo así: "Hola, qué bueno que escribas."', m, '', 600, 'Hola, me interesa', true)
    expect(b.texto).toBe('')
    expect(b.avisar).toBe(true)
    const ok = filtrar('Claro, te cuento cómo funciona. Escríbenos al WhatsApp wa.me/593985663057.', m, '', 600, 'Hola, me interesa', true)
    expect(ok.texto).toMatch(/cómo funciona/)
  })
  it('el pie automático de una herramienta («Sent with Beacons») no se responde; la IA que narra «el mensaje que me pasas» no sale', () => {
    expect(noResponder('Sent with Beacons')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Sent via ManyChat')).toBe('mensaje automático de otra cuenta')
    expect(noResponder('Me lo enviaron desde mi casa, ¿cuánto cuesta?')).toBe(null)
    const m = marca('Byron', 'P6', 'I6', { enlaces: ['wa.me/593985663057'] })
    const a = filtrar('El mensaje que me pasas es solo «Sent with Beacons», que es un texto automático. No tengo nada que responder ahí.', m, '', 600, 'Sent with Beacons', true)
    expect(a.texto).toBe('')
  })
})

describe('revisión 2026-12-21: razonamiento que salió al cliente y flujos de otras cuentas', () => {
  const m = marca('Byron', 'P9', 'I9', { enlaces: ['wa.me/593985663057'] })
  it('«como el mensaje de la persona es solo «de una»…» no sale y pasa a una persona', () => {
    const r = filtrar('Entendido. Como el mensaje de la persona es solo «de una», no hay nada que responder en el fondo, así que una respuesta cálida y corta dentro del chat privado:\n\n¡Perfecto! Cualquier duda, escríbenos al WhatsApp wa.me/593985663057.', m, '', 500, 'de una', true)
    expect(r).toMatchObject({ texto: '', avisar: true })
  })
  it('«No puedo ayudar a responder ese mensaje como si fuera de Byron» no sale (2026-12-15)', () => {
    const r = filtrar('No puedo ayudar a responder ese mensaje como si fuera de Byron. Lo que describe es una oferta típica de estafa.', m, '', 500, 'responde «Sí»', true)
    expect(r).toMatchObject({ texto: '', avisar: true })
  })
  it('el flujo automático de otra cuenta no se responde (2026-12-19 a 2026-12-21)', () => {
    for (const t of [
      'buenas! gracias por seguir la cuenta. \nPor curiosidad, me seguiste porque estas buscando crear/escalar tu negocio de Airbnb o simplemente te gusto el contenido?',
      'https://youtu.be/3bZ34HLo-9Q\n\n¿De qué hablo hoy? Si esas son tus preguntas, este video es para ti.',
      'como va?\n\ntengo varios recursos sobre Claude\n\npara pasarte el que mejor te funcione contame, a que te dedicas?',
      'dependiendo de lo que hagas te paso lo que más te sirva',
      'te dejo esto que te puede servir',
    ]) expect(noResponder(t), t).not.toBeNull()
  })
  it('lo que sí escribe un cliente se sigue respondiendo', () => {
    for (const t of ['como va', 'contame, a qué te dedicás?', 'este video es para ti?', 'tienen recursos sobre Claude?', 'te paso la ubicación de mi terreno', 'les dejo esto: https://maps.app.goo.gl/abc es mi terreno, cuánto cuesta construir?']) expect(noResponder(t), t).toBeNull()
  })
})
