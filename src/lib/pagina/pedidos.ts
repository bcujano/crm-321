// Productos sueltos que se piden desde la página personal: qué datos pide cada uno y cómo se entrega.
// Este archivo no importa nada del servidor: lo usa también el formulario del navegador.
//
// Tres formas de entrega:
//  · auto     — se genera solo con datos oficiales apenas se confirma el pago (sin IA en ningún número).
//  · revision — se genera solo, pero queda como borrador hasta que Byron lo aprueba en Mi página → Compras
//               (usa avisos publicados leídos con ayuda de IA: una persona lo revisa antes de que salga).
//  · encargo  — se cobra y se abre el encargo en el sistema (ebook en el Estudio, reels); Byron lo produce,
//               lo aprueba y lo entrega con su enlace desde Mi página → Compras. Nada sale sin su «dale».

import { KIT_REELS } from '@/lib/kit-reels/kit'

export type Entrega = 'auto' | 'revision' | 'encargo'
export type TipoCampo = 'texto' | 'largo' | 'numero' | 'opciones' | 'parroquia' | 'si_no'
export interface Campo {
  id: string; tipo: TipoCampo; es: string; en: string
  requerido?: boolean; min?: number; max?: number; defecto?: string | number | boolean
  ayuda_es?: string; ayuda_en?: string
  opciones?: { v: string; es: string; en: string }[]
}
export interface Producto { entrega: Entrega; campos: Campo[]; plazo_es?: string; plazo_en?: string }

/** Lista de lotes: el precio publicado cubre este mínimo; cada lote extra vale la parte proporcional. */
export const LOTES_MINIMOS = 50
export const LOTES_MAXIMOS = 1000

const TIPOLOGIAS = [
  { v: 'departamento', es: 'Departamento', en: 'Apartment' }, { v: 'casa', es: 'Casa', en: 'House' },
  { v: 'terreno', es: 'Terreno', en: 'Land' }, { v: 'oficina', es: 'Oficina', en: 'Office' }, { v: 'local comercial', es: 'Local comercial', en: 'Retail space' },
]
const ESTADOS = [
  { v: '1', es: 'Nuevo o como nuevo', en: 'New or like new' }, { v: '1.5', es: 'Muy bueno', en: 'Very good' }, { v: '2', es: 'Bueno', en: 'Good' },
  { v: '2.5', es: 'Intermedio', en: 'Intermediate' }, { v: '3', es: 'Regular (reparaciones simples)', en: 'Fair (simple repairs)' }, { v: '3.5', es: 'Deficiente', en: 'Deficient' },
  { v: '4', es: 'Malo (reparaciones importantes)', en: 'Poor (major repairs)' }, { v: '4.5', es: 'Muy malo', en: 'Very poor' },
]
const TONOS = [
  { v: 'cercano', es: 'Cercano', en: 'Friendly' }, { v: 'profesional', es: 'Profesional', en: 'Professional' }, { v: 'inspirador', es: 'Inspirador', en: 'Inspiring' },
]
const libro = (): Campo[] => [
  { id: 'tema', tipo: 'largo', es: '¿De qué trata el libro?', en: 'What is the book about?', requerido: true, ayuda_es: 'Una o dos frases. Ej.: cómo comprar tu primer departamento en Quito sin errores.', ayuda_en: 'One or two sentences.' },
  { id: 'publico', tipo: 'texto', es: '¿Para quién es?', en: 'Who is it for?', requerido: true, ayuda_es: 'Ej.: parejas jóvenes que compran su primera vivienda.' },
  { id: 'promesa', tipo: 'texto', es: '¿Qué logra quien lo lee?', en: 'What does the reader achieve?', requerido: true },
  { id: 'tono', tipo: 'opciones', es: 'Tono', en: 'Tone', opciones: TONOS, defecto: 'cercano' },
  { id: 'autor_nombre', tipo: 'texto', es: 'Nombre del autor (como sale en la portada)', en: 'Author name (as on the cover)', requerido: true },
  { id: 'datos_propios', tipo: 'largo', es: 'Casos, cifras o experiencias tuyas que deben entrar (opcional)', en: 'Your own cases, figures or experiences (optional)' },
]

/** Lo que se paga en línea sin formulario: Byron coordina la fecha después del pago. */
export const SIN_FORMULARIO = ['VISITA_PRESENCIAL']

