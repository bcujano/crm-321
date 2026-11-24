// Lecturas de Academy (regla B: cada pantalla se interpreta sola, sin repetir lo que ya está a la vista).
// Cada conclusión es una cuenta sobre datos de Academy; ninguna la escribe un modelo de lenguaje.
import type { Lectura } from './hoy-lectura'
import type { LeadAcademy } from './academy/tipos'

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
const dias = (d: string | null | undefined) => (d ? Math.floor((Date.now() - new Date(d).getTime()) / 86400000) : null)

export function lecturasPipelineAcademy(leads: (LeadAcademy & { academy_cursos?: { titulo: string } | null })[]): Lectura[] {
  const out: Lectura[] = []
  const abiertos = leads.filter((l) => !['perdido', 'sistema_ia', 'otro_nivel'].includes(l.etapa))
  if (!leads.length) return out

  const asistieron = leads.filter((l) => l.etapa === 'asistio')
  if (asistieron.length) {
    const viejos = asistieron.filter((l) => (dias(l.updated_at) ?? 0) >= 3)
    out.push({
      titulo: viejos.length ? `${plural(viejos.length, 'persona asistió', 'personas asistieron')} y lleva más de 3 días sin pasar a consultoría` : 'Quienes asistieron están frescos: es el momento de ofrecer la consultoría',
      texto: 'Quien ya vino al curso te conoce y confía: es el cliente más barato de todo el embudo. Cada día que pasa sin proponerle la consultoría, se enfría.',
      fuente: 'Etapa «Asistió» y fecha del último cambio de cada persona.', tono: viejos.length ? 'alerta' : 'oportunidad', para: 'Administrador y asesores',
      cruzar: { texto: 'Mira su diagnóstico en la ficha para llegar con un enfoque ya armado' },
    })
  }

  const calientesSinPagar = abiertos.filter((l) => l.temperatura === 'caliente' && ['inscrito', 'contactado'].includes(l.etapa))
  if (calientesSinPagar.length) {
    out.push({
      titulo: `${plural(calientesSinPagar.length, 'persona con alto encaje', 'personas con alto encaje')} todavía no ha pagado`,
      texto: 'Tienen negocio y están empezando con la IA: los que más sentido tienen para una consultoría después del curso. Vale la pena una llamada, no solo el mensaje automático.',
      fuente: 'Temperatura calculada del diagnóstico (si tiene negocio y su nivel de uso de IA) y etapa actual.', tono: 'oportunidad', para: 'Asesores',
    })
  }

  const espera = leads.filter((l) => l.lista_espera)
  if (espera.length) {
    out.push({
      titulo: `${plural(espera.length, 'persona espera', 'personas esperan')} un cupo que no existe`,
      texto: 'Esa demanda ya está comprada por la pauta. Si pasa de unas 10 personas, abrir otra fecha cuesta menos que volver a conseguirlas.',
      fuente: 'Inscripciones en lista de espera.', tono: 'oportunidad', para: 'Administrador',
      cruzar: { texto: 'Agrega una fecha en el curso', href: '/academy/cursos' },
    })
  }

  const sinContacto = abiertos.filter((l) => (l.etapa === 'inscrito' || l.etapa === 'nuevo') && !l.ultimo_contacto && (dias(l.created_at) ?? 0) >= 2 && !l.lista_espera)
  if (sinContacto.length) {
    out.push({
      titulo: `${plural(sinContacto.length, 'persona nueva lleva', 'personas nuevas llevan')} más de 2 días sin que nadie les escriba`,
      texto: 'Dejaron sus datos (en un curso o por un regalo de un ebook) y nadie les escribió. Revisa si el WhatsApp del agente está funcionando o escríbeles tú.',
      fuente: 'Personas en «Nuevo» o «Inscrito» sin ningún contacto registrado.', tono: 'alerta', para: 'Administrador',
    })
  }
  return out
}

export interface ResumenAcademy { leads: number; pagados: number; ingresos: number; conversion: number | null; lista_espera: number; por_fuente: Record<string, number> }

