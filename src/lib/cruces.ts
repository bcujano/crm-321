// CRUCE DE DATOS 321 · las cuentas que solo aparecen al juntar dos herramientas.
//
// Byron, 2026-09-27: «necesito un lugar para cruce de data, con criterios ya establecidos o
// científicamente o por fórmulas de cálculos en la industria inmobiliaria… y que me dirija aquí
// cuando alguna data me sugiera cruzar algo con algo, con la data ya cargada y los resultados en la
// pantalla».
//
// Reglas de este archivo:
//   · **Cada cruce lleva su fórmula escrita y su criterio de la industria, con la fuente.** Nada de
//     umbrales inventados: si un número decide algo, se dice de dónde sale ese número.
//   · **Ninguna cuenta la hace un modelo de lenguaje.** Todo es aritmética sobre datos que el CRM ya
//     tiene. Si falta un dato, el cruce lo dice y no rellena.
//   · Cada cruce declara los términos que usa para que la pantalla les ponga su icono de ayuda.
//
// Los cinco cruces salen de lo que el CRM ya mide: los leads (presupuesto, origen, cierres), el
// Index (venta y arriendo por zona), el Municipio (valor del suelo) y las tasas del Banco Central.

import type { Lectura } from './hoy-lectura'
import { SOURCE_LABELS, type Lead } from '@/types'
import { ticketDe, type PerfilDemanda } from './demanda'

export type { Lectura }

export type FilaCruce = {
  etiqueta: string
  /** Lo que se grafica. */
  valor: number
  /** Columnas extra que se muestran en la tabla, ya formateadas. */
  columnas: Record<string, string>
  /** verde = a favor, ambar = con reparo, rojo = no cumple el criterio, gris = solo informativo. */
  semaforo: 'verde' | 'ambar' | 'rojo' | 'gris'
}

export type Resultado = {
  filas: FilaCruce[]
  /** Unidad del eje del gráfico. */
  unidad: string
  /** Qué decide este cruce, escrito para el usuario. */
  conclusion: string
  /** Lo que el cruce NO puede responder, para que nadie lo use de más. */
  limite: string
  /** Avisos de datos que faltan. Se muestran en amarillo. */
  faltantes: string[]
}

export type Cruce = {
  id: string
  nombre: string
  pregunta: string
  /** La fórmula tal cual, para que se pueda auditar a mano. */
  formula: string
  /** El criterio con el que se pinta el semáforo, y de dónde sale ese criterio. */
  criterio: string
  fuente_criterio: string
  /** De dónde sale cada dato que entra. */
  entradas: string
  /** Términos del glosario que esta pantalla debe explicar con el icono de ayuda. */
  terminos: string[]
  calcular: (d: DatosCruce) => Resultado
}

export type DatosCruce = {
  sectores: { sector: string; tipo: string; precio_m2: number; muestras: number; fuente?: string; periodo?: string }[]
  leads: {
    total: number
    abiertos: number
    presupuesto_mediano: number | null
    presupuestos: number[]
    /** Un mismo presupuesto repetido muchas veces delata que la cartera viene de una sola campaña. */
    sesgo?: {
      valor: number; leads: number; porcentaje: number
      mediana_sin_ese_valor: number | null; leads_restantes: number
    } | null
    /** Demanda depurada por familia de producto. Ver `lib/demanda.ts`. */
    perfil?: PerfilDemanda | null
    porOrigen: { origen: string; leads: number; ganados: number; ingreso: number }[]
  }
  suelo: { nombre: string; valor_m2: number }[]
  tasas: { banca: number | null; biess: number | null }
  /**
   * El caso concreto que manda otra herramienta. Byron, 2026-09-27: «cruce de datos debe permitir
   * cruzar la data que cada otra herramienta sugiere». Consulta de predio manda el suelo y el COS de
   * ESE lote, el Index manda una zona, un lead manda su presupuesto. Cuando llega, el cruce agrega
   * la fila «Tu caso» arriba de todo y la compara contra el mercado, en vez de razonar con promedios.
   */
  contexto?: Contexto
}

export type Contexto = {
  /** Qué herramienta lo mandó, para decírselo al usuario en pantalla. */
  origen?: string
  etiqueta?: string
  presupuesto?: number
  suelo_m2?: number
  cos_total_pct?: number
  venta_m2?: number
  arriendo_m2?: number
}

// Debajo de este número de anuncios, una mediana de zona es un indicio, no una medición: no puede
// encabezar un ranking ni sostener una decisión sola. Lo destapó Byron el 2026-09-27 al ver que
// Quito Centro lideraba la rentabilidad con **8 anuncios** detrás.
export const MUESTRAS_MINIMAS = 30
/** Un dato es verificable cuando su fuente trae el enlace de dónde salió. */
export const tieneEnlace = (fuente?: string) => /https?:\/\//.test(String(fuente || ''))
/** Cómo de firme es un dato: sirve para no dejar que un indicio mande una conclusión. */
export function respaldo(s: { muestras?: number; fuente?: string }) {
  const n = Number(s.muestras) || 0
  const enlace = tieneEnlace(s.fuente)
  if (!enlace) return { firme: false, etiqueta: 'sin fuente verificable' }
  if (n === 0) return { firme: false, etiqueta: 'con fuente, sin n.º de anuncios' }
  if (n < MUESTRAS_MINIMAS) return { firme: false, etiqueta: `solo ${n} anuncios` }
  return { firme: true, etiqueta: `${n} anuncios` }
}