export const PRODUCTOS: Record<string, Producto> = {
  VALOR_SUELO: {
    entrega: 'auto',
    campos: [{ id: 'parroquia', tipo: 'parroquia', es: 'Parroquia', en: 'Parish', requerido: true }],
  },
  LISTA_LOTES: {
    entrega: 'auto',
    campos: [
      { id: 'parroquia', tipo: 'parroquia', es: 'Parroquia', en: 'Parish', requerido: true },
      { id: 'terreno_min', tipo: 'numero', es: 'Terreno desde (m²)', en: 'Land from (m²)', min: 0, max: 1_000_000 },
      { id: 'terreno_max', tipo: 'numero', es: 'Terreno hasta (m²)', en: 'Land up to (m²)', min: 0, max: 1_000_000 },
      { id: 'solo_sin_construir', tipo: 'si_no', es: 'Solo lotes sin construcción', en: 'Only lots without buildings', defecto: false },
      { id: 'cantidad', tipo: 'numero', es: 'Cuántos lotes quieres', en: 'How many lots', requerido: true, min: LOTES_MINIMOS, max: LOTES_MAXIMOS, defecto: LOTES_MINIMOS,
        ayuda_es: `Mínimo ${LOTES_MINIMOS}. Si el catastro tiene menos con tus filtros, se cobra lo que hay (con el mínimo).`, ayuda_en: `Minimum ${LOTES_MINIMOS}.` },
    ],
  },
  FACTIBILIDAD: {
    entrega: 'auto',
    campos: [
      { id: 'clave', tipo: 'texto', es: 'Clave catastral del lote', en: 'Cadastral key of the lot', requerido: true, ayuda_es: 'Sale en «Consulta tu predio» o en el impuesto predial.' },
      { id: 'precio_venta_m2', tipo: 'numero', es: 'Precio de venta esperado por m² (USD)', en: 'Expected sale price per m² (USD)', requerido: true, min: 100, max: 20000 },
      { id: 'costo_terreno', tipo: 'numero', es: 'Costo o valor del terreno (USD)', en: 'Land cost or value (USD)', requerido: true, min: 0, max: 100_000_000, ayuda_es: 'Si ya es tuyo, lo que vale hoy.' },
      { id: 'area_unidad_m2', tipo: 'numero', es: 'Tamaño medio de cada unidad (m²)', en: 'Average unit size (m²)', requerido: true, min: 15, max: 2000 },
      { id: 'absorcion_unidades_mes', tipo: 'numero', es: 'Unidades que esperas vender por mes', en: 'Units you expect to sell per month', requerido: true, min: 0.1, max: 200 },
      { id: 'meses_obra', tipo: 'numero', es: 'Meses de obra', en: 'Construction months', requerido: true, min: 1, max: 120, defecto: 18 },
      { id: 'meses_preventa', tipo: 'numero', es: 'Meses de preventa antes de terminar', en: 'Pre-sale months before completion', requerido: true, min: 0, max: 60, defecto: 6 },
      { id: 'tasa_descuento_anual_pct', tipo: 'numero', es: 'Tu tasa de descuento anual (%)', en: 'Your annual discount rate (%)', requerido: true, min: 0, max: 60, defecto: 12 },
    ],
  },
  ESTIMACION_VALOR: {
    entrega: 'revision', plazo_es: '1 día hábil', plazo_en: '1 business day',
    campos: [
      { id: 'sector', tipo: 'texto', es: 'Sector o urbanización', en: 'Neighborhood', requerido: true, ayuda_es: 'Ej.: Cumbayá, La Carolina, Conocoto.' },
      { id: 'tipologia', tipo: 'opciones', es: 'Tipo de inmueble', en: 'Property type', requerido: true, opciones: TIPOLOGIAS, defecto: 'departamento' },
      { id: 'metros', tipo: 'numero', es: 'Área construida (m²) — en terrenos, el área del lote', en: 'Built area (m²) — for land, the lot area', requerido: true, min: 10, max: 100_000 },
      { id: 'metros_terreno', tipo: 'numero', es: 'Área del terreno (m², opcional)', en: 'Land area (m², optional)', min: 0, max: 1_000_000 },
      { id: 'edad', tipo: 'numero', es: 'Antigüedad (años; si es nuevo, 0)', en: 'Age (years; 0 if new)', requerido: true, min: 0, max: 150 },
      { id: 'estado', tipo: 'opciones', es: 'Estado de conservación', en: 'Condition', requerido: true, opciones: ESTADOS },
    ],
  },
  EBOOK_N2: { entrega: 'encargo', plazo_es: '5 días hábiles', plazo_en: '5 business days', campos: libro() },
  EBOOK_N3: { entrega: 'encargo', plazo_es: '7 días hábiles', plazo_en: '7 business days', campos: libro() },
  EBOOK_N4: { entrega: 'encargo', plazo_es: '10 días hábiles', plazo_en: '10 business days', campos: libro() },
  PACK_REELS_5: {
    entrega: 'encargo', plazo_es: '7 días hábiles', plazo_en: '7 business days',
    campos: [
      { id: 'tema', tipo: 'largo', es: 'Temática de los reels', en: 'Reels topic', requerido: true, ayuda_es: 'Ej.: proyectos de vivienda en Cumbayá para inversionistas.' },
      { id: 'publico', tipo: 'texto', es: '¿A quién le hablan?', en: 'Who are they for?', requerido: true },
      { id: 'cta', tipo: 'texto', es: '¿Qué debe hacer quien los ve?', en: 'What should viewers do?', ayuda_es: 'Ej.: escribir por WhatsApp, agendar una visita.' },
      { id: 'marca', tipo: 'texto', es: 'Marca o cuenta de Instagram (opcional)', en: 'Brand or Instagram account (optional)' },
    ],
  },
  // Kit Reels Inmo IA (lib/kit-reels): sin formulario; después del pago la persona elige la versión A o B, una sola vez.
  [KIT_REELS]: { entrega: 'auto', campos: [] },
}

/** Precio de la lista de lotes: el publicado cubre el mínimo y cada lote extra suma su parte. */
export const precioLotes = (precioBase: number, cantidad: number) =>
  Math.round(precioBase * Math.max(cantidad, LOTES_MINIMOS) / LOTES_MINIMOS * 100) / 100