export function lecturasPanelAcademy(r: ResumenAcademy): Lectura[] {
  const out: Lectura[] = []
  if (r.leads === 0) return out
  const fuentes = Object.entries(r.por_fuente).sort((a, b) => b[1] - a[1])
  if (fuentes.length > 1 && fuentes[0][1] / r.leads >= 0.7) {
    out.push({
      titulo: `Casi todo viene de un solo origen: ${fuentes[0][0]}`,
      texto: `${fuentes[0][1]} de ${r.leads} personas llegaron por ahí. Si esa fuente falla o se encarece, Academy se queda sin inscritos; vale la pena probar otra a pequeña escala.`,
      fuente: 'Origen registrado en cada inscripción.', tono: 'alerta', para: 'Marketing', cruzar: { texto: 'Cruza con el gasto en Resultados de marketing', href: '/marketing/resultados' },
    })
  }
  if (r.conversion != null && r.leads >= 20) {
    out.push({
      titulo: r.conversion < 5 ? 'Menos de 1 de cada 20 inscritos paga' : 'La conversión a pago está en un nivel sano',
      texto: r.conversion < 5
        ? 'Una conversión baja con buen volumen suele decir que el precio vigente o el seguimiento no está cerrando, no que falte tráfico. Revisa los mensajes de recordatorio y la etapa de precio.'
        : 'Con este nivel, aumentar la pauta tiene sentido: cada inscrito adicional se convierte en una proporción estable.',
      fuente: `Pagados (${r.pagados}) sobre inscritos (${r.leads}).`, tono: r.conversion < 5 ? 'alerta' : 'oportunidad', para: 'Administrador',
    })
  }
  if (r.lista_espera > 0) out.push({
    titulo: 'Hay demanda por encima del cupo',
    texto: 'Cuando un curso se llena y sigue habiendo gente, el límite es la sala, no la demanda. Una segunda fecha capta esa gente sin gastar más en anuncios.',
    fuente: 'Personas en lista de espera.', tono: 'oportunidad', para: 'Administrador',
  })
  return out
}

export interface FilaEconomia {
  id: string; titulo: string; estado: string; objetivo: string; cupo: number
  conCostos: boolean; vendidos: number; ingresos: number; utilidadReal: number
  utilidadEsperada: number; utilidadLleno: number | null; valorObjetivo: number; equilibrio: number | null
}

export function lecturasEconomia(filas: FilaEconomia[]): Lectura[] {
  const out: Lectura[] = []
  const sinCostos = filas.filter((f) => !f.conCostos && f.estado !== 'archivado')
  if (sinCostos.length) out.push({
    titulo: `${plural(sinCostos.length, 'curso no tiene', 'cursos no tienen')} costos cargados`,
    texto: 'Sin costos, la ganancia que ves es solo ingreso. Carga al menos el lugar y el speaker antes de decidir precios o pauta.',
    fuente: 'Cursos sin lugar, speaker ni otros costos en su pestaña Economía.', tono: 'alerta', para: 'Administrador',
    cruzar: { texto: 'Abre el curso y completa su pestaña Economía', href: '/academy/cursos' },
  })
  const imposibles = filas.filter((f) => f.conCostos && f.cupo > 0 && (f.equilibrio == null || f.equilibrio > f.cupo))
  if (imposibles.length) out.push({
    titulo: `${plural(imposibles.length, 'curso no cubre', 'cursos no cubren')} sus costos ni llenando la sala`,
    texto: 'Con ese lugar y esos costos, el aforo no alcanza al precio actual. O sube el precio, o baja un costo (por ejemplo, negociar el lugar como porcentaje de las ventas), o piensa un lugar más grande.',
    fuente: 'Punto de equilibrio contra el aforo de cada curso.', tono: 'alerta', para: 'Administrador',
  })
  const conObjetivo = filas.filter((f) => f.valorObjetivo > 0 && f.utilidadEsperada < f.valorObjetivo)
  if (conObjetivo.length) out.push({
    titulo: 'En algunos cursos lo que vale el objetivo supera la ganancia del curso',
    texto: 'Ahí las entradas son la puerta y no el negocio: lo que importa es lograr lo que viene después (consultorías, aportes, ventas). Mide cuántos asistentes pasan realmente al siguiente paso para confirmar la conversión que supusiste.',
    fuente: 'Valor del objetivo (alumnos × conversión × valor) contra la ganancia proyectada.', tono: 'dato', para: 'Dirección',
  })
  return out
}

// ───────────────────────── Pantallas nuevas de Academy v2 ─────────────────────────

const usd = (n: number) => '$' + (Math.round(n * 100) / 100).toLocaleString('es-EC', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })

export interface FilaMateriales { titulo: string; estado: string; tiene: string[] }

