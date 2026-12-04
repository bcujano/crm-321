// Producción continua (Byron, 2026-10-31: «tenemos las fábricas apagadas, estamos perdiendo plata»; «aplícalo para las tres redes»).
// Mantiene siempre `dias` de agenda llena en cada cuenta que lo tenga activo: mira los turnos de cada marca (su ficha en la Biblioteca,
// tipo «marca», contenido.produccion), ve qué día y hora no tiene pieza y la encarga a las fábricas con un estilo aprobado, en rotación y
// sin repetir estilo el mismo día en la misma cuenta. El tema lo elige el agente dentro de los pilares de la cuenta, sin repetir lo hecho.
// Todo sale de datos (marca, estilos aprobados, agenda): otra empresa lo usa cambiando su ficha de marca, no el código.
import { prepararParaFabrica } from '@/lib/marketing/fabrica'
import { registrarEventos } from '@/lib/marketing/eventos'
import { adjuntoDeGuardado, marcarGuardadosUsados, siguienteGuardado } from '@/lib/marketing/guardados'
import { ideasRadarDeMarca, ideasRadarUsadas, siguienteIdeaRadar, textoIdeaRadar } from '@/lib/marketing/radar-produccion'
import type { Linea } from '@/lib/marketing/marcas'
import { permitidaEn } from '@/lib/marketing/destino-referencia'
import { conPalabrasDelCatalogo, listarRecursos } from '@/lib/marketing/recursos'
import { INTENCIONES, type Intencion, motivoIntencion, textoIntencion } from '@/lib/marketing/intencion'
import { lineasYOfertas, type MatrizMarca, type Mezcla } from '@/lib/marketing/lineas-ofertas'
import { motivoPalabraCon } from '@/lib/marketing/palabra-matriz'
import { motivoSerie } from '@/lib/marketing/series'
import { type CarteraMarca, INTENCIONES_SIN_OFERTA, palabraConTope, ranuraCartera, topeDelDia } from '@/lib/marketing/cartera'
import { type Ganador, ganadoresDeCuenta, textoReplica, textoVariante, VARIANTES_DEFECTO, VARIANTES_MAX } from '@/lib/marketing/reels-prueba'

// prueba: estilos en prueba en este turno (Byron, 2026-11-11: «probar si funciona cada estilo 3-4 pruebas, se optimiza con base en resultados y
// si no funciona se archiva»). 1 de cada 3 turnos toma el estilo en prueba con menos piezas hasta que cada uno llega a PRUEBAS_POR_ESTILO.
// Historia (Byron, 2026-11-20: «sí tenemos fábrica de historias»): la Fábrica de carruseles la dibuja en 9:16, una sola lámina, y sale como
// historia de Instagram (y de la página de Facebook). Sus estilos son los de carrusel. En la agenda la fila es tipo «story».
export type TipoTurno = 'reel' | 'carrusel' | 'historia'
export const tipoFila = (t: TipoTurno) => (t === 'historia' ? 'story' : t)
// intencion (dirección 2026-11-20 noche): la de las piezas de este turno; sin el campo, «captar». Un encargo del plan puede cambiarla.
export interface TurnoProduccion { hora: string; tipo: TipoTurno; estilos: string[]; lineas?: Linea[]; prueba?: string[]; intencion?: Intencion }
export const PRUEBAS_POR_ESTILO = 4
/** Ficha de uso de un estilo (la aprueba Byron; vive en el estilo: contenido.uso). `marcas` va por id de marca. */
export interface UsoEstilo { que_es?: string; emocion?: string; habla?: string; entrega?: string; para?: string; duracion?: string; v2?: string
  marcas?: Record<string, { rol: 'nucleo' | 'prueba' | 'archivo'; para?: string }> }   // lineas: la marca con dos líneas (Byron) las alterna por día
export interface ProduccionMarca {
  activa: boolean; dias?: number; turnos: TurnoProduccion[]
  pilares: string; publico: string
  personajes?: Record<string, string[]>   // por estilo: quién sale (ids del elenco); el primero presenta
  noticias?: NoticiasMarca                // reels y carruseles diarios con las noticias del sector (lib/marketing/noticias-contenido.ts)
  // Libertad creativa (Byron, 2026-11-08: «¿por qué solo produce explicadores? debería tener libertad en creatividad»). Antes toda pieza iba
  // con objetivo «educar» fijo y el agente lo leía como orden de Byron. `objetivo`: uno de agente._OBJETIVO del motor, o «libre» (sin objetivo
  // impuesto: el agente elige forma y ángulo). Sin el campo se mantiene «educar» (lo que ya tenían las cuentas que no lo cambien).
  objetivo?: string
  direccion_creativa?: string             // cómo se crea en esta cuenta (oficio, lo que pega en su nicho); va en el encargo de cada pieza
  ganchos_prueba?: GanchoPrueba[]         // formas de gancho que se prueban en ~3 de cada 10 piezas, para medir cuál funciona
  fechas?: FechaDelAnio[]                 // fechas del año de esta marca (Byron aprobó, 2026-11-11): entran al encargo antes de cada fecha
  ganchos_archivados?: GanchoPrueba[]     // formas de gancho que el director sacó de la rotación por rendir poco (se pueden devolver)
  director?: ReglasDirector              // mandato del director de marketing automático (lib/marketing/director.ts)
  plan?: EncargoPlan[]                    // encargos del plan estratégico (docs/handoff/plan-estrategico.md): qué entra en ciertos turnos y fechas
  // Aprobación (Byron, 2026-11-16: «programa el contenido que esté por aprobar, no quiero tener nada retenido» → «sí, sin aprobación»).
  // 'automatica': lo que el estudio termina para esta cuenta queda programado solo, en su fecha (aprobarSolas, cada hora en el publicador).
  // Sin el campo o 'manual': espera el «dale» en Por aprobar. Los controles de marca y referentes siguen antes de publicar.
  aprobacion?: 'automatica' | 'manual'
  // Plan estratégico (2026-11-19, orden 1): palabra clave fija por destino. Toda pieza de la cuenta pide UNA de estas (la de su destino) y
  // se repiten a propósito; sin el campo, cada pieza inventa una palabra nueva (lo de antes). La revisión del motor lo controla.
  palabras_clave?: PalabraDestino[]
  // Reglas de contenido de la cuenta (orden 3, anti-repetición): van en el encargo de cada pieza, también las de noticias
  reglas_contenido?: string
  // Dirección 2026-11-22 («dale» de Byron). Reels de prueba: cada idea nueva de reel sale en `variantes` (2–4) con arranques distintos, como
  // reel de prueba de Instagram (lib/marketing/reels-prueba.ts). Cartera: de cada 10 turnos, cuántos a lo que rinde, a variaciones de
  // ganadores y a apuestas nuevas (lib/marketing/cartera.ts; sin el campo, 7/2/1).
  pruebas_reel?: { activa: boolean; variantes?: number }
  cartera?: Partial<CarteraMarca>
  // Historias de embudo todos los días (detrás de escena → encuesta → prueba → objeción → llamado). Reemplazan los turnos de historia sueltos.
  historias_embudo?: HistoriasEmbudo
  // Ofertas de captación por línea de negocio (dirección 2026-11-22 (2), aprobado por Byron). Las piezas «captar» rotan las líneas (ninguna
  // pasa del 40 % del día) y piden la palabra de su línea; una línea con `activa: false` (palabra sin aprobar) sale como Guardar o Conversar.
  lineas_negocio?: LineaNegocio[]
  // Estilos cortados en esta cuenta (plan estratégico): no entran por ningún camino aunque sigan en la lista de un turno
  estilos_fuera?: string[]
  // Cierre por estilo (plan estratégico 2026-11-23): 1 de cada `cada` piezas de ese estilo va con `intencion`; las demás con `resto`
  // `palabra` (plan estratégico 2026-12-04): la oferta con la que cierra esa 1 de cada N (DIAGNOSTICO en Diorama nocturno de AiUDA)
  intencion_por_estilo?: Record<string, { cada: number; intencion: Intencion; resto: Intencion; palabra?: string }>
  // Tope diario por palabra (plan estratégico 2026-12-04: «kit a la mitad», KIT: 2). La rotación de líneas no la elige más veces ese día;
  // un encargo del plan con esa palabra fija sí sale (así el día queda en 2 o 3).
  tope_palabra_dia?: Record<string, number>
  // Estilos que pueden salir más de una vez al día en la cuenta, hasta el tope del 40 % (plan estratégico 2026-12-04: más turnos para
  // Diorama nocturno y POV cuarto cálido en AiUDA). Los demás siguen con «un estilo, una vez al día».
  repetir_estilos?: string[]
}
/** Una línea de negocio de la marca y su oferta de captación. `palabras`: la primera es la principal; varias rotan entre sí. */
export interface LineaNegocio { id: string; nombre: string; publico: string; regalo: string; palabras: string[]; encuesta?: string; activa: boolean
  peso?: number; recursos?: { palabra: string; id: string; nombre: string }[] }

