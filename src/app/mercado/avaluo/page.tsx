// Avalúos · pantalla propia.
import { PageHeader } from '@/components/ui'
import AvaluoPanel from '@/components/mercado/AvaluoPanel'
import AcmOAvaluo from '@/components/mercado/AcmOAvaluo'

export default function AvaluoPage() {
  return (
    <div>
      <PageHeader eyebrow="Mercado" title="Avalúos"
        subtitle="Comparativo, costo, renta y residual con la normativa del Municipio, comparables automáticos y valor de realización." />
      <AcmOAvaluo aqui="avaluo" />
      <AvaluoPanel />
    </div>
  )
}