export function lecturasMateriales(filas: FilaMateriales[]): Lectura[] {
  const out: Lectura[] = []
  const vivos = filas.filter((f) => f.estado !== 'archivado')
  if (!vivos.length) return out
  const sinPresentacion = vivos.filter((f) => !f.tiene.includes('presentacion') && f.estado === 'publicado')
  if (sinPresentacion.length) out.push({
    titulo: `${plural(sinPresentacion.length, 'curso publicado todavía no tiene', 'cursos publicados todavía no tienen')} presentación`,
    texto: 'Ya hay gente inscrita o pagando por un curso que no tiene su material listo. Genera la presentación con tiempo para ensayarla, no la noche anterior.',
    fuente: 'Cursos publicados sin presentación guardada.', tono: 'alerta', para: 'Administrador y facilitador',
  })
  const sinTarjetas = vivos.filter((f) => f.tiene.includes('presentacion') && !f.tiene.includes('tarjetas'))
  if (sinTarjetas.length) out.push({
    titulo: `${plural(sinTarjetas.length, 'curso tiene', 'cursos tienen')} presentación pero no tarjetas del speaker`,
    texto: 'Las tarjetas se arman a partir de la malla y dejan al speaker con los tiempos de cada bloque a la vista. Generarlas es de lo más barato en IA y se imprimen en minutos.',
    fuente: 'Cursos con presentación y sin tarjetas.', tono: 'oportunidad', para: 'Facilitador',
    cruzar: { texto: 'Mira cuánto cuesta cada generación antes de pedirla', href: '/academy/uso-ia' },
  })
  const completos = vivos.filter((f) => ['presentacion', 'manual_instructor', 'manual_alumno', 'tarjetas'].every((t) => f.tiene.includes(t)))
  if (completos.length === vivos.length) out.push({
    titulo: 'Todos los cursos tienen su paquete completo',
    texto: 'Lo que sigue es revisar a mano lo que generó la IA: abre la presentación en modo proyector y ensaya una vez con el reloj de las tarjetas.',
    fuente: 'Los cuatro materiales guardados en cada curso.', tono: 'dato', para: 'Facilitador',
  })
  return out
}

export interface MedioMin { tipo: string; uso: string; bytes: number | null; curso_id: string | null }

export function lecturasBiblioteca(medios: MedioMin[], cursos: { id: string; titulo: string; estado: string }[]): Lectura[] {
  const out: Lectura[] = []
  const pesados = medios.filter((m) => m.tipo === 'imagen' && (m.bytes || 0) > 3 * 1024 * 1024)
  if (pesados.length) out.push({
    titulo: `${plural(pesados.length, 'imagen pesa', 'imágenes pesan')} más de 3 MB`,
    texto: 'En el celular con datos móviles una imagen así tarda en abrir y la gente se va antes de ver la landing. Si alguna se usa de portada o galería, súbela comprimida (menos de 1 MB).',
    fuente: 'Peso de cada imagen subida a la biblioteca.', tono: 'alerta', para: 'Marketing',
  })
  const publicados = cursos.filter((c) => c.estado === 'publicado')
  const sinPortada = publicados.filter((c) => !medios.some((m) => m.curso_id === c.id && m.uso === 'hero'))
  if (sinPortada.length) out.push({
    titulo: `${plural(sinPortada.length, 'curso publicado no tiene', 'cursos publicados no tienen')} imagen o video de portada propios`,
    texto: 'La landing funciona sin portada, pero una foto real del lugar o del speaker convierte mejor que un fondo de color. Súbela marcada como «Portada de la landing».',
    fuente: 'Cursos publicados sin ningún archivo con uso «hero» en la biblioteca.', tono: 'oportunidad', para: 'Marketing',
    cruzar: { texto: 'Mira cómo queda en la vista previa del curso', href: '/academy/cursos' },
  })
  const referencias = medios.filter((m) => m.uso === 'referencia_diseno').length
  if (medios.length >= 3 && !referencias) out.push({
    titulo: 'Ninguna pieza está marcada como referencia de diseño',
    texto: 'Si tienes un flyer o un anuncio que ya funcionó, márcalo así: el sistema puede sugerir el estilo y los colores de la landing para que sea la misma pieza.',
    fuente: 'Archivos de la biblioteca por uso.', tono: 'dato', para: 'Marketing',
  })
  return out
}

export interface FacilitadorMin { nombre: string; foto_url: string | null; credenciales: string[]; stats: unknown[]; agent_id: string | null; honorario_tipo: string | null; activo: boolean }
export interface OrganizacionMin { nombre: string; logo_url: string | null }