/** Las líneas de una marca leídas de «Líneas y ofertas» (orden 2 de dirección, 2026-11-23): la única fuente de líneas, ofertas, pesos y
 *  encuestas. Una línea solo pide palabra con sus ofertas APROBADAS; sin ninguna aprobada sale sin palabra. */
export function lineasDeMatriz(mm: MatrizMarca | undefined): LineaNegocio[] {
  return (mm?.lineas || []).filter((l) => l.estado !== 'archivada').map((l) => ({
    id: l.clave, nombre: l.nombre, publico: l.publico || '', regalo: (l.activas[0] || l.ofertas[0])?.nombre || '', encuesta: l.encuesta || undefined,
    palabras: l.activas.map((o) => o.palabra.toUpperCase()), activa: l.estado === 'activa' && l.activas.length > 0, peso: l.peso,
    recursos: l.activas.map((o) => ({ palabra: o.palabra.toUpperCase(), id: o.id, nombre: o.nombre })) }))
}

/** La rotación de líneas según su peso (cada 10 % = una vuelta). Sin pesos (líneas leídas de la ficha), todas una vez. */
export function rotacionPorPeso(lineas: LineaNegocio[]): LineaNegocio[] {
  if (!lineas.some((l) => (l.peso || 0) > 0)) return lineas
  const cupos = lineas.map((l) => Math.max(1, Math.round((l.peso || 0) / 10)))
  const out: LineaNegocio[] = []
  for (let v = 0; v < Math.max(...cupos); v++) lineas.forEach((l, i) => { if (v < cupos[i]) out.push(l) })   // intercaladas, no en bloque
  return out
}

