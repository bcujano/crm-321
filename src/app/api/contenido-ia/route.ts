import { esPlataforma } from '@/lib/ia-llaves'
import { revisarPedidoEnNube } from '@/lib/suscripciones/cupo-reels'
import { estudioVivo } from '@/lib/marketing/estudio-vivo'
import { after, NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { config } from '@/lib/automatizaciones'
import { estimarCostoReel, TOPE_POR_DEFECTO, usd } from '@/lib/costo-reel'
import { palabraDelTexto } from '@/lib/palabra-clave'
import { motivoIntencion } from '@/lib/marketing/intencion'
import { motivoSerie, serieAPorAprobar } from '@/lib/marketing/series'
import { motivoPalabra } from '@/lib/marketing/palabra-matriz'
import { dmConEnlace, listarEntregables } from '@/lib/entregables'
import { idCuentaValido, limpiarEtiquetas } from '@/lib/marketing/etiquetas'
import { registrarEvento, registrarEventos } from '@/lib/marketing/eventos'
import { moverEnCola, ordenarCola, MOVIMIENTOS_COLA, type MovimientoCola, type PiezaEnCola } from '@/lib/marketing/cola'
import { prepararParaFabrica } from '@/lib/marketing/fabrica'
import { entregableDeRecurso, listarRecursos, resolverRecurso } from '@/lib/marketing/recursos'
import { aplicarMarca, fichaPorCuenta, fichasDeMarca, puedeSalirPor, reglasDe } from '@/lib/marketing/marcas'
import { limpiarCuentasExtra, propagarACuentasExtra } from '@/lib/marketing/cuentas-extra'
import { motivoReferentes } from '@/lib/marketing/referentes'
import { rellenarAgenda } from '@/lib/marketing/produccion-continua'
import { noticiasAContenido } from '@/lib/marketing/noticias-contenido'
import { semaforosCarruselDe, semaforosDe } from '@/lib/semaforo-viral'
import { esCanalPropio, fuenteDeVideo, palabrasDeMarca, parametrosClipping, type FuenteVideo } from '@/lib/marketing/clipping'
import { lineasYOfertas } from '@/lib/marketing/lineas-ofertas'
import { CARPETA_YAPPING, pedirPuntos } from '@/lib/marketing/yapping'
import { generarCodigo } from '@/lib/marketing/atribucion'
import { modeloGuardado } from '@/lib/marketing/modelo-viral-datos'
import { resumenTarjeta } from '@/lib/marketing/viralidad'
import { analisisDePiezas, leerPedido, listarPedidos, pedirAnalisis, plataformaDe, type EntradaViral } from '@/lib/marketing/viralidad-datos'

const LINEAS = ['inmobiliario', 'cargotectura', 'marca_personal']
const TIPOS = ['post', 'carrusel', 'reel', 'story']
const ORIGENES = ['crm', 'creativo_ia', 'marca_personal', 'ugc_ia', 'tema']
const VOCES_GOOGLE = ['Kore', 'Leda', 'Aoede', 'Zephyr', 'Sulafat', 'Achernar', 'Callirrhoe', 'Vindemiatrix', 'Puck', 'Charon', 'Fenrir', 'Orus', 'Gacrux', 'Algenib', 'Umbriel', 'Enceladus']
const NIVELES_ESTUDIO = ['basico', 'estandar', 'avanzado', 'cortometraje']
const MOTORES_IMAGEN = ['hyperframes', 'remotion', 'comparar', 'skia', 'carrusel']
// Piezas que arma un agente (en la PC de Byron o en la nube de respaldo): reels de HyperFrames/Remotion y carruseles de la Fábrica (2026-10-28)
const CON_AGENTE = ['hyperframes', 'remotion', 'carrusel']
const FORMATOS_ESTUDIO = ['como_hacer', 'mito_realidad', 'historia', 'pov', 'lista', 'pregunta_respuesta', 'comparacion', 'dato_curioso']
const VISUALES = ['auto', 'fotos_reales', 'render_ia']
const EDITABLES = ['propuesta', 'por_generar', 'por_aprobar', 'pendiente', 'error_generacion', 'error']
// Plan estratégico 2026-11-20 (el orgánico se mide por conversaciones): un reel o carrusel de la fábrica no se aprueba sin palabra clave
const piezaDeFabrica = (p: { origen?: string | null; tipo?: string | null }) => p.origen === 'ia' && (p.tipo === 'reel' || p.tipo === 'carrusel')

function parametrosDe(body: any) {
  const origen = ORIGENES.includes(body.origen) ? body.origen : body.linea === 'marca_personal' ? 'marca_personal' : 'crm'
  return {
    origen,
    visual: VISUALES.includes(body.visual) ? body.visual : 'auto',
    duracion: origen === 'ugc_ia' ? (Number(body.duracion) >= 15 ? 15 : 8) : Number(body.duracion) >= 10 ? 10 : 5,
    // Reels de tema libre (Estudio): sin fichas ni fotos. `temas` = lista que rota en las programaciones; `ahora` = que Railway no espere a GitHub.
    ...(origen === 'tema' ? {
      motor: 'estudio',
      // HyperFrames/Remotion: el prompt va tal cual al agente, así que se admite largo (hasta 4.000 caracteres)
      ...(typeof body.tema === 'string' && body.tema.trim() ? { tema: body.tema.trim().slice(0, CON_AGENTE.includes(body.motor_imagen) ? 4000 : 400) } : {}),
      ...(Array.isArray(body.temas) ? { temas: body.temas.map((t: unknown) => String(t).trim().slice(0, 400)).filter(Boolean).slice(0, 60) } : {}),
      ...(FORMATOS_ESTUDIO.includes(body.formato_estudio) ? { formato_estudio: body.formato_estudio } : {}),
      ...(typeof body.objetivo === 'string' && body.objetivo.trim() ? { objetivo: body.objetivo.trim().slice(0, 200) } : {}),
      ...(typeof body.tono === 'string' && body.tono.trim() ? { tono: body.tono.trim().slice(0, 120) } : {}),
      ...(MOTORES_IMAGEN.includes(body.motor_imagen) ? { motor_imagen: body.motor_imagen } : {}),
      ...(['haiku', 'sonnet', 'opus'].includes(body.modelo_ia) ? { modelo_ia: body.modelo_ia } : {}),
      // Imágenes en reels con agente: por defecto SOLO CÓDIGO (Byron, 2026-10-24)
      ...(CON_AGENTE.includes(body.motor_imagen) ? { imagenes: ['codigo', 'codigo_arte', 'libre'].includes(body.imagenes) ? body.imagenes : 'codigo' } : {}),
      ...(['hyperframes', 'remotion'].includes(body.motor_imagen) && body.direccion === 'libre' ? { direccion: 'libre' } : {}),
      // Estilo aprobado (2026-10-26): el agente recibe solo ese estilo y el reel debe salir con 0 segundos quietos
      ...(['hyperframes', 'carrusel'].includes(body.motor_imagen) && typeof body.estilo === 'string' && /^[a-z0-9-]{2,60}$/.test(body.estilo) ? { estilo: body.estilo } : {}),
      // Recurso del catálogo (SQL 114): la pieza pide SU palabra y entrega ese recurso (lib/marketing/fabrica.ts lo valida contra la marca)
      ...(typeof body.recurso_id === 'string' && /^[0-9a-f-]{36}$/i.test(body.recurso_id) ? { recurso_id: body.recurso_id } : {}),
      // Carrusel de la Fábrica (2026-10-28): formato, láminas sugeridas (un rango, no fijo) y solo en la PC de Byron (no gasta API)
      ...(body.motor_imagen === 'carrusel' ? { solo_local: true, formato: body.formato === '1:1' ? '1:1' : '4:5',
        laminas: /^\d{1,2}( a \d{1,2})?$/.test(String(body.laminas || '')) ? String(body.laminas) : '5 a 8',
        // El carrusel hermano de un reel (Byron, 2026-10-28: «con cada reel se genera también un carrusel del mismo tema»): espera a que el
        // reel esté hecho y se arma con su guion, su remate y su palabra clave
        ...(typeof body.reel_de === 'string' && /^[0-9a-f-]{36}$/.test(body.reel_de) ? { reel_de: body.reel_de } : {}) } : {}),
      // Personajes del elenco del estilo (2026-10-27): ids cortos, el primero presenta; el motor ignora los que el kit no tiene
      ...(['hyperframes', 'carrusel'].includes(body.motor_imagen) && body.estilo && Array.isArray(body.personajes) && body.personajes.length
        ? { personajes: body.personajes.map((x: unknown) => String(x)).filter((x: string) => /^[a-z]{2,20}$/.test(x)).slice(0, 3) } : {}),
      ...(body.recrear_referencia ? { recrear_referencia: true } : {}),   // el adjunto «referencia» es el reel a rehacer (2026-10-27)
      // Etiqueta (ads / orgánico) y cuenta a la que pertenece el contenido (2026-10-30): la cuenta es la misma que usa el publicador
      ...(limpiarEtiquetas(body.etiquetas).length ? { etiquetas: limpiarEtiquetas(body.etiquetas) } : {}),
      ...(idCuentaValido(body.cuenta_ig) ? { cuenta_ig: String(body.cuenta_ig), ...(idCuentaValido(body.pagina_id) ? { pagina_id: String(body.pagina_id) } : {}) } : {}),
      // Estrategia del reel (2026-10-26): objetivo, ángulo de ataque, público, dolor y llamada. Queda guardada para segmentar la pauta.
      ...(body.estrategia && typeof body.estrategia === 'object' ? { estrategia: {
        objetivo: ['educar', 'tutorial', 'vender', 'promocion', 'anuncio', 'captar', 'autoridad', 'historia'].includes(body.estrategia.objetivo) ? body.estrategia.objetivo : '',
        angulo: ['dolor', 'error', 'mito', 'aspiracion', 'perdida', 'comparacion', 'prueba', 'curiosidad', 'urgencia', 'autoridad'].includes(body.estrategia.angulo) ? body.estrategia.angulo : '',
        publico: String(body.estrategia.publico || '').trim().slice(0, 200), dolor: String(body.estrategia.dolor || '').trim().slice(0, 200),
        llamada: ['comentar', 'whatsapp', 'enlace'].includes(body.estrategia.llamada) ? body.estrategia.llamada : 'comentar' } } : {}),
      // Lo adjuntado desde la Biblioteca del Estudio, ya resuelto (texto y enlaces), para que el agente no dependa de consultas extra
      ...(Array.isArray(body.adjuntos) ? { adjuntos: body.adjuntos.slice(0, 30).map((a: { clave?: unknown; tipo?: unknown; nombre?: unknown; texto?: unknown; url?: unknown; urls?: unknown; referente?: { obra?: unknown; cuenta?: unknown } | null }) => ({
        // la ficha de la Biblioteca de donde sale (2026-11-19): la fábrica comprueba que esa referencia sea para esta cuenta
        ...(typeof a.clave === 'string' && /^[0-9a-f-]{36}$/i.test(a.clave) ? { clave: a.clave } : {}),
        tipo: String(a.tipo || 'elemento').slice(0, 20), nombre: String(a.nombre || '').slice(0, 140), texto: String(a.texto || '').slice(0, 4000),
        url: typeof a.url === 'string' && /^https:\/\//.test(a.url) ? a.url.slice(0, 800) : undefined,
        // las láminas de un carrusel de referencia (2026-10-28)
        ...(Array.isArray(a.urls) ? { urls: a.urls.map(String).filter((u: string) => /^https:\/\//.test(u)).slice(0, 20).map((u: string) => u.slice(0, 800)) } : {}),
        // obra de otra empresa (2026-11-07): el motor exige «referencia local» en la lámina que la use, la línea del caption y parametros.referentes
        ...(a.referente && typeof a.referente.obra === 'string' && a.referente.obra.trim()
          ? { referente: { obra: a.referente.obra.trim().slice(0, 120), cuenta: String(a.referente.cuenta || '').trim().slice(0, 40) || null } } : {}) })) } : {}),
      // Controles de cada motor: solo listas de nombres cortos (el motor ignora lo que no conoce)
      ...(body.hf_config && typeof body.hf_config === 'object' ? { hf_config: {
        ejemplo: String(body.hf_config.ejemplo || '').slice(0, 60), subtitulos: String(body.hf_config.subtitulos || 'motor').slice(0, 60),
        piezas: (Array.isArray(body.hf_config.piezas) ? body.hf_config.piezas : []).map((x: unknown) => String(x).slice(0, 60)).slice(0, 12) } } : {}),
      ...(body.rm_config && typeof body.rm_config === 'object' ? { rm_config: {
        transiciones: (Array.isArray(body.rm_config.transiciones) ? body.rm_config.transiciones : []).map((x: unknown) => String(x).slice(0, 30)).slice(0, 10),
        cine: (Array.isArray(body.rm_config.cine) ? body.rm_config.cine : []).map((x: unknown) => String(x).slice(0, 30)).slice(0, 10),
        subtitulos: String(body.rm_config.subtitulos || 'tiktok').slice(0, 20), fuente: String(body.rm_config.fuente || 'Montserrat').slice(0, 30),
        efectos: (Array.isArray(body.rm_config.efectos) ? body.rm_config.efectos : []).map((x: unknown) => String(x).slice(0, 20)).slice(0, 5),
        transicionCuadros: Math.min(30, Math.max(4, Number(body.rm_config.transicionCuadros) || 9)) } } : {}),
      ...(body.ahora ? { ahora: true } : {}),
      // Duración objetivo (10–180 s) y nivel de producción: el director escribe el guion a esa medida.
      ...(Number(body.duracion_s) >= 10 ? { duracion_s: Math.min(180, Math.round(Number(body.duracion_s))) } : {}),
      ...(NIVELES_ESTUDIO.includes(body.nivel) ? { nivel: body.nivel } : {}),
      ...(VOCES_GOOGLE.includes(body.voz) ? { voz: body.voz, ...(body.voz_unica ? { voz_unica: true } : {}) } : {}),
    } : {}),
  }
}

function fuenteDe(body: any, origen: string) {
  if (origen === 'marca_personal') return { source: 'marca_personal', id: 'marca_personal', nombre: 'Marca personal' }
  if (body.propiedad_source && body.propiedad_id) {
    return { source: body.propiedad_source, id: String(body.propiedad_id), nombre: body.propiedad_nombre || 'Sin nombre' }
  }
  return { source: 'auto', id: 'auto', nombre: origen === 'tema' ? 'Tema libre' : origen === 'creativo_ia' ? 'Creativo IA' : origen === 'ugc_ia' ? 'UGC · Byron' : 'Elección automática' }
}


/** Topes de gasto del Estudio de reels (Panel de Control → Automatizaciones → estudio_reels, config {tope_reel_usd, tope_mes_usd}) y lo gastado este mes. */
async function topesEstudio(db: Awaited<ReturnType<typeof clienteDe>>) {
  const c = await config('estudio_reels')
  const topeReel = Number(c?.tope_reel_usd) > 0 ? Number(c.tope_reel_usd) : TOPE_POR_DEFECTO.reel_usd
  const topeMes = Number(c?.tope_mes_usd) > 0 ? Number(c.tope_mes_usd) : TOPE_POR_DEFECTO.mes_usd
  const inicio = new Date(); inicio.setUTCDate(1); inicio.setUTCHours(0, 0, 0, 0)
  const { data } = await db.from('ia_uso').select('costo_usd').eq('modulo', 'estudio_reels').gte('created_at', inicio.toISOString()).limit(5000)
  const gastoMes = (data || []).reduce((t: number, x: { costo_usd: number | null }) => t + Number(x.costo_usd || 0), 0)
  return { topeReel, topeMes, gastoMes }
}

function motorConfig() {
  return { url: process.env.POSTPRO_SERVICE_URL, secret: process.env.MOTOR_SECRET }
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const desde = searchParams.get('desde')
  const hasta = searchParams.get('hasta')
  if (!desde || !hasta) return NextResponse.json({ error: 'desde y hasta son requeridos' }, { status: 400 })

  const db = await clienteDe(auth)
  const [piezas, porAprobar, reglas, enProceso] = await Promise.all([
    // Calendario (Byron, 2026-10-24): se ve TODO lo programado por reglas o a mano y lo publicado; solo se excluyen los reels de tema libre del Estudio que aún no están
    // programados ni publicados (esos viven en su lista de Reels). Antes filtraba por estado y escondía también lo programado que seguía por generar o con error.
    db.from('publicaciones_programadas').select('*')
      .gte('fecha_programada', desde).lt('fecha_programada', hasta)
      .not('estado', 'in', '(cancelado,propuesta)').order('fecha_programada', { ascending: true }),
    db.from('publicaciones_programadas').select('*')
      .in('estado', ['propuesta', 'por_aprobar', 'error_generacion']).order('fecha_programada', { ascending: true }),
    db.from('contenido_reglas').select('*').order('created_at', { ascending: false }),
    // Lo que se está dibujando AHORA (Byron, 2026-10-24: «quiero verlos mientras se están generando»): no es calendario ni por aprobar, pero se ve en su lista.
    db.from('publicaciones_programadas').select('*').in('estado', ['por_generar', 'generando']).order('created_at', { ascending: false }).limit(50),
  ])
  const error = piezas.error || porAprobar.error || reglas.error || enProceso.error
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  const sinProgramar = ['por_generar', 'generando', 'por_aprobar', 'error_generacion']
  // Las piezas del estudio (tema libre, y clips de un video largo: el pedido «largo» y cada «clip») van a su lista mientras no estén programadas
  const calendario = (piezas.data || []).filter((p: { estado: string; parametros?: { origen?: string } }) => !(['tema', 'largo', 'clip', 'yapping'].includes(p.parametros?.origen || '') && sinProgramar.includes(p.estado)))
  return NextResponse.json({ piezas: calendario, por_aprobar: porAprobar.data, reglas: reglas.data, en_proceso: enProceso.data })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = await clienteDe(auth)
  const body = await request.json()
  const ahora = new Date().toISOString()
  // Aprobar una idea o forzar una generación gasta créditos de Higgsfield: solo administradores.
  if (['aprobar_idea', 'generar_ahora'].includes(body.action) && !auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador puede hacer esto (gasta dinero o créditos)' }, { status: 403 })

  try {
    switch (body.action) {
      case 'crear_pieza': {
        const { fecha_programada, linea, tipo, plataformas, instrucciones, requiere_aprobacion } = body
        if (!fecha_programada || !LINEAS.includes(linea) || !TIPOS.includes(tipo)) {
          return NextResponse.json({ error: 'Fecha, línea y tipo son requeridos' }, { status: 400 })
        }
        const parametros = parametrosDe(body)
        if (parametros.origen === 'tema' && !(parametros as { tema?: string }).tema) return NextResponse.json({ error: 'Escribe el tema del reel' }, { status: 400 })
        // Empresa cliente (Leyenda): el reel se hace en la nube con SUS APIs (motor/llaves.py en postpro-321) y dentro de su cupo mensual; nunca en la PC ni con las llaves de la plataforma.
        const esCliente = !esPlataforma(auth.agent.empresa_id)
        if (esCliente) {
          if (tipo !== 'reel') return NextResponse.json({ error: 'En la nube solo se hacen reels. Los carruseles se hacen en tu propia PC con el plan Empresas.' }, { status: 400 })
          const errNube = await revisarPedidoEnNube(auth.agent.empresa_id as string, Math.min(6, Math.max(1, Number(body.partes) || 1)))
          if (errNube) return NextResponse.json({ error: errNube }, { status: 400 })
          const pp = parametros as Record<string, unknown>
          pp.ejecutor = 'nube'; delete pp.solo_local
        }
        const fuente = fuenteDe(body, parametros.origen)
        // Lo que la fábrica necesita (entregables reales, palabras y dibujos ya usados, marca de agua, estilo aprobado): un solo lugar (lib/marketing/fabrica.ts)
        const errFabrica = await prepararParaFabrica(db, parametros as Record<string, unknown>, { marca_agua: body.marca_agua, sin_marca_agua: !!body.sin_marca_agua })
        if (errFabrica) return NextResponse.json({ error: errFabrica }, { status: 400 })
        // Cuentas adicionales (Byron, 2026-11-17): la principal da la marca; en las demás se publica una copia cuando la principal sale (lib/marketing/cuentas-extra.ts)
        const extrasPedidas = limpiarCuentasExtra(body.cuentas_extra, (parametros as { cuenta_ig?: string }).cuenta_ig)
        if (extrasPedidas.length) {
          if (!(parametros as { cuenta_ig?: string }).cuenta_ig) return NextResponse.json({ error: 'Elige primero la cuenta principal: da la marca al reel. Las demás reciben una copia.' }, { status: 400 })
          const fichasExtra = await fichasDeMarca(db)
          const sinFicha = extrasPedidas.filter((ig) => !fichaPorCuenta(fichasExtra, ig))
          if (sinFicha.length) return NextResponse.json({ error: 'Una de las cuentas adicionales no tiene su ficha de marca en la Biblioteca: no se puede publicar por ella.' }, { status: 400 })
          ;(parametros as Record<string, unknown>).cuentas_extra = extrasPedidas
        }
        if (!esCliente && parametros.origen === 'tema' && (parametros as { motor_imagen?: string }).motor_imagen !== 'carrusel') {   // el carrusel lo hace la PC (plan Max): no gasta API
          // Control de gasto: el reel no se crea si su estimado pasa el tope por reel o el tope del mes.
          const p = parametros as { duracion_s?: number; nivel?: string }
          const est = estimarCostoReel(p.duracion_s || 30, p.nivel || 'estandar')
          const { topeReel, topeMes, gastoMes } = await topesEstudio(db)
          if (est.total > topeReel) return NextResponse.json({ error: `Este reel costaría ≈ ${usd(est.total)} y el tope por reel es ${usd(topeReel)}. Baja la duración o el nivel, o sube el tope en Panel de Control → Automatizaciones.` }, { status: 400 })
          if (gastoMes + est.ia > topeMes) return NextResponse.json({ error: `Llevas ${usd(gastoMes)} este mes en reels y el tope mensual es ${usd(topeMes)}. Sube el tope en Panel de Control → Automatizaciones si quieres seguir.` }, { status: 400 })
        }
        // Serie o historia en varias partes (Byron, 2026-10-26: «podría hacer una mini historia de varias partes»): un reel por parte, en orden;
        // el agente de cada parte recibe el guion de las anteriores (motor/agente.py) y cierra dejando ganas de la siguiente.
        // Desde qué herramienta se pidió (trazabilidad, 2026-10-30): animaciones, carruseles, contenido, plan, publicidad…
        if (/^[a-z-]{2,30}$/.test(String(body.herramienta || ''))) (parametros as Record<string, unknown>).herramienta = String(body.herramienta)
        // «ads» se publica apenas el estudio lo termina (Byron, 2026-10-30): queda escrito quién lo aprobó de antemano (solo un administrador)
        if ((parametros as { etiquetas?: string[] }).etiquetas?.includes('ads') && auth.isAdmin) {
          (parametros as Record<string, unknown>).publicar_al_terminar = { aprobado_por: auth.agent.id, cuando: new Date().toISOString() }
        }
        const partes = ['hyperframes', 'remotion'].includes(String((parametros as { motor_imagen?: string }).motor_imagen)) ? Math.min(6, Math.max(1, Number(body.partes) || 1)) : 1
        // Con votación (2026-11-01) solo se encarga la parte 1: cada parte siguiente sale de lo que vota el público (lib/marketing/series-votacion.ts)
        const votacion = partes > 1 && body.votacion === true
        const serie = partes > 1 ? { id: crypto.randomUUID(), nombre: String(body.serie_nombre || '').trim().slice(0, 80) || String((parametros as { tema?: string }).tema || '').slice(0, 60), total: partes,
          ...(votacion ? { votacion: true } : {}) } : null
        const base = Date.now()
        const filas = Array.from({ length: votacion ? 1 : partes }, (_, k) => ({
          origen: 'ia',
          estado: 'por_generar',
          linea,
          tipo,
          // Una parte por día (series completas, 2026-11-21: máximo 48 h entre partes)
          fecha_programada: k && !Number.isNaN(Date.parse(fecha_programada)) ? new Date(Date.parse(fecha_programada) + k * 86400e3).toISOString() : fecha_programada,
          plataformas: plataformas?.length ? plataformas : ['instagram', 'facebook'],
          propiedad_source: fuente.source,
          propiedad_id: fuente.id,
          propiedad_nombre: fuente.nombre,
          parametros: { ...parametros, instrucciones: instrucciones || '', ...(serie ? { serie: { ...serie, parte: k + 1 } } : {}) },
          requiere_aprobacion: requiere_aprobacion !== false,
          created_by: auth.agent.id,
          created_at: new Date(base + k * 1000).toISOString(),   // el estudio las toma en orden de creación: parte 1, 2, 3…
        }))
        const { data: creadas, error } = await db.from('publicaciones_programadas').insert(filas).select()
        if (error) throw error
        const pq = parametros as { motor_imagen?: string; estilo?: string; etiquetas?: string[]; cuenta_ig?: string; herramienta?: string; publicar_al_terminar?: unknown }
        await registrarEventos(db, (creadas || []).map((c: { id: string }) => ({ pieza_id: c.id, tipo: 'creada' as const, actor_id: auth.agent.id,
          detalle: { herramienta: pq.herramienta || 'contenido', tipo, motor: pq.motor_imagen || null, estilo: pq.estilo || null, etiquetas: pq.etiquetas || [],
            cuenta_ig: pq.cuenta_ig || null, aprobada_de_antemano: !!pq.publicar_al_terminar } })))
        const data = creadas?.[0]
        // Los reels con HyperFrames/Remotion los dibuja GitHub: se le avisa AL INSTANTE (sin esperar la corrida de cada hora).
        // Necesita GITHUB_ACTIONS_TOKEN (permiso «Actions: write» solo sobre bcujano/postpro-321) en Vercel; sin él, queda la corrida horaria.
        let aviso_render: string | undefined
        if ((parametros as { motor_imagen?: string }).motor_imagen === 'carrusel') {
          const est = await db.from('estudio_estado').select('updated_at,valor').eq('clave', 'estudio_local').maybeSingle()
          const vivo = estudioVivo(est.data?.updated_at, est.data?.valor as { estado?: string } | null)
          aviso_render = vivo ? 'Tu PC lo hace en su turno (misma cola que los reels, por orden de llegada).' : 'Tu PC está apagada: el carrusel espera en la cola hasta que la enciendas.'
        } else if (parametros.origen === 'tema' && ['hyperframes', 'remotion', 'comparar'].includes(String((parametros as { motor_imagen?: string }).motor_imagen))) {
          const est = await db.from('estudio_estado').select('updated_at,valor').eq('clave', 'estudio_local').maybeSingle()
          const localVivo = estudioVivo(est.data?.updated_at, est.data?.valor as { estado?: string } | null)
          const tk = process.env.GITHUB_ACTIONS_TOKEN
          if (localVivo && (parametros as { motor_imagen?: string }).motor_imagen !== 'comparar') aviso_render = 'Tu PC (Claude Code con plan Max) lo está tomando ahora.'
          else if (!tk) aviso_render = 'Sin conexión directa con GitHub: el reel empezará en la próxima corrida horaria.'
          else {
            try {
              const r = await fetch('https://api.github.com/repos/bcujano/postpro-321/actions/workflows/render.yml/dispatches', {
                method: 'POST', headers: { Authorization: `Bearer ${tk}`, Accept: 'application/vnd.github+json' }, body: JSON.stringify({ ref: 'main' }),
              })
              if (!r.ok) aviso_render = `GitHub no aceptó el aviso (${r.status}): empezará en la próxima corrida horaria.`
            } catch { aviso_render = 'No se pudo avisar a GitHub: empezará en la próxima corrida horaria.' }
          }
        }
        return NextResponse.json({ pieza: data, partes: creadas?.length || 1, aviso_render, ...(votacion ? { votacion: true, total: partes } : {}) })
      }

      case 'yapping_puntos': {
        // Puntos de conversación para hablar a cámara (lib/marketing/yapping.ts). Quedan en la Biblioteca (tipo prompt, etiqueta yapping)
        // para abrirlos en el teleprompter del celular.
        const fichas = await fichasDeMarca(db)
        const ficha = fichaPorCuenta(fichas, body.cuenta_ig)
        if (!ficha) return NextResponse.json({ error: 'Elige la cuenta: cada video sale por la cuenta de su marca' }, { status: 400 })
        const audio = body.audio && typeof body.audio.base64 === 'string' && /^audio\/[a-z0-9.+-]+/.test(String(body.audio.tipo || ''))
          ? { base64: body.audio.base64.slice(0, 4_000_000), tipo: String(body.audio.tipo).split(';')[0] } : null
        const { data: hechos } = await db.from('publicaciones_programadas').select('tema:parametros->>tema').eq('parametros->>cuenta_ig', ficha.contenido.redes!.ig_id)
          .gte('created_at', new Date(Date.now() - 30 * 86400e3).toISOString()).neq('estado', 'cancelado').limit(60)
        const r = await pedirPuntos({ tema: body.tema, audio, palabra: String(body.palabra || '') }, ficha,
          ((hechos || []) as { tema?: string }[]).map((h) => String(h.tema || '').split('\n')[0].slice(0, 110)).filter((t) => t && !t.startsWith('TEMA LIBRE')))
        await db.from('ia_uso').insert({ modulo: 'yapping', modelo: r.uso.modelo, tokens_entrada: r.uso.tokens_entrada, tokens_salida: r.uso.tokens_salida, costo_usd: r.uso.costo_usd }).then(() => undefined, () => undefined)
        const { data: guion, error } = await db.from('estudio_biblioteca').insert({ tipo: 'prompt', motor: 'ambos', nombre: `Yapping · ${r.ganchos[0] || r.tema.slice(0, 60) || 'nota de voz'}`.slice(0, 120),
          descripcion: r.situacion, tags: ['yapping'], created_by: auth.agent.id,
          contenido: { yapping: true, cuenta_ig: ficha.contenido.redes!.ig_id, marca: ficha.nombre, tema: r.tema, transcripcion: r.transcripcion, situacion: r.situacion, ganchos: r.ganchos,
            puntos: r.puntos, cierre: r.cierre, palabra: r.palabra, destino: r.destino, avisos: r.avisos, costo_usd: r.uso.costo_usd } }).select('id,nombre,contenido,created_at').single()
        if (error) throw error
        return NextResponse.json({ guion })
      }

      case 'yapping_lista': {
        const { data } = await db.from('estudio_biblioteca').select('id,nombre,contenido,created_at').eq('tipo', 'prompt').contains('tags', ['yapping']).order('created_at', { ascending: false }).limit(20)
        return NextResponse.json({ guiones: data || [] })
      }

      case 'yapping_guion': {
        const { data } = await db.from('estudio_biblioteca').select('id,nombre,contenido,created_at').eq('id', body.id).contains('tags', ['yapping']).maybeSingle()
        if (!data) return NextResponse.json({ error: 'No encuentro esos puntos' }, { status: 404 })
        return NextResponse.json({ guion: data })
      }

      case 'yapping_editar': {
        // Byron ya grabó: la toma está en Drive «Material 321/Yapping». La PC la edita (motor/yapping.py) y la deja por aprobar.
        const { data: g } = await db.from('estudio_biblioteca').select('id,contenido').eq('id', body.id).contains('tags', ['yapping']).maybeSingle()
        if (!g) return NextResponse.json({ error: 'No encuentro esos puntos' }, { status: 404 })
        const c = g.contenido as { cuenta_ig: string; palabra: string; destino: string; ganchos: string[]; puntos: string[]; cierre: string; situacion: string }
        const fuente = fuenteDeVideo(body.archivo)
        if ('error' in fuente || fuente.tipo === 'youtube') return NextResponse.json({ error: 'error' in fuente && fuente.error.startsWith('El archivo') ? fuente.error : 'Sube la toma desde tu dispositivo o escribe el nombre del archivo que dejaste en la carpeta Material 321/Yapping de tu Drive' }, { status: 400 })
        const gancho = typeof body.gancho === 'string' && c.ganchos.includes(body.gancho) ? body.gancho : c.ganchos[0] || c.situacion
        const parametros: Record<string, unknown> = { origen: 'yapping', motor: 'yapping', motor_imagen: 'yapping', solo_local: true, aprobacion_manual: true, herramienta: 'animaciones',
          tema: gancho, fuente_video: { ...fuente, carpeta: CARPETA_YAPPING }, guion_id: g.id, guion: { gancho, puntos: c.puntos, cierre: c.cierre },
          palabra_clave: c.palabra, destino: c.destino, cuenta_ig: c.cuenta_ig, derechos: { declarado_por: auth.agent.id, cuando: new Date().toISOString(), propio: true } }
        const errMarca = await aplicarMarca(db, parametros, {})
        if (errMarca) return NextResponse.json({ error: errMarca }, { status: 400 })
        const { data: usadosY } = await db.from('publicaciones_programadas').select('c:parametros->>codigo_pieza').not('parametros->>codigo_pieza', 'is', null).limit(5000)
        parametros.codigo_pieza = generarCodigo('reel', ((usadosY || []) as { c?: string | null }[]).map((u) => u.c || '').filter(Boolean))
        const ficha = fichaPorCuenta(await fichasDeMarca(db), c.cuenta_ig)
        const { data: pz, error } = await db.from('publicaciones_programadas').insert({
          origen: 'ia', estado: 'por_generar', linea: 'marca_personal', tipo: 'reel', fecha_programada: new Date().toISOString(), plataformas: ['instagram', 'facebook'],
          propiedad_source: 'marca_personal', propiedad_id: 'marca_personal', propiedad_nombre: ficha?.nombre || '', parametros, requiere_aprobacion: true, created_by: auth.agent.id,
        }).select().single()
        if (error) throw error
        await registrarEvento(db, pz.id, 'creada', { herramienta: 'animaciones', motor: 'yapping', cuenta_ig: c.cuenta_ig }, { id: auth.agent.id })
        const est = await db.from('estudio_estado').select('valor').eq('clave', 'estudio_local').maybeSingle()
        const caps = ((est.data?.valor || {}) as { capacidades?: string[] }).capacidades || []
        return NextResponse.json({ pieza: pz, aviso: caps.includes('clipping') ? 'Tu PC la edita en su turno y la deja por aprobar.' : 'La edición automática todavía no está instalada en tu PC: la toma queda en cola y se edita cuando se instale.' })
      }

      case 'prediccion_viral': {
        // Análisis de viralidad de una pieza del CRM antes de aprobarla (lib/marketing/viralidad.ts: una función para todo)
        const { data: pz } = await db.from('publicaciones_programadas').select('id,tipo,caption,fecha_programada,parametros,generacion,media_urls').eq('id', body.id).maybeSingle()
        if (!pz) return NextResponse.json({ error: 'No encuentro esa pieza' }, { status: 404 })
        const a = (await analisisDePiezas(db, [pz]))[pz.id]
        const pedido = await leerPedido(db, `viral:pieza:${pz.id}`, null)
        return NextResponse.json({ analisis: a, medicion: pedido ? { estado: pedido.pedido.estado, error: pedido.pedido.error } : null })
      }

      case 'prediccion_viral_lote': {
        // Lo mismo para las tarjetas (una consulta para toda la lista)
        const ids = (Array.isArray(body.ids) ? body.ids : []).map(String).filter((x: string) => /^[0-9a-f-]{36}$/.test(x)).slice(0, 80)
        if (!ids.length) return NextResponse.json({ resumen: {} })
        const { data: pzs } = await db.from('publicaciones_programadas').select('id,tipo,caption,fecha_programada,parametros,generacion').in('id', ids)
        const an = await analisisDePiezas(db, pzs || [])
        return NextResponse.json({ resumen: Object.fromEntries(Object.entries(an).map(([id, a]) => [id, resumenTarjeta(a)])) })
      }

      case 'modelo_viral': {
        // El modelo guardado (≈ 22 KB) para la predicción temprana en el navegador mientras se escribe el pedido
        return NextResponse.json({ modelo: await modeloGuardado(db) })
      }

      case 'viralidad_pedir': {
        // Herramienta de viralidad (Marketing → Viralidad), ficha de referencia o pieza propia: el estudio mide el video (motor/viralidad.py)
        const fichas = await fichasDeMarca(db)
        const cuenta = String(body.cuenta_ig || '')
        if (!fichaPorCuenta(fichas, cuenta)) return NextResponse.json({ error: 'Elige la cuenta donde se publicaría: la predicción se compara con su mediana' }, { status: 400 })
        let entrada: EntradaViral
        if (body.biblioteca_id) {
          const { data: f } = await db.from('estudio_biblioteca').select('id,contenido').eq('id', body.biblioteca_id).eq('tipo', 'archivo').maybeSingle()
          if (!f) return NextResponse.json({ error: 'No encuentro esa referencia' }, { status: 404 })
          const c = (f.contenido || {}) as { url?: string; enlace?: string; texto?: string; cuenta?: string; clase?: string }
          if (!c.url && !c.enlace) return NextResponse.json({ error: 'Esa referencia no tiene video ni enlace' }, { status: 400 })
          entrada = { tipo: 'referencia', biblioteca_id: f.id, url: c.url, enlace: c.enlace, texto: c.texto || null, cuenta_autor: c.cuenta || null }
        } else if (body.pieza_id) {
          const { data: pz } = await db.from('publicaciones_programadas').select('id,media_urls').eq('id', body.pieza_id).maybeSingle()
          const url = (pz?.media_urls || []).find((u: string) => /\.(mp4|mov|webm)(\?|$)/i.test(u))
          if (!url) return NextResponse.json({ error: 'Esa pieza todavía no tiene video para medir' }, { status: 400 })
          entrada = { tipo: 'pieza', pieza_id: pz!.id, url }
        } else {
          const enlace = String(body.enlace || '').trim()
          const pl = plataformaDe(enlace)
          if (!pl) return NextResponse.json({ error: 'Pega un enlace de Instagram, TikTok o YouTube, o sube el video' }, { status: 400 })
          if (pl === 'instagram') return NextResponse.json({ error: 'Los de Instagram entran como referencia (se guardan en la Biblioteca)', usar_referencia: true }, { status: 400 })
          entrada = { tipo: 'enlace', enlace }
        }
        const clave = await pedirAnalisis(db, entrada, cuenta, auth.agent.id)
        const est = await db.from('estudio_estado').select('valor,updated_at').eq('clave', 'estudio_local').maybeSingle()
        const v = (est.data?.valor || {}) as { estado?: string; capacidades?: string[] }
        const vivo = estudioVivo(est.data?.updated_at, v)
        return NextResponse.json({ clave, aviso: !(v.capacidades || []).includes('viralidad') ? 'La medición del video todavía no está instalada en tu PC: queda en cola.' : vivo ? 'Tu PC lo mide en su turno (1 a 3 minutos).' : 'Tu PC está apagada: queda en cola.' })
      }

      case 'viralidad_ver': {
        if (!/^viral:/.test(String(body.clave || ''))) return NextResponse.json({ error: 'Pedido desconocido' }, { status: 400 })
        const r = await leerPedido(db, String(body.clave))
        if (!r) return NextResponse.json({ error: 'No encuentro ese análisis' }, { status: 404 })
        return NextResponse.json(r)
      }

      case 'viralidad_lista': {
        return NextResponse.json({ pedidos: (await listarPedidos(db)).map((x) => ({ clave: x.clave, estado: x.valor.estado, entrada: x.valor.entrada, cuenta_ig: x.valor.cuenta_ig,
          titulo: x.valor.resultado?.primera_frase || x.valor.resultado?.texto?.split('\n')[0] || ('enlace' in x.valor.entrada ? x.valor.entrada.enlace : '') || '', updated_at: x.updated_at, error: x.valor.error })) })
      }

      case 'clipping_opciones': {
        // Para el formulario de clips: cada cuenta con ficha de marca, sus palabras clave fijas y si su ficha tiene canal de YouTube
        // Palabras: las de las ofertas aprobadas de cada marca en «Líneas y ofertas» (clipping.palabrasDeMarca)
        const [fichas, matriz] = await Promise.all([fichasDeMarca(db), lineasYOfertas(db)])
        return NextResponse.json({ cuentas: fichas.map((m) => ({ cuenta_ig: m.contenido.redes!.ig_id, marca: m.nombre,
          palabras: palabrasDeMarca(matriz.find((x) => x.marca_id === m.id), m).map((x) => ({ palabra: x.palabra.toUpperCase(), destino: x.destino })),
          youtube: (m.contenido.redes?.enlaces || []).filter((e) => /youtube\.com|youtu\.be/i.test(e)) })) })
      }

      case 'crear_clipping': {
        // Clips de un video largo propio (Byron, 2026-11-19; docs/50-clipping-y-yapping.md). Entra a la cola de la PC del estudio; la nube
        // nunca lo toma (solo_local). Cada clip sale después como pieza propia «por aprobar» con su palabra clave y su código reservado aquí.
        const fichas = await fichasDeMarca(db)
        const ficha = fichaPorCuenta(fichas, body.cuenta_ig)
        const matriz = ficha ? await lineasYOfertas(db, ficha.id) : []
        const r = parametrosClipping(body, ficha, auth.agent.id, new Date(), palabrasDeMarca(matriz[0], ficha))
        if ('error' in r) return NextResponse.json({ error: r.error }, { status: 400 })
        const parametros = r.parametros
        const fuente = parametros.fuente_video as FuenteVideo
        if (fuente.tipo === 'youtube') {
          // oEmbed público de YouTube (sin llave): título y canal. Un video privado o borrado no responde, y tampoco se podría bajar.
          const oe = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(fuente.url)}`, { signal: AbortSignal.timeout(10000) }).catch(() => null)
          if (!oe?.ok) return NextResponse.json({ error: 'YouTube no muestra ese video: si es privado, ponlo como «no listado» o deja el archivo en la carpeta de Drive.' }, { status: 400 })
          const j = await oe.json() as { title?: string; author_name?: string; author_url?: string }
          parametros.fuente_video = { ...fuente, titulo: j.title || '', canal: j.author_name || '', canal_url: j.author_url || '', canal_propio: esCanalPropio(j.author_url, ficha!.contenido.redes?.enlaces) }
          if (j.title) parametros.tema = `Clips de «${j.title}»`.slice(0, 400)
        }
        const errMarca = await aplicarMarca(db, parametros, { marca_id: ficha!.id, modo: 'texto' })
        if (errMarca) return NextResponse.json({ error: errMarca }, { status: 400 })
        // Un código por clip, reservado ya: el lead que llegue por un clip se atribuye a ese clip (lib/marketing/atribucion.ts, un solo lugar)
        const { data: usadosC } = await db.from('publicaciones_programadas').select('c:parametros->>codigo_pieza').not('parametros->>codigo_pieza', 'is', null).limit(5000)
        const ocupados = ((usadosC || []) as { c?: string | null }[]).map((u) => u.c || '').filter(Boolean)
        const codigos: string[] = []
        for (let k = 0; k < Number(parametros.clips); k++) codigos.push(generarCodigo('reel', [...ocupados, ...codigos]))
        parametros.codigos_clips = codigos
        const { data: pedido, error } = await db.from('publicaciones_programadas').insert({
          origen: 'ia', estado: 'por_generar', linea: 'marca_personal', tipo: 'reel', fecha_programada: new Date().toISOString(),
          plataformas: ['instagram', 'facebook'], propiedad_source: 'marca_personal', propiedad_id: 'marca_personal', propiedad_nombre: ficha!.nombre,
          parametros: { ...parametros, herramienta: 'animaciones' }, requiere_aprobacion: true, created_by: auth.agent.id,
        }).select().single()
        if (error) throw error
        await registrarEvento(db, pedido.id, 'creada', { herramienta: 'animaciones', motor: 'clipping', clips: parametros.clips, cuenta_ig: parametros.cuenta_ig }, { id: auth.agent.id })
        // La PC anuncia en su latido qué sabe hacer (estudio_estado.estudio_local.valor.capacidades); hasta que diga «clipping», el pedido espera.
        const est = await db.from('estudio_estado').select('updated_at,valor').eq('clave', 'estudio_local').maybeSingle()
        const v = (est.data?.valor || {}) as { estado?: string; capacidades?: string[] }
        const vivo = estudioVivo(est.data?.updated_at, v)
        const aviso = !(v.capacidades || []).includes('clipping') ? 'El motor de clipping todavía no está instalado en tu PC: el pedido queda guardado y se hace cuando se instale.'
          : vivo ? 'Tu PC lo toma en su turno.' : 'Tu PC está apagada: el pedido espera en la cola hasta que la enciendas.'
        return NextResponse.json({ pieza: pedido, aviso })
      }

      case 'estudio_topes': {
        const t = await topesEstudio(db)
        return NextResponse.json(t)
      }

      case 'publicar': {
        // Publicar un reel (o cualquier pieza lista) a la cuenta de Instagram elegida, ahora o a una fecha. Siempre con clic de un administrador.
        if (!auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador puede publicar en redes' }, { status: 403 })
        const { id, cuenta_ig, pagina_id, facebook, cuando } = body
        if (!id || !/^\d{8,25}$/.test(String(cuenta_ig || ''))) return NextResponse.json({ error: 'Elige la cuenta de Instagram' }, { status: 400 })
        const programada = !cuando || cuando === 'ahora' ? ahora : new Date(cuando).toISOString()
        if (programada === 'Invalid Date' || Number.isNaN(Date.parse(programada))) return NextResponse.json({ error: 'Fecha inválida' }, { status: 400 })
        const { data: pz } = await db.from('publicaciones_programadas').select('parametros,estado,caption,propiedad_nombre,origen,tipo').eq('id', id).in('estado', ['por_aprobar', 'pendiente']).maybeSingle()
        if (!pz) return NextResponse.json({ error: 'La pieza ya no está lista para publicar' }, { status: 409 })
        // Referentes (2026-11-07): con fotos de una obra que no es de 321 y sin su etiqueta, su línea o parametros.referentes, no se programa
        const motivoRef = motivoReferentes(pz)
        if (motivoRef) return NextResponse.json({ error: motivoRef }, { status: 400 })
        // Si el reel pide comentar una palabra, tiene que entregar algo REAL (Byron, 2026-10-26): sin entregable no se publica
        const parPz = (pz.parametros || {}) as { palabra_clave?: string; mensaje_dm?: string; entregable?: { id: string } }
        const palabraPz = parPz.palabra_clave || palabraDelTexto(pz.caption)
        // Dirección 2026-11-20 noche: intención obligatoria; palabra solo en «captar»
        const motivoInt = piezaDeFabrica(pz) ? motivoIntencion(pz.parametros as Record<string, unknown>, palabraDelTexto(pz.caption)) : null
        if (motivoInt) return NextResponse.json({ error: motivoInt }, { status: 400 })
        // Dirección 2026-11-21: ninguna «parte 1» suelta; la serie sale completa (lib/marketing/series.ts)
        const motivoSer = await motivoSerie(db, pz)
        if (motivoSer) return NextResponse.json({ error: motivoSer }, { status: 400 })
        // Orden 2 de dirección (2026-11-23): solo palabras que son oferta aprobada de su marca en Líneas y ofertas
        const motivoPal = piezaDeFabrica(pz) ? await motivoPalabra(db, pz) : null
        if (motivoPal) return NextResponse.json({ error: motivoPal }, { status: 400 })
        // Con un recurso aprobado para esta palabra (catálogo, SQL 114), lo que se entrega lo dice el recurso: no hace falta elegirlo aquí
        const parRec = (pz.parametros || {}) as { recurso_id?: string; marca_id?: string }
        const aprobados = palabraPz ? await listarRecursos(db, { soloAprobados: true }) : []
        const recPz = aprobados.length ? resolverRecurso(aprobados, { recursoId: parRec.recurso_id, palabra: palabraPz, entregableId: parPz.entregable?.id, marcaId: parRec.marca_id })?.recurso : undefined
        const idEntregable = String(body.entregable_id || parPz.entregable?.id || '')
        const listaEnt = recPz?.entregable_id || idEntregable ? await listarEntregables(db) : []
        const entregable = (recPz ? entregableDeRecurso(recPz, listaEnt) || undefined : undefined) || (idEntregable ? listaEnt.find((e) => e.id === idEntregable) : undefined)
        if (palabraPz && !entregable && !recPz) return NextResponse.json({ error: `Este reel pide comentar «${palabraPz}»: elige qué se le entrega a quien comente (curso, ebook, página o asesor por WhatsApp).` }, { status: 400 })
        const dmBase = (typeof body.mensaje_dm === 'string' && body.mensaje_dm.trim()) || parPz.mensaje_dm || ''
        const extrasPublicar = limpiarCuentasExtra(body.cuentas_extra, String(cuenta_ig))
        if (extrasPublicar.length) {
          const fichasP = await fichasDeMarca(db)
          if (extrasPublicar.some((ig) => !fichaPorCuenta(fichasP, ig))) return NextResponse.json({ error: 'Una de las cuentas adicionales no tiene su ficha de marca en la Biblioteca.' }, { status: 400 })
        }
        const { data, error } = await db.from('publicaciones_programadas').update({
          estado: 'pendiente', aprobado_por: auth.agent.id, aprobado_at: ahora, fecha_programada: programada, intentos: 0, updated_at: ahora,
          plataformas: facebook && pagina_id ? ['instagram', 'facebook'] : ['instagram'],
          parametros: { ...(pz.parametros || {}), cuenta_ig: String(cuenta_ig), ...(pagina_id ? { pagina_id: String(pagina_id) } : {}),
            // Cuentas adicionales elegidas al publicar: salen como copias cuando la principal sale (el publicador las crea y revisa la regla de marca de cada una)
            ...(Array.isArray(body.cuentas_extra) ? { cuentas_extra: extrasPublicar } : {}),
            // Colaboradores (2026-10-26): hasta 3 cuentas de Instagram invitadas a co-publicar el reel (Meta: parámetro collaborators)
            ...(Array.isArray(body.colaboradores) ? { colaboradores: body.colaboradores.map((x: unknown) => String(x).replace(/^@/, '').trim().toLowerCase()).filter((x: string) => /^[a-z0-9._]{1,30}$/.test(x)).slice(0, 3) } : {}),
            // Personas etiquetadas en las láminas de un carrusel (2026-10-30): cuenta, lámina y punto (0–1) donde va la etiqueta (Meta: user_tags).
            // Campo propio: `etiquetas` es la de ads / orgánico (lib/marketing/etiquetas.ts)
            ...(Array.isArray(body.personas_etiquetadas) ? { personas_etiquetadas: body.personas_etiquetadas.map((e: { usuario?: unknown; lamina?: unknown; x?: unknown; y?: unknown }) => ({
              usuario: String(e.usuario || '').replace(/^@/, '').trim().toLowerCase(), lamina: Math.max(0, Math.min(9, Math.floor(Number(e.lamina) || 0))),
              x: Math.max(0, Math.min(1, Number(e.x) || 0.5)), y: Math.max(0, Math.min(1, Number(e.y) || 0.5)) }))
              .filter((e: { usuario: string }) => /^[a-z0-9._]{1,30}$/.test(e.usuario)).slice(0, 20) } : {}),
            // Palabra clave del reel: el agente de Instagram responde el comentario y manda el DM (lo lee /api/meta/palabra-clave)
            // La palabra NO se edita: es la que dice el reel (metadato del agente) o se lee de su texto al publicar
            ...(!(pz.parametros as { palabra_clave?: string } | null)?.palabra_clave && palabraDelTexto(pz.caption) ? { palabra_clave: palabraDelTexto(pz.caption) } : {}),
            ...(typeof body.respuesta_comentario === 'string' && body.respuesta_comentario.trim() ? { respuesta_comentario: body.respuesta_comentario.trim().slice(0, 300) } : {}),
            ...(recPz ? { recurso_id: recPz.id } : {}),
            ...(entregable ? { entregable, ...(dmBase ? { mensaje_dm: dmConEnlace(dmBase, entregable).slice(0, 1100) } : {}) } : {}) },
        }).eq('id', id).select().single()
        if (error) throw error
        // «Ahora»: se despierta al publicador sin esperar al próximo pulso (best-effort; si falla, sale en el siguiente).
        if (!cuando || cuando === 'ahora') {
          const base = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : process.env.NEXT_PUBLIC_SITE_URL || 'https://crm.321archlab.com'
          const secreto = process.env.CRON_SECRET || process.env.N8N_WEBHOOK_SECRET
          if (secreto) after(() => fetch(`${base}/api/post-pro/schedule`, { headers: { Authorization: `Bearer ${secreto}` }, signal: AbortSignal.timeout(55000) }).then(() => undefined, () => undefined))
        }
        await registrarEvento(db, id, pz.estado === 'por_aprobar' ? 'aprobada' : 'programada', { cuenta_ig: String(cuenta_ig), cuando: programada, facebook: !!(facebook && pagina_id),
          entregable: entregable?.nombre || null, colaboradores: (data?.parametros as { colaboradores?: string[] } | null)?.colaboradores || [] }, { id: auth.agent.id })
        return NextResponse.json({ pieza: data })
      }

      case 'aprobar': {
        const { data: rev } = await db.from('publicaciones_programadas').select('caption,propiedad_nombre,parametros,origen,tipo').eq('id', body.id).maybeSingle()
        const motivoRef = rev ? motivoReferentes(rev) : null
        if (motivoRef) return NextResponse.json({ error: motivoRef }, { status: 400 })
        const motivoInt = rev && piezaDeFabrica(rev) ? motivoIntencion(rev.parametros as Record<string, unknown>, palabraDelTexto(rev.caption)) : null
        if (motivoInt) return NextResponse.json({ error: motivoInt }, { status: 400 })
        const motivoSer = rev ? await motivoSerie(db, rev) : null   // serie completa o no sale (2026-11-21)
        if (motivoSer) return NextResponse.json({ error: motivoSer }, { status: 400 })
        const motivoPal = rev && piezaDeFabrica(rev) ? await motivoPalabra(db, rev) : null   // palabra dentro de la matriz (2026-11-23)
        if (motivoPal) return NextResponse.json({ error: motivoPal }, { status: 400 })
        const { data, error } = await db.from('publicaciones_programadas')
          .update({ estado: 'pendiente', aprobado_por: auth.agent.id, aprobado_at: ahora, intentos: 0, updated_at: ahora })
          .eq('id', body.id).eq('estado', 'por_aprobar').select()
        if (error) throw error
        if (!data?.length) return NextResponse.json({ error: 'La pieza ya no está pendiente de aprobación' }, { status: 409 })
        await registrarEvento(db, body.id, 'aprobada', { fecha_programada: data[0].fecha_programada }, { id: auth.agent.id })
        return NextResponse.json({ pieza: data[0] })
      }

      case 'aprobar_idea': {
        // La idea (propuesta) pasa a la cola: recién aquí el motor gasta créditos de Higgsfield en generarla.
        const { data, error } = await db.from('publicaciones_programadas')
          .update({ estado: 'por_generar', intentos: 0, updated_at: ahora })
          .eq('id', body.id).eq('estado', 'propuesta').select()
        if (error) throw error
        if (!data?.length) return NextResponse.json({ error: 'La idea ya no está pendiente de aprobación' }, { status: 409 })
        await registrarEvento(db, body.id, 'aprobada', { idea: true }, { id: auth.agent.id })
        return NextResponse.json({ pieza: data[0] })
      }

      case 'regenerar': {
        // «Rehacer» con indicaciones (2026-10-28): lo que pide Byron va al agente y manda sobre el encargo anterior
        const indicaciones = typeof body.indicaciones === 'string' ? body.indicaciones.trim().slice(0, 2000) : ''
        let parametrosNuevos: Record<string, unknown> | undefined
        // La versión que se rehace queda en el historial (video, texto y guion): rehacer ya no borra lo anterior (trazabilidad, 2026-10-30)
        const { data: actual } = await db.from('publicaciones_programadas').select('parametros,media_urls,caption,estado,error_mensaje,guion:generacion->estudio->guion').eq('id', body.id).maybeSingle()
        if (indicaciones) parametrosNuevos = { ...((actual?.parametros as Record<string, unknown>) || {}), rehacer_indicaciones: indicaciones }
        const { data, error } = await db.from('publicaciones_programadas')
          .update({ estado: 'por_generar', intentos: 0, error_mensaje: null, updated_at: ahora, ...(parametrosNuevos ? { parametros: parametrosNuevos } : {}) })
          .eq('id', body.id).eq('origen', 'ia').in('estado', EDITABLES).select()
        if (error) throw error
        if (!data?.length) return NextResponse.json({ error: 'Esta pieza no se puede regenerar' }, { status: 409 })
        await serieAPorAprobar(db, data[0].parametros, body.id)   // una parte se rehace: las demás de su serie vuelven a «por aprobar»
        const a = actual as { media_urls?: string[]; caption?: string; estado?: string; error_mensaje?: string; guion?: unknown } | null
        await registrarEvento(db, body.id, 'rehacer', { indicaciones: indicaciones || null, estado_anterior: a?.estado || null,
          version_anterior: { media_urls: a?.media_urls || [], caption: a?.caption || null, guion: typeof a?.guion === 'string' ? a.guion.slice(0, 2000) : null, error: a?.error_mensaje || null } }, { id: auth.agent.id })
        return NextResponse.json({ pieza: data[0] })
      }

      case 'editar': {
        const cambios: Record<string, unknown> = { updated_at: ahora }
        if (typeof body.caption === 'string') cambios.caption = body.caption
        if (body.fecha_programada) cambios.fecha_programada = body.fecha_programada
        const { data, error } = await db.from('publicaciones_programadas')
          .update(cambios).eq('id', body.id).in('estado', EDITABLES).select()
        if (error) throw error
        if (!data?.length) return NextResponse.json({ error: 'Esta pieza ya no se puede editar' }, { status: 409 })
        await registrarEvento(db, body.id, 'editada', { campos: Object.keys(cambios).filter((k) => k !== 'updated_at'), fecha_programada: cambios.fecha_programada || null }, { id: auth.agent.id })
        return NextResponse.json({ pieza: data[0] })
      }

      case 'etiquetar': {
        // Etiqueta (ads / orgánico) y cuenta de la pieza, en cualquier estado (también publicada: sirve para medir). Marcar «ads» una pieza que
        // aún se está haciendo la deja aprobada de antemano: sale apenas el estudio la termina. Solo un administrador.
        if (!auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador puede etiquetar contenido' }, { status: 403 })
        const { data: pz } = await db.from('publicaciones_programadas').select('parametros,estado,caption,generacion').eq('id', body.id).maybeSingle()
        if (!pz) return NextResponse.json({ error: 'No encontré esa pieza' }, { status: 404 })
        const par = { ...((pz.parametros as Record<string, unknown>) || {}) }
        // Cambio de cuenta (2026-10-31): solo si la pieza puede salir por la nueva (su marca de agua y lo que dice el video son de esa marca)
        if (body.cuenta_ig !== undefined && body.cuenta_ig !== '' && body.cuenta_ig !== par.cuenta_ig) {
          const nueva = fichaPorCuenta(await fichasDeMarca(db), String(body.cuenta_ig))
          if (!nueva) return NextResponse.json({ error: 'Esa cuenta no tiene su ficha de marca en la Biblioteca' }, { status: 400 })
          const hecha = ['por_aprobar', 'pendiente', 'publicado', 'error'].includes(String(pz.estado))
          const motivo = hecha ? puedeSalirPor(pz as never, nueva) : null
          if (motivo) return NextResponse.json({ error: motivo }, { status: 409 })
          par.marca_id = nueva.id
          par.reglas_marca = reglasDe(nueva)
          if (!hecha) {   // si aún no se hizo, sale con la marca de agua y los entregables de la cuenta nueva
            par.cuenta_ig = nueva.contenido.redes!.ig_id
            delete par.marca_agua
            const e = await aplicarMarca(db, par, { marca_id: nueva.id })
            if (e) return NextResponse.json({ error: e }, { status: 400 })
          }
        }
        if (body.cuenta_ig === '') return NextResponse.json({ error: 'Cada pieza sale por la cuenta de su marca: elige una, no se puede dejar sin cuenta' }, { status: 400 })
        if (Array.isArray(body.etiquetas)) {
          const et = limpiarEtiquetas(body.etiquetas)
          if (et.length) par.etiquetas = et
          else delete par.etiquetas
          if (et.includes('ads') && ['por_generar', 'generando', 'error_generacion'].includes(String(pz.estado))) par.publicar_al_terminar = { aprobado_por: auth.agent.id, cuando: ahora }
          else delete par.publicar_al_terminar
        }
        if (body.cuenta_ig !== undefined) {
          if (body.cuenta_ig === '') { delete par.cuenta_ig; delete par.pagina_id }
          else if (idCuentaValido(body.cuenta_ig)) {
            par.cuenta_ig = String(body.cuenta_ig)
            if (idCuentaValido(body.pagina_id)) par.pagina_id = String(body.pagina_id)
            else delete par.pagina_id
          } else return NextResponse.json({ error: 'Cuenta no válida' }, { status: 400 })
        }
        // Cuentas adicionales (2026-11-17): se pueden cambiar en cualquier momento; si la pieza ya salió, las copias se crean de una vez
        let extrasAhora: string[] = []
        if (body.cuentas_extra !== undefined) {
          const extras = limpiarCuentasExtra(body.cuentas_extra, par.cuenta_ig as string | undefined)
          if (extras.length) {
            const fichasE = await fichasDeMarca(db)
            if (extras.some((ig) => !fichaPorCuenta(fichasE, ig))) return NextResponse.json({ error: 'Una de las cuentas adicionales no tiene su ficha de marca en la Biblioteca.' }, { status: 400 })
            par.cuentas_extra = extras
            extrasAhora = extras
          } else delete par.cuentas_extra
        }
        const { data, error } = await db.from('publicaciones_programadas').update({ parametros: par, updated_at: ahora }).eq('id', body.id).select().single()
        if (error) throw error
        if (extrasAhora.length && String(pz.estado) === 'publicado') await propagarACuentasExtra(db, data, await fichasDeMarca(db), { id: auth.agent.id, nombre: auth.agent.nombre })
        await registrarEvento(db, body.id, 'etiquetada', { etiquetas: par.etiquetas || [], cuenta_ig: par.cuenta_ig || null, aprobada_de_antemano: !!par.publicar_al_terminar }, { id: auth.agent.id })
        return NextResponse.json({ pieza: data })
      }

      case 'elegir_portada': {
        // Byron elige qué portada sube con el reel (la del estilo o la de su foto). Queda en parametros.portada_url.
        const url = String(body.url || '')
        if (!/^https:\/\//.test(url)) return NextResponse.json({ error: 'Portada no válida' }, { status: 400 })
        const { data: pz } = await db.from('publicaciones_programadas').select('parametros').eq('id', body.id).single()
        const { error } = await db.from('publicaciones_programadas').update({ parametros: { ...((pz?.parametros as object) || {}), portada_url: url }, updated_at: ahora }).eq('id', body.id)
        if (error) throw error
        await registrarEvento(db, body.id, 'portada', { url }, { id: auth.agent.id })
        return NextResponse.json({ ok: true })
      }

      case 'cola_lista': {
        // Lectura liviana para la barra lateral (2026-12-05): solo lo que espera y lo que se está haciendo, con las pocas claves que se muestran.
        // La barra consulta esto cada minuto en todas las pantallas de Marketing: nada de traer el historial completo (disco limitado, regla H).
        const { data, error } = await db.from('publicaciones_programadas')
          .select('id,estado,tipo,created_at,fecha_programada,tema:parametros->>tema,orden:parametros->>orden_cola,pausa:parametros->>en_pausa,ejec:parametros->>ejecutor,motor:parametros->>motor_imagen,origen:parametros->>origen,herr:parametros->>herramienta,video_base:parametros->>video_base,codigo:parametros->>codigo_pieza')
          .in('estado', ['por_generar', 'generando']).order('created_at', { ascending: true }).limit(150)
        if (error) throw error
        return NextResponse.json({ piezas: data || [] })
      }

      case 'cola': {
        // Ordenar la cola del estudio (2026-11-16): mandar primero, subir, bajar, pausar o reanudar una pieza que todavía no empezó.
        // Sin migración: `parametros.orden_cola` y `parametros.en_pausa` (lib/marketing/cola.ts; el estudio los lee en motor/motor/cola.py).
        const mov = String(body.mov || '') as MovimientoCola
        if (!MOVIMIENTOS_COLA.includes(mov) || typeof body.id !== 'string') return NextResponse.json({ error: 'Movimiento de cola desconocido' }, { status: 400 })
        const { data: cola, error: eCola } = await db.from('publicaciones_programadas').select('id,created_at,fecha_programada,parametros')
          .eq('estado', 'por_generar').order('created_at', { ascending: true }).limit(200)
        if (eCola) throw eCola
        const filas = (cola || []) as (PiezaEnCola & { parametros: Record<string, unknown> | null })[]
        const pz = filas.find((f) => f.id === body.id)
        if (!pz) return NextResponse.json({ error: 'Esta pieza ya no está en cola: puede que el estudio ya la esté haciendo' }, { status: 409 })
        // «Hacer en mi PC»: una pieza que la PC no pudo terminar (límite del plan) pasa a «nube» y la PC ya no la toma; si la nube no está lista
        // (p. ej. sin R2) se queda esperando. Quitar esa marca la devuelve a la PC y borra el error viejo.
        if (mov === 'a_pc') {
          const par: Record<string, unknown> = { ...(filas.find((x) => x.id === pz.id)?.parametros || {}) }
          delete par.ejecutor; delete par.motivo_nube
          const { error } = await db.from('publicaciones_programadas').update({ parametros: par, error_mensaje: null, updated_at: ahora }).eq('id', pz.id).eq('estado', 'por_generar')
          if (error) throw error
          await registrarEvento(db, pz.id, 'editada', { campos: ['ejecutor'], ejecutor: 'pc' }, { id: auth.agent.id })
          return NextResponse.json({ ok: true, cambiadas: 1 })
        }
        const cambios: Record<string, Record<string, unknown>> = mov === 'pausar' || mov === 'reanudar'
          ? { [pz.id]: { en_pausa: mov === 'pausar' } }
          : Object.fromEntries(Object.entries(moverEnCola(filas, pz.id, mov)).map(([id, n]) => [id, { orden_cola: n }]))
        // Pocas escrituras (solo las piezas cuyo lugar cambia) y solo sobre piezas que siguen en cola
        for (const [id, c] of Object.entries(cambios)) {
          const f = filas.find((x) => x.id === id)
          const par: Record<string, unknown> = { ...(f?.parametros || {}), ...c }
          if (par.en_pausa !== true) delete par.en_pausa   // reanudar = quitar la marca
          const { error } = await db.from('publicaciones_programadas').update({ parametros: par, updated_at: ahora }).eq('id', id).eq('estado', 'por_generar')
          if (error) throw error
        }
        if (mov === 'pausar' || mov === 'reanudar') await registrarEvento(db, pz.id, 'editada', { campos: ['en_pausa'], en_pausa: mov === 'pausar' }, { id: auth.agent.id })
        return NextResponse.json({ ok: true, cambiadas: Object.keys(cambios).length })
      }

      case 'borrar': {
        // Borrar del sistema (2026-11-24, dueño: «botón borrar en las piezas que el usuario quiera borrar»): cualquier pieza menos la que
        // el estudio está generando en este momento. Se quita de todas las listas (estado «cancelado») y queda marcada como borrada; lo ya
        // publicado sigue en Instagram, Facebook o TikTok.
        const { data: pz } = await db.from('publicaciones_programadas').select('estado,parametros').eq('id', body.id).maybeSingle()
        if (!pz) return NextResponse.json({ error: 'No encontré esa pieza' }, { status: 404 })
        if (pz.estado === 'generando') return NextResponse.json({ error: 'El estudio la está haciendo ahora: espera a que termine para borrarla.' }, { status: 409 })
        const { data, error } = await db.from('publicaciones_programadas')
          .update({ estado: 'cancelado', updated_at: ahora, parametros: { ...((pz.parametros as object) || {}), borrada: { at: ahora, por: auth.agent.id, estaba: pz.estado } } })
          .eq('id', body.id).neq('estado', 'generando').select('id')
        if (error) throw error
        if (!data?.length) return NextResponse.json({ error: 'Esta pieza ya no se puede borrar' }, { status: 409 })
        await registrarEvento(db, body.id, 'cancelada', { borrada: true, estaba: pz.estado }, { id: auth.agent.id })
        return NextResponse.json({ ok: true })
      }

      case 'cola_lote': {
        // Acciones en lote sobre la cola (2026-12-05): pausar, reanudar, mandar primero o quitar varias piezas que todavía no empezaron.
        // Hasta 100 por vez y solo piezas que siguen «por generar» (lo que ya se está haciendo no se toca).
        const mov = String(body.mov || '')
        if (!['pausar', 'reanudar', 'primero', 'borrar'].includes(mov)) return NextResponse.json({ error: 'Acción de lote desconocida' }, { status: 400 })
        const ids: string[] = Array.isArray(body.ids) ? body.ids.filter((x: unknown): x is string => typeof x === 'string' && /^[0-9a-f-]{36}$/.test(x)).slice(0, 100) : []
        if (!ids.length) return NextResponse.json({ error: 'No hay piezas elegidas' }, { status: 400 })
        const { data: cola, error: eCola } = await db.from('publicaciones_programadas').select('id,created_at,fecha_programada,parametros')
          .eq('estado', 'por_generar').order('created_at', { ascending: true }).limit(300)
        if (eCola) throw eCola
        const filas = (cola || []) as (PiezaEnCola & { parametros: Record<string, unknown> | null })[]
        const elegidas = filas.filter((f) => ids.includes(f.id))
        if (!elegidas.length) return NextResponse.json({ error: 'Esas piezas ya no están en cola: puede que el estudio ya las esté haciendo' }, { status: 409 })
        let cambiadas = 0
        if (mov === 'primero') {
          const orden = ordenarCola(filas)
          const nuevo = [...orden.filter((f) => ids.includes(f.id)), ...orden.filter((f) => !ids.includes(f.id))]
          for (const [k, f] of nuevo.entries()) {
            if (Number(f.parametros?.orden_cola) === k + 1) continue
            const { error } = await db.from('publicaciones_programadas').update({ parametros: { ...(f.parametros || {}), orden_cola: k + 1 }, updated_at: ahora }).eq('id', f.id).eq('estado', 'por_generar')
            if (error) throw error
            cambiadas++; await new Promise((r) => setTimeout(r, 30))
          }
        } else {
          for (const f of elegidas) {
            let cambio: Record<string, unknown>
            if (mov === 'borrar') cambio = { estado: 'cancelado', updated_at: ahora, parametros: { ...(f.parametros || {}), borrada: { at: ahora, por: auth.agent.id, estaba: 'por_generar' } } }
            else {
              const par: Record<string, unknown> = { ...(f.parametros || {}), en_pausa: mov === 'pausar' }
              if (mov === 'reanudar') delete par.en_pausa
              cambio = { parametros: par, updated_at: ahora }
            }
            const { data, error } = await db.from('publicaciones_programadas').update(cambio).eq('id', f.id).eq('estado', 'por_generar').select('id')
            if (error) throw error
            if (data?.length) { cambiadas++; await registrarEvento(db, f.id, mov === 'borrar' ? 'cancelada' : 'editada', mov === 'borrar' ? { borrada: true, estaba: 'por_generar' } : { campos: ['en_pausa'], en_pausa: mov === 'pausar' }, { id: auth.agent.id }) }
            await new Promise((r) => setTimeout(r, 30))
          }
        }
        return NextResponse.json({ ok: true, cambiadas })
      }

      case 'reponer_errores': {
        // Reponer a la cola las piezas que fallaron al generarse (2026-12-05): vuelven a «por generar» con un lugar nuevo en el calendario,
        // repartidas en horas libres (08:15, 11:15, 16:15 y 20:15 de Quito; como mucho 2 por cuenta y día) para que, al terminar, no salgan todas juntas.
        // Escrituras en tandas pequeñas (regla H): como mucho 40 por vez; el botón se vuelve a tocar para las demás.
        const { data: fallidas, error: eF } = await db.from('publicaciones_programadas').select('id,parametros,created_at')
          .eq('estado', 'error_generacion').order('created_at', { ascending: true }).limit(40)
        if (eF) throw eF
        const piezas = (fallidas || []).filter((f) => !(f.parametros as { borrada?: unknown } | null)?.borrada)
        const { data: ocupadas } = await db.from('publicaciones_programadas').select('fecha_programada,parametros')
          .in('estado', ['por_generar', 'generando', 'por_aprobar', 'pendiente']).gte('fecha_programada', ahora).limit(1000)
        const usos = new Map<string, number>()   // «cuenta|día» → piezas ya puestas ese día
        const horas = new Set<string>()          // «cuenta|hora» ocupadas
        const cuentaDe = (p: unknown) => String((p as { cuenta_ig?: string } | null)?.cuenta_ig || '-')
        for (const o of ocupadas || []) {
          const c = cuentaDe(o.parametros), t = String(o.fecha_programada)
          usos.set(`${c}|${t.slice(0, 10)}`, (usos.get(`${c}|${t.slice(0, 10)}`) || 0) + 1); horas.add(`${c}|${t.slice(0, 16)}`)
        }
        const HORAS_UTC = [13, 16, 21, 25]   // 08:15, 11:15, 16:15 y 20:15 de Quito (UTC−5, sin cambio de hora)
        const base = new Date(); base.setUTCHours(0, 0, 0, 0)
        let repuestas = 0
        for (const f of piezas) {
          const c = cuentaDe(f.parametros)
          let fecha = ''
          buscar: for (let d = 0; d < 60; d++) for (const h of HORAS_UTC) {
            const t = new Date(base.getTime() + d * 86400e3 + h * 3600e3 + 15 * 60e3)
            if (t.getTime() < Date.now() + 3600e3) continue
            const iso = t.toISOString(), dia = iso.slice(0, 10)
            if ((usos.get(`${c}|${dia}`) || 0) >= 2 || horas.has(`${c}|${iso.slice(0, 16)}`)) continue
            fecha = iso; usos.set(`${c}|${dia}`, (usos.get(`${c}|${dia}`) || 0) + 1); horas.add(`${c}|${iso.slice(0, 16)}`); break buscar
          }
          if (!fecha) continue
          const { data, error } = await db.from('publicaciones_programadas')
            .update({ estado: 'por_generar', intentos: 0, error_mensaje: null, fecha_programada: fecha, updated_at: ahora })
            .eq('id', f.id).eq('estado', 'error_generacion').select('id')
          if (error) throw error
          if (data?.length) { repuestas++; await registrarEvento(db, f.id, 'editada', { campos: ['estado', 'fecha_programada'], repuesta: true }, { id: auth.agent.id }) }
          await new Promise((r) => setTimeout(r, 40))
        }
        const { count } = await db.from('publicaciones_programadas').select('id', { count: 'exact', head: true }).eq('estado', 'error_generacion')
        return NextResponse.json({ ok: true, repuestas, quedan: count || 0 })
      }

      case 'cancelar': {
        const { data, error } = await db.from('publicaciones_programadas')
          .update({ estado: 'cancelado', updated_at: ahora })
          .eq('id', body.id).in('estado', EDITABLES).select()
        if (error) throw error
        if (!data?.length) return NextResponse.json({ error: 'Esta pieza ya no se puede cancelar' }, { status: 409 })
        await serieAPorAprobar(db, data[0].parametros, body.id)   // una parte cancelada: las demás de su serie vuelven a «por aprobar»
        await registrarEvento(db, body.id, 'cancelada', {}, { id: auth.agent.id })
        return NextResponse.json({ pieza: data[0] })
      }

      case 'crear_regla': {
        const { nombre, linea, tipo, dias_semana, hora } = body
        if (!nombre || !LINEAS.includes(linea) || !TIPOS.includes(tipo) || !dias_semana?.length || !hora) {
          return NextResponse.json({ error: 'Nombre, línea, tipo, días y hora son requeridos' }, { status: 400 })
        }
        const parametros = parametrosDe(body)
        // Programación que encarga a las fábricas (2026-10-30): se completa igual que un encargo directo; la PC refresca palabras y dibujos al tomarla
        if (/^[a-z-]{2,30}$/.test(String(body.herramienta || ''))) (parametros as Record<string, unknown>).herramienta = String(body.herramienta)
        const errFabrica = await prepararParaFabrica(db, parametros as Record<string, unknown>, { marca_agua: body.marca_agua })
        if (errFabrica) return NextResponse.json({ error: errFabrica }, { status: 400 })
        // «Ads» en una programación: cada pieza que salga de ella queda aprobada de antemano por quien la creó (solo un administrador)
        if ((parametros as { etiquetas?: string[] }).etiquetas?.includes('ads') && auth.isAdmin) (parametros as Record<string, unknown>).publicar_al_terminar = { aprobado_por: auth.agent.id, cuando: ahora }
        const conFuente = parametros.origen !== 'marca_personal' && body.propiedad_id
        const { data, error } = await db.from('contenido_reglas').insert({
          nombre,
          linea,
          tipo,
          dias_semana,
          hora,
          fuente_source: conFuente ? body.propiedad_source : null,
          fuente_id: conFuente ? String(body.propiedad_id) : null,
          fuente_nombre: conFuente ? body.propiedad_nombre : null,
          plataformas: body.plataformas?.length ? body.plataformas : ['instagram', 'facebook'],
          instrucciones: body.instrucciones || null,
          parametros,
          requiere_aprobacion: body.requiere_aprobacion !== false,
          fecha_inicio: body.fecha_inicio || undefined,
          fecha_fin: body.fecha_fin || null,
          created_by: auth.agent.id,
        }).select().single()
        if (error) throw error
        return NextResponse.json({ regla: data })
      }

      case 'actualizar_regla': {
        const cambios: Record<string, unknown> = { updated_at: ahora }
        for (const k of ['activa', 'requiere_aprobacion', 'instrucciones', 'hora', 'dias_semana', 'fecha_fin']) {
          if (k in body) cambios[k] = body[k]
        }
        const { data, error } = await db.from('contenido_reglas').update(cambios).eq('id', body.id).select().single()
        if (error) throw error
        if (body.activa === false) {
          await db.from('publicaciones_programadas').update({ estado: 'cancelado', updated_at: ahora })
            .eq('regla_id', body.id).eq('estado', 'por_generar')
        }
        return NextResponse.json({ regla: data })
      }

      case 'eliminar_regla': {
        await db.from('publicaciones_programadas').update({ estado: 'cancelado', updated_at: ahora })
          .eq('regla_id', body.id).in('estado', ['por_generar', 'por_aprobar'])
        const { error } = await db.from('contenido_reglas').delete().eq('id', body.id)
        if (error) throw error
        return NextResponse.json({ ok: true })
      }

      case 'produccion_continua': {
        // Producción continua (2026-10-31): los turnos de cada marca y cuántos de los próximos días tienen cada turno cubierto
        const { data: marcas } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
        const { data: ag } = await db.from('publicaciones_programadas').select('fecha_programada,tipo,estado,cuenta:parametros->>cuenta_ig')
          .in('estado', ['por_generar', 'generando', 'por_aprobar', 'pendiente', 'publicando', 'publicado']).gte('fecha_programada', ahora).lte('fecha_programada', new Date(Date.now() + 8 * 86400e3).toISOString())
        const { data: est } = await db.from('estudio_biblioteca').select('nombre,contenido').eq('tipo', 'estilo')
        return NextResponse.json({
          principal: process.env.META_INSTAGRAM_USER_ID || '',   // la cuenta por la que sale una pieza sin cuenta
          marcas: ((marcas || []) as { id: string; nombre: string; contenido: { cuenta?: string; produccion?: unknown; redes?: { ig_id?: string }; identidad?: { lineas?: string[] } } }[])
            .filter((m) => m.contenido?.redes?.ig_id).map((m) => ({ id: m.id, nombre: m.nombre, cuenta: m.contenido.cuenta, ig: m.contenido.redes!.ig_id, lineas: m.contenido.identidad?.lineas || [], produccion: m.contenido.produccion || null })),
          agenda: ((ag || []) as { fecha_programada: string; tipo: string; estado: string; cuenta: string | null }[]).map((x) => ({ ...x, cuenta: x.cuenta || process.env.META_INSTAGRAM_USER_ID || '' })),
          estilos: ((est || []) as { nombre: string; contenido: { id_estilo?: string; estado?: string; kit?: string; referencia_url?: string; ejemplo_url?: string; referencia_urls?: string[]; ejemplo_urls?: string[] } }[]).filter((e) => e.contenido.id_estilo)
            .map((e) => ({ id: e.contenido.id_estilo!, nombre: e.nombre, estado: e.contenido.estado, kit: e.contenido.kit === 'carrusel' ? 'carrusel' : 'reel',
              // mini vista previa al pasar el mouse (2026-11-02): la referencia que copia y cómo sale
              medios: { referencia: e.contenido.referencia_url || e.contenido.referencia_urls?.[0] || null, ejemplo: e.contenido.ejemplo_url || e.contenido.ejemplo_urls?.[0] || null } })),
        })
      }

      case 'produccion_guardar': {
        // Activar o ajustar la producción continua de una marca (solo un administrador)
        if (!auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador cambia la producción continua' }, { status: 403 })
        const { data: m } = await db.from('estudio_biblioteca').select('contenido').eq('id', String(body.marca_id || '')).eq('tipo', 'marca').maybeSingle()
        if (!m) return NextResponse.json({ error: 'No encontré esa marca' }, { status: 404 })
        const actual = ((m.contenido as { produccion?: Record<string, unknown> }).produccion || {}) as Record<string, unknown>
        const nueva: Record<string, unknown> = { ...actual, ...(typeof body.activa === 'boolean' ? { activa: body.activa } : {}), ...(Number(body.dias) >= 1 ? { dias: Math.min(14, Math.floor(Number(body.dias))) } : {}) }
        // Turnos editables (2026-10-31, Contenido → Programaciones): se validan aquí para que nunca se guarde algo que la producción no pueda usar
        if (Array.isArray(body.turnos)) {
          const lineasMarca = ((m.contenido as { identidad?: { lineas?: string[] } }).identidad?.lineas || []) as string[]
          const { data: est } = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'estilo')
          const kitDe = new Map(((est || []) as { contenido: { id_estilo?: string; kit?: string } }[]).filter((e) => e.contenido.id_estilo).map((e) => [e.contenido.id_estilo!, e.contenido.kit === 'carrusel' ? 'carrusel' : 'reel']))
          const turnos = []
          for (const t of body.turnos.slice(0, 8) as { hora?: unknown; tipo?: unknown; estilos?: unknown; lineas?: unknown }[]) {
            const hora = String(t.hora || ''), tipo = t.tipo === 'carrusel' ? 'carrusel' : 'reel'
            if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) return NextResponse.json({ error: `Hora no válida: «${hora}»` }, { status: 400 })
            const estilos = (Array.isArray(t.estilos) ? t.estilos : []).map(String).filter((e) => kitDe.get(e) === tipo)
            if (!estilos.length) return NextResponse.json({ error: `El turno de las ${hora} necesita al menos un estilo de ${tipo}` }, { status: 400 })
            const lineas = (Array.isArray(t.lineas) ? t.lineas : []).map(String).filter((l) => lineasMarca.includes(l))
            turnos.push({ hora, tipo, estilos, ...(lineas.length ? { lineas } : {}) })
          }
          if (new Set(turnos.map((t) => t.hora + t.tipo)).size !== turnos.length) return NextResponse.json({ error: 'Hay dos turnos iguales (misma hora y tipo)' }, { status: 400 })
          nueva.turnos = turnos
        }
        // Noticias del día (reels y carruseles con las noticias del sector): cuántas de cada una y a qué horas
        if (body.noticias && typeof body.noticias === 'object') {
          const nb = body.noticias as { activa?: unknown; reels?: unknown; carruseles?: unknown; horas_reel?: unknown; horas_carrusel?: unknown }
          const horas = (x: unknown) => (Array.isArray(x) ? x.map(String).filter((h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h)).slice(0, 4) : undefined)
          const n = (x: unknown) => Math.max(0, Math.min(4, Math.floor(Number(x) || 0)))
          const hr = horas(nb.horas_reel), hc = horas(nb.horas_carrusel)
          nueva.noticias = { activa: !!nb.activa, reels: n(nb.reels), carruseles: n(nb.carruseles), ...(hr?.length ? { horas_reel: hr } : {}), ...(hc?.length ? { horas_carrusel: hc } : {}) }
        }
        if (typeof body.pilares === 'string' && body.pilares.trim()) nueva.pilares = body.pilares.trim().slice(0, 2000)
        if (typeof body.publico === 'string' && body.publico.trim()) nueva.publico = body.publico.trim().slice(0, 400)
        const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...(m.contenido as object), produccion: nueva } }).eq('id', String(body.marca_id))
        if (error) throw error
        return NextResponse.json({ ok: true, produccion: nueva })
      }

      case 'rellenar_agenda': {
        // «Llenar ahora»: lo mismo que hace el cron cada mañana, para una marca o para todas
        if (!auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador encarga en lote' }, { status: 403 })
        const solo = body.marca_id ? String(body.marca_id) : undefined
        const r = await rellenarAgenda(db, { soloMarca: solo })
        const n = await noticiasAContenido(db, { soloMarca: solo })   // y las noticias del día, si la cuenta las tiene activas
        return NextResponse.json({ creadas: [...r.creadas, ...n.creadas], omitidos: [...r.omitidos, ...n.omitidos] })
      }

      case 'ficha': {
        // Ficha de la pieza (trazabilidad, 2026-10-30): todo lo que se sabe de una pieza, en un solo lugar y en orden.
        const { data: pz, error } = await db.from('publicaciones_programadas').select('*').eq('id', String(body.id || '')).maybeSingle()
        if (error) throw error
        if (!pz) return NextResponse.json({ error: 'No encontré esa pieza' }, { status: 404 })
        const par = (pz.parametros || {}) as { reel_de?: string; serie?: { id?: string }; publicar_al_terminar?: { aprobado_por?: string } }
        const { data: eventos, error: errEv } = await db.from('publicaciones_eventos').select('tipo,detalle,actor_id,actor,created_at').eq('pieza_id', pz.id).order('created_at')
        // Hermanos: el reel de este carrusel, o el carrusel de este reel; y las otras partes de su serie
        const [madre, hijos, serie, regla, plan] = await Promise.all([
          par.reel_de ? db.from('publicaciones_programadas').select('id,tipo,estado,parametros->>tema').eq('id', par.reel_de).maybeSingle() : Promise.resolve({ data: null }),
          db.from('publicaciones_programadas').select('id,tipo,estado,tema:parametros->>tema').eq('parametros->>reel_de', pz.id).neq('estado', 'cancelado'),
          par.serie?.id ? db.from('publicaciones_programadas').select('id,estado,parte:parametros->serie->>parte').eq('parametros->serie->>id', par.serie.id) : Promise.resolve({ data: [] }),
          pz.regla_id ? db.from('contenido_reglas').select('id,nombre').eq('id', pz.regla_id).maybeSingle() : Promise.resolve({ data: null }),
          pz.plan_id ? db.from('marketing_planes').select('id,mes').eq('id', pz.plan_id).maybeSingle() : Promise.resolve({ data: null }),
        ])
        // Nombres de las personas que aparecen (quién pidió, aprobó y cada paso del historial)
        const ids = [...new Set([pz.created_by, pz.aprobado_por, par.publicar_al_terminar?.aprobado_por, ...((eventos || []).map((e: { actor_id?: string }) => e.actor_id))].filter(Boolean))] as string[]
        const { data: ags } = ids.length ? await db.from('agents').select('id,nombre').in('id', ids) : { data: [] }
        // Lo publicado: enlace y métricas reales de Instagram (el mismo semáforo de las tarjetas); Facebook, el enlace del post
        const res = (Array.isArray(pz.resultado) ? pz.resultado : []) as { media_id?: string; post_id?: string; platform?: string; tipo?: string }[]
        const ig = res.find((r) => r.platform === 'instagram' && r.media_id && r.tipo !== 'story')?.media_id
        let instagram: unknown = null
        if (ig) {
          try { instagram = (pz.tipo === 'carrusel' ? await semaforosCarruselDe([ig]) : await semaforosDe([ig]))[ig] } catch (e) { instagram = { error: (e as Error).message } }
        }
        const fb = res.find((r) => r.platform === 'facebook' && r.post_id)?.post_id
        return NextResponse.json({
          pieza: pz, eventos: errEv ? null : eventos || [], historial_disponible: !errEv,
          nombres: Object.fromEntries((ags || []).map((a: { id: string; nombre: string }) => [a.id, a.nombre])),
          madre: (madre as { data: unknown }).data, hijos: (hijos as { data: unknown[] | null }).data || [], serie: (serie as { data: unknown[] | null }).data || [],
          regla: (regla as { data: unknown }).data, plan: (plan as { data: unknown }).data,
          publicado: { instagram, instagram_id: ig || null, facebook: fb ? `https://www.facebook.com/${fb}` : null },
        })
      }

      case 'generar_ahora':
      case 'estado_motor': {
        const { url, secret } = motorConfig()
        if (!url || !secret) return NextResponse.json({ error: 'Motor no configurado (POSTPRO_SERVICE_URL / MOTOR_SECRET)' }, { status: 500 })
        const ruta = body.action === 'generar_ahora' ? 'procesar' : 'estado'
        const res = await fetch(`${url}/api/motor/${ruta}`, {
          method: body.action === 'generar_ahora' ? 'POST' : 'GET',
          headers: { 'x-motor-secret': secret },
          signal: AbortSignal.timeout(20000),
        }).catch((e) => ({ ok: false, status: 504, json: async () => ({ detail: String(e) }) }) as unknown as Response)
        const datos = await res.json().catch(() => ({}))
        if (!res.ok && body.action === 'estado_motor') return NextResponse.json({ higgsfield: 'error', detalle: datos.detail })
        return NextResponse.json(datos)
      }

      default:
        return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 })
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error' }, { status: 400 })
  }
}

export const maxDuration = 60