const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const dec = (n: number, d = 1) => n.toFixed(d).replace('.', ',')
/** Sin tildes y en minúscula: el Index guarda «cumbayá» y el Municipio «CUMBAYA». */
const norm = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
/** Las zonas se guardan en minúscula; en pantalla van con la inicial de cada palabra en mayúscula. */
const titulo = (s: string) => s.replace(/(^|\s)([a-záéíóúñ])/g, (_m, sep: string, letra: string) => sep + letra.toUpperCase())

// Las zonas del Index y las parroquias del Municipio no se llaman igual. Esto las empareja.
// Solo Quito: el valor oficial del suelo es del Municipio de Quito y no existe para otras ciudades.
const PARROQUIA_DE_ZONA: Record<string, string[]> = {
  'quito centro': ['centro historico', 'san juan', 'la libertad'],
  'quito norte': ['inaquito', 'kennedy', 'rumipamba', 'jipijapa'],
  'quito sur': ['la ecuatoriana', 'quitumbe', 'chillogallo'],
  'valle de los chillos': ['conocoto', 'amaguana', 'guangopolo'],
  cumbaya: ['cumbaya'],
  tumbaco: ['tumbaco'],
  puembo: ['puembo'],
  conocoto: ['conocoto'],
  calderon: ['calderon'],
  pifo: ['pifo'],
  tababela: ['tababela'],
  'san antonio': ['san antonio'],
  pomasqui: ['pomasqui'],
}
const FUERA_DE_QUITO = ['guayaquil', 'samborondon', 'cuenca', 'ambato', 'manta', 'santa cruz', 'galapagos', 'salinas', 'loja', 'machala']

function mediana(xs: number[]) {
  if (!xs.length) return 0
  const o = [...xs].sort((a, b) => a - b)
  const m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2
}

/** Cuota de un crédito francés: la fórmula que usa cualquier banco. */
export function cuotaFrancesa(monto: number, tasaAnualPct: number, anios: number) {
  const i = tasaAnualPct / 100 / 12
  const n = anios * 12
  if (i <= 0) return monto / n
  return (monto * i) / (1 - Math.pow(1 + i, -n))
}

// Superficies típicas del mercado de vivienda de Quito. Se usan solo para traducir metros a producto
// («con esto te alcanza una suite»), nunca para calcular un precio.
const PRODUCTOS: { nombre: string; m2: number }[] = [
  { nombre: 'casa de 3 dormitorios', m2: 120 },
  { nombre: 'departamento de 3 dormitorios', m2: 90 },
  { nombre: 'departamento de 2 dormitorios', m2: 70 },
  { nombre: 'suite', m2: 45 },
]
const productoPara = (m2: number) => PRODUCTOS.find((p) => m2 >= p.m2)?.nombre || 'menos que una suite'

