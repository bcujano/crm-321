// Diagnóstico del negocio a partir de las respuestas del wizard. Es una CUENTA sobre las respuestas:
// los puntos salen de la tabla de cada pregunta y las frases salen de plantillas fijas. Ningún modelo
// de lenguaje escribe un número ni una conclusión aquí (regla C).
import type { PreguntaWizard } from './tipos'
import { WIZARD_BASE } from './wizard'

/** Filtro de asistentes: solo pasa quien está empezando con la IA (nivel de uso 0–100). Cada curso puede cambiarlo en `contenido.madurez_maxima`. */
export const MADUREZ_MAXIMA = 30
export const madurezMaximaDe = (contenido: unknown) => {
  const v = Number((contenido as { madurez_maxima?: unknown } | null)?.madurez_maxima)
  return Number.isFinite(v) && v >= 0 && v <= 100 ? v : MADUREZ_MAXIMA
}
/** Niveles que un curso puede admitir (escala de uso de IA 0–100 del diagnóstico). */
export const NIVELES_ADMITIDOS: { max: number; nombre: string }[] = [
  { max: 30, nombre: 'Solo principiantes (no usan IA todavía)' },
  { max: 33, nombre: 'Hasta quienes la usan de vez en cuando' },
  { max: 67, nombre: 'Hasta quienes la usan a diario, sin método' },
  { max: 100, nombre: 'Todos los niveles (sin filtro)' },
]
/** Frase para decirle a la persona a quién va dirigido el curso. */
export const descripcionNivel = (max: number) =>
  max >= 100 ? 'personas de cualquier nivel' : max >= 67 ? 'quienes usan la IA a diario o menos' : max >= 34 ? 'quienes usan la IA de vez en cuando o menos' : 'quienes recién empiezan con la inteligencia artificial'
/** Frase «no es para ti si…» derivada del nivel admitido (null si el curso admite todos los niveles). */
export const noEsParaTiSi = (max: number) =>
  max >= 100 ? null : max >= 67 ? 'ya automatizas tareas con IA en tu negocio' : max >= 34 ? 'ya usas la IA todos los días' : max >= 31 ? 'ya usas la IA todos los días o automatizas tareas con ella' : 'ya usas la IA con frecuencia, aunque sea de vez en cuando'
/** ¿Cumple el perfil del curso? Funciona también con diagnósticos guardados antes de existir el filtro. */
export const cumplePerfil = (resultado: { madurez?: number } | null | undefined, maxima = MADUREZ_MAXIMA) => !!resultado && Number(resultado.madurez) <= maxima

export interface ResultadoDiagnostico {
  apto: boolean                   // cumple el perfil del curso (nivel de IA dentro del máximo)
  madurez: number                 // 0-100: qué tan avanzado está usando IA
  madurez_nivel: 'inicial' | 'en_camino' | 'avanzado'
  ajuste_consultoria: number      // 0-100: qué tanto encaja con una consultoría para un sistema IA
  temperatura: 'frio' | 'tibio' | 'caliente'
  brecha: { clave: string; titulo: string; detalle: string }
  ruta: string[]
  respondidas: number
  total: number
}

const BRECHAS: Record<string, { titulo: string; detalle: string; ruta: string[] }> = {
  tiempo: { titulo: 'Tareas repetitivas que se pueden delegar', detalle: 'Lo que más te frena es el tiempo que se va en trabajo que una IA bien instruida puede hacer por ti.', ruta: ['Identificar tus 5 tareas más repetidas', 'Convertirlas en instrucciones reutilizables', 'Medir cuántas horas recuperas por semana'] },
  prompts: { titulo: 'Cómo pedirle las cosas a la IA', detalle: 'La IA ya puede darte buenos resultados; lo que falta es el método para pedírselos con precisión.', ruta: ['Estructura de una instrucción efectiva', 'Dar contexto y ejemplos', 'Revisar y mejorar la respuesta paso a paso'] },
  clientes: { titulo: 'Atención al cliente rápida y consistente', detalle: 'Una parte importante de las ventas se pierde por responder tarde. La IA puede atender primero y pasarte lo importante.', ruta: ['Mapear las 10 preguntas que más te hacen', 'Definir qué responde la IA y qué pasa a una persona', 'Conectarla a tu WhatsApp'] },
  contenido: { titulo: 'Contenido y publicidad sin partir de cero', detalle: 'Crear piezas todos los días agota. Con un sistema, la IA te da el borrador y tú pones el criterio.', ruta: ['Definir tu voz de marca para la IA', 'Calendario de contenido en una hora', 'Anuncios con distintos ángulos para probar'] },
  inicio: { titulo: 'Un punto de partida claro', detalle: 'No te falta capacidad, te falta un orden. El primer paso es elegir un solo proceso y empezar por ahí.', ruta: ['Elegir el proceso con más impacto', 'Probar con un caso real', 'Decidir qué sigue según el resultado'] },
}

export function diagnosticar(respuestas: Record<string, string>, preguntas: PreguntaWizard[] = WIZARD_BASE, maxima = MADUREZ_MAXIMA): ResultadoDiagnostico {
  const pts = (id: string) => preguntas.find((p) => p.id === id)?.opciones?.find((o) => o.valor === respuestas[id])?.puntos ?? 0
  const max = (id: string) => Math.max(0, ...(preguntas.find((p) => p.id === id)?.opciones?.map((o) => o.puntos ?? 0) || [0]))

  const madurez = Math.round((pts('nivel_ia') / (max('nivel_ia') || 1)) * 100)
  // Encaje con consultoría: ¿es un negocio, con equipo y con facturación? (tabla de puntos de cada respuesta)
  const ids = ['perfil', 'equipo', 'facturacion']
  const tot = ids.reduce((t, id) => t + max(id), 0) || 1
  const ajuste = Math.round((ids.reduce((t, id) => t + pts(id), 0) / tot) * 100)

  const dolor = BRECHAS[respuestas.dolor] || BRECHAS.inicio
  const respondidas = preguntas.filter((p) => (respuestas[p.id] || '').trim()).length
  return {
    apto: madurez <= maxima,
    madurez,
    madurez_nivel: madurez >= 67 ? 'avanzado' : madurez >= 34 ? 'en_camino' : 'inicial',
    ajuste_consultoria: ajuste,
    temperatura: ajuste >= 60 ? 'caliente' : ajuste >= 35 ? 'tibio' : 'frio',
    brecha: { clave: respuestas.dolor || 'inicio', titulo: dolor.titulo, detalle: dolor.detalle },
    ruta: dolor.ruta,
    respondidas,
    total: preguntas.length,
  }
}

export const NOMBRE_MADUREZ = { inicial: 'Estás empezando', en_camino: 'Vas en camino', avanzado: 'Ya tienes base' }
