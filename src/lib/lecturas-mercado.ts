// Lecturas de MERCADO (Estudio ACM, Avalúos, Index 321) y del PANEL DE CONTROL.
//
// Mismas tres reglas que el resto (ver `lecturas.ts`): no repetir lo que ya está en pantalla, decir
// qué decisión sale, y con qué cruzarlo. **Ninguna la escribe un modelo de lenguaje.**
//
// La esencia de cada herramienta manda sobre lo que se dice:
//   · **ACM** responde «¿a qué precio sale esto al mercado?» → la lectura mira si el estudio se
//     apoya en datos propios o solo en internet, y si tu demanda cuadra con esa oferta.
//   · **Avalúos** responde «¿cuánto vale este bien?» → la lectura mira la calidad de la evidencia,
//     porque el avalúo lo firma Byron y un informe flojo es un riesgo suyo, no del sistema.
//   · **Index** es el termómetro → la lectura mira si está fresco y qué decisión permite hoy.
//   · **Panel** es la sala de máquinas → la lectura mira el gasto de IA y lo que está caído.

import type { Lectura } from './hoy-lectura'
import type { OpcionInversion } from './inversion'
import { MUESTRAS_MINIMAS as MIN } from './cruces'

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const dec = (n: number, d = 1) => n.toFixed(d).replace('.', ',')
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

