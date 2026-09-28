// Lecturas de la categoría MUNICIPIO: Consulta de predio, Oportunidades y Valor del suelo.
//
// Byron, 2026-09-27: «en consulta de predio quiero que se entreguen conclusiones con base en la data
// que entrega la búsqueda, y qué decisiones se pueden tomar con esa información; qué ventaja tenemos
// o qué alerta nos da».
//
// La esencia de estas tres herramientas es la misma: **decidir si un lote sirve, para qué sirve y a
// qué precio**. Por eso las lecturas no repiten la ficha —que ya está impresa arriba— sino que
// responden: ¿esto se puede desarrollar?, ¿el Municipio lo valora por encima o por debajo del sector?,
// ¿qué me impide comprarlo?, ¿a quién le hablo?, ¿qué herramienta sigue?
//
// Todo sale de datos abiertos del Municipio y del SRI, con cuentas; **ninguna lectura la escribe un
// modelo de lenguaje**, así que no puede inventar un número ni una conclusión. Cuando el Municipio no
// publica un dato, la lectura lo dice en vez de rellenarlo.

import type { Lectura } from './hoy-lectura'
import { MIN_PUNTOS_SUELO, variacionAnual, type HistoricoSuelo } from './municipio-historico'

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const m2 = (n: number) => Math.round(n).toLocaleString('es-EC') + ' m²'
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
/** Decimales con coma, como se escriben aquí. Sin esto salía «62.2 %» y «3.0 veces». */
const dec = (n: number, d = 1) => n.toFixed(d).replace('.', ',')
/** Piso de $30/m² para comparar parroquias: por debajo, un salto de $2 a $3 sale como +50 % y no
 *  significa nada. Es el mismo criterio que ya se aplica en las conclusiones del Index. */
const PISO_SUELO = 30

