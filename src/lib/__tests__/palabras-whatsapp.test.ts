import { describe, expect, it } from 'vitest'
import { bloquePalabra, detectarPalabra } from '@/lib/palabras-whatsapp'

describe('palabras clave por WhatsApp', () => {
  it('reconoce las 13 de la ola 2 y las 7 de redes', () => {
    for (const w of ['MAR', 'CERCA', 'ESTUDIO', 'LUJO', 'TOTAL', 'PLAYA', 'LOTE', 'SEMANAS', 'VALLE', 'LLAVE', 'HORNO', 'VALOR', 'SOL', 'PRECIO', 'AIRBNB', 'TERRENO', 'ECUADOR', 'GLAMPING', 'OFICINA', 'CEO'])
      expect(detectarPalabra(w)?.palabra).toBe(w)
  })
  it('con saludo, tildes, minúsculas o «precio» al lado', () => {
    expect(detectarPalabra('Hola, mar')?.palabra).toBe('MAR')
    expect(detectarPalabra('Buenas tardes! Lujo por favor')?.palabra).toBe('LUJO')
    expect(detectarPalabra('MAR precio')?.palabra).toBe('MAR')
    expect(detectarPalabra('precio')?.palabra).toBe('PRECIO')
  })
  it('una frase normal no es palabra clave', () => {
    expect(detectarPalabra('quiero una casa cerca del mar')).toBeNull()
    expect(detectarPalabra('cuál es el valor total')).toBeNull()
    expect(detectarPalabra('hola')).toBeNull()
    expect(detectarPalabra('')).toBeNull()
  })
  it('el bloque trae la promesa, los datos de AirROI y el estado del Black Friday', () => {
    const mar = bloquePalabra(detectarPalabra('MAR')!, Date.parse('2026-11-10T12:00:00Z'))
    expect(mar).toContain('«MAR»')
    expect(mar).toContain('AirROI')
    expect(mar).toContain('Black Friday')
    expect(bloquePalabra(detectarPalabra('MAR')!, Date.parse('2026-12-01T12:00:00Z'))).toContain('ya terminó')
    expect(bloquePalabra(detectarPalabra('CERCA')!)).toContain('no menciones descuentos')
  })
  it('INFORME trae su precio de la lista; si falta, no se inventa', () => {
    const fila = { codigo: 'INFORME_LOTE', nombre: 'Informe del predio', etiqueta: '$65 + IVA' }
    expect(bloquePalabra(detectarPalabra('informe')!, Date.now(), [fila])).toContain('Informe del predio: $65 + IVA')
    expect(bloquePalabra(detectarPalabra('INFORME')!, Date.now(), [])).toContain('sin precio cargado')
  })
})

describe('palabras de aportantes de terreno', () => {
  it('las 8 se reconocen y llevan la familia', () => {
    for (const w of ['APORTE', 'POTENCIAL', 'PARADO', 'SOCIO', 'CALIFICA', 'OPCIONES', 'OBRA', 'PROYECTO']) {
      const p = detectarPalabra(`Hola, ${w.toLowerCase()}`)
      expect(p?.familia).toBe('aporte_terreno')
      expect(bloquePalabra(p!)).toContain('APORTANTE DE TERRENO')
      expect(bloquePalabra(p!)).not.toContain('CATÁLOGO')
    }
  })
  it('una frase con la palabra no dispara', () => {
    expect(detectarPalabra('tengo una obra parada en Cumbayá')).toBeNull()
  })
})