// ─────────────────────────────────────────────────────────────────────────────
// ESTUDIO ACM · el informe ya está escrito. Aquí: cuánto se puede apoyar en él.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaAcm(estadistica: any, zona: string): Lectura[] {
  const c: Lectura[] = []
  if (!estadistica) return c

  const propias = Number(estadistica.fichas_crm) || 0
  const comparables = Number(estadistica.comparables) || 0
  const evidencia = propias + comparables

  // 1. La evidencia con la que se sostiene el estudio. Es lo primero que preguntará un cliente serio.
  c.push({
    titulo:
      evidencia >= 10
        ? 'Este estudio se sostiene con evidencia propia'
        : 'Este estudio se apoya casi solo en internet',
    texto:
      evidencia >= 10
        ? `Detrás del informe hay ${plural(propias, 'ficha propia', 'fichas propias')} y ${plural(comparables, 'comparable', 'comparables')} ` +
          `cargados en el CRM, además de la búsqueda con fuentes citadas. Con esa base el precio se puede defender frente a un ` +
          `propietario que dice que su casa vale más: no es una opinión, son operaciones concretas.`
        : `Solo hay ${plural(propias, 'ficha propia', 'fichas propias')} y ${plural(comparables, 'comparable', 'comparables')} en el CRM, ` +
          `así que el informe descansa sobre lo que se publica en internet. Sirve para orientar, no para cerrar una discusión de ` +
          `precio. Cada comparable que cargues sube el peso del siguiente estudio de esta zona.`,
    fuente: 'Fichas y comparables de la zona cargados en el CRM al momento del estudio',
    tono: evidencia >= 10 ? 'oportunidad' : 'alerta',
    para: 'Quien presenta el estudio al cliente',
    cruzar: { texto: 'Propiedades, para cargar lo que tengas de esa zona', href: '/properties' },
  })

  // 2. Oferta contra demanda propia: la brecha que decide qué producto sacar.
  const oferta = Number(estadistica.precio_m2_mediano_comparables || estadistica.precio_m2_mediano_crm) || 0
  // Solo el presupuesto depurado por producto (estudios desde el 2026-09-27). El de los estudios
  // anteriores es la mediana cruda, sesgada por la campaña de suites de $23.000.
  const presupuesto = estadistica.presupuesto_calidad ? Number(estadistica.presupuesto_mediano_leads) || 0 : 0
  if (oferta > 0 && presupuesto > 0) {
    const m2 = presupuesto / oferta
    c.push({
      titulo: m2 >= 70 ? 'Tu demanda cuadra con esta zona' : 'Tu demanda no llega al precio de esta zona',
      texto:
        `El m² se está ofertando a ${usd(oferta)} y tus leads de esta zona tienen ${usd(presupuesto)}: alcanzan ` +
        `${dec(m2, 0)} m². ` +
        (m2 >= 70
          ? `Da para un departamento familiar, así que la gente que ya tienes puede comprar aquí: vale la pena inventario y pauta en esta zona.`
          : `Da para una suite o menos. O se busca producto más pequeño, o se trabaja otra zona, o se cambia el perfil de cliente ` +
            `al que le hablas. Insistir con el producto grande en esta zona es gastar pauta en gente que no puede comprarlo.`),
      fuente: 'Precio por m² del estudio contra el presupuesto de tus leads de esa zona',
      tono: m2 >= 70 ? 'oportunidad' : 'alerta',
      para: 'Dirección y marketing',
      cruzar: { texto: 'el precio de todas las zonas, para ver dónde sí alcanza', href: '/cruce?c=ticket-vs-zona' },
    })
  }

  // 3. Dispersión: un rango ancho significa que el «precio de la zona» no existe.
  const rango = estadistica.rango_m2
  if (Array.isArray(rango) && rango.length === 2 && rango[0] > 0) {
    const veces = rango[1] / rango[0]
    if (veces >= 2) {
      c.push({
        titulo: 'En esta zona no hay un solo precio',
        texto:
          `Los precios por m² van de ${usd(rango[0])} a ${usd(rango[1])}: ${dec(veces)} veces de diferencia dentro de la misma ` +
          `zona${zona ? ` (${zona})` : ''}. Cuando pasa esto, hablar del «precio de la zona» no sirve para nada: lo que manda es ` +
          `el estado, el piso, el año y la calle. Para fijar un precio hay que comparar contra inmuebles del mismo tipo, no contra la mediana.`,
        fuente: 'Rango de precios por m² de las fichas y comparables del estudio',
        tono: 'alerta',
        para: 'Quien fija el precio de venta',
        cruzar: { texto: 'Avalúos, que compara contra inmuebles equivalentes uno a uno', href: '/mercado/avaluo' },
      })
    }
  }

  // 4. Leads calientes en la zona: la razón por la que este estudio importa hoy.
  const calientes = Number(estadistica.leads_calientes) || 0
  if (calientes > 0) {
    c.push({
      titulo: 'Este estudio tiene con quién usarse ya',
      texto:
        `${plural(calientes, 'lead caliente está', 'leads calientes están')} buscando en esta zona ahora mismo. Un estudio de ` +
        `mercado recién hecho es la mejor excusa para volver a escribirles: no es «te escribo para ver si seguís interesado», ` +
        `es «acabo de medir tu zona y esto es lo que está pasando».`,
      fuente: 'Leads de la zona calificados como calientes',
      tono: 'oportunidad',
      para: 'El agente que los atiende',
      cruzar: { texto: 'Leads, para filtrarlos y escribirles hoy', href: '/leads' },
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// AVALÚOS · el informe lo firma Byron. Aquí: qué tan sólido es lo que va a firmar.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaAvaluo(a: any): Lectura[] {
  const c: Lectura[] = []
  const av = a?.avaluo || a
  if (!av) return c

  const res = av.resultados || {}
  const comparables = Number(res.comparativo?.comparables?.length ?? 0)
  const confianza = Number(av.confianza ?? a?.control?.confianza ?? 0)
  // El coeficiente de variación de los comparables ES la dispersión: qué tanto se separan entre sí.
  const dispersion = Number(res.comparativo?.coef_variacion ?? NaN)
  const metodos: any[] = res.conciliacion?.ponderacion || []
  const activos = metodos.filter((m) => Number(m?.peso) > 0)

  // 1. Los comparables son lo que hace defendible un avalúo. Es un requisito, no una preferencia.
  if (comparables > 0 || metodos.length) {
    const suficientes = comparables >= 3
    c.push({
      titulo: suficientes ? 'Tienes los comparables mínimos para firmar' : 'Faltan comparables para firmar tranquilo',
      texto: suficientes
        ? `El informe se apoya en ${comparables} inmuebles comparables. Tres es el mínimo que exige el estándar pericial ` +
          `ecuatoriano cuando hay mercado, y es lo primero que revisa quien cuestiona un avalúo. Con esta base, la conversación ` +
          `pasa del «yo creo» al «esto es lo que se está vendiendo».`
        : `Hay ${comparables} comparable(s) y el estándar pericial pide al menos tres cuando existe mercado. Con menos, el ` +
          `informe debe decir expresamente que los comparables son escasos, y el peso debería moverse hacia el método de costo. ` +
          `Firmar un comparativo con dos referencias es asumir un riesgo personal.`,
      fuente: 'Comparables cargados en este avalúo · criterio del reglamento pericial ecuatoriano',
      tono: suficientes ? 'oportunidad' : 'alerta',
      para: 'Byron, que firma el informe',
    })
  }

  // 2. Dispersión alta: los comparables no se parecen entre sí y el promedio no significa nada.
  if (Number.isFinite(dispersion) && dispersion > 0) {
    const alta = dispersion > 20
    c.push({
      titulo: alta ? 'Tus comparables no se parecen entre sí' : 'Los comparables son consistentes',
      texto: alta
        ? `La dispersión entre comparables es de ${dec(dispersion)} %. Por encima del 20 % significa que estás comparando ` +
          `inmuebles que en realidad no son equivalentes: distinto estado, distinto piso o distinta calle. Ajustar bien los ` +
          `factores de homologación o cambiar un comparable mueve el valor final más que cualquier otra decisión del informe.`
        : `La dispersión entre comparables es de ${dec(dispersion)} %, dentro de lo razonable. Eso le da solidez al valor: ` +
          `los inmuebles que estás comparando sí son equivalentes.`,
      fuente: 'Dispersión de los precios homologados de los comparables',
      tono: alta ? 'alerta' : 'oportunidad',
      para: 'Quien arma el informe',
    })
  }

  // 3. Un solo método con todo el peso: el resultado depende de un solo supuesto.
  if (activos.length === 1) {
    c.push({
      titulo: 'Todo el valor depende de un solo método',
      texto:
        `Solo un método tiene peso, así que el valor final se mueve entero si cambia un supuesto de ese método. Cuando hay ` +
        `información para dos, conciliarlos protege el informe: si el comparativo y el de costo llegan a valores parecidos, ` +
        `el resultado se defiende solo; si se contradicen, esa diferencia es justamente lo que hay que explicar.`,
      fuente: 'Pesos asignados a cada método de valuación en este avalúo',
      tono: 'dato',
      para: 'Byron, antes de emitir',
    })
  }

  // 4. La confianza que calcula el propio motor.
  if (confianza > 0) {
    const baja = confianza < 60
    c.push({
      titulo: baja ? 'Este informe sale con confianza baja' : 'Este informe sale con buena confianza',
      texto: baja
        ? `El motor calcula ${confianza} % de confianza, mirando cuántos comparables hay, cuánto se parecen y qué tanto ` +
          `coinciden los métodos. Por debajo del 60 %, conviene entregar el valor como **rango** y dejar por escrito qué ` +
          `información falta: es lo que separa un informe prudente de uno que se cae cuando lo revisan.`
        : `El motor calcula ${confianza} % de confianza: hay comparables suficientes, se parecen entre sí y los métodos no se ` +
          `contradicen. Es un informe que aguanta una revisión.`,
      fuente: 'Control de calidad del motor de avalúos: comparables, dispersión y diferencia entre métodos',
      tono: baja ? 'alerta' : 'oportunidad',
      para: 'Byron',
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// INDEX 321 · ya tiene sus conclusiones. Aquí: qué decisión permite y cuándo deja de servir.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaIndex(d: any): Lectura[] {
  const c: Lectura[] = []
  if (!d) return c

  const sectores: any[] = d.sectores || []
  const venta = sectores.filter((s) => s.tipo === 'venta' && s.precio_m2 > 0)
  const arriendo = sectores.filter((s) => s.tipo === 'arriendo' && s.precio_m2 > 0)
  const frescura: any[] = d.frescura || []
  const vencidos = frescura.filter((f) => f.estado === 'vencido' || f.vencido)

  // 1. Para qué sirve tener esto medido. Es el argumento comercial del Index.
  if (venta.length) {
    c.push({
      titulo: 'Esto es lo que puedes llevar a una reunión',
      texto:
        `Hay ${plural(venta.length, 'zona medida', 'zonas medidas')} en venta y ${arriendo.length} en arriendo, cada una con su ` +
        `fuente. Frente a un inversionista, la diferencia entre «yo creo que esa zona está subiendo» y un número con origen ` +
        `verificable es la diferencia entre una opinión y una asesoría. Es también lo que permite decirle a un propietario que ` +
        `su precio está fuera de mercado sin discutir.`,
      fuente: 'Zonas con precio de venta y de arriendo cargadas en el Index',
      tono: 'oportunidad',
      para: 'Byron, en reuniones con inversionistas y propietarios',
      cruzar: { texto: 'la rentabilidad de cada zona, para saber dónde conviene comprar', href: '/cruce?c=rentabilidad-zona' },
    })
  }

  // 2. Lo que falta medir: sin arriendo no hay rentabilidad, que es lo que busca un inversionista.
  if (venta.length > arriendo.length) {
    c.push({
      titulo: 'A algunas zonas les falta el arriendo',
      texto:
        `${venta.length - arriendo.length} zona(s) tienen precio de venta pero no de arriendo, y sin las dos cosas no se puede ` +
        `calcular rentabilidad. Justamente la rentabilidad es lo que pregunta un inversionista antes que nada. El botón ` +
        `«Arriendos» de esta pantalla completa el dato por zona, y cuesta unos centavos por zona.`,
      fuente: 'Zonas del Index con venta pero sin arriendo medido',
      tono: 'dato',
      para: 'Quien mantiene el Index',
    })
  }

  // 3. Frescura: un número viejo presentado como actual es peor que no tenerlo.
  if (vencidos.length) {
    c.push({
      titulo: 'Hay bloques vencidos: no los presentes como actuales',
      texto:
        `${plural(vencidos.length, 'bloque está', 'bloques están')} fuera de su ventana de actualización (${vencidos.map((v: any) => v.bloque).join(', ')}). ` +
        `Un dato viejo presentado como de hoy es el error que más caro sale frente a un cliente, porque destruye la confianza en ` +
        `todo el resto del informe. O se actualiza antes de la reunión, o se dice la fecha del dato al presentarlo.`,
      fuente: 'Semáforo de frescura de cada bloque del Index',
      tono: 'alerta',
      para: 'Quien vaya a usar el Index hoy',
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// PANEL DE CONTROL · ya muestra métricas e incidencias. Aquí: qué exige una decisión hoy.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaPanel(d: any): Lectura[] {
  const c: Lectura[] = []
  if (!d) return c

  // 1. Servicios caídos: mientras estén abajo, el trabajo automático no ocurre y nadie avisa.
  const caidos = (d.salud || []).filter((x: any) => !x.ok)
  if (caidos.length) {
    c.push({
      titulo: 'Hay partes del sistema que no están trabajando',
      texto:
        `${caidos.map((x: any) => x.nombre).join(', ')}. Mientras estén abajo, lo que esa parte hace sola —contestar, hacer ` +
        `seguimiento, publicar— simplemente no ocurre, y no hay ninguna otra alarma que te lo diga. Lo caro no es la caída: es ` +
        `enterarse una semana después, cuando ya se perdieron los leads de esos días.`,
      fuente: 'Chequeo en vivo de cada servicio del sistema',
      tono: 'alerta',
      para: 'Dirección, antes de asumir que todo corrió',
    })
  }

  // 2. El gasto de IA: es el único costo que puede cortar el servicio solo.
  const costos = d.costos
  if (costos?.tope) {
    const proyeccion = Number(costos.proyeccion_mes) || 0
    const pasa = proyeccion > costos.tope
    c.push({
      titulo: pasa ? 'El gasto de IA va a pasarse del tope este mes' : 'El gasto de IA va dentro del tope',
      texto: pasa
        ? `Al ritmo de lo que va del mes, se cerraría en ${usd(proyeccion)} contra un tope de ${usd(costos.tope)}. Al llegar al ` +
          `tope los agentes dejan de responder: no se degradan, se apagan. Hay tiempo para decidir con calma si se sube el tope ` +
          `o se apaga lo que menos se usa; decidirlo el día que se corte es peor.`
        : `Al ritmo de lo que va del mes, se cerraría en ${usd(proyeccion)} de ${usd(costos.tope)}. El tope existe para que una ` +
          `automatización que se dispara no se lleve el presupuesto sin avisar, y ahora mismo no está en riesgo.`,
      fuente: 'Gasto de IA acumulado del mes, proyectado al cierre contra el tope configurado',
      tono: pasa ? 'alerta' : 'dato',
      para: 'Dirección',
    })

    // 3. Dónde se va la plata de IA: sirve para recortar sin apagar lo que vende.
    const top = (costos.por_modulo || [])[0]
    if (top && Number(top.costo) > 0 && Number(costos.gasto_mes) > 0) {
      const share = (Number(top.costo) / Number(costos.gasto_mes)) * 100
      c.push({
        titulo: 'Dónde se va el gasto de IA',
        texto:
          `«${top.modulo}» concentra el ${dec(share, 0)} % del gasto del mes (${usd(top.costo)}). Si hubiera que recortar, ese ` +
          `es el sitio donde un ajuste se nota; recortar en el resto casi no cambia el total. Y si ese módulo es el que trae ` +
          `ventas, entonces no es gasto: es el más barato que tienes.`,
        fuente: 'Gasto de IA del mes repartido por módulo',
        tono: 'dato',
        para: 'Dirección',
      })
    }
  }

  // 4. Incidencias: ya se listan con su solución; la lectura dice cuánto pesa lo acumulado.
  const inc = (d.incidencias || []).filter((x: any) => x.nivel === 'alta')
  if (inc.length >= 3) {
    c.push({
      titulo: 'Se están acumulando incidencias graves',
      texto:
        `Hay ${inc.length} incidencias de nivel alto abiertas a la vez. Cada una por separado parece menor; juntas significan ` +
        `que el sistema está trabajando a medias y que los números de las otras pantallas ya no son del todo confiables. ` +
        `Conviene cerrar estas antes de tomar decisiones grandes con los datos del CRM.`,
      fuente: 'Incidencias de nivel alto detectadas por el propio sistema',
      tono: 'alerta',
      para: 'Dirección',
    })
  }

  return c
}

// ─────────────────────────────────────────────────────────────────────────────
// SIMULADOR DE INVERSIÓN (D2) · la tabla ya dice cuánto da cada zona. Aquí: cuál sostiene una decisión.
// ─────────────────────────────────────────────────────────────────────────────
export function lecturaInversion(monto: number, o: OpcionInversion[]): Lectura[] {
  const c: Lectura[] = []
  if (!o.length) return c
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
  const medidas = o.filter((x) => x.medida)
  const fuente = 'Index 321: precio de venta y de arriendo por m² de cada zona, con su fuente; rentabilidad = arriendo × 12 ÷ precio'
  if (medidas.length) {
    const m = medidas[0]
    c.push({
      titulo: `Con dato firme, la mejor opción es ${cap(m.zona)}: ${dec(m.bruta_pct, 2)} % bruto al año`,
      texto:
        `Con ${usd(monto)} compras unos ${dec(m.m2, 0)} m² a ${usd(m.venta_m2)}/m² y, arrendados a $${dec(m.arriendo_m2, 2)}/m² al mes, ` +
        `rinden cerca de ${usd(m.renta_mensual)} mensuales: la compra se repaga en ${dec(m.anios_repago)} años de arriendo. ` +
        (medidas.length === 1 ? `Es la única zona de la tabla` : `Es la mejor de ${medidas.length} zonas`) + ` con ${MIN} o más anuncios y enlace a la fuente tanto en la venta como en el arriendo.`,
      fuente, tono: 'oportunidad', para: 'Inversionistas y Dirección',
      cruzar: { texto: 'el cruce de rentabilidad, para compararla con el criterio de la industria', href: '/cruce?c=rentabilidad-zona' },
    })
  }
  const indicios = o.filter((x) => !x.medida)
  const top = indicios.sort((a, b) => b.bruta_pct - a.bruta_pct)[0]
  if (!medidas.length) {
    c.push({
      titulo: 'Ninguna zona tiene todavía un arriendo medido con respaldo',
      texto:
        `Las ${o.length} zonas tienen precio de venta, pero su arriendo sale de pocos anuncios o no tiene enlace a la fuente. ` +
        `La tabla sirve para ordenar zonas, no para prometer una rentabilidad: la cifra más alta (${cap(top.zona)}, ` +
        `${dec(top.bruta_pct, 2)} %) se apoya en ${plural(top.muestras_arriendo, 'anuncio', 'anuncios')} de arriendo. ` +
        `Antes de presentarla a un inversionista, consigue comparables reales de arriendo en esa zona.`,
      fuente: `${fuente}. Mínimo: ${MIN} anuncios y enlace, en venta y en arriendo`,
      tono: 'alerta', para: 'Quien vaya a presentar esto a un inversionista',
      cruzar: { texto: 'el Index, para ver de dónde sale cada precio', href: '/mercado/index' },
    })
  } else if (top && top.bruta_pct > medidas[0].bruta_pct) {
    c.push({
      titulo: 'Las rentabilidades más altas son indicios, no mediciones',
      texto:
        `${cap(top.zona)} marca ${dec(top.bruta_pct, 2)} %, pero su arriendo sale de ${plural(top.muestras_arriendo, 'anuncio', 'anuncios')} ` +
        `y su venta de ${plural(top.muestras_venta, 'anuncio', 'anuncios')}. De ${o.length} zonas, ${plural(medidas.length, 'tiene', 'tienen')} ` +
        `respaldo suficiente (${MIN} anuncios y enlace). Antes de recomendar una zona por su rentabilidad, pide comparables reales de arriendo en esa zona.`,
      fuente: `${fuente}. Mínimo: ${MIN} anuncios en venta y en arriendo`,
      tono: 'alerta', para: 'Quien vaya a presentar esto a un inversionista',
      cruzar: { texto: 'el Index, para ver de dónde sale cada precio', href: '/mercado/index' },
    })
  }
  c.push({
    titulo: 'Bruto no es lo que llega al bolsillo',
    texto:
      `Esta rentabilidad no descuenta los meses sin inquilino, la alícuota, el predial, el mantenimiento ni los gastos de compra ` +
      `(escrituras e impuestos). Sirve para comparar zonas entre sí; para una decisión, resta esos costos del caso concreto.`,
    fuente: 'Definición de rentabilidad bruta usada por el Index y por los índices de los portales',
    tono: 'dato', para: 'Inversionistas',
    cruzar: { texto: 'Factibilidad, si la idea es construir en vez de comprar hecho', href: '/municipio/factibilidad' },
  })
  return c
}
