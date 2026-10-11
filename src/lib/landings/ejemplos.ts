// Datos de EJEMPLO para ver cómo se arma cada ángulo sin escribir nada. Todo texto de ejemplo lleva la marca «(ejemplo)» y las fotos son de relleno:
// mientras quede cualquiera de las dos, la landing NO se puede publicar. Sirve para ver y verificar cómo cambia la página con el ángulo y con el diseño.
import type { AnguloLanding, LandingTextos } from './tipos'

const foto = (n: number) => `https://picsum.photos/seed/ejemplo-landing-${n}/1200/1500`
export const MARCA_EJEMPLO = '(ejemplo)'
export const FOTO_EJEMPLO = 'picsum.photos'

/** ¿Quedan datos de ejemplo en esta landing? (impide publicarla). */
export const tieneEjemplo = (t: LandingTextos) => JSON.stringify(t).includes(MARCA_EJEMPLO) || JSON.stringify(t).includes(FOTO_EJEMPLO)

const BASE: LandingTextos = {
  beneficios: [
    { titulo: 'Plan de pagos claro', texto: 'Sabes qué pagas, cuándo y por qué, desde la reserva hasta la entrega. (ejemplo)' },
    { titulo: 'Luz natural en cada ambiente', texto: 'El diseño prioriza la orientación y la ventilación cruzada. (ejemplo)' },
    { titulo: 'Un solo equipo responsable', texto: 'Diseño y construcción coordinados para evitar sorpresas. (ejemplo)' },
    { titulo: 'Ubicación que ahorra tiempo', texto: 'Servicios y áreas verdes a distancias cortas. (ejemplo)' },
  ],
  para_quien: ['Buscas tu primera vivienda con un plan ordenado (ejemplo)', 'Quieres un barrio tranquilo cerca de todo (ejemplo)'],
  no_es_para: ['Necesitas entrega inmediata (ejemplo)'],
  incluye: ['Acabados definidos desde el contrato (ejemplo)', 'Parqueadero y bodega (ejemplo)'],
  proceso: [
    { titulo: 'Conoce el proyecto', texto: 'Visita el showroom o recibe la presentación completa. (ejemplo)' },
    { titulo: 'Elige tu unidad', texto: 'Compara tipologías, pisos y orientación. (ejemplo)' },
    { titulo: 'Reserva y firma', texto: 'Con un plan de pagos por escrito. (ejemplo)' },
  ],
  faq: [{ q: '¿Cuándo se entrega? (ejemplo)', a: 'Las fechas estimadas se detallan en el avance del proyecto y se confirman por WhatsApp. (ejemplo)' }],
  fotos: { hero: foto(1), cierre: foto(2), galeria: [foto(3), foto(4), foto(5)], planos: [foto(21), foto(22)] },
  recorrido: [
    { foto: foto(31), titulo: 'La llegada (ejemplo)', texto: 'Así se recibe a quien llega al proyecto. (ejemplo)' },
    { foto: foto(32), titulo: 'Los espacios comunes (ejemplo)', texto: 'Áreas pensadas para encontrarse. (ejemplo)' },
    { foto: foto(33), titulo: 'Tu unidad (ejemplo)', texto: 'Luz, vistas y distribución. (ejemplo)' },
  ],
}

const UNIDADES = [
  { nombre: 'Depto 2A · 2 dorm. (ejemplo)', area: '78 m²', dormitorios: '2', banos: '2', precio: 142000, estado: 'disponible' as const },
  { nombre: 'Depto 5C · 3 dorm. (ejemplo)', area: '104 m²', dormitorios: '3', banos: '2', precio: 189000, estado: 'disponible' as const, nota: 'Vista al parque' },
  { nombre: 'Depto 8B · 2 dorm. (ejemplo)', area: '82 m²', dormitorios: '2', banos: '2', precio: 158000, estado: 'reservada' as const },
]
const AVANCE = [
  { etapa: 'Diseño y permisos (ejemplo)', estado: 'hecho' as const, fecha: 'Mar 2026', detalle: 'Planos aprobados.' },
  { etapa: 'Excavación y cimentación (ejemplo)', estado: 'en_curso' as const, fecha: 'Oct 2026' },
  { etapa: 'Estructura (ejemplo)', estado: 'proximo' as const, fecha: '2027' },
  { etapa: 'Entrega (ejemplo)', estado: 'proximo' as const, fecha: '2028' },
]
const UBICACION = { texto: 'Cumbayá, Quito. A pocos minutos de colegios, comercios y parques. (ejemplo)', puntos: [{ lugar: 'Parque central (ejemplo)', distancia: '3 min a pie' }, { lugar: 'Centro comercial (ejemplo)', distancia: '8 min' }] }
const EQUIPO = [{ nombre: 'Nombre del responsable (ejemplo)', cargo: 'Desarrollo y construcción', bio: 'Resumen de su experiencia verificable. (ejemplo)' }]
const DOCS = [{ nombre: 'Presentación del proyecto (ejemplo)', url: 'https://example.com/presentacion.pdf' }]