/** La intención de un turno según la mezcla APROBADA de la marca (porcentajes por intención). null = sin mezcla aprobada. */
export function intencionDeMezcla(mezcla: Mezcla | null | undefined, k: number): Intencion | null {
  if (!mezcla || mezcla.estado !== 'aprobada') return null
  const seq: Intencion[] = []
  for (const i of INTENCIONES) for (let n = 0; n < Math.round((Number(mezcla[i]) || 0) / 5); n++) seq.push(i)
  if (!seq.length) return null
  // repartidas: se recorre con un paso coprimo con el largo para que no salgan todas las de una intención seguidas
  let paso = 7; while (seq.length % paso === 0 || gcd(seq.length, paso) !== 1) paso++
  const orden = seq.map((_, j) => seq[(j * paso) % seq.length])
  return orden[((k % orden.length) + orden.length) % orden.length]
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
/** Historias diarias con estructura de embudo. Cada paso: su hora (Quito), su intención y lo que la historia tiene que hacer. Instagram no
 *  deja poner encuestas ni preguntas por su API: la historia pide responderla con una opción y la respuesta llega por privado. */
export interface HistoriasEmbudo { activa: boolean; estilos?: string[]; pasos: { id: string; hora: string; intencion: Intencion; texto: string }[] }
/** Palabra clave fija y a qué lleva (destino y entregable real de `lib/entregables.ts`). */
export interface PalabraDestino { palabra: string; destino: string; entregable?: string; recurso_id?: string }
/** Encargo del plan estratégico (2026-11-16). Vale entre `desde` y `hasta` (YYYY-MM-DD de Quito), en los turnos de esa `hora`/`tipo` (sin el
 *  campo, todos). `fechas`: solo esos días; si no, 1 de cada `cada` días contados desde `desde` (1 = todos). `estilo`: ese estilo aprobado
 *  en vez del de la rotación. `texto`: lo que la pieza tiene que hacer; manda sobre el tema libre. */
export interface EncargoPlan { desde: string; hasta: string; hora?: string; tipo?: TipoTurno; intencion?: Intencion; fechas?: string[]; cada?: number; estilo?: string; texto?: string; orden?: string
  // Material que la pieza debe mostrar (kit de $25, 2026-11-19: reels reales hechos con el kit); el motor los descarga a assets/biblioteca/
  adjuntos?: { tipo: string; nombre: string; url: string; texto?: string }[]
  // 'manual': la pieza espera el «dale» de Byron aunque la cuenta tenga aprobación automática (lo que vende un producto)
  aprobacion?: 'manual'
  // La oferta con la que cierra la pieza (2026-12-04): si el encargo dice «comenta KIT», la pieza pide KIT y no la que toque en la rotación
  palabra?: string }
/** El encargo del plan que le toca a un turno de un día, o null. */
export function encargoDelPlan(plan: EncargoPlan[] | undefined, dia: string, t: Pick<TurnoProduccion, 'hora' | 'tipo'>): EncargoPlan | null {
  for (const e of plan || []) {
    if (dia < e.desde || dia > e.hasta || (e.hora && e.hora !== t.hora) || (e.tipo && e.tipo !== t.tipo)) continue
    if (e.fechas?.length ? e.fechas.includes(dia) : Math.round((Date.parse(dia) - Date.parse(e.desde)) / 86400e3) % Math.max(1, e.cada || 1) === 0) return e
  }
  return null
}
/** Reglas del director (datos en la ficha de la marca). Sin el campo, valen las de REGLAS_DIRECTOR. */
export interface ReglasDirector { activo?: boolean; nucleo_desde?: number; archivo_bajo?: number; retirar_nucleo_bajo?: number; gancho_gana_desde?: number; gancho_pierde_bajo?: number; ganador_desde?: number }
// peso: cuántas veces entra en la rotación (el director le da 2 a la forma que gana; sin el campo, 1)
export interface GanchoPrueba { id: string; texto: string; peso?: number }
/** Una fecha del año que pesa para el público de la marca. `antes`: desde cuántos días antes entra (14 si no se dice). */
export interface FechaDelAnio { fecha: string; nombre: string; antes?: number; enfoque?: string }
/** La fecha cercana para una pieza: el mismo día y el anterior siempre; antes de eso, 1 de cada 3 turnos (no todo habla de la fecha). */
export function fechaCercana(fechas: FechaDelAnio[] | undefined, dia: string, kTurno: number): { f: FechaDelAnio; faltan: number } | null {
  for (const f of [...(fechas || [])].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    const faltan = Math.round((Date.parse(f.fecha) - Date.parse(dia)) / 86400e3)
    if (faltan < 0 || faltan > (f.antes ?? 14)) continue
    if (faltan <= 1 || kTurno % 3 === 0) return { f, faltan }
  }
  return null
}
// Cuántas de cada 10 piezas llevan una forma de gancho a prueba (Byron aprobó «3 de cada 10», 2026-11-08)
const PRUEBA_DE_10 = 3
// `publicar_al_terminar`: aprobación de antemano por tipo (Byron, 2026-11-10: «cuando se generan reels con noticia del día se deben publicar
// inmediatamente, no necesitan aprobación»). El motor la publica apenas pasa su revisión, a nombre de `aprobado_por` (quien dio la orden).
export interface NoticiasMarca { activa: boolean; reels: number; carruseles: number; horas_reel?: string[]; horas_carrusel?: string[]
  publicar_al_terminar?: { reel?: boolean; carrusel?: boolean; aprobado_por: string; desde?: string } }
export interface Marca { id: string; nombre: string; empresa_id?: string; contenido: { cuenta?: string; produccion?: ProduccionMarca; redes?: { ig_id?: string; pagina_id?: string; que_hace?: string; tono?: string; cierre?: string; enlaces?: string[]; colaboradores?: string[] } } }
/** Lo que la producción continua mira de cada pieza ya agendada. */
interface FilaAgenda { fecha_programada: string; tipo: string; cuenta: string | null; estilo: string | null; intencion?: string | null; palabra?: string | null; grupo?: string | null; variante?: number; linea_negocio?: string | null }
export type Db = { from: (t: string) => any }   // cliente de Supabase (de servicio en el cron, con sesión en el botón)

const QUITO_MS = -5 * 3600e3
export const MARGEN_H = 4     // un turno de hoy solo se encarga si faltan al menos 4 h (tiempo de hacerlo y aprobarlo)
export const TOPE_COLA = 30   // nunca más de esto esperando en la cola de la PC

/** Fecha y hora de Quito → ISO. */
export const enQuito = (dia: Date, hora: string) => { const [h, m] = hora.split(':').map(Number); return new Date(Date.UTC(dia.getUTCFullYear(), dia.getUTCMonth(), dia.getUTCDate(), h, m || 0) - QUITO_MS) }
export const diaQuito = (iso: string | number) => new Date(new Date(iso).getTime() + QUITO_MS).toISOString().slice(0, 10)

/** Lo que el agente debe saber de la marca para escribir una pieza: pilares, público, qué hace, tono, cierre, línea y temas ya hechos. */
export function contextoMarca(m: Marca, linea: Linea | undefined, temasHechos: string[], intencion: Intencion = 'captar') {
  const pr = m.contenido.produccion!, red = m.contenido.redes || {}
  return [linea ? `LÍNEA DE ESTA PIEZA: ${linea === 'ia' ? 'IA (consultoría y sistemas de IA, con AiUDA). Nada de cursos: los vende AiUDA' : 'DESARROLLO INMOBILIARIO (lo que hace con 321 Soluciones Inmobiliarias SAS)'}.` : '',
    `PILARES: ${pr.pilares}`, `PÚBLICO: ${pr.publico}`,
    pr.direccion_creativa ? `DIRECCIÓN CREATIVA DE ESTA CUENTA (la pide Byron; manda sobre los «puntos a tener en cuenta» del caption y la portada):\n${pr.direccion_creativa}` : '',
    red.que_hace ? `QUÉ HACE LA MARCA (solo esto es verdad; nada inventado): ${red.que_hace}` : '',
    // El tono, el humor y el cierre NO vienen de la marca: los pone el estilo (su VOZ.md, sacada de la referencia). La marca solo dice de qué
    // se habla y qué no se puede decir (Byron, 2026-11-01: «cada estilo es como un influencer: le digo qué comunicar y para quién»).
    'TONO, HUMOR Y CIERRE: los del estilo elegido (su sección «Voz del estilo»); no uses el tono de la marca.',
    intencion !== 'captar' ? textoIntencion(intencion) : pr.palabras_clave?.length ? `PALABRA CLAVE (obligatoria, UNA por pieza, la del destino que toca esta pieza; va en el cierre y en el texto de la publicación):\n${
      pr.palabras_clave.map((x) => `- ${x.palabra.toUpperCase()} → ${x.destino}${x.entregable ? ` (entregable: ${x.entregable})` : ''}`).join('\n')}` : '',
    pr.reglas_contenido ? `REGLAS DE CONTENIDO DE ESTA CUENTA (dirección; se revisan antes de publicar):\n${pr.reglas_contenido}` : '',
    temasHechos.length ? `NO REPITAS ESTOS TEMAS YA HECHOS EN LA CUENTA:\n- ${temasHechos.slice(0, 40).join('\n- ')}` : ''].filter(Boolean).join('\n')
}

/** Lo que la pieza sabe de su línea de negocio: a quién le habla y qué regala (sin inventar cifras ni regalos que no están aquí). */
export const textoLinea = (l: LineaNegocio) =>
  `LÍNEA DE NEGOCIO DE ESTA PIEZA: ${l.nombre}. Le habla a: ${l.publico}. Oferta de captación: ${l.regalo}.` +
  (l.activa ? '' : ' Esta línea todavía no tiene palabra aprobada: la pieza NO pide comentar palabra; aporta valor de esta línea y cierra con su intención.') +
  ' No inventes cifras, plazos ni regalos que no estén aquí.'

/** Los parámetros de fábrica de una pieza de producción (reel con HyperFrames o carrusel), sin el tema. */
// `intencion` (dirección 2026-11-20 noche): «captar» lleva palabra clave; las demás no (su cierre lo escribe el motor en parametros.cierre).
export function parametrosBase(m: Marca, tipo: TipoTurno, estilo: string, herramienta: string, intencion: Intencion = 'captar'): Record<string, unknown> {
  const pr = m.contenido.produccion!, red = m.contenido.redes!
  return {
    origen: 'tema', motor: 'estudio', herramienta, intencion, motor_imagen: tipo === 'reel' ? 'hyperframes' : 'carrusel', estilo,
    imagenes: 'codigo', nivel: 'estandar',   // sin duracion_s: la duración la da el estilo (su referencia); el motor usa 30 s solo si el estilo no la tiene etiquetas: ['organico'], cuenta_ig: red.ig_id, ...(red.pagina_id ? { pagina_id: red.pagina_id } : {}),
    estrategia: { objetivo: pr.objetivo === 'libre' ? '' : pr.objetivo || 'educar', angulo: '', publico: pr.publico.slice(0, 200), dolor: '', llamada: intencion !== 'captar' ? intencion : tipo === 'historia' ? 'responder' : 'comentar' },
    // Co-publicación (Byron, 2026-11-08): cuentas de Instagram invitadas a cada pieza de esta marca (hasta 3; cada una acepta en su app)
    ...(red.colaboradores?.length ? { colaboradores: red.colaboradores.map((x) => x.replace(/^@/, '').trim().toLowerCase()).filter((x) => /^[a-z0-9._]{1,30}$/.test(x)).slice(0, 3) } : {}),
    ...(tipo === 'carrusel' ? { solo_local: true, formato: '4:5', laminas: '5 a 8', cuenta_nombre: m.nombre } : {}),
    ...(tipo === 'historia' ? { solo_local: true, formato: '9:16', laminas: '1', cuenta_nombre: m.nombre } : {}),
    ...(pr.personajes?.[estilo]?.length ? { personajes: pr.personajes[estilo].slice(0, 3) } : {}),
    // La PC deja que estas palabras se repitan y exige una de ellas (motor: estudio_local._frescos, agente.escribir_entregables, revision)
    ...(intencion === 'captar' && pr.palabras_clave?.length ? { palabras_permitidas: pr.palabras_clave.map((x) => ({ palabra: x.palabra.toUpperCase(), destino: x.destino })) } : {}),
  }
}

/** La fila de publicaciones_programadas de una pieza de producción. */
export const filaPieza = (m: Marca, tipo: TipoTurno, cuando: Date, p: Record<string, unknown>) => ({
  origen: 'ia', estado: 'por_generar', linea: 'marca_personal', tipo: tipoFila(tipo), fecha_programada: cuando.toISOString(),
  plataformas: tipo === 'carrusel' ? ['instagram'] : ['instagram', 'facebook'], propiedad_source: 'marca_personal', propiedad_id: 'marca_personal',
  propiedad_nombre: m.nombre, parametros: p, requiere_aprobacion: true, ...(m.empresa_id ? { empresa_id: m.empresa_id } : {}) })

export interface ResultadoRelleno { creadas: { id: string; marca: string; fecha: string; tipo: string; estilo: string; detalle?: string }[]; omitidos: string[] }

export async function rellenarAgenda(db: Db, op: { soloMarca?: string; ahora?: number; simular?: boolean } = {}): Promise<ResultadoRelleno> {
  const ahora = op.ahora ?? Date.now(), omitidos: string[] = []
  const { data: marcasData } = await db.from('estudio_biblioteca').select('id,nombre,empresa_id,contenido').eq('tipo', 'marca')
  const marcas = conPalabrasDelCatalogo((marcasData || []) as Marca[], await listarRecursos(db, { soloAprobados: true })).filter((m) => m.contenido?.produccion?.activa && m.contenido.redes?.ig_id && (!op.soloMarca || m.id === op.soloMarca))
  if (!marcas.length) return { creadas: [], omitidos: ['Ninguna marca tiene la producción continua activa'] }
  const { data: est } = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'estilo').eq('contenido->>estado', 'aprobado')
  const aprobados = new Set(((est || []) as { contenido: { id_estilo?: string } }[]).map((e) => e.contenido.id_estilo).filter(Boolean))
  // Cuentas que Byron eligió para cada estilo (2026-11-19, configuración del estilo): fuera de ellas no entra en la rotación
  const cuentasEstilo = new Map(((est || []) as { contenido: { id_estilo?: string; cuentas?: string[] } }[]).filter((e) => e.contenido.id_estilo && e.contenido.cuentas?.length).map((e) => [e.contenido.id_estilo!, e.contenido.cuentas!]))
  // Un estilo cortado en una cuenta no vuelve a entrar por ningún camino (turno, historia, prueba, encargo, guardado o réplica): ni el que la
  // ficha lista en `estilos_fuera` ni el que el director archivó en esa marca (2026-11-23: Infografía de papel volvió a salir en AiUDA
  // cuatro días después de cortarse, porque seguía en las listas de sus turnos).
  const fuera = new Map(marcas.map((m) => [m.id, new Set(m.contenido.produccion?.estilos_fuera || [])]))
  const estiloPara = (e: string, marcaId: string) => permitidaEn(cuentasEstilo.get(e), marcaId) !== false && !fuera.get(marcaId)?.has(e)
    && usos.get(e)?.marcas?.[marcaId]?.rol !== 'archivo'
  const usos = new Map(((est || []) as { contenido: { id_estilo?: string; uso?: UsoEstilo } }[]).filter((e) => e.contenido.id_estilo && e.contenido.uso).map((e) => [e.contenido.id_estilo!, e.contenido.uso!]))
  const { count: enCola } = await db.from('publicaciones_programadas').select('id', { count: 'exact', head: true }).eq('estado', 'por_generar')
  let cupo = op.simular ? 200 : Math.max(0, TOPE_COLA - (enCola || 0))   // la simulación muestra el reparto completo, sin el tope de la cola
  if (!cupo) return { creadas: [], omitidos: [`Ya hay ${enCola} piezas esperando en la cola de la PC`] }
  // Lo que ya está agendado (o haciéndose) en el horizonte, por cuenta, día y hora
  const horizonte = Math.max(...marcas.map((m) => m.contenido.produccion!.dias || 7))
  const { data: ag } = await db.from('publicaciones_programadas').select('fecha_programada,tipo,estado,cuenta:parametros->>cuenta_ig,estilo:parametros->>estilo,intencion:parametros->>intencion,palabra:parametros->>palabra_asignada,palabra_clave:parametros->>palabra_clave,grupo:parametros->prueba_reel->>grupo,variante:parametros->prueba_reel->>variante,linea_negocio:parametros->>linea_negocio')
    .in('estado', ['por_generar', 'generando', 'por_aprobar', 'pendiente', 'publicando', 'publicado'])
    .gte('fecha_programada', new Date(ahora - 86400e3).toISOString()).lte('fecha_programada', new Date(ahora + (horizonte + 1) * 86400e3).toISOString())
  const agenda = ((ag || []) as (FilaAgenda & { palabra_clave?: string | null; variante?: string | number | null })[])
    .map((a) => ({ ...a, palabra: (a.palabra || a.palabra_clave || '').toUpperCase() || null, variante: Number(a.variante) || 0 }))
  const cuentaDe = (c: string | null) => c || process.env.META_INSTAGRAM_USER_ID || ''
  const filas: Record<string, unknown>[] = [], usosGuardados: { guardado_id: string; pieza_id: string }[] = []
  const radarUsadas = await ideasRadarUsadas(db)
  // Estilo aprobado sacado de cada cuenta referente (para piezas que recrean un guardado de esa cuenta)
  const estiloDeCuenta = new Map(((est || []) as { contenido: { id_estilo?: string; referencia_cuenta?: string } }[])
    .filter((e) => e.contenido.id_estilo && e.contenido.referencia_cuenta).map((e) => [e.contenido.referencia_cuenta!.replace(/^@/, '').toLowerCase(), e.contenido.id_estilo!]))
  // Lo de cada marca se lee una vez; después se llena DÍA POR DÍA con todas las marcas (plan 2026-11-19, 45 al día: con el cupo de la cola
  // compartido, llenar marca por marca dejaba a la primera con sus 7 días y a las otras sin nada)
  // «Líneas y ofertas» (orden 2 de dirección): líneas, ofertas aprobadas, pesos, encuestas y mezcla salen solo de aquí
  const matriz = new Map((await lineasYOfertas(db)).map((x) => [x.marca_id, x]))
  const ctxs = []
  for (const m of marcas) {
    const pr = m.contenido.produccion!, ig = m.contenido.redes!.ig_id!
    // Ideas del Radar de esta marca (lo que pegó en las cuentas que sigue), en orden de prioridad
    const ideasRadar = await ideasRadarDeMarca(db, m.nombre).catch(() => [])
    // Temas ya hechos en esta cuenta: el agente no los repite
    const { data: hechos } = await db.from('publicaciones_programadas').select('tema:parametros->>tema').eq('parametros->>cuenta_ig', ig).neq('estado', 'cancelado').order('created_at', { ascending: false }).limit(60)
    const temasHechos = ((hechos || []) as { tema?: string }[]).map((h) => String(h.tema || '').split('\n')[0].slice(0, 110)).filter((t) => t && !t.startsWith('TEMA LIBRE'))
    // Piezas que ya lleva cada estilo en prueba en esta cuenta (para repartir las 3-4 pruebas)
    const enPrueba = [...new Set(pr.turnos.flatMap((t) => t.prueba || []))]
    const pruebas = new Map<string, number>()
    if (enPrueba.length) {
      const { data: pz } = await db.from('publicaciones_programadas').select('estilo:parametros->>estilo').eq('parametros->>cuenta_ig', ig).in('parametros->>estilo', enPrueba)
        .in('estado', ['por_generar', 'generando', 'por_aprobar', 'pendiente', 'publicando', 'publicado'])
      for (const x of (pz || []) as { estilo: string }[]) pruebas.set(x.estilo, (pruebas.get(x.estilo) || 0) + 1)
    }
    // Reels de prueba ganadores de esta cuenta que todavía se replican (ranuras de «variación» de la cartera)
    const ganadores = pr.pruebas_reel?.activa ? await ganadoresDeCuenta(db, ig).catch(() => [] as Ganador[]) : []
    // Piezas de cada estilo ya agendadas en la cuenta (para el cierre por estilo: 1 de cada N)
    const nEstilo = new Map<string, number>()
    for (const a of agenda) if (cuentaDe(a.cuenta) === ig && a.estilo) nEstilo.set(a.estilo, (nEstilo.get(a.estilo) || 0) + 1)
    ctxs.push({ m, pr, ig, ideasRadar, temasHechos, pruebas, ganadores, nEstilo })
  }
  for (let d = 0; d < horizonte && cupo > 0; d++) {
    for (const { m, pr, ig, ideasRadar, temasHechos, pruebas, ganadores, nEstilo } of ctxs) {
      if (d >= (pr.dias || 7) || cupo <= 0) continue
      const dia = new Date(Date.parse(diaQuito(ahora + d * 86400e3)))
      const delDia = agenda.filter((a) => cuentaDe(a.cuenta) === ig && diaQuito(a.fecha_programada) === dia.toISOString().slice(0, 10))
      const embudo = pr.historias_embudo?.activa && pr.historias_embudo.pasos?.length ? pr.historias_embudo : undefined
      // Piezas que tiene el día de esta cuenta (para el tope del 40 % por oferta y por estilo)
      const piezasDia = pr.turnos.filter((t) => !(embudo && t.tipo === 'historia')).length + (embudo?.pasos.length || 0)
      const tope = topeDelDia(piezasDia)
      const mm = matriz.get(m.id)
      // Sin líneas en la matriz, solo las ofertas aprobadas de la marca que no cuelgan de ninguna línea (nunca la lista vieja de la ficha)
      const sueltas = (mm?.sinLinea || []).filter((r) => r.estado === 'aprobado')
      const palabrasCuenta = sueltas.map((r) => r.palabra.toUpperCase())
      const usadasDia = () => { const u: Record<string, number> = {}; for (const a of delDia) if (a.palabra) u[a.palabra] = (u[a.palabra] || 0) + 1; return u }
      const vecesEstilo = (e: string) => delDia.filter((a) => a.estilo === e).length
      /** La oferta de una pieza «captar» dentro del tope; si todas están en el tope, la pieza cambia a una intención sin palabra. */
      // Líneas de negocio (dirección 2026-11-22 (2)): la pieza «captar» toma la línea que toca (rotación por día y turno, sin pasar del tope)
      // y pide la palabra de esa línea. Línea sin palabra aprobada → Guardar o Conversar, sin palabra.
      const lineasM = lineasDeMatriz(mm)
      const lineas = lineasM.length ? lineasM : undefined
      const giroLineas = lineas ? rotacionPorPeso(lineas) : []
      const diaN = Math.floor(Date.parse(dia.toISOString().slice(0, 10)) / 86400e3)
      // Las historias del día van con una línea activa (su llamado pide la palabra); si ninguna está activa, cualquiera
      const lineasH = lineas?.some((l) => l.activa) ? lineas.filter((l) => l.activa) : lineas
      const lineaDelDia = lineasH ? lineasH[((diaN % lineasH.length) + lineasH.length) % lineasH.length] : undefined
      const ofertaDe = (intencion: Intencion, k: number, fija?: string | null, lineaFija?: string | null): { intencion: Intencion; palabra: string | null; marca: Marca; topada: boolean; linea?: LineaNegocio; recurso_id?: string } => {
        // Una variante o una historia con su línea fija la conserva, sea cual sea su intención
        const fijaL = lineas && lineaFija ? lineas.find((l) => l.id === lineaFija) : undefined
        if (fijaL && intencion !== 'captar') return { intencion, palabra: null, marca: m, topada: false, linea: fijaL }
        if (intencion === 'captar' && lineas) {
          const veces = (id: string) => delDia.filter((a) => a.linea_negocio === id && a.intencion === 'captar').length
          // Una línea sin palabra aprobada sale como mucho una vez al día (sin palabra): no le quita espacio a las que captan
          const vecesSin = (id: string) => delDia.filter((a) => a.linea_negocio === id && a.tipo !== 'story').length
          const n = giroLineas.length, ini = ((k % n) + n) % n
          const topada = (l: LineaNegocio) => l.palabras.length > 0 && l.palabras.every((w) => pr.tope_palabra_dia?.[w.toUpperCase()] !== undefined
            && delDia.filter((a) => a.palabra === w.toUpperCase()).length >= pr.tope_palabra_dia[w.toUpperCase()])
          const orden = fijaL ? [fijaL] : [...new Set([...giroLineas.slice(ini), ...giroLineas.slice(0, ini)])].filter((l) => l.activa ? veces(l.id) < tope && !topada(l) : vecesSin(l.id) < 1)
          const l = orden[0]
          if (!l) return { intencion: INTENCIONES_SIN_OFERTA[((k % 3) + 3) % 3], palabra: null, marca: m, topada: true }
          if (!l.activa || !l.palabras.length) return { intencion: k % 2 ? 'conversar' : 'guardar', palabra: null, marca: m, topada: false, linea: l }
          const palabra = (fija && l.palabras.includes(fija) ? fija : l.palabras[Math.floor(k / n) % l.palabras.length]).toUpperCase()
          const rec = l.recursos?.find((r) => r.palabra === palabra)
          return { intencion, palabra, topada: false, linea: l, recurso_id: rec?.id, marca: { ...m, contenido: { ...m.contenido, produccion: { ...pr, palabras_clave: [{ palabra, destino: `${l.nombre}: ${rec?.nombre || l.regalo}` }] } } } }
        }
        // Sin oferta aprobada en la matriz, una pieza «captar» no puede pedir palabra: sale para guardar o conversar
        if (intencion === 'captar' && !palabrasCuenta.length) return { intencion: k % 2 ? 'conversar' : 'guardar', palabra: null, marca: m, topada: false }
        if (intencion !== 'captar') return { intencion, palabra: null, marca: m, topada: false }
        const palabra = fija && palabrasCuenta.includes(fija) ? fija : palabraConTope(palabrasCuenta, usadasDia(), piezasDia, k)
        if (!palabra) return { intencion: INTENCIONES_SIN_OFERTA[((k % 3) + 3) % 3], palabra: null, marca: m, topada: true }
        const rec = sueltas.find((r) => r.palabra.toUpperCase() === palabra)
        return { intencion, palabra, topada: false, recurso_id: rec?.id, marca: { ...m, contenido: { ...m.contenido, produccion: { ...pr, palabras_clave: [{ palabra, destino: rec?.nombre || palabra }] } } } }
      }
      // Historias de embudo del día (dirección 2026-11-22): un paso por hora, todos los días
      if (embudo) {
        const estilosH = (embudo.estilos?.length ? embudo.estilos : pr.turnos.filter((t) => t.tipo !== 'reel').flatMap((t) => t.estilos)).filter((e, i, a) => a.indexOf(e) === i && aprobados.has(e) && estiloPara(e, m.id))
        for (const [i, paso] of embudo.pasos.entries()) {
          if (cupo <= 0) break
          const cuando = enQuito(dia, paso.hora)
          if (cuando.getTime() < ahora + MARGEN_H * 3600e3) continue
          if (delDia.some((a) => a.tipo === 'story' && Math.abs(new Date(a.fecha_programada).getTime() - cuando.getTime()) <= 45 * 60e3)) continue
          if (!estilosH.length) { omitidos.push(`${m.nombre} historias: ningún estilo de historia aprobado`); break }
          const kH = Math.floor(Date.parse(diaQuito(cuando.getTime())) / 86400e3) * embudo.pasos.length + i
          const estiloH = estilosH[kH % estilosH.length]
          // Las historias del día hablan de la línea del día: su encuesta y su llamado (dirección 2026-11-22 (2))
          const of = ofertaDe(paso.intencion, kH, null, lineaDelDia?.id)
          const textoPaso = paso.id === 'encuesta' && lineaDelDia?.encuesta ? `Encuesta de calificación: ${lineaDelDia.encuesta} Opciones grandes, una debajo de otra; «Responde a esta historia con tu opción».` : paso.texto
          const tema = [`HISTORIA DE EMBUDO de ${m.nombre} (${m.contenido.cuenta || ''}), paso ${i + 1} de ${embudo.pasos.length} del día («${paso.id}»). Una sola lámina 9:16, se lee en 3 segundos.`,
            `LO QUE HACE ESTA HISTORIA: ${textoPaso}`, lineaDelDia ? textoLinea(lineaDelDia) : '',
            'Instagram no deja poner encuestas ni cajas de pregunta desde el sistema: si la historia pide elegir o preguntar, escribe las opciones grandes y pide «Responde a esta historia con…» (la respuesta llega por privado y se contesta ese día).',
            contextoMarca(of.marca, undefined, temasHechos, of.intencion)].filter(Boolean).join('\n')
          const p: Record<string, unknown> = { ...parametrosBase(of.marca, 'historia', estiloH, 'continua', of.intencion), tema, historia_embudo: { paso: paso.id, orden: i + 1, de: embudo.pasos.length }, ...(lineaDelDia ? { linea_negocio: lineaDelDia.id } : {}),
            ...(of.palabra ? { palabra_asignada: of.palabra } : {}), ...(of.recurso_id ? { recurso_id: of.recurso_id } : {}), ...(of.topada ? { tope_oferta: true } : {}) }
          const err = await prepararParaFabrica(db, p, { marca_agua: { marca_id: m.id, modo: 'texto', cada: 5 } })
          if (err) { omitidos.push(`${m.nombre} historia ${paso.id}: ${err}`); continue }
          filas.push(filaPieza(m, 'historia', cuando, p))
          delDia.push({ fecha_programada: cuando.toISOString(), tipo: 'story', cuenta: ig, estilo: estiloH, intencion: of.intencion, palabra: of.palabra, grupo: null, variante: 0, linea_negocio: lineaDelDia?.id || null })
          cupo--
        }
      }
      for (const t of pr.turnos) {
        if (cupo <= 0) break
        if (embudo && t.tipo === 'historia') continue   // el embudo reemplaza las historias sueltas
        const cuando = enQuito(dia, t.hora)
        if (cuando.getTime() < ahora + MARGEN_H * 3600e3) continue
        // ¿Ya hay una pieza de este tipo a esta hora (±45 min) en esta cuenta?
        if (delDia.some((a) => a.tipo === tipoFila(t.tipo) && Math.abs(new Date(a.fecha_programada).getTime() - cuando.getTime()) <= 45 * 60e3)) continue
        // Estilo: aprobado, en rotación por día y sin repetir el mismo día en la cuenta
        // Las historias de embudo usan estilos de carrusel en 9:16: no le quitan el estilo a un carrusel del mismo día
        const usados = new Set(delDia.filter((a) => t.tipo === 'historia' || a.tipo !== 'story').map((a) => a.estilo))
        const lista = t.estilos.filter((e) => aprobados.has(e) && estiloPara(e, m.id))
        if (!lista.length) { omitidos.push(`${m.nombre} ${t.hora} ${t.tipo}: ningún estilo de este turno está aprobado todavía`); continue }
        const giro = Math.floor(cuando.getTime() / 86400e3)
        const kTurno = Math.floor(Date.parse(diaQuito(cuando.getTime())) / 86400e3) * pr.turnos.length + pr.turnos.indexOf(t)
        // Encargo del plan estratégico para este turno (si su estilo está aprobado y libre ese día, manda sobre la rotación y la prueba)
        const encargo = encargoDelPlan(pr.plan, diaQuito(cuando.getTime()), t)
        // Cartera 70/20/10 (dirección 2026-11-22): qué le toca a este turno
        const ranura = ranuraCartera(kTurno, pr.cartera)
        const estiloPlan = encargo?.estilo && aprobados.has(encargo.estilo) && !usados.has(encargo.estilo) && estiloPara(encargo.estilo, m.id) ? encargo.estilo : undefined
        // Variación: réplica de un reel de prueba ganador de la cuenta (si no hay ganador, el turno va a lo que rinde)
        const ganador = t.tipo === 'reel' && ranura === 'variacion' && !encargo ? ganadores.find((g) => g.replicas < 3 && aprobados.has(g.estilo) && estiloPara(g.estilo, m.id) && !usados.has(g.estilo)) : undefined
        // Reel de prueba: si el día ya tiene un grupo abierto (menos variantes que las pedidas), esta pieza es su siguiente variante
        const nVar = Math.min(VARIANTES_MAX, Math.max(2, pr.pruebas_reel?.variantes || VARIANTES_DEFECTO))
        const esPrueba = t.tipo === 'reel' && !!pr.pruebas_reel?.activa && !ganador
        const abierto = esPrueba && !encargo ? (() => {
          const g = new Map<string, FilaAgenda[]>()
          for (const a of delDia) if (a.grupo) g.set(a.grupo, [...(g.get(a.grupo) || []), a])
          const x = [...g.values()].find((v) => v.length < nVar && v[0].estilo && vecesEstilo(v[0].estilo) < tope)
          return x ? { grupo: x[0].grupo!, variante: Math.max(...x.map((a) => a.variante || 1)) + 1, estilo: x[0].estilo!, intencion: (x[0].intencion || 'captar') as Intencion, palabra: x[0].palabra, linea: x[0].linea_negocio } : undefined
        })() : undefined
        // Apuesta (10 %): el estilo en prueba aprobado con menos piezas que todavía no completa sus pruebas
        const deturno = !estiloPlan && !abierto && !ganador && ranura === 'apuesta' ? (t.prueba || []).filter((e) => aprobados.has(e) && estiloPara(e, m.id) && !usados.has(e) && (pruebas.get(e) || 0) < PRUEBAS_POR_ESTILO)
          .sort((a, b) => (pruebas.get(a) || 0) - (pruebas.get(b) || 0))[0] : undefined
        const estilo = abierto?.estilo || ganador?.estilo || estiloPlan || deturno || [...lista.slice(giro % lista.length), ...lista.slice(0, giro % lista.length)].find((e) => !usados.has(e)
          || (!!pr.repetir_estilos?.includes(e) && vecesEstilo(e) < tope))
        if (!estilo) { omitidos.push(`${m.nombre} ${dia.toISOString().slice(0, 10)} ${t.hora}: todos sus estilos ya salen ese día`); continue }
        if (deturno) pruebas.set(deturno, (pruebas.get(deturno) || 0) + 1)
        if (ganador) ganador.replicas++
        // Oferta dentro del tope del 40 % (las variantes de un grupo comparten la de su variante 1)
        // Cierre por estilo (ficha): 1 de cada `cada` piezas de ese estilo con su intención, las demás con `resto`
        const regla = pr.intencion_por_estilo?.[estilo]
        const porEstilo = regla && !abierto && !encargo?.intencion && !encargo?.palabra ? ((n) => (n % Math.max(1, regla.cada) === 0 ? regla.intencion : regla.resto))(nEstilo.get(estilo) || 0) : undefined
        // Palabra fija: la de la prueba abierta, la del encargo del plan o la del cierre por estilo (1 de cada N), con su línea
        // La fija del encargo o del cierre por estilo respeta el tope del 40 % del día; la de una prueba abierta no (es la misma pieza en otra variante)
        const fijaPedida = (encargo?.palabra || (porEstilo && porEstilo === regla?.intencion ? regla?.palabra : undefined) || '').toUpperCase()
        const palabraFija = (abierto?.palabra || '').toUpperCase() || (fijaPedida && delDia.filter((a) => a.palabra === fijaPedida).length < tope ? fijaPedida : '') || undefined
        const lineaFija = abierto?.linea || (palabraFija ? lineas?.find((l) => l.activa && l.palabras.map((w) => w.toUpperCase()).includes(palabraFija))?.id : undefined)
        const of = ofertaDe(abierto?.intencion || porEstilo || (ganador?.intencion as Intencion | undefined) || encargo?.intencion || t.intencion || intencionDeMezcla(mm?.mezcla, kTurno) || 'captar', kTurno, palabraFija, lineaFija)
        const intencion = of.intencion
        const uso = usos.get(estilo), usoMarca = uso?.marcas?.[m.id]
        // Línea de esta pieza: la única de la marca, o la que toca hoy en una marca con dos (Byron: desarrollo inmobiliario e IA)
        const lineasT = t.lineas?.length ? t.lineas : undefined
        const linea = lineasT ? lineasT[giro % lineasT.length] : undefined
        // Forma de gancho a prueba en ~3 de cada 10 piezas (rotación fija por hora, para que se pueda medir cuál pega)
        // Contador de turnos de la cuenta (día × turnos + turno): 3 de cada 10 seguidos, y cada prueba usa la forma siguiente
        const formas = (pr.ganchos_prueba || []).flatMap((g) => Array<GanchoPrueba>(Math.min(3, Math.max(1, Math.round(g.peso || 1)))).fill(g)), k = Math.floor(Date.parse(diaQuito(cuando.getTime())) / 86400e3) * pr.turnos.length + pr.turnos.indexOf(t)
        const prueba = formas.length && k % 10 < PRUEBA_DE_10 ? formas[(Math.floor(k / 10) * PRUEBA_DE_10 + (k % 10)) % formas.length] : undefined
        const formaVar = abierto && formas.length ? formas[(kTurno + abierto.variante) % formas.length] : undefined
        const tema = [abierto ? textoVariante(abierto.variante, formaVar?.texto)
          : ganador ? textoReplica(ganador)
          : pr.direccion_creativa
          ? `TEMA LIBRE para ${m.nombre} (${m.contenido.cuenta || ''}). Elige tú el tema, la forma y el ángulo con libertad creativa (lee la DIRECCIÓN CREATIVA de abajo): lo que más gente de este público querría ver hasta el final, guardar o mandarle a alguien.`
          : `TEMA LIBRE para ${m.nombre} (${m.contenido.cuenta || ''}). Elige tú un tema nuevo y concreto dentro de sus pilares, el que más le sirva a su público hoy.`,
          encargo?.texto ? `ENCARGO DEL PLAN ESTRATÉGICO PARA ESTA PIEZA (lo aprobó dirección; manda sobre el tema libre, con la voz del estilo): ${encargo.texto}` : '',
          esPrueba && !abierto ? `REEL DE PRUEBA (variante 1 de ${nVar}): sale primero a personas que NO siguen la cuenta; se entiende sin conocerla. Los primeros 3 segundos deciden: después se harán otros arranques de esta misma idea.` : '',
          !abierto && !ganador && ranura === 'apuesta' && !deturno ? 'APUESTA NUEVA (10 % de la cartera de la cuenta): prueba un formato, un tema o un ángulo que esta cuenta todavía no ha probado, con la voz del estilo.' : '',
          of.linea ? textoLinea(of.linea) : '',
          of.topada ? 'La oferta de la cuenta ya está en el tope del día (ninguna oferta pasa del 40 % de las piezas): esta pieza no pide palabra clave.' : '',
          !abierto && prueba ? `FORMA DE GANCHO A PROBAR EN ESTA PIEZA (prueba medida; úsala, con la voz del estilo): ${prueba.texto}. Escribe en salida/viral.json "tipo_gancho": "${prueba.id}".` : '',
          // Ficha de uso del estilo aprobada por Byron (qué es, qué entrega, para qué en esta marca y qué mejorar en su v2)
          uso ? `FICHA DE USO DEL ESTILO (aprobada por Byron; síguela con la voz del estilo): ${[uso.que_es && `es ${uso.que_es}`, uso.entrega && `entrega ${uso.entrega}`,
            usoMarca?.para && `en esta cuenta sirve para ${usoMarca.para}`, uso.duracion && `duración ${uso.duracion}`, uso.v2 && `mejoras de su v2: ${uso.v2}`].filter(Boolean).join('; ')}.` : '',
          ((fc) => fc ? `FECHA DEL AÑO CERCANA: ${fc.f.nombre} (${fc.f.fecha}, ${fc.faltan === 0 ? 'es hoy' : fc.faltan === 1 ? 'es mañana' : `faltan ${fc.faltan} días`}).${fc.f.enfoque ? ` ${fc.f.enfoque}` : ''} Úsala como ángulo si encaja con el público; si la marca tiene una campaña de esa fecha, alinéate con ella y no inventes ofertas.` : '')(fechaCercana(pr.fechas, diaQuito(cuando.getTime()), kTurno)),
          deturno ? `PIEZA DE PRUEBA DEL ESTILO (${(pruebas.get(deturno) || 1)} de ${PRUEBAS_POR_ESTILO}): se mide para decidir si el estilo se queda, se optimiza o se archiva. Hazla con todo.` : '',
          contextoMarca(of.marca, linea, temasHechos, intencion)].filter(Boolean).join('\n')
        const gancho = abierto ? formaVar : prueba
        const p: Record<string, unknown> = { ...parametrosBase(of.marca, t.tipo, estilo, 'continua', intencion), tema, ...(gancho ? { gancho_prueba: gancho.id } : {}), cartera: ganador ? 'variacion' : ranura === 'variacion' ? 'rinde' : ranura,
          ...(esPrueba ? { prueba_reel: { grupo: abierto?.grupo || crypto.randomUUID(), variante: abierto?.variante || 1, ranura: ranura === 'apuesta' ? 'apuesta' : 'rinde', estrategia: 'SS_PERFORMANCE' } } : {}),
          ...(ganador ? { replica_de: ganador.id } : {}), ...(of.palabra ? { palabra_asignada: of.palabra } : {}), ...(of.recurso_id ? { recurso_id: of.recurso_id } : {}), ...(of.topada ? { tope_oferta: true } : {}), ...(of.linea ? { linea_negocio: of.linea.id } : {}), ...(encargo?.orden ? { plan_orden: encargo.orden } : {}), ...(deturno ? { prueba_estilo: true } : {}),
          ...(encargo?.adjuntos?.length ? { adjuntos: encargo.adjuntos } : {}), ...(encargo?.aprobacion === 'manual' ? { aprobacion_manual: true } : {}) }
        // Guardados de Instagram (Byron, 2026-11-08): si hay uno sin usar que le sirve a esta cuenta, la pieza lo recrea con su estilo y su voz
        const lineasMarca = ((m.contenido as { identidad?: { lineas?: string[] } }).identidad?.lineas || []) as string[]
        // Radar con el mismo peso (Byron, 2026-11-11): un turno toma primero un guardado y el siguiente primero una idea del Radar; si una
        // fuente no tiene nada, se usa la otra.
        const buscarGuardado = () => m.contenido.cuenta ? siguienteGuardado(db, { cuentaMarca: m.contenido.cuenta, marcaId: m.id, lineas: linea ? [linea] : lineasMarca, tipo: t.tipo === 'reel' ? 'reel' : 'carrusel', excluir: usosGuardados.map((u) => u.guardado_id) }) : Promise.resolve(null)
        // Una variante (misma idea que su variante 1) o una réplica de un ganador no toma guardado ni idea del Radar
        const conFuente = !abierto && !ganador
        const radarPrimero = kTurno % 2 === 1
        let idea = conFuente && radarPrimero ? siguienteIdeaRadar(ideasRadar, t.tipo === 'reel' ? 'reel' : 'carrusel', radarUsadas) : null
        const g = idea || !conFuente ? null : await buscarGuardado()
        if (conFuente && !g && !idea) idea = siguienteIdeaRadar(ideasRadar, t.tipo === 'reel' ? 'reel' : 'carrusel', radarUsadas)
        if (g) Object.assign(p, { adjuntos: [...((p.adjuntos as unknown[]) || []), adjuntoDeGuardado(g)], recrear_referencia: true, guardado_id: g.id })
        // Tema y dibujo alineados (Byron, 2026-11-11: «si el tema y el estilo se alinean con mis marcas, ¿lo vuelves a diluir?»): si ya hay un
        // estilo aprobado sacado de la cuenta del guardado, la pieza usa ESE estilo, no el de la rotación.
        const estiloRef = g && g.tema !== 'otro' ? estiloDeCuenta.get(g.cuenta.toLowerCase()) : undefined
        if (estiloRef && estiloRef !== estilo && !estiloPlan && estiloPara(estiloRef, m.id)) Object.assign(p, { estilo: estiloRef, ...(pr.personajes?.[estiloRef]?.length ? { personajes: pr.personajes[estiloRef].slice(0, 3) } : {}),
          tema: `${p.tema}\nESTILO DEL REFERENTE: esta pieza usa el estilo sacado de @${g!.cuenta} (el mismo dibujo del original que Byron guardó), con su tema hecho nuestro.` })
        if (idea) { Object.assign(p, { tema: `${p.tema}\n${textoIdeaRadar(idea)}`, radar_pub: idea.id, radar_cuenta: idea.usuario }); radarUsadas.add(idea.id) }
        const err = await prepararParaFabrica(db, p, { marca_agua: { marca_id: m.id, modo: 'texto', cada: 5 }, linea })
        if (err) { omitidos.push(`${m.nombre} ${t.hora}: ${err}`); continue }
        filas.push(filaPieza(m, t.tipo, cuando, p))
        nEstilo.set(String(p.estilo || estilo), (nEstilo.get(String(p.estilo || estilo)) || 0) + 1)
        if (g) usosGuardados.push({ guardado_id: g.id, pieza_id: '' })
        const pr2 = p.prueba_reel as { grupo: string; variante: number } | undefined
        delDia.push({ fecha_programada: cuando.toISOString(), tipo: tipoFila(t.tipo), cuenta: ig, estilo: String(p.estilo || estilo), intencion, palabra: of.palabra, grupo: pr2?.grupo || null, variante: pr2?.variante || 0, linea_negocio: of.linea?.id || null })
        cupo--
      }
    }
  }
  omitidos.splice(0, omitidos.length, ...new Set(omitidos.map((o) => o.replace(/ \d{4}-\d{2}-\d{2} /, ' '))))   // un aviso por turno, no uno por día
  if (!filas.length) return { creadas: [], omitidos }
  if (op.simular) return { creadas: filas.map((x) => { const q = x.parametros as { estilo?: string; cartera?: string; intencion?: string; palabra_asignada?: string; prueba_reel?: { grupo: string; variante: number }; historia_embudo?: { paso: string }; linea_negocio?: string }
    return { id: '(simulación)', marca: String(x.propiedad_nombre), fecha: String(x.fecha_programada), tipo: String(x.tipo), estilo: String(q.estilo || ''),
      detalle: [q.cartera, q.intencion, q.palabra_asignada, q.prueba_reel ? `prueba ${q.prueba_reel.grupo.slice(0, 4)}·v${q.prueba_reel.variante}` : '', q.historia_embudo?.paso, q.linea_negocio && `línea:${q.linea_negocio}`].filter(Boolean).join(' ') } }), omitidos }
  // Una sola escritura (disco limitado, regla H), en orden de fecha: la PC hace primero lo que sale antes
  filas.sort((a, b) => String(a.fecha_programada).localeCompare(String(b.fecha_programada)))
  const { data: ins, error } = await db.from('publicaciones_programadas').insert(filas).select('id,tipo,fecha_programada,propiedad_nombre,parametros')
  if (error) throw error
  const creadas = ((ins || []) as { id: string; tipo: string; fecha_programada: string; propiedad_nombre: string; parametros: { estilo?: string } }[])
    .map((x) => ({ id: x.id, marca: x.propiedad_nombre, fecha: x.fecha_programada, tipo: x.tipo, estilo: x.parametros?.estilo || '' }))
  // Cada guardado tomado queda marcado con su pieza: no se recrea dos veces
  await marcarGuardadosUsados(db, ((ins || []) as { id: string; parametros: { guardado_id?: string } }[])
    .filter((x) => x.parametros?.guardado_id).map((x) => ({ guardado_id: x.parametros.guardado_id!, pieza_id: x.id })))
  await registrarEventos(db, creadas.map((c) => ({ pieza_id: c.id, tipo: 'creada' as const, actor: 'producción continua', detalle: { herramienta: 'continua', marca: c.marca, estilo: c.estilo, tipo: c.tipo } })))
  return { creadas, omitidos }
}