// ─────────────────────────────────────────────────────────────────────────────
// CONSULTA DE PREDIO · la ficha ya está impresa. Aquí: qué se puede hacer con este lote.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaPredio(d: any): Lectura[] {
  const c: Lectura[] = []
  if (!d?.normativa) return c

  const z = d.normativa.zonificacion || {}
  const cat = d.normativa.catastro || null
  const val = d.normativa.valoracion_municipal || null
  const cap = d.capacidad || null
  const riesgos: string[] = d.normativa.riesgos || []

  const areaLote = Number(cat?.area_terreno_lote_m2 || cat?.area_terreno_grafica_m2 || 0)
  const avaluoTerreno = Number(cat?.avaluo_municipal?.terreno || 0)
  const valorMunicipal = areaLote > 0 && avaluoTerreno > 0 ? avaluoTerreno / areaLote : 0
  const aivaSector = Number(val?.valor_m2_suelo || 0)

  // 1. ¿Esto se puede desarrollar? Es la primera pregunta de cualquier proyecto.
  if (cap?.area_computable_m2) {
    const veces = areaLote > 0 ? cap.area_computable_m2 / areaLote : 0
    c.push({
      titulo:
        veces >= 2
          ? 'Este lote da para un proyecto, no solo para una casa'
          : 'Este lote da para poco más que lo que ya hay',
      texto:
        `La ordenanza permite levantar ${m2(cap.area_computable_m2)} computables` +
        (cap.pisos_maximos ? ` en hasta ${cap.pisos_maximos} pisos` : '') +
        `, o sea ${dec(veces)} veces el tamaño del terreno. ` +
        (veces >= 2
          ? `Con esa edificabilidad la pregunta deja de ser «cuánto vale el lote» y pasa a ser «cuánto deja el proyecto»: ` +
            `el valor lo define lo que se puede vender construido, no el precio del suelo.`
          : `Con esa edificabilidad, comprar para desarrollar rara vez cierra: el suelo se reparte entre muy pocos metros ` +
            `vendibles. Sirve más para uso propio, para arrendar lo existente o para revender a quien tenga el lote de al lado.`),
      fuente: 'COS y número de pisos que publica el Municipio para este predio, aplicados al área del lote',
      tono: veces >= 2 ? 'oportunidad' : 'dato',
      para: 'Byron, al decidir si vale la pena mirar este lote',
      cruzar: { texto: 'Factibilidad, para ver si el proyecto deja plata y cuánta caja exige', href: '/municipio/factibilidad' },
    })
  }

  // 2. El COS variable manda al IRM: es un bloqueo, no un dato faltante.
  if (z.cos_variable || (!z.cos_total_pct && !z.cos_pb_pct)) {
    c.push({
      titulo: 'Aquí la edificabilidad no está publicada: la fija el IRM',
      texto:
        `El Municipio marca este predio como «variable», que significa que la ordenanza no fija cuánto se puede construir ` +
        `y lo remite al Informe de Regulación Metropolitana. Cualquier número de edificabilidad que se use antes de tener ` +
        `ese informe es un supuesto, no un dato: no sirve para cotizar ni para negociar un precio. El IRM se saca gratis en ` +
        `el portal del Municipio con el número de predio, que está más arriba en esta pantalla.`,
      fuente: 'Zonificación del Municipio, que devuelve «V» (variable) en el COS de este predio',
      tono: 'alerta',
      para: 'Quien vaya a cotizar o a negociar este lote',
    })
  }

  // 3. Lo que el Municipio cree que vale ESTE lote contra lo que cree que vale el sector.
  if (valorMunicipal > 0 && aivaSector > 0) {
    const brecha = (valorMunicipal / aivaSector - 1) * 100
    const barato = brecha <= -20
    c.push({
      titulo: barato
        ? 'El Municipio valora este lote muy por debajo de su sector'
        : brecha >= 20
          ? 'El Municipio valora este lote por encima de su sector'
          : 'El Municipio lo valora en línea con su sector',
      texto:
        `Al terreno le aplicó ${usd(valorMunicipal)} por m², contra ${usd(aivaSector)} que asigna al sector. ` +
        (barato
          ? `Una diferencia así suele venir de un lote grande, irregular, sin frente a vía o con pendiente: son las mismas ` +
            `razones por las que se compra barato. Verlo en el mapa y mirar el frente aclara en un minuto si es ganga o problema.`
          : brecha >= 20
            ? `Cuando el valor del predio supera al del sector suele ser por ubicación de esquina, frente amplio o uso ` +
              `comercial. Sirve como argumento de precio con el dueño, pero también sube el impuesto predial.`
            : `Sin diferencia notable contra el sector, el avalúo municipal no da ninguna ventaja ni señal de alarma: el ` +
              `precio se discute con comparables de mercado, no con el catastro.`) +
        ` Recuerda que el avalúo municipal es para cobrar impuestos, no para vender: el de mercado casi siempre es más alto.`,
      fuente: 'Avalúo municipal del terreno dividido para el área del lote, contra el valor del suelo del sector (AIVA)',
      tono: barato ? 'oportunidad' : 'dato',
      para: 'Quien negocia el precio',
      cruzar: { texto: 'Valor del suelo, para ver cómo se mueve ese sector entre bienios', href: '/municipio/suelo' },
    })
  }

  // 4. Cuánto cuesta el suelo por metro que se puede vender: el número que decide comprar o no.
  if (d.costo_m2_construible) {
    c.push({
      titulo: 'Este es el número con el que se compara contra otros lotes',
      texto:
        `El suelo sale a ${usd(d.costo_m2_construible)} por cada m² que la ordenanza deja construir. Es la forma correcta ` +
        `de comparar terrenos: un lote caro con mucha edificabilidad puede salir más barato por metro vendible que uno ` +
        `aparentemente barato. Como referencia rápida, el suelo no debería pasar del 15 % al 20 % del precio de venta del ` +
        `m² terminado; si pasa, el proyecto nace apretado.`,
      fuente: 'Valor del suelo del sector dividido para el COS total que permite la ordenanza',
      tono: 'dato',
      para: 'Byron, al comparar terrenos entre sí',
      cruzar: { texto: 'el precio de venta de la zona, para ver si el suelo deja hacer el proyecto', href: '/cruce?c=suelo-vs-venta' },
    })
  }

  // 5. Derechos y acciones: el freno más común y el menos conocido.
  if (cat?.derechos_y_acciones) {
    c.push({
      titulo: 'Ojo: este predio está en derechos y acciones',
      texto:
        `No se vende como un lote con linderos propios sino como una cuota de un bien común, así que comprarlo obliga a ` +
        `ponerse de acuerdo con todos los copropietarios y normalmente exige una partición antes de poder construir o ` +
        `hipotecar. La mayoría de bancos no financia así. No es imposible, pero cambia el plazo y el riesgo del negocio: ` +
        `conviene saberlo antes de enamorarse del precio.`,
      fuente: 'Marca de derechos y acciones en la ficha catastral del Municipio',
      tono: 'alerta',
      para: 'Byron, antes de hacer una oferta',
    })
  }

  // 6. Amenazas: condicionan costo de obra y financiamiento.
  if (riesgos.length) {
    c.push({
      titulo: 'El Municipio registra amenazas en este predio',
      texto:
        `${riesgos.join('. ')}. Esto no prohíbe construir, pero sí encarece: puede pedir estudios adicionales, más ` +
        `cimentación o muros, y algunos bancos y aseguradoras lo miran antes de aprobar. Lo sano es pedir el presupuesto de ` +
        `obra con ese condicionante desde el inicio, no descubrirlo cuando ya se compró.`,
      fuente: 'Capas de amenazas del Municipio (movimientos en masa, inundación, flujos volcánicos)',
      tono: 'alerta',
      para: 'Quien presupuesta la obra',
    })
  }

  // 7. El dueño es una empresa: se puede llegar a una persona concreta, legalmente.
  if (cat?.propietario?.tipo === 'juridica') {
    c.push({
      titulo: 'El dueño es una empresa: aquí sí hay a quién llamar',
      texto: d.empresa?.razon_social
        ? `Es ${d.empresa.razon_social}, y con el RUC el SRI publica su representante legal, su actividad y las direcciones ` +
          `de sus locales. Eso te da una puerta de entrada real, sin comprar bases de datos ni adivinar: se llega a la ` +
          `persona que decide. Con una persona natural esto no se puede hacer, y no se debe.`
        : `Al ser persona jurídica, su RUC es público y el SRI publica representante legal, actividad y direcciones. Pulsa ` +
          `la consulta al SRI en esta misma pantalla para tener a quién dirigirte. Con una persona natural esto no se hace: ` +
          `la ley de datos personales no lo permite.`,
      fuente: 'Tipo de propietario en la ficha catastral, más la consulta pública al SRI',
      tono: 'oportunidad',
      para: 'Prospección',
      cruzar: { texto: 'Prospección, para convertirlo en un prospecto con su base legal', href: '/prospeccion' },
    })
  }

  // 8. El área de escritura desfasada: se avisa, no se corrige (regla de Byron).
  if (cat?.escritura_desfasada) {
    c.push({
      titulo: 'El área de escritura de este predio viene rara',
      texto:
        `El Municipio publica la superficie de escritura sin el punto decimal en algunos predios, y este es uno. El dato se ` +
        `muestra tal como lo entrega la fuente —no se corrige por cuenta propia—, y todos los cálculos de esta pantalla usan ` +
        `el área de lote, que es la que el Municipio mide sobre el plano. Si vas a firmar algo, confirma la superficie con la ` +
        `escritura original.`,
      fuente: 'Diferencia entre el área de escritura y el área de lote que publica el Municipio',
      tono: 'alerta',
      para: 'Quien redacte o revise el contrato',
    })
  }

  // 9. Propiedad horizontal: cambia por completo lo que se compra.
  if (cat?.regimen_propiedad_horizontal) {
    c.push({
      titulo: 'Esto está en propiedad horizontal',
      texto:
        `Lo que se compra no es el lote sino una unidad dentro de un régimen, con su alícuota y su reglamento interno. La ` +
        `edificabilidad del terreno no la puede usar un solo propietario: cualquier ampliación pasa por la asamblea. Para ` +
        `valorarlo, el camino correcto es comparar con unidades similares, no calcular cuánto se puede construir.`,
      fuente: 'Régimen de propiedad que publica el catastro para este predio',
      tono: 'dato',
      para: 'Quien valora el inmueble',
      cruzar: { texto: 'Avalúos, que ya maneja alícuotas y comparables', href: '/mercado/avaluo' },
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// OPORTUNIDADES · la tabla ya lista los predios. Aquí: qué hacer con esa lista.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaOportunidades(r: any, modo: string): Lectura[] {
  const c: Lectura[] = []
  const filas: any[] = r?.predios || r?.lotes || []
  if (!filas.length) return c

  // 1. Qué parte de la lista es realmente comprable.
  const conDeraccion = filas.filter((x) => x.derechos_y_acciones).length
  const empresas = filas.filter((x) => x.ruc).length
  c.push({
    titulo: 'De esta lista, lo accionable es menos de lo que parece',
    texto:
      (conDeraccion
        ? `${plural(conDeraccion, 'predio está', 'predios están')} en derechos y acciones, que obliga a ponerse de acuerdo ` +
          `con varios dueños y complica el financiamiento. `
        : `Ninguno está en derechos y acciones, así que todos se pueden negociar con un solo dueño. `) +
      (empresas
        ? `Y ${plural(empresas, 'pertenece', 'pertenecen')} a empresas: ahí sí se puede llegar al representante legal por el ` +
          `SRI, que es la única vía legal y gratuita de conseguir a quién llamar.`
        : `Ninguno pertenece a una empresa, así que no hay forma legal de obtener un contacto: habría que llegar por la ` +
          `dirección del predio o por un referido.`),
    fuente: 'Marcas de derechos y acciones y de tipo de propietario en los predios encontrados',
    tono: empresas ? 'oportunidad' : 'dato',
    para: 'Prospección',
    cruzar: { texto: 'Prospección, para pasarlos a prospectos con su base legal', href: '/prospeccion' },
  })

  // 2. Dónde está el precio: la dispersión del $/m² que el Municipio aplicó de verdad.
  const valores = filas.map((x) => Number(x.valor_m2_terreno_municipal) || 0).filter((v) => v > 0)
  if (valores.length >= 5) {
    const orden = [...valores].sort((a, b) => a - b)
    const med = orden[Math.floor(orden.length / 2)]
    const baratos = filas.filter((x) => Number(x.valor_m2_terreno_municipal) > 0 && Number(x.valor_m2_terreno_municipal) < med * 0.6).length
    c.push({
      titulo: 'Por dónde empezar a llamar',
      texto:
        `El valor que el Municipio aplicó al suelo de estos predios ronda los ${usd(med)} por m², y ` +
        `${plural(baratos, 'predio queda', 'predios quedan')} bastante por debajo de esa cifra. Esos son los primeros a ` +
        `mirar: o tienen algo que los castiga —forma, pendiente, sin frente a vía— o son la oportunidad. En los dos casos, ` +
        `ver el contorno en el mapa resuelve la duda antes de gastar una llamada.`,
      fuente: 'Avalúo del terreno dividido para su área, en cada predio de la lista',
      tono: 'oportunidad',
      para: 'Quien arma la lista de llamadas',
    })
  }

  // 3. Si el filtro trae demasiado, no es una lista de trabajo.
  const total = Number(r?.total) || filas.length
  if (total > 200) {
    c.push({
      titulo: 'Este filtro todavía es demasiado ancho',
      texto:
        `La búsqueda encontró ${total.toLocaleString('es-EC')} predios, y una lista así no se trabaja: se mira y se ` +
        `abandona. Subir el área mínima, fijar una parroquia o pedir un destino concreto la deja en un tamaño que el ` +
        `equipo puede llamar esta semana. Una lista de 20 que se llama vale más que una de 2.000 que no.`,
      fuente: 'Número total de predios que devuelve el filtro actual',
      tono: 'dato',
      para: 'Quien busca',
    })
  }

  // 4. El reciclaje edificatorio es el filtro que ya hizo el Municipio.
  if (modo !== 'catastro') {
    c.push({
      titulo: 'Esta pestaña ya trae el trabajo hecho',
      texto:
        `Estos lotes no los eligió el CRM: los marcó el propio Municipio como aptos para redesarrollo, mirando edad de lo ` +
        `construido, subocupación y normativa. Es la mejor lista de partida que existe para un promotor, y es pública y ` +
        `gratuita. Lo que falta es cruzar cada uno con lo que se puede construir y con el precio de venta de la zona.`,
      fuente: 'Capa de lotes de reciclaje edificatorio publicada por el Municipio',
      tono: 'oportunidad',
      para: 'Byron, buscando dónde desarrollar',
      cruzar: { texto: 'Consulta de predio, para ver la edificabilidad de un lote concreto', href: '/municipio/predio' },
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// VALOR DEL SUELO · la tabla ya muestra los precios. Aquí: dónde se está moviendo el mercado.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaSuelo(d: any): Lectura[] {
  const c: Lectura[] = []
  const parroquias: any[] = d?.parroquias || []
  if (!parroquias.length) return c

  // 1. Dónde subió de verdad. Un porcentaje sin el valor absoluto engaña: lección del Index.
  const conVariacion = parroquias.filter((p) => typeof p.variacion_pct === 'number' && p.valor_m2 >= PISO_SUELO)
  if (conVariacion.length >= 3) {
    const suben = [...conVariacion].sort((a, b) => b.variacion_pct - a.variacion_pct).slice(0, 3)
    c.push({
      titulo: 'Dónde está subiendo el suelo, según el propio Municipio',
      texto:
        `Entre un bienio y otro, las que más suben son ` +
        suben.map((p) => `${p.nombre} (${p.variacion_pct > 0 ? '+' : ''}${dec(p.variacion_pct)} %, hoy ${usd(p.valor_m2)}/m²)`).join(', ') +
        `. Esto no es una opinión de mercado: es lo que el Municipio decidió cobrar, y suele ir detrás de obra pública o de ` +
        `un cambio de uso de suelo. Comprar donde el Municipio acaba de subir el valor es comprar donde ya subió; la ` +
        `oportunidad suele estar en la parroquia de al lado.` +
        ` Se excluyen las parroquias por debajo de $30/m² porque ahí un salto de $2 a $3 sale como +50 % y no significa nada.`,
      fuente: 'Valor del suelo por parroquia, bienio vigente contra el anterior',
      tono: 'oportunidad',
      para: 'Byron, al elegir dónde buscar terreno',
      cruzar: { texto: 'Oportunidades, para buscar lotes en esas parroquias', href: '/municipio/lotes' },
    })
  }

  // 2. La brecha entre parroquias es la que define el modelo de negocio.
  // Se comparan solo parroquias urbanas (>= $30/m²): incluir las rurales de $3 daba «243 veces» y
  // eso no es una diferencia de mercado, es comparar suelo urbano con suelo agrícola.
  const conValor = parroquias.filter((p) => p.valor_m2 >= PISO_SUELO)
  if (conValor.length >= 5) {
    const orden = [...conValor].sort((a, b) => b.valor_m2 - a.valor_m2)
    const caro = orden[0], barato = orden[orden.length - 1]
    c.push({
      titulo: 'El suelo de Quito no es un mercado, son varios',
      texto:
        `Entre ${caro.nombre} (${usd(caro.valor_m2)}/m²) y ${barato.nombre} (${usd(barato.valor_m2)}/m²) hay ` +
        `${dec(caro.valor_m2 / Math.max(1, barato.valor_m2))} veces de diferencia, y las dos son zonas urbanas. Eso obliga a ` +
        `elegir modelo: donde el suelo es caro solo cierra vender altura y acabados; donde es barato, el negocio está en el ` +
        `volumen y en el producto económico. Llevar el mismo producto a las dos zonas es la forma más común de perder plata.`,
      fuente: 'Valor del suelo por parroquia (solo urbanas, desde $30/m²) en el bienio vigente',
      tono: 'dato',
      para: 'Dirección, al definir qué construir y dónde',
      cruzar: { texto: 'Factibilidad, para probar el modelo en un lote concreto', href: '/municipio/factibilidad' },
    })
  }

  // 3. Lo que este mapa NO dice, y hay que saberlo antes de usarlo con un cliente.
  c.push({
    titulo: 'Para qué sirve y para qué no sirve este valor',
    texto:
      `Este es el valor que el Municipio usa para cobrar el impuesto predial, y casi siempre va por debajo del precio real ` +
      `de venta. Sirve para comparar zonas entre sí, para detectar movimientos y para negociar con datos oficiales en la ` +
      `mano. No sirve para poner el precio de un inmueble: para eso hacen falta comparables de mercado.`,
    fuente: 'Naturaleza del avalúo catastral: base tributaria, no valor comercial',
    tono: 'dato',
    para: 'Quien vaya a usar esto frente a un cliente',
    cruzar: { texto: 'el precio de venta por zona, para ver dónde el suelo todavía deja desarrollar', href: '/cruce?c=suelo-vs-venta' },
  })

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// HISTÓRICO DEL SUELO (D3) · la serie ya está a la vista. Aquí: qué dice el ritmo de cada parroquia.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaHistoricoSuelo(h: HistoricoSuelo | null): Lectura[] {
  const c: Lectura[] = []
  if (!h) return c
  const fuente = 'Mediana del valor por m² de los puntos de investigación del Municipio de Quito (GeoQuito), por ronda'
  const vc = variacionAnual(h.ciudad)
  if (vc) {
    const a = h.ciudad.find((x) => x.periodo === vc.desde)!, b = h.ciudad.find((x) => x.periodo === vc.hasta)!
    c.push({
      titulo: Math.abs(vc.anual_pct) < 1
        ? `En ${vc.anios} años el suelo de Quito casi no se movió`
        : `El suelo de Quito ${vc.anual_pct > 0 ? 'subió' : 'bajó'} ${dec(Math.abs(vc.anual_pct))} % al año desde ${vc.desde}`,
      texto:
        `La mediana de los terrenos que investigó el Municipio pasó de ${usd(a.mediana!)}/m² (${a.puntos.toLocaleString('es-EC')} puntos) ` +
        `a ${usd(b.mediana!)}/m² (${b.puntos.toLocaleString('es-EC')} puntos): ${vc.total_pct > 0 ? '+' : ''}${dec(vc.total_pct)} % en total, ` +
        `en dólares de cada año. Comprar suelo esperando que se valorice solo no está respaldado por el dato oficial: ` +
        `la ganancia tiene que venir de lo que se construye encima, no de esperar.`,
      fuente,
      tono: 'alerta',
      para: 'Dirección e inversionistas',
      cruzar: { texto: 'Factibilidad, para ver si el negocio cierra construyendo', href: '/municipio/factibilidad' },
    })
  }

  // Parroquias urbanas con medición al inicio y al final (≥ 30 puntos en las dos puntas).
  const con = h.parroquias
    .map((p) => ({ p, v: variacionAnual(p.serie) }))
    .filter((x) => x.v && (x.p.serie.filter((s) => s.mediana !== null && s.puntos >= MIN_PUNTOS_SUELO).pop()?.mediana || 0) >= PISO_SUELO)
  if (con.length >= 6) {
    const orden = [...con].sort((a, b) => b.v!.anual_pct - a.v!.anual_pct)
    const txt = (x: (typeof con)[number]) => `${x.p.parroquia} (${x.v!.anual_pct > 0 ? '+' : ''}${dec(x.v!.anual_pct)} % al año, ${x.v!.desde} a ${x.v!.hasta})`
    c.push({
      titulo: 'Dónde el suelo sí se movió, con respaldo de al menos 30 terrenos',
      texto:
        `Suben más rápido ${orden.slice(0, 3).map(txt).join(', ')}. Bajan ${orden.slice(-3).reverse().map(txt).join(', ')}. ` +
        `Una parroquia que sube año tras año tiene demanda de suelo real; una que baja avisa que el precio que pide ` +
        `un vendedor ahí probablemente no se sostiene.`,
      fuente: `${fuente}; solo parroquias urbanas (desde $${PISO_SUELO}/m²) con ${MIN_PUNTOS_SUELO} o más puntos en la primera y la última ronda comparadas (${con.length} parroquias)`,
      tono: 'oportunidad',
      para: 'Byron, al elegir dónde buscar terreno',
      cruzar: { texto: 'Oportunidades, para buscar lotes en esas parroquias', href: '/municipio/lotes' },
    })
  }

  const flojas = h.fuente.rondas.filter((r) => r.puntos < 500)
  c.push({
    titulo: 'Cómo leer esta serie sin engañarte',
    texto:
      `Cada ronda midió terrenos distintos, así que la mediana compara muestras, no el mismo lote en el tiempo. ` +
      (flojas.length ? `La ronda ${flojas.map((r) => `${r.periodo} (${r.puntos} puntos)`).join(' y ')} es muy chica y no se usa para concluir. ` : '') +
      `Una parroquia con menos de ${MIN_PUNTOS_SUELO} puntos en una ronda sale en gris: es un indicio. Y los valores van en dólares ` +
      `de cada año, sin descontar inflación.`,
    fuente,
    tono: 'dato',
    para: 'Quien vaya a usar esto frente a un cliente',
    cruzar: { texto: 'el valor oficial del bienio vigente, para ver el nivel de hoy', href: '/municipio/suelo' },
  })
  return c
}
