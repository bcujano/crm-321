// Avalúos 321: cálculo determinístico configurable + memoria técnica redactada por IA + verificación.
// El avalúo lo firma el técnico responsable (Byron o su perito): el sistema calcula y documenta, no opina solo.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { CONFIG_POR_DEFECTO, ErrorAvaluo, HEIDECKE, MOTOR_VERSION, conciliar, metodoComparativo, metodoCosto, metodoRenta, metodoResidual, huellaMotor, pesosEfectivos, supuestosUsados, valorRealizacion, verificar, type Sujeto } from '@/lib/avaluo'
import { validarEntrada } from '@/lib/avaluo-validar'
import { ocultarTitularNatural, puedeVerTitularNatural } from '@/lib/titular-catastro'
import { datosFaltantes, hoyQuito, marcoInforme, requierePerito, validarFirmante, type ModoFirma } from '@/lib/avaluo-legal'
import { hashContenido, integridad, permiteAnular, permiteFirmar } from '@/lib/avaluo-firma'
import { SECCIONES_OBLIGATORIAS, armarPayloadMemoria, cifrasNoRespaldadas, seccionesFaltantes } from '@/lib/avaluo-memoria'
import { esDeOtraEmpresa } from '@/lib/empresa-sesion'
import { edificabilidad, normativaPredio } from '@/lib/geoquito'
import { EMPRESA } from '@/lib/empresa'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 300
const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
const m2 = (n: number | null | undefined) => (n || n === 0 ? Number(n).toLocaleString('es-EC', { maximumFractionDigits: 2 }) + ' m²' : '—')
const o = (v: unknown, sufijo = '') => (v === null || v === undefined || v === '' ? '—' : `${v}${sufijo}`)

