import { describe, expect, it, vi } from 'vitest'
import fs from 'fs'

// El vigía importa el contexto del agente y la base; para la prueba solo hacen falta sus funciones puras.
vi.mock('@/lib/anuncios', () => ({ contextoAgente: vi.fn() }))
vi.mock('@/lib/agente-prompt', () => ({ PROMPT_AGENTE: '' }))
vi.mock('@/lib/supabase', () => ({ getServiceClient: vi.fn() }))
vi.mock('@/lib/precios/servidor', () => ({ listaDePrecios: vi.fn() }))

import { desde321, desdeAiuda, etiquetaDe, montosEn, ordenar, type FilaPrecio } from '@/lib/precios/lista'
import { revisarCargotectura, revisarTexto } from '@/lib/precios/vigia'
import { aplicarPrecios, PRODUCTOS } from '@/lib/calculadora-proyecto'
import linea from '@/data/cargotectura-productos.json'

const cargo30 = desde321({
  id: 'a', nombre: 'Cargotectura de lujo · Módulo 30 · 1 suite', categoria: 'cargotectura', precio_desde: 22450.84, precio_hasta: 26045.9, metros_cuadrados: 30,
  precio_fuente: 'Cálculo de 321', especificaciones: { origen: 'cargotectura.py', producto_id: 'm30-suite', codigo: 'CARGO_M30_SUITE', precios_region: { sierra: 22450.84, costa: 23801.68, oriente: 26045.9 } },
})!
const reserva = desde321({ id: 'r', nombre: 'Reserva de cargotectura', precio: 600, precio_fuente: 'Byron', especificaciones: { codigo: 'RESERVA_CARGOTECTURA', mas_iva: false } })!
const avaluo = desde321({ id: 'v', nombre: 'Avalúo', precio_fuente: 'CAE', especificaciones: { unidad_precio: '% del valor avaluado', precio_cerrado: 3 } })!
const iagente = desdeAiuda({ id: 'i', codigo: 'IAGENTE_WA', tipo: 'paquete', nombre_es: 'iAgente WhatsApp', precio_setup: 2500, precio_mensual: 190 })!
const lista: FilaPrecio[] = ordenar([cargo30, reserva, avaluo, iagente])

describe('formato único de precios', () => {
  it('la cargotectura muestra su precio por región, más IVA', () => {
    expect(cargo30.etiqueta).toBe('Sierra $22.450,84 · Costa $23.801,68 · Amazonía $26.045,90 + IVA')
    expect(cargo30.calculado).toBe(true)
    expect(cargo30.codigo).toBe('CARGO_M30_SUITE')
    expect(cargo30.producto).toBe('m30-suite')
  })
  it('las modalidades se escriben siempre igual', () => {
    expect(reserva.etiqueta).toBe('$600')
    expect(avaluo.modalidad).toBe('pct_avaluo')
    expect(avaluo.etiqueta).toBe('3 % del valor avaluado + IVA')
    expect(iagente.etiqueta).toBe('$2.500 + $190/mes + IVA')
    expect(etiquetaDe({ modalidad: 'm2', valor: 633, hasta: 672, mensual: null, regiones: null, mas_iva: true })).toBe('$633 a $672 por m² + IVA')
  })
  it('ordena del más barato al más caro y deja los porcentajes al final', () => {
    expect(lista.map((f) => f.codigo)).toEqual(['RESERVA_CARGOTECTURA', 'IAGENTE_WA', 'CARGO_M30_SUITE', 'v'])
  })
  it('el avalúo de 321 lleva su mínimo y el vigía lo acepta', () => {
    const av = desde321({ id: 'av', nombre: 'Avalúo comercial', precio_fuente: 'Byron', especificaciones: { codigo: 'AVALUO', modalidad: 'pct_avaluo', porcentaje: 1, minimo: 150 } })!
    expect(av.etiqueta).toBe('1 % del valor avaluado, mínimo $150 + IVA')
    expect(revisarTexto('Sitio', null, 'Avalúo: 1 % del valor, mínimo $150', [av])).toEqual([])
  })
  it('lo inmobiliario y la consultoría con Byron son de la marca Byron Cujano, no de AiUDA', () => {
    expect(desdeAiuda({ id: 'p', codigo: 'INFORME_LOTE', tipo: 'suelto', categoria: 'municipio', nombre_es: 'Informe del predio', precio_unitario: 65 })!.marca).toBe('Byron Cujano')
    expect(desdeAiuda({ id: 'v', codigo: 'VISITA_PRESENCIAL', tipo: 'suelto', categoria: 'consultoria', nombre_es: 'Visita', precio_unitario: 250 })!.marca).toBe('Byron Cujano')
    expect(desdeAiuda({ id: 'e', codigo: 'EBOOK_N2', tipo: 'suelto', categoria: 'ebooks', nombre_es: 'Ebook', precio_unitario: 9 })!.marca).toBe('AiUDA')
    expect(desdeAiuda({ id: 'm', codigo: 'INMO_MERCADO', tipo: 'modulo', categoria: 'inmobiliario', nombre_es: 'x', precio_setup: 2500, marca: 'AiUDA' })!.marca).toBe('AiUDA')
  })
  it('una ficha sin precio no entra (se cotiza)', () => {
    expect(desde321({ id: 'x', nombre: 'Diseño', especificaciones: {} })).toBeNull()
  })
})