export function ejemploDe(angulo: AnguloLanding): LandingTextos {
  switch (angulo) {
    case 'vender_unidades': return { ...BASE, hero_titulo: 'Vivir en Cumbayá, con tu futuro ya planificado (ejemplo)', hero_subtitulo: 'Departamentos pensados alrededor de la luz, el verde y las caminatas a pie, con un plan de pagos claro desde el primer día. (ejemplo)', cta_texto: 'Reserva tu unidad',
      unidades: UNIDADES, plan_pagos: [{ etiqueta: 'Reserva', valor: '$2.000 (ejemplo)' }, { etiqueta: 'Entrada', valor: '20 % en 12 cuotas (ejemplo)' }, { etiqueta: 'Entrega', valor: '60 % contra escrituras (ejemplo)' }], avance: AVANCE, amenidades: ['Terraza comunal (ejemplo)', 'Gimnasio (ejemplo)', 'Áreas verdes (ejemplo)'], ubicacion: UBICACION, equipo: EQUIPO, documentos: DOCS }
    case 'levantar_fondos': return { ...BASE, hero_titulo: 'Un proyecto residencial en Cumbayá, abierto a inversionistas (ejemplo)', hero_subtitulo: 'Conoce la estructura, el uso de los fondos, los hitos y los riesgos antes de decidir. (ejemplo)', cta_texto: 'Recibe el dossier',
      inversion: { ticket_minimo: '$25.000 (ejemplo)', plazo: '24 meses (ejemplo)', estructura: 'Aportes a una sociedad de propósito específico dueña del proyecto, con reporte trimestral de avance y gastos. (ejemplo)', uso_fondos: [{ concepto: 'Construcción (ejemplo)', pct: 62 }, { concepto: 'Terreno (ejemplo)', pct: 20 }, { concepto: 'Diseño y permisos (ejemplo)', pct: 8 }, { concepto: 'Comercialización (ejemplo)', pct: 10 }], riesgos: ['La construcción puede demorarse o costar más de lo previsto. (ejemplo)', 'Las ventas pueden ser más lentas de lo esperado. (ejemplo)', 'La inversión es poco líquida: no se puede retirar antes del plazo. (ejemplo)'], aviso_legal: 'Texto de ejemplo: esta página es informativa y no constituye oferta pública de valores ni asesoría. (ejemplo)' },
      avance: AVANCE, ubicacion: UBICACION, equipo: EQUIPO, documentos: DOCS }
    case 'presentar_proyecto': return { ...BASE, viaje: true, hero_titulo: 'Una casa que se abre al paisaje sin renunciar a la intimidad (ejemplo)', hero_subtitulo: 'La historia de un proyecto: la necesidad, la idea, las decisiones y el resultado. (ejemplo)', cta_texto: 'Conversemos tu proyecto',
      avance: AVANCE, ubicacion: UBICACION, equipo: EQUIPO, documentos: DOCS }
    case 'propiedad': return { ...BASE, hero_titulo: 'Una casa luminosa a pasos del parque (ejemplo)', hero_subtitulo: 'Espacios amplios, buena orientación y todo cerca. Agenda una visita y compruébalo. (ejemplo)', cta_texto: 'Agenda tu visita', ubicacion: UBICACION, documentos: DOCS }
    case 'servicio': return { ...BASE, hero_titulo: 'Tu proyecto construido con un proceso claro y sin sorpresas (ejemplo)', hero_subtitulo: 'Del diseño a la entrega con un solo equipo responsable. (ejemplo)', cta_texto: 'Pide tu cotización', avance: AVANCE, equipo: EQUIPO }
    case 'producto': return { ...BASE, hero_titulo: 'Un espacio compacto, listo para usar (ejemplo)', hero_subtitulo: 'Diseñado, fabricado e instalado con una sola empresa. (ejemplo)', cta_texto: 'Pide tu cotización', documentos: DOCS }
  }
}
