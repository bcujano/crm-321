// Regalos de contenido, uno por fase del método «Desarrollo inmobiliario inteligente» (doc 35 §29). Byron, 2026-10-29: «esta página
// debe ser súper regalona: todo IA inmobiliaria, mini apps, ebooks, prompts… muchos regalos». Son guías listas para usar (prompts,
// guiones, listas de control): se leen en la página, cada línea se copia con un botón y se imprimen. Ninguna promete cifras: donde
// hace falta un número, lo pone quien la usa ({entre llaves}).
import type { Idioma } from './tipos'

export interface BloqueGuia {
  titulo: string
  /** Si se copia línea por línea (prompts, mensajes) o se marca como lista de control. */
  modo: 'copiar' | 'marcar'
  items: string[]
}

export const GUIAS: Record<string, Partial<Record<Idioma, BloqueGuia[]>>> = {
  inversionistas: {
    es: [
      { titulo: 'Las 10 láminas de tu presentación', modo: 'marcar', items: [
        'El proyecto en una frase: qué es, dónde está y para quién.',
        'El terreno: ubicación, área, lo que permite la norma y por qué ahí.',
        'El mercado: quién compra en esa zona, a qué precio y qué tan rápido se vende.',
        'El producto: tipologías, áreas, mix de unidades y diferenciales.',
        'Los números: costo total, ventas esperadas, utilidad y margen.',
        'El cronograma: de la preventa a la entrega, con sus hitos.',
        'La estructura: cuánto capital se necesita, en qué se usa y cuándo.',
        'El retorno para el inversionista: cómo y cuándo recupera su dinero.',
        'Los riesgos y cómo los controlas (permisos, costos, ventas).',
        'El equipo y su historial: quién lo hace y qué ha hecho antes.',
      ] },
      { titulo: 'Lo que siempre preguntan (ten la respuesta lista)', modo: 'marcar', items: [
        '¿Cuánto pongo, cuándo lo pongo y cuándo lo recupero?',
        '¿Qué pasa si las ventas van más lento de lo previsto?',
        '¿Quién más invierte y quién pone el terreno?',
        '¿Qué garantías tengo? ¿Hay fideicomiso?',
        '¿Ya están los permisos o en qué etapa están?',
        '¿Con qué precios por m² comparaste el proyecto?',
        '¿Qué parte del presupuesto es imprevistos?',
        '¿Hay crédito bancario? ¿Cuándo entra?',
        '¿Qué pasa si sube el costo de los materiales?',
        '¿Cómo me informas del avance?',
      ] },
      { titulo: 'Errores que espantan a un inversionista', modo: 'marcar', items: [
        'Números sin fuente: cada precio y cada costo con su respaldo.',
        'Un solo escenario: muestra el esperado, el lento y el malo.',
        'No decir cuánto ganas tú como desarrollador.',
        'Presentar sin terreno asegurado ni normativa revisada.',
        'Láminas llenas de texto: una idea por lámina.',
        'No tener un siguiente paso claro al final (reunión, visita, firma).',
      ] },
    ],
  },
  mercado: {
    es: [
      { titulo: 'Prompts para tu estudio de mercado (pégalos en ChatGPT, Claude o Gemini)', modo: 'copiar', items: [
        'Actúa como analista inmobiliario. Voy a desarrollar {tipo de proyecto} en {zona, ciudad}. Hazme una lista de las preguntas que debo responder sobre el mercado antes de definir el producto.',
        'Con estos anuncios de inmuebles en venta en {zona} ({pega los datos: precio, área, dormitorios, año}), arma una tabla con el precio por m² de cada uno, el promedio, la mediana y los extremos. Dime qué datos parecen fuera de lugar.',
        'Con esta tabla de precios por m² en {zona}, separa por tipología (1, 2 y 3 dormitorios) y dime en qué rango de precio hay más oferta y en cuál hay menos.',
        'Describe al comprador típico de {tipo de inmueble} en {zona}: edad, ingresos, para qué compra (vivir o invertir), cómo paga y qué le importa más. Marca qué es supuesto y qué debo confirmar con datos.',
        'Hazme una encuesta de 10 preguntas para validar si {perfil de comprador} compraría {producto} en {zona} a {rango de precio}. Preguntas cortas, sin inducir la respuesta.',
        'Con estas respuestas de la encuesta ({pega las respuestas}), resume qué quiere el comprador, qué rechaza y cuánto está dispuesto a pagar. Dime qué tan confiable es con esa cantidad de respuestas.',
        'Compara estos {n} proyectos de la competencia en {zona} ({pega nombre, precio, áreas, amenidades, avance}). Dime en qué compiten todos igual y qué hueco dejan libre.',
        'Propón 3 conceptos de proyecto distintos para un terreno de {área} m² en {zona} con {normativa: pisos, COS}. Para cada uno: a quién le vende, tipologías y precio de referencia por m².',
        'Para el concepto {concepto}, propón el mix de unidades (cuántas de 1, 2 y 3 dormitorios) y explica por qué, según lo que se vende más rápido en {zona}.',
        'Hazme la lista de amenidades que el comprador de {zona} espera por {rango de precio}, y cuáles son un costo que no paga.',
        'Con estos datos de ventas de proyectos cercanos ({pega unidades vendidas y meses}), estima el ritmo de venta mensual esperable para mi proyecto y explica tus supuestos.',
        'Escribe 5 nombres para un proyecto de {concepto} en {zona} y, para cada uno, la frase que lo explica en una línea.',
        'Hazme el análisis FODA de mi proyecto {resumen del proyecto} frente a la competencia de {zona}.',
        'Con mi precio objetivo de {precio} por m² y la competencia a {precios}, dime si estoy caro, en precio o barato, y qué tendría que ofrecer para justificar la diferencia.',
        'Arma un resumen de una página del estudio de mercado de {proyecto} para presentarlo a un inversionista: oportunidad, comprador, competencia, precio y ritmo de venta.',
        'Revisa este estudio de mercado ({pega el texto}) como lo haría un banco: dime qué datos faltan, qué supuestos son débiles y qué preguntarían.',
        'Dame una lista de fuentes públicas donde puedo conseguir datos de precios, permisos de construcción y población en {ciudad, país}.',
        'Con la población y los ingresos de {zona} ({pega los datos}), estima cuántos hogares podrían pagar una cuota de {cuota} al mes, con crédito al {tasa} a {años} años.',
        'Propón 3 pruebas baratas para medir si hay demanda antes de construir: qué hago, cuánto me cuesta aproximadamente y qué resultado me dice que sí.',
        'Resume en 5 puntos qué debo cambiar del producto según todo lo que analizamos, ordenados por impacto en la venta.',
      ] },
    ],
  },
  anteproyecto: {
    es: [
      { titulo: 'Antes de mostrar tu anteproyecto, revisa que tenga', modo: 'marcar', items: [
        'Informe de regulación del predio (IRM o el que pida tu municipio) vigente.',
        'Cuadro de áreas: área útil, área bruta y área vendible por unidad.',
        'Cumplimiento de la norma: COS, CUS, altura, retiros y número de pisos.',
        'Estacionamientos exigidos por la norma y los que tiene el proyecto.',
        'Implantación con accesos, circulaciones y áreas verdes.',
        'Plantas tipo con tipologías y medidas.',
        'Cortes y fachadas con alturas reales.',
        'Presupuesto preliminar por m² con su fuente.',
        'Cronograma preliminar de diseño, permisos y obra.',
        'Lista de estudios que faltan: suelos, estructura, instalaciones, impacto.',
        'Renders o modelo 3D para mostrar a compradores.',
        'Precio de venta preliminar por tipología, comparado con el mercado.',
        'Utilidad y margen preliminares con el precio y el costo de arriba.',
        'Riesgos conocidos: servidumbres, pendientes, quebradas, afectaciones viales.',
        'Quién firma cada parte (arquitectura, estructura, instalaciones).',
      ] },
    ],
  },
  lanzamiento: {
    es: [
      { titulo: 'Plan de lanzamiento y testeo en 30 días', modo: 'marcar', items: [
        'Días 1-3: nombre, frase y ficha del proyecto (precio desde, tipologías, ubicación, entrega).',
        'Días 1-3: página o formulario donde el interesado deja nombre, WhatsApp y qué busca.',
        'Días 4-7: 9 piezas para redes (render, ubicación, planta, precio, avance, equipo) y 3 videos cortos.',
        'Días 4-7: WhatsApp del proyecto con respuesta inmediata y mensajes por etapa.',
        'Días 8-21: anuncios con dos o tres mensajes distintos para ver cuál atrae más interesados.',
        'Días 8-21: medir cada semana: interesados, costo por interesado, citas y separaciones.',
        'Días 8-21: contestar todo en menos de 5 minutos y agendar visitas o videollamadas.',
        'Días 22-30: quedarte con el mensaje que mejor funcionó y subir la inversión ahí.',
        'Días 22-30: decidir con datos: ¿el precio y el producto convencen? ¿hay que ajustar algo?',
      ] },
      { titulo: '30 ideas de contenido para un proyecto en preventa', modo: 'copiar', items: [
        'Así se ve la zona a las 7 a. m. y a las 7 p. m.', 'Cuánto cuesta vivir aquí frente a arrendar lo mismo.', 'Recorrido por la planta de 2 dormitorios.',
        'Por qué elegimos este terreno.', 'Lo que dice la norma y cómo lo aprovechamos.', 'Antes y después: del terreno vacío al render.',
        '3 preguntas que debes hacer antes de comprar en planos.', 'Cómo funciona la preventa: separas, pagas la entrada, recibes.', 'Quién está detrás del proyecto.',
        'El avance de esta semana en 30 segundos.', 'Cuánto se valorizó la zona en los últimos años (con fuente).', 'Un día en la vida de quien vive aquí.',
        'Materiales y acabados: qué incluye tu departamento.', 'Respuesta a la duda más frecuente de la semana.', 'Comparación de áreas: lo que te dan otros por el mismo precio.',
        'Cómo pagar la entrada en cuotas.', 'Lo que hay a 5 minutos caminando.', 'La vista desde el último piso.',
        'Testimonio del primer comprador.', 'Mitos sobre comprar en planos.', 'Cómo te protege el fideicomiso.',
        'Qué pasa si quieres vender antes de la entrega.', 'Invertir para arrendar: cuánto podrías recibir (con tus números).', 'Detrás de cámaras con el equipo de obra.',
        'La planta de 1 dormitorio para invertir.', 'Cómo elegimos los colores y la fachada.', 'Lo que aprendimos del último proyecto.',
        'Cuenta regresiva para subir de precio.', 'Preguntas y respuestas en vivo.', 'Gracias a los que ya separaron: así va la venta.',
      ] },
    ],
  },
  llamada: {
    es: [
      { titulo: 'Guion de llamada para la preventa en planos', modo: 'copiar', items: [
        'Saludo: Hola {nombre}, soy {tu nombre} de {proyecto}. Me dejaste tus datos por el proyecto en {zona}. ¿Tienes 3 minutos?',
        'Para qué busca: ¿Lo buscas para vivir o para invertir? ¿Para cuándo lo necesitarías?',
        'Qué busca: ¿Cuántos dormitorios te sirven? ¿Hay algo que no puede faltar?',
        'Cómo paga: ¿Pensabas pagar con crédito, con ahorro o con la venta de otro inmueble?',
        'Presupuesto: Para mostrarte solo lo que te sirve, ¿en qué rango de precio te sientes cómodo?',
        'Presentación corta: Te cuento en una frase: {frase del proyecto}. Lo que más le gusta a quienes ya separaron es {diferencial}.',
        'Siguiente paso: ¿Te parece si te muestro las opciones en una videollamada de 15 minutos o en una visita? Tengo {día} a las {hora} o {día} a las {hora}.',
        'Cierre de la llamada: Te mando ahora por WhatsApp la ubicación y la ficha. Gracias, {nombre}.',
      ] },
      { titulo: 'Cómo responder las objeciones más comunes', modo: 'copiar', items: [
        'Está caro → Entiendo. ¿Con qué lo estás comparando? Te muestro el precio por m² frente a los proyectos de la zona y lo que incluye.',
        'Me da miedo comprar en planos → Es normal. Te explico cómo funciona el fideicomiso y te muestro lo que ya construimos.',
        'Lo voy a pensar → Claro. ¿Qué es lo que te falta ver para decidir? Así te mando justo eso.',
        'Tengo que hablarlo con mi pareja → Perfecto. ¿Hacemos la videollamada con los dos esta semana?',
        'No tengo la entrada completa → La entrada se puede pagar en cuotas durante la obra. ¿Te armo un plan de pagos?',
        'Prefiero esperar a que esté construido → Hoy el precio es de preventa; al entregar suele ser más alto. ¿Te muestro la diferencia?',
      ] },
    ],
  },
  'arranque-obra': {
    es: [
      { titulo: 'Lista de control para arrancar la obra', modo: 'marcar', items: [
        'Licencia de construcción aprobada y planos sellados en obra.',
        'Estudio de suelos y diseño estructural firmados.',
        'Presupuesto por análisis de precios unitarios y cronograma valorado.',
        'Contratos firmados con contratistas y proveedores principales.',
        'Seguros de obra y de responsabilidad civil vigentes.',
        'Cerramiento, letrero de obra y bodega listos.',
        'Agua y luz provisionales conectadas.',
        'Topografía y replanteo verificados.',
        'Plan de seguridad y salud del personal.',
        'Libro de obra abierto y responsable técnico asignado.',
        'Cuenta del proyecto o fideicomiso con fondos para el primer mes.',
        'Plan para informar el avance a compradores e inversionistas.',
      ] },
    ],
  },
  'credito-puente': {
    es: [
      { titulo: 'Lo que suele pedir un banco para el crédito puente', modo: 'marcar', items: [
        'Escritura del terreno a nombre del proyecto, de la empresa o del fideicomiso.',
        'Licencia de construcción y planos aprobados.',
        'Presupuesto de obra y cronograma valorado.',
        'Estudio de factibilidad con flujo de caja del proyecto.',
        'Preventas: promesas de compraventa firmadas y pagos recibidos.',
        'Estados financieros de la empresa promotora y de sus socios.',
        'Historial de proyectos entregados por el equipo.',
        'Aporte propio: cuánto del costo ya está cubierto sin el banco.',
        'Garantías que se ofrecen (hipoteca del terreno, fideicomiso).',
        'Pólizas de seguro de la obra.',
      ] },
      { titulo: 'Preguntas para comparar bancos', modo: 'marcar', items: [
        '¿Qué porcentaje del costo financian y contra qué avance desembolsan?',
        '¿Qué tasa, comisiones y gastos de estructuración cobran?',
        '¿Cuántas preventas exigen antes del primer desembolso?',
        '¿Financian también a los compradores al terminar la obra?',
        '¿Cuánto tardan en aprobar y en cada desembolso?',
      ] },
    ],
  },
  entrega: {
    es: [
      { titulo: 'Lista de control para la entrega y el cierre', modo: 'marcar', items: [
        'Permiso de habitabilidad o el que exija tu municipio.',
        'Declaratoria de propiedad horizontal inscrita.',
        'Avalúos y alícuotas por unidad.',
        'Escrituras listas con cada comprador y su banco.',
        'Recorrido de entrega con lista de observaciones firmada.',
        'Manual del propietario: garantías, mantenimiento y contactos.',
        'Medidores de agua y luz a nombre de cada propietario.',
        'Administración y reglamento del edificio funcionando.',
        'Planos finales y garantías de equipos entregados al edificio.',
        'Cierre de cuentas: costo real frente al presupuesto y utilidad final.',
        'Lecciones aprendidas para el siguiente proyecto.',
      ] },
      { titulo: 'Mensajes para tus compradores durante la obra', modo: 'copiar', items: [
        'Hola {nombre}, te comparto el avance del mes en {proyecto}: {avance}. Vamos según el cronograma para entregar en {fecha}.',
        '{nombre}, esta semana empezamos {etapa}. Te dejo fotos del avance. Cualquier duda, aquí estoy.',
        'Hola {nombre}, te recuerdo que la cuota de {mes} vence el {fecha}. Si necesitas cambiar la fecha, avísame y lo vemos.',
        '{nombre}, ya puedes elegir {acabados}. Te mando el catálogo y agendamos 20 minutos para verlo juntos.',
        'Hola {nombre}, ya tenemos fecha para la entrega de tu departamento: {fecha} a las {hora}. Te mando lo que debes traer.',
        '{nombre}, gracias por confiar en nosotros. Si conoces a alguien que busque algo parecido, te agradezco si le pasas mi número.',
      ] },
    ],
  },
  preguntas: {
    es: [
      { titulo: 'Sobre el proyecto', modo: 'marcar', items: [
        '¿A nombre de quién está el terreno? Pide el certificado de gravámenes: tiene que estar libre de hipotecas, embargos y juicios.',
        '¿Lo que se va a construir cabe en la norma del municipio? Pide el informe de regulación (en Quito, el IRM).',
        '¿Hay permiso de construcción, o en qué trámite está?',
        '¿Hay un estudio de mercado con los precios reales de la zona, o solo el precio que el desarrollador quiere vender?',
        '¿El presupuesto está hecho por cantidades de obra y precios unitarios, y quién lo hizo?',
        '¿Cuál es el cronograma con sus hitos: preventa, inicio, avance y entrega?',
      ] },
      { titulo: 'Sobre el desarrollador', modo: 'marcar', items: [
        '¿Qué proyectos entregó antes? Pide direcciones y visítalos; habla con quien compró ahí.',
        '¿Qué empresa firma (RUC y nombre legal) y quiénes son sus socios?',
        '¿Quién es el responsable técnico de la obra y cuál es su registro profesional?',
        '¿Qué pasa si la obra se atrasa o cuesta más: quién pone la diferencia y qué dice el contrato?',
      ] },
      { titulo: 'Sobre tu dinero', modo: 'marcar', items: [
        '¿Dónde se deposita tu dinero? Lo más seguro es una cuenta del proyecto o un fideicomiso, nunca una cuenta personal.',
        '¿Qué firmas: contrato de inversión, promesa de compraventa o participación en el fideicomiso? Que lo revise tu abogado.',
        '¿Cuándo y cómo recuperas tu capital, y cómo se reparte la utilidad? Tiene que estar por escrito, con fechas.',
        '¿Qué pasa si no se vende a tiempo o el proyecto se cancela? ¿Qué te devuelven y cuándo?',
        '¿Cada cuánto te informan el avance y los gastos, y con qué documentos?',
        '¿Puedes salir antes? ¿Con qué condiciones?',
      ] },
      { titulo: 'Señales para no entrar', modo: 'marcar', items: [
        'Te prometen un rendimiento fijo y alto sin explicarte de dónde sale.',
        'Te presionan para pagar ya, sin tiempo para revisar los papeles.',
        'No hay contrato, o te piden transferir a una cuenta personal.',
        'No te dejan ver el terreno, los permisos ni los proyectos anteriores.',
      ] },
    ],
  },
}

export const guiaDe = (id: string, idioma: Idioma): BloqueGuia[] => GUIAS[id]?.[idioma] || GUIAS[id]?.es || []
