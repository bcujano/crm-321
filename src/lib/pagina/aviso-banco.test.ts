import { describe, expect, it } from 'vitest'
import { AVISO_BASE, avisoDe, bancoVerificado, codigoCompra, codigosDe, decidir, leerAviso, montosDe, numeroDe, vaALaCuenta } from './aviso-banco'

// Formato real de un aviso de Produbanco (correo de Byron, 2026-09-20), con el código de compra en la descripción.
const PRODUBANCO = `Estimado/a
TRESDOSUNO SOLUCIONES INMOBILIARIAS S.A.S.
*Fecha y Hora:* 28/Octubre/2026 10:26
*Transacción:* Transferencia Ingresada desde Produbanco
*Detalle*
*Beneficiario:* TRESDOSUNO SOLUCIONES INMOBILIARIAS S.A.S.
*Banco Beneficiario:* Produbanco
*Cuenta Beneficiario:* XXXXXX93456
*Monto:* $150.00
*Descripción:* pg7k4p2q
*Canal:* App Móvil
*Referencia:* 120218806`
const FIRMA = 'mx.google.com; dkim=pass header.i=@produbanco.com header.s=s1 header.b=abc; spf=pass smtp.mailfrom=produbanco.com'
const CUENTA = { numero: '2006093456', titular: 'TRESDOSUNO SOLUCIONES INMOBILIARIAS S.A.S.' }

describe('aviso del banco', () => {
  it('lee números con coma o punto', () => {
    expect(numeroDe('1.234,56')).toBe(1234.56)
    expect(numeroDe('1,234.56')).toBe(1234.56)
    expect(numeroDe('150,00')).toBe(150)
    expect(numeroDe('1.500')).toBe(1500)
    expect(numeroDe('abc')).toBeNull()
  })
  it('encuentra montos y códigos', () => {
    expect(montosDe(PRODUBANCO)).toContain(150)
    expect(montosDe('Valor: USD 1.500,00')).toContain(1500)
    expect(codigosDe(PRODUBANCO)).toEqual(['PG7K4P2Q'])
    expect(codigoCompra(() => new Uint8Array([0, 1, 2, 3, 4, 5]))).toMatch(/^PG[A-Z2-9]{6}$/)
  })
  it('solo cree en el banco si la firma DKIM es del mismo banco', () => {
    expect(bancoVerificado('Produbanco <bancaenlinea@produbanco.com>', FIRMA, AVISO_BASE.bancos)).toBe('produbanco.com')
    expect(bancoVerificado('bancaenlinea@produbanco.com', 'dkim=pass header.i=@gmail.com', AVISO_BASE.bancos)).toBeNull()
    expect(bancoVerificado('bancaenlinea@produbanco.com', 'dkim=fail header.i=@produbanco.com', AVISO_BASE.bancos)).toBeNull()
    expect(bancoVerificado('alguien@gmail.com', 'dkim=pass header.i=@gmail.com', AVISO_BASE.bancos)).toBeNull()
    // Una cabecera que no escribió Gmail (la pudo poner quien mandó el correo) no vale.
    expect(bancoVerificado('bancaenlinea@produbanco.com', 'falso.com; dkim=pass header.i=@produbanco.com', AVISO_BASE.bancos)).toBeNull()
  })
  it('revisa que el dinero llegó a la cuenta de la empresa', () => {
    expect(vaALaCuenta(PRODUBANCO, CUENTA)).toBe(true)
    expect(vaALaCuenta(PRODUBANCO.replace('93456', '11111').replace(/TRESDOSUNO/g, 'OTRA'), CUENTA)).toBe(false)
  })
  it('confirma solo con todo en regla', () => {
    const a = { id: '1', de: 'bancaenlinea@produbanco.com', asunto: 'Transferencia', texto: PRODUBANCO, autenticacion: FIRMA }
    const l = leerAviso(a, AVISO_BASE, CUENTA)
    expect(decidir(l, { monto: 150 })).toEqual({ ok: true })
    expect(decidir(l, { monto: 250 }).ok).toBe(false)
    expect(decidir(leerAviso({ ...a, autenticacion: '' }, AVISO_BASE, CUENTA), { monto: 150 }).ok).toBe(false)
  })
  it('limpia los ajustes del panel', () => {
    expect(avisoDe({ correo: ' Byron@Gmail.com ', bancos: ['@pichincha.com', 'no valido'] })).toEqual({ correo: 'byron@gmail.com', bancos: ['pichincha.com'] })
    expect(avisoDe(null).correo).toBe('')
  })
})