/** Aprobación automática (2026-11-16): las piezas «por aprobar» de las cuentas con `produccion.aprobacion = 'automatica'` pasan a la cola de
 *  publicación en su fecha. Corre cada hora en el publicador. Los controles de marca y referentes los hace el publicador antes de Meta. */
export async function aprobarSolas(db: Db): Promise<{ aprobadas: number }> {
  const { data: marcas } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
  const cuentas = ((marcas || []) as Marca[]).filter((m) => m.contenido?.produccion?.aprobacion === 'automatica' && m.contenido.redes?.ig_id).map((m) => String(m.contenido.redes!.ig_id))
  if (!cuentas.length) return { aprobadas: 0 }
  // Un reel que salió con la plantilla de respaldo (sin el agente: `aviso_motor`) no se aprueba solo (Byron, 2026-11-16: «¿salieron sin Claude?»)
  // Clips de un video largo y yapping NUNCA se aprueban solos (2026-11-22: los 10 primeros clips de Byron, de un video de un canal ajeno, salieron
  // solos en @aiuda.ia porque la cuenta tiene aprobación automática). Su video puede no ser propio y cada uno necesita el «dale» de Byron.
  const { data: piezas } = await db.from('publicaciones_programadas').select('id').eq('estado', 'por_aprobar').in('parametros->>cuenta_ig', cuentas)
    .is('generacion->estudio->>aviso_motor', null).is('parametros->>aprobacion_manual', null).not('parametros->>origen', 'in', '(clip,largo,yapping)')
    .select('id,parametros,caption').limit(80)
  // Dirección 2026-11-20 noche: sin intención no se aprueba sola; «captar» necesita su palabra y las demás no la llevan (motivoIntencion)
  const conIntencion = ((piezas || []) as { id: string; parametros: Record<string, unknown> | null; caption: string | null }[]).filter((p) => !motivoIntencion(p.parametros))
  // Series (2026-11-21): una parte se aprueba sola solo con la serie completa; una pieza suelta que anuncia «parte 1» no
  const ids: string[] = []
  // Orden 2 de dirección (2026-11-23): tampoco se aprueba sola una pieza que pide una palabra fuera de Líneas y ofertas
  const aprobadas = await listarRecursos(db, { soloAprobados: true })
  for (const p of conIntencion) { if (ids.length >= 50) break; if (!motivoPalabraCon(aprobadas, p) && !(await motivoSerie(db, p))) ids.push(p.id) }
  if (!ids.length) return { aprobadas: 0 }
  const ahora = new Date().toISOString()
  const { data: hechas } = await db.from('publicaciones_programadas').update({ estado: 'pendiente', aprobado_at: ahora, intentos: 0, updated_at: ahora })
    .in('id', ids).eq('estado', 'por_aprobar').select('id,fecha_programada')
  const ok = (hechas || []) as { id: string; fecha_programada: string }[]
  await registrarEventos(db, ok.map((p) => ({ pieza_id: p.id, tipo: 'aprobada' as const, actor: 'aprobación automática', detalle: { automatica: true, fecha_programada: p.fecha_programada } })))
  return { aprobadas: ok.length }
}
