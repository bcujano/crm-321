// Marco legal del informe de valor (docs/09-marco-legal-avaluos.md §6). Todo lo que depende de QUIÉN firma vive aquí, no en la pantalla:
//  · Modo «corredor»: el entregable es una «Opinión de Valor Referencial de Mercado (OVR)». Nunca se llama avalúo, lleva el aviso legal (§6.2),
//    vigencia de 90 días y se CORTA (se deriva a un perito calificado) en los casos del §6.4.
//  · Modo «perito»: el entregable es un «Avalúo» y lleva los datos del firmante (entidad, registro, vigencia). El sistema NO verifica el registro:
//    lo declara quien firma.

export type ModoFirma = 'corredor' | 'perito'
export const ENTIDADES_PERITO = ['SB', 'SCVS', 'Judicatura'] as const
export type EntidadPerito = (typeof ENTIDADES_PERITO)[number]
export const DIAS_VIGENCIA_OVR = 90
/** Fecha de hoy en Quito (YYYY-MM-DD). `toISOString()` es UTC: a las 19:00 de Quito ya marca el día siguiente. */
export const hoyQuito = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })

/** Propósitos que ofrece la pantalla. `requiere_perito` sigue docs/09 §6.4 (puntos 1 a 5). */
export const PROPOSITOS: { texto: string; requiere_perito: boolean; motivo?: string }[] = [
  { texto: 'Referencia comercial para venta', requiere_perito: false },
  { texto: 'Referencia comercial para arriendo', requiere_perito: false },
  { texto: 'Negociación entre partes', requiere_perito: false },
  { texto: 'Uso interno de 321', requiere_perito: false },
  { texto: 'Crédito hipotecario, banco, cooperativa o BIESS', requiere_perito: true, motivo: 'el destino es un crédito o una garantía bancaria' },
  { texto: 'Proceso judicial, remate o divorcio', requiere_perito: true, motivo: 'el destino es un proceso judicial' },
  { texto: 'Partición o herencia', requiere_perito: true, motivo: 'es una partición, sucesión o herencia' },
  { texto: 'Aporte a compañía o estados financieros (NIIF)', requiere_perito: true, motivo: 'es un aporte a una compañía o un valor para estados financieros' },
  { texto: 'Aporte a compañía', requiere_perito: true, motivo: 'es un aporte a una compañía' },
  { texto: 'Expropiación o reclamo de avalúo municipal', requiere_perito: true, motivo: 'es una expropiación o un reclamo ante el Municipio' },
  { texto: 'Seguro, garantía o dación en pago', requiere_perito: true, motivo: 'es para un seguro, una garantía o una dación en pago' },
]

/** Tipologías que el doc 09 §6.4 punto 6 trata como atípicas (industrial, hotelero, agrícola, patrimonial, en planos o en construcción). */
export const TIPOLOGIAS_ATIPICAS = ['galpón', 'industrial', 'hotel', 'hotelero', 'agrícola', 'productivo', 'patrimonial']

const PATRON_PROPOSITO_PERITO = /cr[eé]dito|hipotec|banco|biess|cooperativa|judicial|juicio|remate|divorcio|partici[oó]n|herencia|sucesi[oó]n|aporte|niif|estados financieros|expropia|reclamo|seguro|garant[ií]a|daci[oó]n/i
const SIN_GRAVAMEN = /^\s*(ninguno|ninguna|no|sin grav[aá]men(es)?|libre( de grav[aá]men(es)?)?|no tiene|no hay)\s*[.!]*\s*$/i

export function requierePerito(e: { proposito?: string; tipologia?: string; avance_obra_pct?: number; comparables_validos?: number; usa_comparativo?: boolean; gravamenes?: string }): string[] {
  const motivos: string[] = []
  const prop = String(e.proposito || '')
  const conocido = PROPOSITOS.find((p) => p.texto === prop)
  if (conocido?.requiere_perito) motivos.push(conocido.motivo || 'el propósito lo exige')
  else if (!conocido && PATRON_PROPOSITO_PERITO.test(prop)) motivos.push('el propósito indicado lo exige')
  const tip = String(e.tipologia || '').toLowerCase()
  if (TIPOLOGIAS_ATIPICAS.some((t) => tip.includes(t))) motivos.push(`el inmueble es atípico (${e.tipologia})`)
  if (typeof e.avance_obra_pct === 'number' && e.avance_obra_pct < 100) motivos.push('el inmueble está en construcción')
  if (e.usa_comparativo && (e.comparables_validos ?? 0) < 3) motivos.push('hay menos de 3 comparables con fuente')
  const g = String(e.gravamenes || '').trim()
  if (g && !SIN_GRAVAMEN.test(g)) motivos.push('el propietario declara gravámenes, litigios o problemas de linderos o posesión')
  return motivos
}

/** Datos mínimos antes de emitir (docs/09 §6.5). Devuelve lo que falta, en palabras del usuario. */
export function datosFaltantes(e: { direccion?: string; codigo_catastral?: string | null; gravamenes?: string; propiedad_horizontal?: boolean | null; alicuota_pct?: number; fotos_reales?: boolean }): string[] {
  const falta: string[] = []
  if (!String(e.direccion || '').trim()) falta.push('la dirección del inmueble')
  if (!String(e.codigo_catastral || '').trim()) falta.push('el código catastral (o la clave catastral) del predio')
  if (!String(e.gravamenes || '').trim()) falta.push('la declaración del propietario sobre gravámenes, hipotecas o litigios (si no tiene, escribe «Ninguno»)')
  if (e.fotos_reales !== true) falta.push('la confirmación de que el expediente incluye fotos reales del inmueble (nunca imágenes inventadas)')
  if (e.propiedad_horizontal === true && !(Number(e.alicuota_pct) > 0)) falta.push('la alícuota, porque el predio está en propiedad horizontal')
  return falta
}

