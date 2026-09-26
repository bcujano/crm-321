'use client'

// El simulador dentro del CRM. Es exactamente el mismo que usan los clientes en /calculadora-roi:
// una sola fuente de código, dos puertas. La pública sigue abierta y sin sesión.
import CalculadoraROIPage from '@/app/calculadora-roi/page'

export default function SimuladorPage() {
  return <CalculadoraROIPage />
}
