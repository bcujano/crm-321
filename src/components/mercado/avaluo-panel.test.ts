// Humo de la pantalla del avalúo: se dibuja sin errores y trae lo que el marco legal exige mostrar (modo de firma, fotos reales, castigo con fuente).
import { createElement } from 'react'
// @ts-expect-error -- el proyecto no instala @types/react-dom; solo se usa para dibujar la pantalla en la prueba
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/auth-context', () => ({ useAuth: () => ({ isAdmin: true, agent: { nombre: 'Byron' } }) }))
vi.mock('@/lib/api', () => ({ emitirAvaluo: vi.fn(), fetchAvaluo: vi.fn(), fetchAvaluos: vi.fn(async () => ({ avaluos: [] })), fetchTasaBCE: vi.fn(), firmarAvaluo: vi.fn() }))
vi.mock('@/components/mercado/AsistenteAvaluo', () => ({ default: () => null }))
vi.mock('@/components/Lecturas', () => ({ Lecturas: () => null }))
import AvaluoPanel from '@/components/mercado/AvaluoPanel'

describe('AvaluoPanel', () => {
  const html = renderToString(createElement(AvaluoPanel)).replace(/<!-- -->/g, '')   // React separa los textos con comentarios
  it('se dibuja', () => expect(html.length).toBeGreaterThan(1000))
  it('pregunta quién firma y ofrece corredor y perito', () => {
    expect(html).toMatch(/¿Quién firma este informe\?/)
    expect(html).toMatch(/Corredor de bienes raíces/)
    expect(html).toMatch(/Perito calificado/)
    expect(html).toMatch(/Opinión de Valor Referencial/)
  })
  it('pide fotos reales, código catastral y gravámenes como obligatorios', () => {
    expect(html).toMatch(/fotos reales/)
    expect(html).toMatch(/Código o clave catastral/)
    expect(html).toMatch(/gravámenes, hipotecas o litigios/)
  })
  it('marca los propósitos que requieren perito', () => expect(html).toMatch(/requiere perito/))
  it('el castigo de realización pide su fuente y ofrece calcularlo', () => {
    expect(html).toMatch(/Fuente del porcentaje \(obligatoria\)/)
    expect(html).toMatch(/Calcular el castigo en vez de usar un porcentaje fijo/)
  })
  it('ofrece el 5 % y el 15 % de la práctica verificada, y negociación por comparable', () => {
    expect(html).toMatch(/Usar 5 % · Realización buena/)
    expect(html).toMatch(/Usar 15 % · Realización regular/)
    expect(html).toMatch(/Negociación \(0,5 a 1\)/)
  })
  it('cada comparable pide enlace, fuente y fecha, y qué mide', () => {
    expect(html).toMatch(/Enlace del aviso/)
    expect(html).toMatch(/Fecha en que lo viste/)
    expect(html).toMatch(/>Mide</)
  })
  it('el estado de conservación ofrece los 9 estados', () => {
    for (const t of ['Nuevo o como nuevo', 'Muy bueno', 'Intermedio', 'Regular (reparaciones simples)', 'Deficiente', 'Malo (reparaciones importantes)', 'Muy malo', 'Sin valor (demolición)']) expect(html).toContain(t)
  })
  it('no dice «el número que mira un banco»', () => expect(html).not.toMatch(/mira un banco/))
})