export function lecturasFacilitadores(facs: FacilitadorMin[], orgs: OrganizacionMin[], admin: boolean): Lectura[] {
  const out: Lectura[] = []
  const activos = facs.filter((f) => f.activo !== false)
  const sinFoto = activos.filter((f) => !f.foto_url)
  if (sinFoto.length) out.push({
    titulo: `${plural(sinFoto.length, 'facilitador no tiene', 'facilitadores no tienen')} foto`,
    texto: 'La sección «Tu speaker» de la landing y el certificado se ven vacíos sin la foto de quien dicta, y es lo que más confianza da a quien decide pagar.',
    fuente: 'Perfiles activos sin foto.', tono: 'alerta', para: 'Administrador',
  })
  const flacos = activos.filter((f) => f.foto_url && (f.credenciales.length < 2 || f.stats.length < 2))
  if (flacos.length) out.push({
    titulo: `${plural(flacos.length, 'perfil tiene', 'perfiles tienen')} pocas credenciales o cifras`,
    texto: 'Con menos de dos credenciales y dos cifras la sección del speaker queda corta. Agrega logros verificables (años, personas capacitadas, empresas) que puedas respaldar.',
    fuente: 'Credenciales y cifras cargadas por perfil.', tono: 'oportunidad', para: 'Administrador',
  })
  if (admin) {
    const sinUsuario = activos.filter((f) => !f.agent_id)
    if (sinUsuario.length) out.push({
      titulo: `${plural(sinUsuario.length, 'facilitador no puede', 'facilitadores no pueden')} entrar a ver sus cursos`,
      texto: 'Sin usuario vinculado no ven su lista de asistentes, ni sus tarjetas ni el manual. Si dicta el curso, créale el usuario en Equipo (rol Facilitador) y vincúlalo aquí.',
      fuente: 'Perfiles activos sin usuario del sistema.', tono: 'dato', para: 'Administrador', cruzar: { texto: 'Crea el usuario en Equipo', href: '/academy/equipo' },
    })
    const sinHonorario = activos.filter((f) => !f.honorario_tipo)
    if (sinHonorario.length) out.push({
      titulo: `${plural(sinHonorario.length, 'perfil no tiene', 'perfiles no tienen')} honorario habitual`,
      texto: 'Sin él, cada curso nuevo arranca la economía en blanco. Con el honorario habitual cargado, ya sabes de entrada cuánto cuesta ese speaker.',
      fuente: 'Perfiles sin tipo de honorario.', tono: 'dato', para: 'Administrador', cruzar: { texto: 'Mira el efecto en la Economía', href: '/academy/economia' },
    })
  }
  const orgSinLogo = orgs.filter((o) => !o.logo_url)
  if (orgSinLogo.length) out.push({
    titulo: `${plural(orgSinLogo.length, 'organización no tiene', 'organizaciones no tienen')} logo`,
    texto: 'El logo sale en la landing y en el certificado; sin él esa marca no se nota como respaldo del curso.',
    fuente: 'Organizaciones sin logo.', tono: 'alerta', para: 'Administrador',
  })
  return out
}

export interface UsoMin { total_academy: number; total_empresa: number; tope: number; llamadas: number; por_accion: { clave: string; nombre: string; costo: number }[] }

export function lecturasUsoIA(u: UsoMin): Lectura[] {
  const out: Lectura[] = []
  if (!u.llamadas) return out
  const pct = u.tope ? u.total_empresa / u.tope : 0
  if (pct >= 0.5) out.push({
    titulo: pct >= 0.8 ? 'El tope mensual de la empresa está casi agotado' : 'Ya se usó más de la mitad del tope mensual de la empresa',
    texto: 'El tope es de toda la empresa, no solo de Academy: si INMO gasta mucho, Academy se frena aunque haya gastado poco. Genera lo imprescindible primero (la malla y la presentación).',
    fuente: 'Gasto del mes en IA de todos los módulos contra el tope configurado.', tono: 'alerta', para: 'Administrador',
  })
  const [top] = u.por_accion
  if (top && u.total_academy > 0 && top.costo / u.total_academy >= 0.6 && u.por_accion.length > 1) out.push({
    titulo: `Más de la mitad del gasto de Academy es «${top.nombre}»`,
    texto: top.clave === 'agente'
      ? 'Si la mayor parte va a las respuestas del agente, es buena señal (hay conversaciones reales). Si el volumen te sorprende, revisa que no esté respondiendo mensajes que no son de Academy.'
      : 'Cuando una sola acción concentra el gasto conviene preguntarse si se está regenerando más de la cuenta. Edita a mano lo que ya sirve en lugar de pedirlo de nuevo.',
    fuente: 'Gasto de Academy por acción este mes.', tono: 'dato', para: 'Administrador',
  })
  out.push({
    titulo: 'El gasto de IA es un costo más del curso',
    texto: 'Si el costo de las generaciones empieza a pesar contra lo que deja un curso, cárgalo como «otro costo» en su Economía para que el equilibrio sea el real.',
    fuente: 'Gasto de Academy del mes.', tono: 'dato', para: 'Dirección', cruzar: { texto: 'Cárgalo en la Economía del curso', href: '/academy/cursos' },
  })
  return out
}

