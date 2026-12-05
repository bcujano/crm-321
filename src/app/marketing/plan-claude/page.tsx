'use client'

// Detalle de la barra lateral: estado del estudio y uso del plan de Claude (cada carta de la barra lleva aquí).
import { EstadoEstudio } from '../animaciones/EstadoEstudio'
import { MedidorClaude } from '../animaciones/MedidorClaude'

export default function PlanClaudePage() {
  return (
    <div className="grid gap-3">
      <h1 className="text-lg font-semibold text-text">Estudio y plan de Claude</h1>
      <div id="estudio"><EstadoEstudio /></div>
      <div id="uso-claude"><MedidorClaude /></div>
    </div>
  )
}
