// Estudio de mercado (ACM) · pantalla propia.
import { PageHeader } from '@/components/ui'
import EstudioPanel from '@/components/mercado/EstudioPanel'

export default function AcmPage() {
  return (
    <div>
      <PageHeader eyebrow="Mercado" title="Estudio de mercado (ACM)"
        subtitle="Oferta, demanda, precios y coyuntura de una zona, con fuentes citadas y descarga en PDF o Word." />
      <EstudioPanel />
    </div>
  )
}