export interface DatosEconomiaCurso {
  sinCosto: boolean; cupo: number; equilibrio: number | null
  etapas: { nombre: string; precio: number }[]; precioMinLleno: number | null
  recargoPct: number; comisionPct: number
  alumnosEsperados: number; conversionPct: number; metaValor: number; unidadMeta: string
  utilidadEsperada: number; valorObjetivo: number
}

export function lecturasEconomiaCurso(d: DatosEconomiaCurso): Lectura[] {
  const out: Lectura[] = []
  if (!d.sinCosto && d.precioMinLleno != null) {
    const bajo = d.etapas.filter((e) => e.precio < d.precioMinLleno! - 0.005)
    if (bajo.length) out.push({
      titulo: `${bajo.length === 1 ? `La etapa «${bajo[0].nombre}»` : 'Algunas etapas'} cobra por debajo de lo que cubre los costos`,
      texto: `Llenando la sala, cada persona tiene que pagar al menos ${usd(d.precioMinLleno)} para no perder. Una etapa más barata solo conviene si tiene cupo limitado y las siguientes compensan: ponle un tope de lugares.`,
      fuente: 'Precio mínimo por persona con sala llena, calculado con los costos cargados, contra el precio de cada etapa.', tono: 'alerta', para: 'Administrador',
    })
  }
  if (d.comisionPct > 0 && d.recargoPct > 0) {
    if (d.recargoPct < d.comisionPct) out.push({
      titulo: 'El recargo de tarjeta no alcanza a cubrir la comisión del medio de pago',
      texto: 'La diferencia sale de tu ganancia en cada pago por link. O subes el recargo, o aceptas que parte de la comisión la pagas tú.',
      fuente: 'Recargo de tarjeta del curso contra la comisión cargada en Economía.', tono: 'alerta', para: 'Administrador',
    })
    else out.push({
      titulo: 'El recargo de tarjeta cubre la comisión del medio de pago',
      texto: 'Quien paga con tarjeta financia su propia comisión, así que el precio publicado queda limpio para quien paga por transferencia o efectivo.',
      fuente: 'Recargo de tarjeta contra comisión cargada.', tono: 'dato', para: 'Administrador',
    })
  }
  if (d.metaValor > 0 && d.conversionPct > 0) {
    const necesarios = Math.ceil(d.metaValor / (d.conversionPct / 100))
    if (d.cupo > 0 && necesarios > d.cupo) out.push({
      titulo: `Con esa conversión la meta de ${d.metaValor} ${d.unidadMeta} no se alcanza ni llenando la sala`,
      texto: `Para llegar a la meta con esa conversión harían falta unas ${necesarios} personas y el aforo es ${d.cupo}. O la conversión real tiene que ser mayor (se mejora con seguimiento personal a quienes asisten), o la meta se logra sumando varios cursos.`,
      fuente: 'Meta ÷ conversión supuesta, contra el aforo.', tono: 'alerta', para: 'Dirección',
    })
  }
  if (d.valorObjetivo > 0 && d.valorObjetivo > d.utilidadEsperada) out.push({
    titulo: 'Aquí las entradas son la puerta; el negocio es lo que viene después',
    texto: 'Lo que vale el objetivo supera la ganancia de las entradas. Por eso importa más la lista de asistentes y el seguimiento posterior que exprimir el precio de la entrada. Mide cuántos pasan realmente al siguiente paso y corrige la conversión supuesta.',
    fuente: 'Valor del objetivo (alumnos × conversión × valor) contra la ganancia proyectada.', tono: 'dato', para: 'Dirección',
    cruzar: { texto: 'Sigue a cada asistente en el Pipeline', href: '/academy/pipeline' },
  })
  if (d.equilibrio != null && d.cupo > 0 && d.equilibrio <= d.cupo && d.alumnosEsperados > 0 && d.alumnosEsperados < d.equilibrio) out.push({
    titulo: 'Tu proyección de alumnos queda por debajo del punto de equilibrio',
    texto: 'Con los alumnos que esperas todavía pierdes. Las opciones: más pauta o más prelanzamiento hasta llegar al equilibrio, bajar un costo o subir el precio de las últimas etapas.',
    fuente: 'Alumnos esperados contra el punto de equilibrio.', tono: 'alerta', para: 'Administrador',
    cruzar: { texto: 'Planea la pauta en Publicidad', href: '/marketing/publicidad' },
  })
  return out
}

