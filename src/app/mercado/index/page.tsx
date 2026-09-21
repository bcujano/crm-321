// Index 321 · pantalla propia.
import { PageHeader } from '@/components/ui'
import IndexPanel from '@/components/mercado/IndexPanel'

export default function IndexPage() {
  return (
    <div>
      <PageHeader eyebrow="Mercado" title="Index 321"
        subtitle="Precio del suelo, venta, alquiler y rentabilidad por zona, con datos oficiales y series propias." />
      <IndexPanel />
    </div>
  )
}