export const CRUCES: Cruce[] = [
  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'ticket-vs-zona',
    nombre: 'Tu cliente contra el precio de cada zona',
    pregunta: '¿En qué zonas alcanza de verdad el presupuesto de tus clientes?',
    formula: 'metros alcanzables = presupuesto mediano de tus leads ÷ precio de venta por m² de la zona',
    criterio:
      'Los metros se traducen a producto con las superficies típicas de vivienda en Quito: suite 45 m², ' +
      '2 dormitorios 70 m², 3 dormitorios 90 m², casa 120 m². Verde si alcanza para 2 dormitorios o más, ' +
      'ámbar si solo para una suite, rojo si no alcanza ni eso.',
    fuente_criterio: 'Superficies de referencia del mercado de vivienda de Quito · precios por zona del Index 321',
    entradas: 'Presupuesto de tus leads abiertos (CRM) × precio de venta por m² de cada zona (Index 321)',
    terminos: ['presupuesto_mediano', 'precio_m2', 'ticket_mercado'],
    calcular: (d) => {
      const faltantes: string[] = []
      // Si otra pantalla mandó un presupuesto concreto (el de un lead, el precio de una ficha), ese
      // manda sobre la mediana de la cartera: la pregunta deja de ser «mi cliente típico» y pasa a
      // ser «este cliente».
      //
      // Y si la cartera está sesgada por una campaña —un mismo presupuesto repetido en media base—,
      // se usa la mediana SIN ese valor, porque la otra no mide capacidad de compra: mide el precio
      // del anuncio devuelto por quien hizo clic.
      // Este cruce compara contra el precio por m² de VIVIENDA TERMINADA, así que solo puede usar el
      // ticket de los leads que piden vivienda. Meter aquí a los de cargotectura —que preguntan por
      // una suite container de $23.000— es comparar dos productos distintos y concluir cualquier cosa.
      const viv = ticketDe(d.leads.perfil, 'vivienda')
      const cargo = ticketDe(d.leads.perfil, 'modular')
      const ticket = Number(d.contexto?.presupuesto) || viv?.ticket || 0
      if (!d.contexto?.presupuesto) {
        if (viv?.ticket) {
          faltantes.push(viv.calidad === 'mercado'
            ? `321 no tiene todavía presupuestos propios de vivienda suficientes: se usa el dato de mercado. ${viv.explicacion}`
            : `Se usa el ticket de los ${viv.leads} leads que piden vivienda (${viv.explicacion})`)
        } else if (viv) {
          faltantes.push(`No hay ticket de vivienda utilizable. ${viv.explicacion}`)
        }
        if (cargo?.leads) {
          faltantes.push(
            `Los ${cargo.leads} leads de cargotectura quedan fuera de este cruce a propósito: su presupuesto es el precio de ` +
            `una unidad modular y no se compara contra el m² de un departamento. Para ellos, el Simulador y el Catálogo 321.`,
          )
        }
        const camp = d.leads.perfil?.campana
        if (camp) {
          faltantes.push(
            `Ojo con el origen: ${camp.leads} leads (${camp.porcentaje} % de los que traen presupuesto) tienen exactamente ` +
            `${usd(camp.valor)}, que es el precio del producto de la campaña por la que entraron. Ese valor, y cualquier otro ` +
            `igual a un precio publicado, no se usa como presupuesto: es el anuncio repetido, no la capacidad del cliente.`,
          )
        }
      }
      const ventas = d.sectores.filter((s) => s.tipo === 'venta' && s.precio_m2 > 0)
      if (!ticket) faltantes.push('Ninguno de tus leads abiertos tiene presupuesto cargado, así que no hay con qué comparar.')
      if (!ventas.length) faltantes.push('El Index todavía no tiene precios de venta por zona.')
      const filas: FilaCruce[] = ventas
        .map((s) => {
          const m2 = ticket > 0 ? ticket / s.precio_m2 : 0
          const res = respaldo(s)
          return {
            etiqueta: titulo(s.sector),
            valor: Number(m2.toFixed(1)),
            semaforo: (m2 >= 70 ? 'verde' : m2 >= 45 ? 'ambar' : 'rojo') as FilaCruce['semaforo'],
            columnas: {
              'Precio m²': usd(s.precio_m2),
              'Te alcanza para': m2 > 0 ? `${dec(m2, 0)} m² · ${productoPara(m2)}` : 'sin dato',
              'Respaldo': res.etiqueta,
            },
          }
        })
        .sort((a, b) => b.valor - a.valor)
      const alcanzan = filas.filter((f) => f.semaforo === 'verde')
      return {
        filas,
        unidad: 'm² que compra tu cliente típico',
        conclusion: !ticket
          ? `Todavía no hay un ticket de vivienda utilizable: la cartera viene de una campaña de otro producto y los pocos ` +
            `presupuestos que quedan no alcanzan para una mediana. Este cruce se vuelve útil en cuanto entren leads de ` +
            `anuncios de vivienda o se confirme el presupuesto de los que ya están.`
          : ticket
          ? alcanzan.length
            ? `Con ${usd(ticket)}, que es lo que ${viv?.calidad === 'mercado' && !d.contexto?.presupuesto ? 'puede pagar un hogar típico de Quito' : 'tiene tu cliente típico'}, se compra un departamento de dos dormitorios o más ` +
              `en ${alcanzan.length} de ${filas.length} zonas. Ahí es donde conviene tener inventario y pautar: en el resto ` +
              `vas a competir por un producto que tu cliente no puede pagar, y eso se ve como «leads malos» cuando en realidad ` +
              `es oferta mal elegida.`
            : `Con ${usd(ticket)} no alcanza para un departamento de dos dormitorios en ninguna de las zonas medidas. Eso no ` +
              `significa que no haya negocio: significa que el producto correcto para esta cartera es suite, vivienda en las ` +
              `zonas de entrada o cargotectura, no departamento familiar.`
          : 'Falta cargar el presupuesto de los leads para poder hacer este cruce.',
        limite:
          'Compara contra el precio publicado por m² de vivienda terminada. No incluye descuentos de negociación, ni ' +
          'financiamiento, ni obra en planos, que es donde el mismo presupuesto rinde más. Y ojo con el origen de los leads: ' +
          'una cartera que viene de una campaña de un producto concreto devuelve el precio de ese producto, no la capacidad ' +
          'de compra del mercado. Un presupuesto de suite container no se compara contra el m² de un departamento.',
        faltantes,
      }
    },
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'rentabilidad-zona',
    nombre: 'Comprar para arrendar: dónde rinde',
    pregunta: '¿En qué zona conviene comprar para poner en arriendo?',
    formula:
      'rentabilidad bruta anual = (arriendo por m² al mes × 12) ÷ precio de venta por m². ' +
      'Años de repago = 100 ÷ rentabilidad bruta.',
    criterio:
      'En vivienda ecuatoriana una rentabilidad bruta sana va de 6 % a 9 % (repago de 11 a 17 años). ' +
      'Verde desde 8 %, ámbar entre 6 % y 8 %, rojo por debajo de 6 %. La «regla del 1 %» que se usa en ' +
      'Estados Unidos —renta mensual ≥ 1 % del precio, o sea 12 % bruto— prácticamente no se cumple aquí, ' +
      'y sirve solo como techo teórico.',
    fuente_criterio: 'Index 321 · misma cuenta que publican los índices de rentabilidad del sector',
    entradas: 'Precio de venta y precio de arriendo por m² de cada zona (Index 321)',
    terminos: ['rentabilidad_bruta', 'anios_repago', 'regla_uno_por_ciento'],
    calcular: (d) => {
      const faltantes: string[] = []
      const venta = new Map(d.sectores.filter((s) => s.tipo === 'venta' && s.precio_m2 > 0).map((s) => [norm(s.sector), s]))
      const arriendos = d.sectores.filter((s) => s.tipo === 'arriendo' && s.precio_m2 > 0)
      const sinPar = arriendos.filter((a) => !venta.has(norm(a.sector))).length
      if (sinPar) faltantes.push(`${sinPar} zona(s) tienen arriendo pero no precio de venta: no se puede calcular su rentabilidad.`)
      if (!arriendos.length) faltantes.push('El Index todavía no tiene precios de arriendo. Se cargan con el botón «Arriendos» del Index.')
      const filas: FilaCruce[] = arriendos
        .map((a) => {
          const v = venta.get(norm(a.sector))
          if (!v) return null
          const bruta = ((a.precio_m2 * 12) / v.precio_m2) * 100
          // El respaldo es el del dato más flojo de los dos: la rentabilidad no puede ser más firme
          // que el precio de venta o el de arriendo con los que se calculó.
          const rv = respaldo(v), ra = respaldo(a)
          const firme = rv.firme && ra.firme
          return {
            etiqueta: titulo(a.sector),
            valor: Number(bruta.toFixed(2)),
            // Sin respaldo suficiente no se pinta verde ni rojo: se deja en gris, que es «todavía no
            // se puede juzgar». Pintar de verde un indicio es invitar a invertir sobre nada.
            semaforo: (!firme ? 'gris' : bruta >= 8 ? 'verde' : bruta >= 6 ? 'ambar' : 'rojo') as FilaCruce['semaforo'],
            columnas: {
              'Venta m²': usd(v.precio_m2),
              'Arriendo m²/mes': '$' + dec(a.precio_m2, 2),
              'Se repaga en': dec(100 / bruta) + ' años',
              'Respaldo': firme ? `${rv.etiqueta} / ${ra.etiqueta}` : `⚠ ${!rv.firme ? 'venta: ' + rv.etiqueta : 'arriendo: ' + ra.etiqueta}`,
            },
          }
        })
        .filter(Boolean) as FilaCruce[]
      filas.sort((a, b) => b.valor - a.valor)
      // El caso concreto que mandó otra pantalla va primero, marcado, y no se mezcla con el ranking.
      const ctx = d.contexto
      if (Number(ctx?.venta_m2) > 0 && Number(ctx?.arriendo_m2) > 0) {
        const bruta = ((Number(ctx!.arriendo_m2) * 12) / Number(ctx!.venta_m2)) * 100
        filas.unshift({
          etiqueta: `▸ ${ctx!.etiqueta || 'Tu caso'}`,
          valor: Number(bruta.toFixed(2)),
          semaforo: (bruta >= 8 ? 'verde' : bruta >= 6 ? 'ambar' : 'rojo') as FilaCruce['semaforo'],
          columnas: {
            'Venta m²': usd(Number(ctx!.venta_m2)),
            'Arriendo m²/mes': '$' + dec(Number(ctx!.arriendo_m2), 2),
            'Se repaga en': dec(100 / bruta) + ' años',
            'Respaldo': `dato tuyo · ${ctx!.origen || 'otra pantalla'}`,
          },
        })
      }
      // La conclusión se apoya SOLO en zonas con respaldo suficiente. Antes, Quito Centro encabezaba
      // el ranking con 8 anuncios de venta detrás, y esa es justo la clase de número con el que
      // alguien compra un departamento y después se pregunta qué pasó.
      const conRespaldo = filas.filter((f) => f.semaforo !== 'gris')
      const flojas = filas.length - conRespaldo.length
      if (flojas) {
        faltantes.push(
          `${flojas} zona(s) tienen muy pocos anuncios detrás o una fuente sin enlace: salen en gris y no se usan para ` +
          `concluir nada. Aparecen igual porque esconder un dato flojo es peor que mostrarlo marcado.`,
        )
      }
      const mejor = conRespaldo[0]
      const peor = conRespaldo[conRespaldo.length - 1]
      return {
        filas,
        unidad: 'rentabilidad bruta anual (%)',
        conclusion: mejor && peor && mejor !== peor
          ? `Entre las zonas con respaldo suficiente, ${mejor.etiqueta} rinde ${dec(mejor.valor, 2)} % bruto y se repaga en ` +
            `${mejor.columnas['Se repaga en']}; ${peor.etiqueta}, ${dec(peor.valor, 2)} %. Son ` +
            `${dec(mejor.valor / Math.max(0.01, peor.valor))} veces de diferencia sobre la misma plata invertida. Para quien ` +
            `compra para arrendar, la zona pesa más que el inmueble: el mismo departamento en la zona equivocada tarda años ` +
            `de más en devolver la inversión.`
          : mejor
            ? `Solo ${mejor.etiqueta} tiene respaldo suficiente para concluir algo: rinde ${dec(mejor.valor, 2)} % bruto. ` +
              `Las demás zonas necesitan más anuncios detrás antes de poder compararlas.`
            : 'Ninguna zona tiene todavía respaldo suficiente para comparar rentabilidades: hacen falta más anuncios detrás de cada precio.',
        limite:
          'Es rentabilidad BRUTA: no descuenta alícuota, impuesto predial, mantenimiento, meses vacíos ni comisión de ' +
          'administración. La neta suele quedar entre 2 y 3 puntos por debajo.',
        faltantes,
      }
    },
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'suelo-vs-venta',
    nombre: 'El suelo contra el precio de venta',
    pregunta: '¿En qué zonas el precio del suelo todavía deja hacer un proyecto?',
    formula:
      'incidencia del suelo = (valor del suelo por m² ÷ edificabilidad aprovechable) ÷ precio de venta por m². ' +
      'La edificabilidad aprovechable es el COS total menos lo que no se vende.',
    criterio:
      'En la práctica del promotor, el suelo debe pesar entre 15 % y 20 % del precio de venta del m² terminado. ' +
      'Verde hasta 20 %, ámbar entre 20 % y 25 %, rojo por encima de 25 %: ahí el proyecto nace sin margen ' +
      'para absorber un atraso o una baja de precio.',
    fuente_criterio: 'Regla de incidencia del suelo del método residual · valores del Municipio de Quito e Index 321',
    entradas: 'Valor del suelo por zona (Municipio de Quito) × precio de venta por m² (Index 321)',
    terminos: ['incidencia_suelo', 'cos', 'metodo_residual'],
    calcular: (d) => {
      const faltantes: string[] = []
      // COS total de referencia para zona urbana consolidada. Es un supuesto declarado, no un dato:
      // el COS real de un lote sale de Consulta de predio y cambia de una manzana a otra.
      const COS_REFERENCIA = 3
      const EFICIENCIA_VENDIBLE = 0.8
      const ventas = d.sectores.filter((s) => s.tipo === 'venta' && s.precio_m2 > 0)
      if (!d.suelo.length) faltantes.push('No se pudo traer el valor del suelo del Municipio.')
      const fuera = ventas.filter((s) => FUERA_DE_QUITO.some((f) => norm(s.sector).includes(f)))
      if (fuera.length) {
        faltantes.push(
          `${fuera.length} zona(s) quedan fuera: el valor oficial del suelo lo publica el Municipio de Quito y no existe ` +
          `para ${fuera.map((f) => titulo(f.sector)).join(', ')}.`,
        )
      }
      const filas: FilaCruce[] = ventas
        .filter((s) => !FUERA_DE_QUITO.some((f) => norm(s.sector).includes(f)))
        .map((s) => {
          // Las zonas del Index y las parroquias del Municipio no se llaman igual: primero el alias,
          // y si no hay, se intenta por nombre. Sin coincidencia no se inventa: la zona no sale.
          const z = norm(s.sector)
          const alias = PARROQUIA_DE_ZONA[z] || []
          const candidatas = d.suelo.filter((x) =>
            alias.length ? alias.includes(norm(x.nombre)) : norm(x.nombre) === z || norm(x.nombre).includes(z) || z.includes(norm(x.nombre)),
          )
          // Con varias parroquias (p. ej. «Quito norte»), se usa la mediana de su valor de suelo.
          const valores = candidatas.map((x) => x.valor_m2).filter((v) => v > 0).sort((x, y) => x - y)
          const p = valores.length
            ? { valor_m2: valores[Math.floor(valores.length / 2)], nombre: candidatas.map((x) => x.nombre).join(', ') }
            : null
          if (!p || !(p.valor_m2 > 0)) return null
          const costoSueloPorM2Vendible = p.valor_m2 / (COS_REFERENCIA * EFICIENCIA_VENDIBLE)
          const incidencia = (costoSueloPorM2Vendible / s.precio_m2) * 100
          return {
            etiqueta: titulo(s.sector),
            valor: Number(incidencia.toFixed(1)),
            semaforo: (incidencia <= 20 ? 'verde' : incidencia <= 25 ? 'ambar' : 'rojo') as FilaCruce['semaforo'],
            columnas: {
              'Suelo m² (Municipio)': usd(p.valor_m2),
              'Venta m² terminado': usd(s.precio_m2),
              'Suelo por m² vendible': usd(costoSueloPorM2Vendible),
            },
          }
        })
        .filter(Boolean) as FilaCruce[]
      // Si Consulta de predio mandó el suelo y el COS de un lote concreto, se calcula con ESE COS,
      // que es el número bueno: el de referencia existe solo porque el COS cambia de manzana a manzana.
      const ctx = d.contexto
      if (Number(ctx?.suelo_m2) > 0) {
        const cos = Number(ctx?.cos_total_pct) > 0 ? Number(ctx!.cos_total_pct) / 100 : COS_REFERENCIA
        const zonaRef = ventas.find((v) => norm(v.sector) === norm(ctx?.etiqueta || '')) || ventas[0]
        if (zonaRef) {
          const costo = Number(ctx!.suelo_m2) / (cos * EFICIENCIA_VENDIBLE)
          const inc = (costo / zonaRef.precio_m2) * 100
          filas.unshift({
            etiqueta: `▸ ${ctx!.etiqueta || 'Este lote'}`,
            valor: Number(inc.toFixed(1)),
            semaforo: (inc <= 20 ? 'verde' : inc <= 25 ? 'ambar' : 'rojo') as FilaCruce['semaforo'],
            columnas: {
              'Suelo m² (Municipio)': usd(Number(ctx!.suelo_m2)),
              'Venta m² terminado': usd(zonaRef.precio_m2) + ` (${titulo(zonaRef.sector)})`,
              'Suelo por m² vendible': usd(costo) + (Number(ctx?.cos_total_pct) > 0 ? ` · COS real ${ctx!.cos_total_pct} %` : ''),
            },
          })
        }
      }
      // El caso propio siempre arriba, aunque el orden por valor lo mandaría al medio.
      filas.sort((a, b) => (a.etiqueta.startsWith('▸') ? -1 : b.etiqueta.startsWith('▸') ? 1 : a.valor - b.valor))
      const sinCoincidir = ventas.filter((s) => !FUERA_DE_QUITO.some((f) => norm(s.sector).includes(f))).length - filas.length
      if (sinCoincidir > 0) {
        faltantes.push(`${sinCoincidir} zona(s) de Quito no se pudieron emparejar con una parroquia del Municipio.`)
      }
      const viables = filas.filter((f) => f.semaforo === 'verde')
      return {
        filas,
        unidad: 'peso del suelo en el precio de venta (%)',
        conclusion: filas.length
          ? `Con una edificabilidad de referencia de 3 veces el terreno, el suelo pesa menos del 20 % del precio de venta en ` +
            `${viables.length} de ${filas.length} zonas: ahí un proyecto todavía cierra. Donde pasa del 25 %, o se compra el ` +
            `terreno más barato, o hay que vender más caro, o el negocio no existe. Este es el filtro que conviene pasar ` +
            `**antes** de enamorarse de un lote.`
          : 'Faltan datos para cruzar suelo con precio de venta.',
        limite:
          `Usa una edificabilidad de referencia de ${COS_REFERENCIA * 100} % y un 80 % de área vendible, porque el COS real ` +
          `cambia de una manzana a otra. Para un lote concreto, el número bueno sale de Consulta de predio y de Factibilidad.`,
        faltantes,
      }
    },
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'capacidad-compra',
    nombre: 'Cuánto puede pagar de verdad tu cliente',
    pregunta: '¿Qué cuota y qué ingreso necesita tu cliente típico para comprar?',
    formula:
      'cuota = monto × i ÷ (1 − (1 + i)^−n), con i = tasa anual ÷ 12 y n = plazo en meses (sistema francés, ' +
      'el que usan todos los bancos). Ingreso mínimo = cuota ÷ 0,30.',
    criterio:
      'La banca ecuatoriana no aprueba un crédito cuya cuota pase del 30 % al 40 % del ingreso familiar; ' +
      'el 30 % es el corte prudente. Se calcula con la tasa de la banca privada y con la del BIESS, que es ' +
      'la diferencia que más cambia la cuota de un comprador ecuatoriano.',
    fuente_criterio: 'Relación cuota/ingreso de la banca · tasas del Banco Central y del BIESS cargadas en el Index',
    entradas: 'Presupuesto mediano de tus leads (CRM) × tasas hipotecarias vigentes (Index 321)',
    terminos: ['cuota_ingreso', 'sistema_frances', 'tasa_hipotecaria'],
    calcular: (d) => {
      const faltantes: string[] = []
      const viv = ticketDe(d.leads.perfil, 'vivienda')
      const monto = Number(d.contexto?.presupuesto) || viv?.ticket || 0
      // Tasas de respaldo, medidas en septiembre de 2026 y registradas en la documentación del sistema.
      const banca = d.tasas.banca ?? 7.52
      const biess = d.tasas.biess ?? 2.99
      if (d.tasas.banca == null) faltantes.push('La tasa de la banca no está cargada en el Index: se usa 7,52 % (medición de septiembre de 2026).')
      if (d.tasas.biess == null) faltantes.push('La tasa del BIESS no está cargada en el Index: se usa 2,99 % (medición de septiembre de 2026).')
      if (!monto) faltantes.push('Ninguno de tus leads tiene presupuesto cargado.')
      if (!d.contexto?.presupuesto && viv) {
        faltantes.push(viv.ticket ? `Se calcula sobre el ticket de vivienda. ${viv.explicacion}` : viv.explicacion)
      }
      const ENTRADA = 0.3 // La banca financia hasta el 70 % del avalúo en vivienda.
      const financiado = monto * (1 - ENTRADA)
      const filas: FilaCruce[] = []
      for (const anios of [15, 20, 25]) {
        for (const [quien, tasa] of [['Banca', banca], ['BIESS', biess]] as [string, number][]) {
          const cuota = financiado > 0 ? cuotaFrancesa(financiado, tasa, anios) : 0
          const ingreso = cuota / 0.3
          filas.push({
            etiqueta: `${quien} · ${anios} años`,
            valor: Number(cuota.toFixed(0)),
            semaforo: 'gris',
            columnas: {
              'Tasa': dec(tasa, 2) + ' %',
              'Cuota mensual': usd(cuota),
              'Ingreso familiar necesario': usd(ingreso),
            },
          })
        }
      }
      const cuotaBanca = financiado > 0 ? cuotaFrancesa(financiado, banca, 20) : 0
      const cuotaBiess = financiado > 0 ? cuotaFrancesa(financiado, biess, 20) : 0
      return {
        filas,
        unidad: 'cuota mensual (US$)',
        conclusion: monto
          ? `Para comprar de ${usd(monto)} con el 30 % de entrada, la cuota a 20 años es ${usd(cuotaBanca)} con la banca y ` +
            `${usd(cuotaBiess)} con el BIESS: ${usd(cuotaBanca - cuotaBiess)} de diferencia **todos los meses**, por el mismo ` +
            `inmueble. Tu cliente necesita un ingreso familiar de ${usd(cuotaBanca / 0.3)} para que el banco le apruebe, y de ` +
            `${usd(cuotaBiess / 0.3)} si va por el BIESS. Preguntar si el comprador es afiliado al IESS cambia más el cierre ` +
            `que cualquier descuento que puedas dar.`
          : 'Falta cargar el presupuesto de los leads para poder hacer este cruce.',
        limite:
          'Asume 30 % de entrada y no incluye seguros de desgravamen e incendio, que suman entre 5 % y 10 % a la cuota. ' +
          'El BIESS exige afiliación e historial de aportes.',
        faltantes,
      }
    },
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'demanda-depurada',
    nombre: 'De dónde llegan tus leads y qué pide cada uno',
    pregunta: '¿Qué puede pagar cada tipo de cliente, y cuánto me puedo fiar de ese número?',
    formula:
      'Cada lead se clasifica por lo que pidió (modular, vivienda, compra y venta, arriendo, servicios) y de cada familia ' +
      'se toma la mediana del dato MÁS firme que exista: primero cotizaciones reales, luego presupuestos confirmados en ' +
      'conversación y al final los declarados al entrar, quitando los que repiten un precio publicado. Si 321 no llega al ' +
      'mínimo, vivienda usa el dato de mercado (capacidad de compra de un hogar de Quito, INEC y BCE).',
    criterio:
      'Un presupuesto solo se compara contra el precio del producto que esa persona pidió: nunca se promedian ' +
      'familias distintas. Hacen falta al menos 3 cotizaciones o 15 presupuestos limpios (sin ecos de precios publicados); ' +
      'con menos no se entrega cifra. Y si un mismo valor se repite en más de la cuarta parte de la cartera, ' +
      'se trata como precio de campaña y no como presupuesto.',
    fuente_criterio: 'Criterio de depuración del CRM 321, fijado el 2026-09-27',
    entradas: 'Origen, producto pedido, etapa, presupuesto declarado y monto cotizado de todos tus leads',
    terminos: ['sesgo_campana', 'presupuesto_mediano', 'tasa_cierre'],
    calcular: (d) => {
      const faltantes: string[] = []
      const perfil = d.leads.perfil
      if (!perfil) return { filas: [], unidad: '', conclusion: 'Sin datos de leads.', limite: '', faltantes }

      if (perfil.campana) {
        faltantes.push(
          `${perfil.campana.leads} leads (${perfil.campana.porcentaje} % de los que traen presupuesto) tienen exactamente ` +
          `${usd(perfil.campana.valor)}: es el precio del producto que promocionaba la campaña por la que entraron. Ese ` +
          `valor, y cualquier otro igual a un precio publicado, se descarta como presupuesto.`,
        )
      }

      const filas: FilaCruce[] = perfil.familias
        .filter((f) => f.leads > 0)
        .map((f) => ({
          etiqueta: f.nombre,
          valor: f.ticket || 0,
          semaforo: (f.calidad === 'cotizado' ? 'verde'
            : f.calidad === 'confirmado' ? 'ambar'
            : f.calidad === 'declarado' || f.calidad === 'mercado' ? 'gris' : 'rojo') as FilaCruce['semaforo'],
          columnas: {
            'Leads': String(f.leads),
            'Ticket': f.ticket ? usd(f.ticket) : 'sin cifra utilizable',
            'Calidad del dato': f.calidad === 'cotizado' ? 'cotizaciones reales'
              : f.calidad === 'confirmado' ? 'confirmado en conversación'
              : f.calidad === 'declarado' ? 'solo declarado al entrar'
              : f.calidad === 'mercado' ? `dato de mercado (${f.fuente.etiqueta})` : 'insuficiente',
            'Se compara contra': f.compara_con,
          },
        }))
        .sort((a, b) => Number(b.columnas['Leads']) - Number(a.columnas['Leads']))

      const firme = perfil.familias.find((f) => f.calidad === 'cotizado' || f.calidad === 'confirmado')
      const mayor = perfil.familias[0]
      return {
        filas,
        unidad: 'ticket por familia de producto (US$)',
        conclusion:
          `De ${perfil.total_leads} leads, ${perfil.con_presupuesto} traen presupuesto` +
          (perfil.leads_de_prueba ? ` (${perfil.leads_de_prueba} de prueba quedan fuera)` : '') + `. ` +
          (mayor ? `La mayoría pide ${mayor.nombre.toLowerCase()} (${mayor.leads} leads). ` : '') +
          (firme
            ? `El único ticket que se puede defender hoy es el de ${firme.nombre.toLowerCase()}: ${usd(firme.ticket || 0)}. `
            : `Ninguna familia tiene todavía un ticket defendible: lo que hay son presupuestos declarados al entrar, sin confirmar. `) +
          `Mezclar familias para sacar «el cliente promedio» es lo que rompe cualquier conclusión después: una suite ` +
          `container y un departamento no tienen el mismo cliente ni el mismo precio.`,
        limite:
          'Mide lo que el cliente DIJO que tiene, no lo que el banco le aprueba. El dato se vuelve firme cuando se ' +
          'emite una cotización: esa es la razón de cargar la cotización en el CRM aunque el cliente no cierre.',
        faltantes,
      }
    },
  },

  // ───────────────────────────────────────────────────────────────────────────
  {
    id: 'canal-rentable',
    nombre: 'Qué canal deja plata, no leads',
    pregunta: '¿Qué canal de captación termina en venta?',
    formula:
      'tasa de cierre del canal = negocios ganados ÷ leads del canal. ' +
      'Ingreso por lead = ingreso cerrado del canal ÷ leads del canal.',
    criterio:
      'Se compara el ingreso por lead, no la cantidad de leads: un canal que trae la mitad de gente pero ' +
      'cierra el doble rinde más por cada dólar de pauta. Verde si el canal supera el ingreso por lead ' +
      'promedio, rojo si trae volumen y no cierra nada.',
    fuente_criterio: 'Leads y cierres del propio CRM 321',
    entradas: 'Origen, etapa y monto cerrado de todos tus leads (CRM)',
    terminos: ['ingreso_por_lead', 'tasa_cierre', 'costo_por_lead'],
    calcular: (d) => {
      const faltantes: string[] = []
      const canales = d.leads.porOrigen.filter((o) => o.leads > 0)
      const ingresoTotal = canales.reduce((s, o) => s + o.ingreso, 0)
      const leadsTotal = canales.reduce((s, o) => s + o.leads, 0)
      if (!ingresoTotal) {
        faltantes.push(
          'Ningún lead ganado tiene monto cerrado, así que no se puede medir el ingreso por canal: se compara solo la tasa de cierre.',
        )
      }
      const promedio = leadsTotal > 0 ? ingresoTotal / leadsTotal : 0
      const ganadosTotal = canales.reduce((s, o) => s + o.ganados, 0)
      const filas: FilaCruce[] = canales
        .map((o) => {
          const porLead = o.leads > 0 ? o.ingreso / o.leads : 0
          const cierre = o.leads > 0 ? (o.ganados / o.leads) * 100 : 0
          return {
            etiqueta: o.origen,
            valor: Number((ganadosTotal === 0 ? o.leads : ingresoTotal ? porLead : cierre).toFixed(2)),
            // Sin ningún cierre en todo el CRM, ningún canal es mejor ni peor: todos van en gris.
            // Pintar de rojo a todos sugeriría que fallan, cuando lo que falta es historial.
            semaforo: (ganadosTotal === 0
              ? 'gris'
              : ingresoTotal
                ? porLead >= promedio && promedio > 0 ? 'verde' : porLead === 0 ? 'rojo' : 'ambar'
                : cierre > 0 ? 'verde' : 'rojo') as FilaCruce['semaforo'],
            columnas: {
              'Leads': String(o.leads),
              'Ganados': String(o.ganados),
              'Tasa de cierre': dec(cierre) + ' %',
              'Ingreso por lead': ingresoTotal ? usd(porLead) : 'sin monto cerrado',
            },
          }
        })
        .sort((a, b) => b.valor - a.valor)
      const mejor = filas[0]
      return {
        filas,
        unidad: ganadosTotal === 0 ? 'leads que entran por canal' : ingresoTotal ? 'ingreso por lead (US$)' : 'tasa de cierre (%)',
        conclusion: ganadosTotal === 0
          ? `Todavía no hay ningún negocio marcado como ganado, así que no se puede saber qué canal vende: lo único que se ` +
            `ve es por dónde entra la gente. Este cruce se vuelve útil en cuanto empiecen a cerrarse ventas en el CRM, y es ` +
            `el que después decide en qué canal poner la pauta.`
          : mejor
          ? ingresoTotal
            ? `«${mejor.etiqueta}» deja ${mejor.columnas['Ingreso por lead']} por cada lead que trae, contra ${usd(promedio)} ` +
              `de promedio. Ahí es donde rinde cada dólar de pauta. El canal que más leads trae casi nunca es el mismo, y ` +
              `repartir el presupuesto por cantidad de leads es la forma más común de pagar más por vender menos.`
            : `Por ahora solo se puede comparar la tasa de cierre, y «${mejor.etiqueta}» va adelante con ` +
              `${mejor.columnas['Tasa de cierre']}. Para saber cuál deja más plata hace falta llenar el monto al cerrar cada venta.`
          : 'Todavía no hay leads con origen registrado.',
        limite:
          'No incluye el gasto de publicidad de cada canal, así que mide el ingreso por lead, no el retorno. Con el gasto ' +
          'de Meta cargado, este mismo cruce da el costo de adquisición por cliente.',
        faltantes,
      }
    },
  },
]

export const cruce = (id: string) => CRUCES.find((c) => c.id === id)