// ───────── Ebooks como negocio ─────────
import type { FilaProducto, MesTotal, Proyeccion } from './academy/ebooks-negocio'

export function lecturasEbooksNegocio(filas: FilaProducto[], meses: MesTotal[], proy: Proyeccion, tend: { pendiente: number } | null): Lectura[] {
  const out: Lectura[] = []
  const usd = (x: number) => `$${(Math.round(x * 100) / 100).toLocaleString('es-EC')}`
  if (!filas.length) return out
  const costo = filas.reduce((t, f) => t + f.producto.costo_produccion_usd, 0)
  const neto = filas.reduce((t, f) => t + f.neto, 0)
  const sinVentas = filas.filter((f) => f.unidades === 0)

  if (!meses.length) {
    out.push({
      titulo: 'Todavía no hay ventas cargadas: la ganancia real no se puede calcular',
      texto: 'Carga las ventas de cada mes (los reportes de Amazon y Hotmart las traen). Mientras tanto, usa la pestaña Proyección para saber cuánto tendrías que vender para que el negocio valga la pena.',
      fuente: 'Ventas registradas por mes.', tono: 'alerta', para: 'Administrador',
    })
  } else {
    out.push({
      titulo: neto >= costo ? `Ya recuperaste lo invertido en producir los ebooks (${usd(neto - costo)} de ganancia)` : `Aún faltan ${usd(costo - neto)} para recuperar lo invertido`,
      texto: neto >= costo ? 'Desde aquí cada venta es utilidad. La pregunta pasa a ser cuánto cuesta conseguir cada venta: cruza con Publicidad para ver si conviene anunciar.' : 'Hasta cubrir el costo no hay ganancia. Mira qué ebooks tienen más ventas y vende más de ese tipo antes de producir otros.',
      fuente: 'Ventas netas (o estimadas con la regla de la plataforma) menos el costo de producción de cada ebook.', tono: neto >= costo ? 'oportunidad' : 'dato', para: 'Administrador',
      cruzar: { texto: 'Cruza con Publicidad: ¿lo que gastas por venta cabe en lo que te deja?', href: '/marketing-ia' },
    })
  }
  if (sinVentas.length && meses.length) {
    out.push({
      titulo: `${sinVentas.length} ${sinVentas.length === 1 ? 'ebook no tiene' : 'ebooks no tienen'} ninguna venta`,
      texto: 'Si llevan meses publicados sin vender, el problema suele ser de visibilidad (título, portada, palabras clave), no del contenido. Revisa la ficha de venta antes de gastar en otro.',
      fuente: 'Ebooks del catálogo sin unidades vendidas.', tono: 'dato', para: 'Administrador',
    })
  }
  if (tend) {
    out.push({
      titulo: tend.pendiente > 0 ? 'Las ventas netas vienen subiendo mes a mes' : tend.pendiente < 0 ? 'Las ventas netas vienen bajando mes a mes' : 'Las ventas netas están planas',
      texto: 'La proyección de la pestaña Proyección prolonga esa recta. Es una extrapolación de tus propios meses, no una predicción: cambia con cualquier campaña o con una temporada.',
      fuente: 'Recta calculada sobre tus meses con ventas (mínimo 3).', tono: tend.pendiente < 0 ? 'alerta' : 'dato', para: 'Administrador',
    })
  }
  if (proy.costoMaximoPorVenta != null) {
    out.push({
      titulo: `No pagues más de ${usd(proy.costoMaximoPorVenta)} por cada venta de ebook`,
      texto: 'Es lo que te queda por unidad. Si el anuncio sale más caro por venta, el ebook funciona mejor como regalo para captar clientes de cursos y consultoría que como producto.',
      fuente: 'Lo que deja una venta con el precio y la plataforma que registraste.', tono: 'oportunidad', para: 'Administrador',
      cruzar: { texto: 'Cruza con el costo por resultado de tus anuncios', href: '/marketing-ia' },
    })
  }
  return out
}