export type Firmante = { nombre?: string; entidad?: string; registro?: string; vigencia?: string }
export function validarFirmante(modo: ModoFirma, f: Firmante | null | undefined, hoy: string): string[] {
  if (modo !== 'perito') return []
  const errores: string[] = []
  if (!String(f?.nombre || '').trim()) errores.push('el nombre del perito')
  if (!ENTIDADES_PERITO.includes(f?.entidad as EntidadPerito)) errores.push('la entidad que lo calificó (Superintendencia de Bancos, de Compañías o Consejo de la Judicatura)')
  if (!String(f?.registro || '').trim()) errores.push('su número de registro')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(f?.vigencia || ''))) errores.push('la fecha hasta la que está vigente su calificación')
  else if (String(f?.vigencia) < hoy) errores.push('una calificación vigente: la fecha indicada ya venció')
  return errores
}

const ENTIDAD_LARGA: Record<string, string> = { SB: 'Superintendencia de Bancos', SCVS: 'Superintendencia de Compañías, Valores y Seguros', Judicatura: 'Consejo de la Judicatura' }

export function sumarDias(fechaISO: string, dias: number) {
  const d = new Date(`${fechaISO}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

/** Aviso legal obligatorio de la OVR: texto de docs/09 §6.2, no removible. */
export function avisoLegalOVR(empresa: { nombre: string; contacto?: string }) {
  return `> **AVISO LEGAL — LEER ANTES DE USAR ESTE DOCUMENTO**
> Este documento es una **Opinión de Valor Referencial de Mercado** elaborada por ${empresa.nombre} con fines exclusivamente comerciales y de orientación para la fijación de un precio de oferta.
> **NO es un avalúo.** No constituye un avalúo comercial, una tasación ni un informe pericial, y **no fue elaborado por un perito valuador calificado** por la Superintendencia de Bancos, la Superintendencia de Compañías, Valores y Seguros ni el Consejo de la Judicatura.
> **No es válido** para respaldar una garantía hipotecaria, un crédito con el BIESS o con una institución financiera, un proceso judicial, una partición o sucesión, un aporte en especie a una compañía, un trámite de seguros, una expropiación ni ningún efecto tributario.
> Se basa en información proporcionada por el propietario y en ofertas públicas del mercado vigentes a la fecha indicada, **sin inspección pericial estructural ni verificación de linderos, cabida, gravámenes o estado legal del inmueble**. El valor catastral municipal, si se cita, es **únicamente informativo**.
> El resultado se expresa como un **rango estimado**, no como un valor cierto, y **no garantiza** que el inmueble se venda o se arriende en ese monto ni en ningún plazo.
> Para cualquier uso legal, financiero, tributario o judicial se requiere **un avalúo elaborado por un perito calificado vigente**. ${empresa.nombre} puede referir peritos calificados.
> *Tratamiento de datos: Ley Orgánica de Protección de Datos Personales (R.O. 459, 26-05-2021). Responsable: ${empresa.nombre}.${empresa.contacto ? ` Para acceso, rectificación, oposición o eliminación de sus datos, comuníquese con ${empresa.contacto}.` : ''}*`
}

/** El mismo aviso sin marcas de markdown, para PDF y otros documentos de texto plano. */
export const avisoLegalPlano = (empresa: { nombre: string; contacto?: string }) =>
  avisoLegalOVR(empresa).replace(/^> ?/gm, '').replace(/\*\*/g, '').replace(/\*/g, '').split('\n').filter(Boolean)

/** Encabezado, aviso y pie del informe según quién firma. El título de una OVR nunca dice «avalúo». */
export function marcoInforme(e: { modo: ModoFirma; lugar: string; fecha: string; empresa: { nombre: string; contacto?: string }; responsable: string; firmante?: Firmante | null }) {
  if (e.modo === 'perito') {
    const f = e.firmante || {}
    return {
      titulo: `# Avalúo comercial · ${e.lugar}`,
      aviso: '',
      vigencia: null as string | null,
      pie: `*Avalúo elaborado por ${e.empresa.nombre}. Fecha: ${e.fecha}. Perito firmante: ${f.nombre} · registro ${ENTIDAD_LARGA[f.entidad || ''] || f.entidad} N.º ${f.registro}, calificación vigente hasta ${f.vigencia} (datos declarados por el firmante; el sistema no los verifica). Responsable técnico en el sistema: ${e.responsable}.*`,
    }
  }
  const vigencia = sumarDias(e.fecha, DIAS_VIGENCIA_OVR)
  return {
    titulo: `# Opinión de Valor Referencial de Mercado (OVR) · ${e.lugar}`,
    aviso: avisoLegalOVR(e.empresa),
    vigencia,
    pie: `*Opinión de valor referencial elaborada por ${e.empresa.nombre}. Fecha de emisión: ${e.fecha}. **Vigencia: ${DIAS_VIGENCIA_OVR} días, hasta el ${vigencia}.** Responsable: ${e.responsable}. No es un avalúo ni un informe pericial.*`,
  }
}
