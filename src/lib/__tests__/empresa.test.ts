import { afterEach, describe, expect, it } from 'vitest'
import { academyUrl, appHost, appUrl, landingsUrl } from '@/lib/empresa'

const VARS = ['NEXT_PUBLIC_APP_URL', 'NEXT_PUBLIC_SITE_URL', 'ACADEMY_URL', 'LANDINGS_URL']
afterEach(() => { for (const v of VARS) delete process.env[v] })

describe('empresa', () => {
  it('sin variables usa los valores de 321', () => {
    expect(appUrl()).toBe('https://crm.321archlab.com')
    expect(academyUrl()).toBe('https://academy.321archlab.com')
  })
  it('otra empresa cambia solo variables de entorno', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://crm.otra.com/'
    process.env.ACADEMY_URL = 'https://cursos.otra.com'
    expect(appUrl()).toBe('https://crm.otra.com')
    expect(appHost()).toBe('crm.otra.com')
    expect(academyUrl()).toBe('https://cursos.otra.com')
    expect(landingsUrl()).toBe('https://crm.otra.com')
  })
})

describe('EMPRESA', () => {
  it('trae los datos de 321 por defecto y el WhatsApp solo con dígitos', async () => {
    const { EMPRESA, telefonoDireccion } = await import('@/lib/empresa')
    expect(EMPRESA.nombre).toBe('321 Soluciones Inmobiliarias')
    expect(EMPRESA.whatsapp).toMatch(/^\d+$/)
    delete process.env.DIRECCION_TELEFONO
    expect(telefonoDireccion()).toBe(`+${EMPRESA.whatsapp}`)
  })
})
