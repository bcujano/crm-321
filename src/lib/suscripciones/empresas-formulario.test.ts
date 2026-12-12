import { describe, expect, it } from 'vitest'
import { clasificarInteresEmpresas } from './empresas-formulario'

const base = { empresa: 'Inmobiliaria X', cargo: 'Gerente', equipo: '6 a 15 personas', leads_mes: '200 a 1.000', quiere: ['Mi marca y mi dominio'], cuando: 'Este mes', inversion: 'Sí, tengo el presupuesto' }
describe('calificación del plan Empresas', () => {
  it('quiere empezar pronto y tiene presupuesto: caliente', () => expect(clasificarInteresEmpresas(base).temperatura).toBe('caliente'))
  it('solo mirando o prefiere la suscripción: frío', () => {
    expect(clasificarInteresEmpresas({ ...base, cuando: 'Solo estoy mirando' }).temperatura).toBe('frio')
    expect(clasificarInteresEmpresas({ ...base, inversion: 'Prefiero la suscripción' }).temperatura).toBe('frio')
  })
  it('lo demás: tibio, y el resumen va en «Campo: valor»', () => {
    const r = clasificarInteresEmpresas({ ...base, inversion: 'Lo estoy reuniendo' })
    expect(r.temperatura).toBe('tibio')
    expect(r.resumen).toContain('Equipo: 6 a 15 personas')
  })
})