/** Tabla de la normativa municipal, tal como la exige el formato del avalúo profesional. */
function tablaNormativa(nv: any, cap: any) {
  if (!nv) return ''
  const z = nv.zonificacion, r = z.retiros, vm = nv.valoracion_municipal, ct = nv.catastro
  return `
## 3. Normativa municipal del predio
> Fuente: ${nv.fuente.nombre}. Consultado el ${new Date(nv.consultado_en).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil' })}.

| Parámetro | Valor |
|---|---|
| Zonificación (PUOS) | ${o(z.codigo)} ${z.codigo_corto ? `(${z.codigo_corto})` : ''} |
| Clasificación del suelo | ${o(z.clasificacion)}${z.subclasificacion ? ` · ${z.subclasificacion}` : ''} |
| Uso principal | ${o(z.uso_principal || z.uso_general)} |
| Tratamiento urbanístico (PUGS 2024) | ${o(z.tratamiento)}${z.pit ? ` · PIT ${z.pit}` : ''} |
| Forma de ocupación | ${o(z.forma_ocupacion)} |
| COS en planta baja | ${o(z.cos_pb_pct, ' %')} |
| COS total (CUS) | ${o(z.cos_total_pct, ' %')} |
| Número de pisos | ${o(z.pisos_maximos)} |
| Altura máxima | ${o(z.altura_maxima_m, ' m')} |
| Retiros (frontal / lateral / posterior) | ${r.frontal !== null ? `${r.frontal} / ${r.lateral} / ${r.posterior} m (leídos del código del Municipio «${o(r.crudo)}»; verificar con el IRM)` : o(r.crudo)} |
| Distancia entre bloques | ${o(z.distancia_entre_bloques_m, ' m')} |
| Lote mínimo | ${o(z.lote_minimo_m2, ' m²')} |
| Frente mínimo | ${o(z.frente_minimo_m, ' m')} |
| Administración zonal | ${o(z.administracion_zonal)} |
${z.maxima_pugs ? `| Edificabilidad máxima (PUGS 2024) | ${o(z.maxima_pugs.codigo)} · ${o(z.maxima_pugs.pisos)} pisos · COS PB ${o(z.maxima_pugs.cos_pb_pct, ' %')} |` : ''}
${cap ? `
**Capacidad edificatoria del lote** (${m2(cap.area_terreno_m2)}): huella en planta baja ${m2(cap.area_planta_baja_m2)} · área computable máxima ${m2(cap.area_computable_m2)} · área bruta estimada ${m2(cap.area_bruta_estimada_m2)} (computable + ~25 % de circulación y no computable).
` : ''}
${vm ? `
### 3.1 Valoración municipal del suelo (AIVA ${vm.bienio})
Área de intervención valorativa **${o(vm.aiva)}** (código ${o(vm.codigo_aiva)}), parroquia ${o(vm.parroquia)}.
Valor municipal del suelo: **${usd(vm.valor_m2_suelo)} por m²**. Lote tipo del sector: ${o(vm.lote_tipo.frente_m, ' m')} de frente × ${o(vm.lote_tipo.fondo_m, ' m')} de fondo (${m2(vm.lote_tipo.area_m2)}).
` : ''}
${ct ? `
### 3.2 Ficha catastral
| Dato | Valor |
|---|---|
| Clave catastral | ${o(ct.clave_catastral)} |
| Parroquia | ${o(ct.parroquia)} |
| Área de terreno (escritura) | ${m2(ct.area_terreno_escritura_m2)} |
| Área de construcción | ${m2(ct.area_construccion_m2)} |
| Frente | ${o(ct.frente_m, ' m')} |
| Destino económico | ${o(ct.destino_economico)} |
| Régimen | ${ct.regimen_propiedad_horizontal === null || ct.regimen_propiedad_horizontal === undefined ? 'No consta en el catastro' : ct.regimen_propiedad_horizontal ? 'Propiedad horizontal' : 'Unipropiedad'}${ct.derechos_y_acciones ? ' · **derechos y acciones**' : ''} |
| Avalúo municipal terreno | ${usd(ct.avaluo_municipal.terreno || 0)} |
| Avalúo municipal construcción | ${usd(ct.avaluo_municipal.construccion || 0)} |
| **Avalúo municipal total** | **${usd(ct.avaluo_municipal.total || 0)}** |

*El avalúo municipal se incluye únicamente como dato informativo, conforme a la norma de la Superintendencia de Bancos (Libro I, Título XVII, Cap. IV, Anexo 1, numeral 2.2). Su finalidad es tributaria (COOTAD Art. 495) y no reemplaza al avalúo comercial.*
` : ''}
${(nv.riesgos || []).length ? `\n### 3.3 Afectaciones y amenazas registradas\n${nv.riesgos.map((x: string) => `- ${x}`).join('\n')}\n` : ''}`
}