describe('vigía de precios', () => {
  it('lee montos en sus formas comunes', () => {
    expect(montosEn('Desde $10.000, o $22,450.84 y USD 600; $350 / m²').map((m) => [m.valor, m.m2])).toEqual([[10000, false], [22450.84, false], [600, false], [350, true]])
  })
  it('un precio de la lista pasa; uno viejo es hallazgo con el lugar exacto', () => {
    expect(revisarTexto('Pieza', null, 'Tu suite de lujo desde $22.451 + IVA. Reserva con $600.', lista)).toEqual([])
    const h = revisarTexto('Landing «Suites»', '/marketing/landings/1', 'Suites desde $10.000, entrega en 45 días', lista)
    expect(h).toHaveLength(1)
    expect(h[0].lugar).toBe('Landing «Suites»')
    expect(h[0].detalle).toContain('$10.000')
  })
  it('no confunde ejemplos ni noticias con precios', () => {
    expect(revisarTexto('Pieza', null, 'Ejemplo ilustrativo: casa de USD 80,000. Un hotel se vendió por $300 millones.', lista)).toEqual([])
    expect(revisarTexto('Landing', null, 'Unidades desde $142.000 (ejemplo)', lista)).toEqual([])
  })
  it('el precio por m² de cotiza.321 se compara con el de la cargotectura publicada', () => {
    expect(revisarTexto('cotiza', null, 'subtitle:"$350 / m²"', lista, { soloM2: true })).toHaveLength(1)
    expect(revisarTexto('cotiza', null, 'Lujo desde $749 por m²', lista, { soloM2: true })).toEqual([])
  })
  it('el acabado Alto vuelve a venderse (2026-11-03): mencionarlo no es hallazgo', () => {
    expect(revisarTexto('Pieza', null, 'Suite de 30 m² en acabado Alto', lista)).toEqual([])
  })
  it('compara el cálculo del repo con lo publicado', () => {
    const publicados = linea.productos.flatMap((p) => (['lujo', 'alto'] as const).map((a) => desde321({ id: `${p.id}-${a}`, nombre: p.nombre, precio_fuente: 'c', especificaciones: { origen: 'cargotectura.py', producto_id: p.id, acabado: a, codigo: `CARGO_${p.id}_${a}`, precios_region: Object.fromEntries(Object.entries(p.precios[a]).map(([z, v]) => [z, v.precio])) } })!))
    expect(publicados[1].acabado).toBe('alto')
    expect(revisarCargotectura(publicados)).toEqual([])
    expect(revisarCargotectura(publicados.slice(1))[0].detalle).toContain('no publicado')
  })
})

describe('la calculadora lee el precio vivo', () => {
  it('aplicarPrecios reemplaza el Alto y el Lujo por región del catálogo', () => {
    const p = PRODUCTOS.find((x) => x.id === 'm30-suite')!
    const antes = p.precios.lujo.sierra.precio, antesAlto = p.precios.alto.costa.precio
    aplicarPrecios({ 'm30-suite': { lujo: { sierra: 99999 }, alto: { costa: 88888 } } })
    expect(p.precios.lujo.sierra.precio).toBe(99999)
    expect(p.precios.alto.costa.precio).toBe(88888)
    aplicarPrecios({ 'm30-suite': { lujo: { sierra: antes }, alto: { costa: antesAlto } } })
  })
})

describe('precio de cargotectura (Byron, 2026-11-03)', () => {
  const COSTA = ['Oficina 30', 'Local 30', 'Módulo 30 · 1 suite', 'Casa 30 · 1 dormitorio', 'Módulo 60 · 4 suites de 15', 'Local 60 · 4 locales de 15']
  const ORIENTE = [...COSTA, 'Oficina 60 · 2 oficinas de 30', 'Local 60 · 2 locales de 30', 'Módulo 60 · 2 suites de 30']
  it('Alto costo + 20 %; Lujo costo + 30 % con techo $699 y piso + 20 %, salvo las pequeñas de Costa y Amazonía a costo + 15 %', () => {
    const filas = fs.readFileSync('docs/46-margenes-linea.md', 'utf8').split('\n').filter((l) => / \| (Alto|Lujo) \| /.test(l))
    expect(filas.length).toBe(PRODUCTOS.length * 6)
    for (const l of filas) {
      const c = l.split('|').map((x) => x.trim()), dinero = (v: string) => Number(v.replace(/[$.]/g, '').replace(',', '.'))
      const [nombre, acabado, zona] = [c[1], c[2], c[3]], costoM2 = dinero(c[4]), precioM2 = dinero(c[5])
      const esperado = acabado === 'Alto' ? costoM2 * 1.2
        : (zona === 'Costa' && COSTA.includes(nombre)) || (zona === 'Oriente' && ORIENTE.includes(nombre)) ? costoM2 * 1.15
        : Math.max(Math.min(costoM2 * 1.3, linea.precio_max_m2), costoM2 * 1.2)
      expect(precioM2, l).toBeCloseTo(esperado, 0)
    }
  })
  it('el titular dice el tope redondeado', async () => {
    const { techoPromesa } = await import('@/lib/cargotectura-promesa')
    expect(techoPromesa()).toBe(700)
  })
})
