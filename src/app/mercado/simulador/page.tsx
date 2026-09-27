'use client'

// El simulador dentro del CRM. Es exactamente el mismo que usan los clientes en /calculadora-roi:
// una sola fuente de código, dos puertas. La pública sigue abierta y sin sesión.
//
// Lo que solo se ve aquí dentro: el registro de los cálculos que se han hecho y de dónde salen la
// ocupación y la tarifa. Eso no va en la página pública, es información de gestión.
import CalculadoraROIPage from '@/app/calculadora-roi/page'
import RegistroSimulaciones from '@/components/mercado/RegistroSimulaciones'

export default function SimuladorPage() {
  return (
    <div>
      <CalculadoraROIPage />
      <RegistroSimulaciones />
    </div>
  )
}