/** Anexo determinístico: cómo se llegó al valor por el enfoque de costo. */
function tablaCosto(c: any, s: Sujeto) {
  if (!c?.aplicable) return ''
  const em = c.edad_mantenimiento
  // Las filas se arman en lista: una línea vacía en medio rompe la tabla de markdown.
  const filas = [
    `| Área de construcción | ${m2(s.metros_construccion)} |`,
    `| Valor de reposición a nuevo (VRN) | ${usd(c.vrn)} |`,
    `| Avance de obra | ${c.avance_obra_pct} % |`,
    `| VRN ejecutado | ${usd(c.vrn_ejecutado)} |`,
    ...(em
      ? [`| Factor de edad | ${(em.f_edad * 100).toFixed(0)} % |`,
         `| Factor de mantenimiento | ${(em.f_mantenimiento * 100).toFixed(0)} % |`,
         `| Factor combinado edad-mantenimiento | ${(em.factor * 100).toFixed(0)} % |`]
      : [`| Estado de conservación (Heidecke) | ${s.estado} · ${HEIDECKE[s.estado]?.etiqueta ?? '—'} (castigo por estado ${((HEIDECKE[s.estado]?.coef ?? 0) * 100).toLocaleString('es-EC', { maximumFractionDigits: 3 })} %) |`,
         `| Depreciación total (${c.metodo_depreciacion}) | ${c.depreciacion_pct} % |`]),
    `| **Valor de la construcción** | **${usd(c.valor_construccion)}** |`,
    `| Área de terreno | ${m2(s.metros_terreno)} |`,
    `| Factor del terreno | ${c.factor_terreno} |`,
    `| Valor del terreno (100 %) | ${usd(c.valor_terreno_total)} |`,
    ...(c.alicuota_pct
      ? [`| Alícuota de la unidad | ${c.alicuota_pct} % |`,
         `| Valor del terreno que corresponde | ${usd(c.valor_terreno)} |`,
         `| Áreas comunales que corresponden | ${usd(c.valor_areas_comunales)} |`]
      : []),
    `| Instalaciones especiales y obras exteriores | ${usd(c.valor_extras)} |`,
    `| **Valor por el enfoque de costo** | **${usd(c.valor)}** |`,
  ]
  return `
### Anexo · Enfoque de costo (reposición)
| Concepto | Valor |
|---|---|
${filas.join('\n')}`
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  const s = (await clienteDe(auth))
  if (id) {
    const { data } = await s.from('avaluos').select('*, avaluo_comparables(*)').eq('id', id).single()
    // Si está firmado, se recalcula su huella: avisa si el contenido cambió después de la firma.
    return NextResponse.json({ avaluo: data, integridad: data ? integridad(data) : null })
  }
  const { data, error } = await s.from('avaluos').select('id,tipo,estado,metodos,valor_min,valor_sugerido,valor_max,confianza,datos,created_at,firmado_at').order('created_at', { ascending: false }).limit(60)
  if (error) return NextResponse.json({ avaluos: [], falta_sql: true })
  return NextResponse.json({ avaluos: data || [], config_por_defecto: CONFIG_POR_DEFECTO })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => null)
  // Todo lo que llega se convierte y valida aquí: un peso en texto o una tasa fuera de rango ya no pasan al cálculo (A1, A2, A3, A11).
  const v = validarEntrada(b)
  if (!v.ok) return NextResponse.json({ error: v.errores[0], errores: v.errores }, { status: 400 })
  const { config: cfg, sujeto, comparables } = v.datos

  // Quién firma decide qué es el entregable: opinión de valor referencial (corredor) o avalúo (perito calificado). Ver lib/avaluo-legal.ts.
  const modo: ModoFirma = b.modo_firma === 'perito' ? 'perito' : 'corredor'
  const firmante = modo === 'perito'
    ? { nombre: String(b.firmante?.nombre || '').trim(), entidad: String(b.firmante?.entidad || ''), registro: String(b.firmante?.registro || '').trim(), vigencia: String(b.firmante?.vigencia || '') }
    : null
  const faltaFirmante = validarFirmante(modo, firmante, hoyQuito())
  if (faltaFirmante.length) return NextResponse.json({ error: `Faltan los datos del perito firmante: ${faltaFirmante.join(', ')}.` }, { status: 400 })

  // 0. Normativa del predio. Si el formulario ya la trajo se reusa; si solo hay coordenadas, se consulta.
  let normativa: any = b.normativa || null
  if (!normativa && Number.isFinite(Number(b.lat)) && Number.isFinite(Number(b.lon))) {
    normativa = await normativaPredio(Number(b.lat), Number(b.lon), { verTitularNatural: puedeVerTitularNatural(auth) }).catch(() => null)
  }
  // La normativa puede venir del cliente: el nombre de una persona natural no se acepta ni se guarda con el informe si quien emite no tiene permiso.
  if (!puedeVerTitularNatural(auth)) ocultarTitularNatural(normativa)
  // Datos mínimos (docs/09 §6.5) y casos que se derivan a un perito calificado (§6.4): el corredor no emite una OVR en esos casos.
  const inf = b.informe || {}
  const codigoCatastral = String(inf.codigo_catastral || normativa?.catastro?.clave_catastral || '').trim()
  const faltan = datosFaltantes({ direccion: sujeto.direccion, codigo_catastral: codigoCatastral, gravamenes: inf.gravamenes, propiedad_horizontal: normativa?.catastro?.regimen_propiedad_horizontal ?? null, alicuota_pct: v.datos.costo.alicuota_pct, fotos_reales: inf.fotos_reales === true })
  // La normativa que llega del navegador debe ser del MISMO predio que el informe: si el código catastral escrito no coincide con el de la normativa, no se mezclan.
  const claveNormativa = String(normativa?.catastro?.clave_catastral || '').replace(/\D/g, '')
  const claveEscrita = String(inf.codigo_catastral || '').replace(/\D/g, '')
  if (claveNormativa && claveEscrita && claveNormativa !== claveEscrita) return NextResponse.json({ error: `El código catastral escrito (${inf.codigo_catastral}) no coincide con el de la normativa consultada (${normativa.catastro.clave_catastral}): son de predios distintos. Consulta de nuevo el predio correcto.` }, { status: 400 })
  if (faltan.length) return NextResponse.json({ error: `Faltan datos obligatorios: ${faltan.join('; ')}.`, errores: faltan }, { status: 400 })
  if (modo === 'corredor') {
    const motivos = requierePerito({ proposito: inf.proposito, tipologia: sujeto.tipologia, avance_obra_pct: v.datos.costo.avance_obra_pct, comparables_validos: comparables.length, usa_comparativo: cfg.comparativo.peso > 0, gravamenes: inf.gravamenes })
    if (motivos.length) return NextResponse.json({ error: `Esto no se puede emitir como corredor: ${motivos.join('; ')}. Se requiere un perito calificado (marco legal, docs/09 §6.4). Si quien firma es perito, cambia el modo a «Perito»; si no, deriva el caso.`, requiere_perito: true, motivos }, { status: 422 })
  }

  const capacidad = normativa && sujeto.metros_terreno > 0
    ? edificabilidad(sujeto.metros_terreno, normativa.zonificacion?.cos_pb_pct, normativa.zonificacion?.cos_total_pct, normativa.zonificacion?.pisos_maximos)
    : null

  // 1. Cálculo (solo se corren los métodos que el usuario activó con peso > 0).
  const resultados: Record<string, any> = {}
  let total: ReturnType<typeof conciliar>
  let avisosPeso: string[] = []
  try {
    if (cfg.comparativo.peso > 0) resultados.comparativo = metodoComparativo(sujeto, comparables, cfg.comparativo, cfg.costo)
    if (cfg.costo.peso > 0) resultados.costo = metodoCosto(sujeto, v.datos.costo as never, cfg.costo)
    if (cfg.renta.peso > 0) resultados.renta = metodoRenta(v.datos.renta, cfg.renta)
    if (cfg.residual.peso > 0) resultados.residual = metodoResidual(v.datos.residual, cfg.residual)
    const pesos = { comparativo: cfg.comparativo.peso, costo: cfg.costo.peso, renta: cfg.renta.peso, residual: cfg.residual.peso }
    const ef = pesosEfectivos(resultados, sujeto, pesos)
    avisosPeso = ef.avisos
    total = conciliar(resultados, ef.pesos)
  } catch (e) {
    if (e instanceof ErrorAvaluo) return NextResponse.json({ error: e.message }, { status: 400 })
    throw e
  }
  if (!total) {
    const motivos = Object.entries(resultados).filter(([, r]) => !r?.aplicable).map(([k, r]) => `${k}: ${r?.motivo}`)
    return NextResponse.json({ error: 'Ningún método pudo calcularse. ' + motivos.join(' · ') }, { status: 400 })
  }
  const control = verificar(resultados, total, sujeto, normativa)
  control.avisos.push(...avisosPeso)
  const realizacion = valorRealizacion(total.valor_sugerido, cfg.realizacion.castigo_pct, cfg.realizacion.fuente)

  // 2. Memoria técnica. La IA solo redacta: NINGUNA cifra es suya (regla C). Sin una memoria completa NO se emite el informe (antes salía sin sus secciones),
  // y si cita una cifra que no sale del cálculo, el informe se guarda pero no se puede firmar hasta corregirlo.
  const { json: payloadJson, payload: entregado } = armarPayloadMemoria(
    { fecha: hoyQuito(), sujeto, informe: b.informe || null, total, realizacion, control, descripcion_inspeccion: b.descripcion_tecnica || null },
    [['resultados', resultados], ['normativa', normativa], ['capacidad', capacidad], ['config', cfg]],
  )
  const SISTEMA = `${modo === 'perito'
            ? `Redactas la MEMORIA TÉCNICA de un avalúo inmobiliario en Quito, Ecuador, para ${EMPRESA.nombre}.`
            : `Redactas la MEMORIA de una Opinión de Valor Referencial de Mercado (OVR) en Quito, Ecuador, para ${EMPRESA.nombre}. NUNCA llames a este documento «avalúo», «tasación», «peritaje» ni «valor certificado»; no afirmes que sirve para un banco, el BIESS, un juicio o el SRI; no prometas plazos de venta ni plusvalía; expresa el resultado como rango.`}
Escribes como valuador profesional: preciso, sobrio, sin adjetivos de venta.
Usa EXCLUSIVAMENTE los datos y cifras que te paso. No inventes comparables, normas, coeficientes ni superficies. Si algo falta, indícalo como limitación.
La normativa municipal (COS, CUS, pisos, altura, retiros, AIVA, catastro) ya viene consultada de la API abierta del Municipio de Quito: interprétala, no la repitas como tabla (la tabla va aparte) y di cómo incide en el valor.
Estructura markdown, empezando en el número 1 y SALTANDO el 3 (esa sección la arma el sistema):
## 1. Objeto y alcance · ## 2. Descripción del inmueble y su entorno · ## 4. Metodología aplicada (por qué cada método y con qué peso) · ## 5. Análisis comparativo (interpreta la homologación y la dispersión) · ## 6. Enfoque de costo (avance de obra, edad-mantenimiento o depreciación, alícuota si aplica) · ## 7. Enfoque de renta y residual (solo si se aplicaron) · ## 8. Incidencia de la normativa municipal en el valor · ## 9. Conciliación de valores · ## 10. Conclusión: valor comercial y valor de realización · ## 11. Limitaciones y supuestos.
Omite las secciones de métodos que no se aplicaron. Español de Ecuador.`
  const pedirMemoria = async (correccion?: string): Promise<string> => {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4.1', temperature: 0.2,
        messages: [
          { role: 'system', content: SISTEMA },
          { role: 'user', content: payloadJson },
          ...(correccion ? [{ role: 'user', content: correccion }] : []),
        ],
      }),
    })
    const datos = await res.json()
    if (!res.ok) throw new Error(datos?.error?.message || `La IA respondió ${res.status}`)
    await (await clienteDe(auth)).from('ia_uso').insert({
      modulo: 'avaluo', modelo: 'gpt-4.1', tokens_entrada: datos.usage?.prompt_tokens || 0, tokens_salida: datos.usage?.completion_tokens || 0,
      costo_usd: ((datos.usage?.prompt_tokens || 0) * 2 + (datos.usage?.completion_tokens || 0) * 8) / 1e6, agent_id: auth.agent.id,
    })
    return String(datos.choices?.[0]?.message?.content || '')
  }
  let memoria = '', faltantes: number[] = SECCIONES_OBLIGATORIAS, inventadas: number[] = []
  try {
    for (let intento = 0; intento < 2; intento++) {
      const correccion = intento === 0 ? undefined : [
        faltantes.length ? `Tu respuesta no trae las secciones ${faltantes.map((n) => `## ${n}.`).join(', ')}; inclúyelas con ese encabezado exacto.` : '',
        inventadas.length ? `Citaste cifras que no están en los datos (${inventadas.join(', ')}). No sumes, restes ni estimes: usa solo cifras que aparezcan tal cual en los datos, o descríbelo sin cifra.` : '',
      ].filter(Boolean).join(' ')
      memoria = await pedirMemoria(correccion)
      faltantes = seccionesFaltantes(memoria)
      inventadas = cifrasNoRespaldadas(memoria, entregado)
      if (!faltantes.length && !inventadas.length) break
    }
  } catch (e) {
    return NextResponse.json({ error: `No se pudo redactar la memoria técnica (${e instanceof Error ? e.message : 'la IA no respondió'}). No se emitió el informe: intenta de nuevo.` }, { status: 502 })
  }
  if (!memoria.trim() || faltantes.length) return NextResponse.json({ error: `La memoria técnica salió incompleta (faltan las secciones ${faltantes.join(', ')}). No se emitió el informe: intenta de nuevo.` }, { status: 502 })
  if (inventadas.length) control.avisos.push(`La memoria cita cifras que no salen del cálculo (${inventadas.map((n) => usd(n)).join(', ')}): corrígelas antes de firmar.`)
  const verificacion = { ...control, memoria_completa: true, memoria_coincide: inventadas.length === 0, cifras_no_respaldadas: inventadas, revisado_en: new Date().toISOString() }

  // El informe intercala la memoria redactada con los anexos determinísticos (tablas calculadas).
  const partes = memoria.split(/^## *4\./m)
  const memoriaInicio = partes[0]
  const memoriaResto = partes.length > 1 ? `## 4.${partes.slice(1).join('## 4.')}` : ''

  // Datos de identificación del informe. Son los que pide cualquier avaluo profesional y los que
  // Byron tiene que poder leer en la primera página. Determinísticos: la IA no los escribe ni los toca.
  // Datos que una IA sugirió (estado, edad, mantenimiento…) y la persona confirmó: se declaran en el informe.
  const datosIA: string[] = Array.isArray(b.datos_ia) ? b.datos_ia.map((x: unknown) => String(x).slice(0, 40)).slice(0, 12) : []
  const fichaInforme = [
    ['Solicitante', inf.solicitante],
    ['Propietario', inf.propietario],
    ['Cédula o RUC', inf.documento],
    [modo === 'perito' ? 'Propósito del avalúo' : 'Propósito', inf.proposito],
    ['Código catastral', codigoCatastral],
    ['Declaración del propietario sobre gravámenes', inf.gravamenes],
    ['Fecha de inspección', inf.fecha_inspeccion],
    ['Fecha de emisión', hoyQuito()],
    [modo === 'perito' ? 'Valuador' : 'Elaborado por', auth.agent?.nombre || null],
    ['Datos sugeridos por IA y confirmados por quien firma', datosIA.length ? datosIA.join(', ') : null],
  ].filter(([, v]) => v)
  const marco = marcoInforme({ modo, lugar: sujeto.direccion || sujeto.sector || 'Inmueble', fecha: hoyQuito(), empresa: { nombre: EMPRESA.nombre, contacto: EMPRESA.telefonoVisible }, responsable: auth.agent?.nombre || '—', firmante })
  if (marco.vigencia) fichaInforme.push(['Vigencia de esta opinión', `${marco.vigencia} (90 días desde la emisión)`])

  const informe = `${marco.titulo}
${marco.aviso ? `\n${marco.aviso}\n` : ''}
${modo === 'perito'
    ? `**Valor comercial: ${usd(total.valor_sugerido)}**  ·  Rango ${usd(total.valor_min)} – ${usd(total.valor_max)} (±${total.amplitud_pct} %)`
    : `**Rango de valor referencial de mercado: ${usd(total.valor_min)} – ${usd(total.valor_max)}** (±${total.amplitud_pct} %)  ·  punto medio conciliado ${usd(total.valor_sugerido)}`}
${realizacion ? `**Valor de realización (venta rápida, castigo ${realizacion.castigo_pct} %): ${usd(realizacion.valor)}**` : ''}
Confianza ${control.confianza}/100 · Métodos: ${(control.metodos || []).join(', ')}
${fichaInforme.length ? `
| Dato del informe | |
|---|---|
${fichaInforme.map(([k, v]) => `| ${k} | ${v} |`).join(String.fromCharCode(10))}
` : ''}
${memoriaInicio}
${tablaNormativa(normativa, capacidad)}
${memoriaResto}
${tablaCosto(resultados.costo, sujeto)}
${resultados.comparativo?.aplicable ? `
### Anexo · Comparables homologados
| # | Sector | m² | $/m² | Factor | $/m² homologado | Fecha | Fuente |
|---|---|---|---|---|---|---|---|
${resultados.comparativo.comparables.map((c: any, i: number) => `| ${i + 1} | ${c.ubicacion || '—'} | ${c.metros} | ${usd(c.precio_m2)} | ${c.factores.total} | ${usd(c.precio_m2_homologado)} | ${c.fecha_observacion || '—'} | ${c.url ? `[${c.fuente || 'aviso'}](${c.url})` : c.fuente || '—'} |`).join('\n')}

Valor central homologado: **${usd(resultados.comparativo.precio_m2)}/m²** · coeficiente de variación ${resultados.comparativo.coef_variacion} %.
` : ''}
### Anexo · Conciliación
| Método | Valor | Peso |
|---|---|---|
${total.ponderacion.map((p: any) => `| ${p.metodo} | ${usd(p.valor)} | ${p.peso} % |`).join('\n')}
| **Valor comercial conciliado** | **${usd(total.valor_sugerido)}** | 100 % |
${realizacion ? `| Valor de realización (−${realizacion.castigo_pct} %) | ${usd(realizacion.valor)} | — |` : ''}
${realizacion ? `\n*Fuente del castigo del ${realizacion.castigo_pct} %: ${realizacion.fuente}*` : ''}

${(control.contrastes || []).length ? `\n### Contraste con datos municipales\n${control.contrastes.map((c: string) => `- ${c}`).join('\n')}` : ''}
${control.avisos.length ? `\n### Control de calidad\n${control.avisos.map((a) => `- ${a}`).join('\n')}` : ''}

### Supuestos de la herramienta y su origen
| Parámetro | Valor | Origen |
|---|---|---|
${supuestosUsados(cfg, Object.keys(resultados).filter((k) => resultados[k]?.aplicable)).map((x) => `| ${x.parametro} | ${x.valor} | ${x.origen}${x.fuente ? `: ${x.fuente}` : ''} |`).join('\n')}
*«Supuesto de la herramienta» es un valor por defecto sin fuente oficial: se declara para que quien firma lo revise. «Fijado por quien emite» lo cambió la persona que emitió el informe, sin una fuente registrada.*

### Definiciones de valor
- **Valor comercial (valor justo de mercado):** monto estimado por el que el inmueble se intercambiaría, a la fecha de valoración, entre un comprador y un vendedor dispuestos, en una transacción libre, después de una exposición adecuada al mercado y sin presiones (definición de las Normas Internacionales de Valuación, IVS).
- **Valor de realización (venta rápida):** monto que se obtendría al vender el inmueble en un plazo más corto que el normal de exposición al mercado. Se expresa como un descuento sobre el valor comercial; el porcentaje y su fuente constan en la conciliación. No existe un porcentaje fijado por la norma: depende del plazo de venta, del costo del dinero y de los costos de la venta.
- La norma de la Superintendencia de Bancos (Libro I, Título XVII, Capítulo IV, Anexo 1, numerales 2.1.7 a 2.1.9) pide definir en el informe el tipo de valor concluido, conforme a los principios internacionales de valuación.

---
${marco.pie}
*Motor de cálculo versión ${MOTOR_VERSION}: la versión y las tablas usadas quedan guardadas con este informe para poder reproducir el cálculo.*
*Normativa urbanística y datos catastrales tomados de la API pública del Municipio del Distrito Metropolitano de Quito (GeoQuito), consultada el ${new Date().toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil' })}.*`

  const s = (await clienteDe(auth))
  const { data: avaluo, error } = await s.from('avaluos').insert({
    property_id: b.property_id || null, lead_id: b.lead_id || null, tipo: b.tipo || 'avaluo_comercial',
    metodos: Object.keys(resultados).filter((k) => resultados[k]?.aplicable),
    datos: { sujeto, config: cfg, entradas: { costo: v.datos.costo, renta: v.datos.renta, residual: v.datos.residual }, normativa, capacidad, punto: normativa?.punto || null, modo_firma: modo, firmante, datos_sugeridos_ia: datosIA, comparables, motor: huellaMotor(), vigencia_hasta: marco.vigencia, codigo_catastral: codigoCatastral || null },
    resultados: { ...resultados, conciliacion: total, realizacion },
    valor_min: total.valor_min, valor_sugerido: total.valor_sugerido, valor_max: total.valor_max,
    confianza: control.confianza, faltantes: control.avisos, verificacion, informe_md: informe, estado: 'emitido',
  }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  if (resultados.comparativo?.aplicable) {
    const { error: errComp } = await s.from('avaluo_comparables').insert(resultados.comparativo.comparables.map((c: any) => ({
      avaluo_id: avaluo.id, fuente: c.fuente || null, url: c.url || null, descripcion: c.descripcion || null, ubicacion: c.ubicacion || null,
      metros: c.metros, precio: c.precio, precio_m2: c.precio_m2, antiguedad: c.edad ?? null,
      estado_conservacion: c.estado ? String(c.estado) : null, homologacion: { ...c.factores, fecha_observacion: c.fecha_observacion || null }, precio_m2_homologado: c.precio_m2_homologado,
    })))
    if (errComp) {
      // Un informe que cita comparables que no quedaron guardados no se puede auditar: se retira y se avisa.
      await s.from('avaluos').delete().eq('id', avaluo.id)
      return NextResponse.json({ error: `No se pudieron guardar los comparables del avalúo (${errComp.message}). No se emitió el informe: intenta de nuevo.` }, { status: 500 })
    }
  }
  return NextResponse.json({ avaluo, resultados, total, control, realizacion, normativa, capacidad })
}

/**
 * Firma del responsable técnico o anulación. Una firma es definitiva: queda la huella (SHA-256) del contenido firmado, quién y cuándo; no se firma dos veces;
 * anular exige un motivo y también queda en el rastro (`datos.historial`). Si alguien cambia el contenido después de firmar, la huella deja de coincidir
 * y `GET ?id=` lo avisa en `integridad`.
 */
export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => null)
  if (!b?.id) return NextResponse.json({ error: 'Falta el identificador del informe.' }, { status: 400 })
  const s = await clienteDe(auth)
  const { data: fila } = await s.from('avaluos').select('id,estado,datos,informe_md,resultados,valor_min,valor_sugerido,valor_max,verificacion,empresa_id').eq('id', b.id).single()
  // Un informe de otra empresa responde igual que uno que no existe.
  if (!fila || esDeOtraEmpresa(auth, fila)) return NextResponse.json({ error: 'No se encontró el informe.' }, { status: 404 })

  const ahora = new Date().toISOString()
  const quien = { por: auth.agent.id, nombre: auth.agent.nombre || null, at: ahora }
  const historial = Array.isArray(fila.datos?.historial) ? fila.datos.historial : []
  let cambios: Record<string, unknown>
  if (b.anular) {
    const motivo = String(b.motivo || '').trim()
    const rechazo = permiteAnular(fila, motivo)
    if (rechazo) return NextResponse.json({ error: rechazo }, { status: 400 })
    cambios = { estado: 'anulado', datos: { ...fila.datos, historial: [...historial, { accion: 'anulado', motivo: motivo.slice(0, 500), estado_previo: fila.estado, hash: hashContenido(fila), ...quien }] } }
  } else {
    const rechazo = permiteFirmar(fila)
    if (rechazo) return NextResponse.json({ error: rechazo }, { status: 409 })
    const hash = hashContenido(fila)
    const firma = { hash, modo: fila.datos?.modo_firma || 'corredor', firmante: fila.datos?.firmante || null, ...quien }
    cambios = { estado: 'firmado', firmado_por: auth.agent.id, firmado_at: ahora, datos: { ...fila.datos, firma, historial: [...historial, { accion: 'firmado', hash, ...quien }] } }
  }
  const { data, error } = await s.from('avaluos').update(cambios).eq('id', b.id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ avaluo: data })
}
