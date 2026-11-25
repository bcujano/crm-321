import type { Metadata } from 'next'
import { EMPRESA, appUrl } from '@/lib/empresa'
import { bricolage, anton, monoCine, serifCine } from '@/fuentes'
import Embudo from '@/components/proyectos/Embudo'
import requisitos from '@/data/aportantes-requisitos.json'
import { SLUG_APORTANTES } from '@/lib/aportantes-embudo'

const titulo = `¿Terreno botado? Aporta tu terreno a un proyecto · ${EMPRESA.nombre}`
const descripcion = `¿Tu terreno en ${requisitos.zonas} está botado? Aporta tu terreno a un proyecto de 321, dentro de un fideicomiso, y mira si califica en segundos.`
const url = `${appUrl()}/aportantes`

// Hasta que Byron dé el «dale» la página no se indexa (se quita `robots` al publicarla, ver docs/handoff/webs-landings.md).
export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  alternates: { canonical: url },
  robots: { index: false, follow: false },
  openGraph: { title: titulo, description: descripcion, url, type: 'website', locale: 'es_EC' },
  twitter: { card: 'summary_large_image', title: titulo, description: descripcion },
}

export default function LayoutAportantes({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${bricolage.variable} ${anton.variable} ${monoCine.variable} ${serifCine.variable}`}>
      {children}
      <Embudo
        pixelId={process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID || null}
        pagina={SLUG_APORTANTES}
        endpoint="/api/publico/aportantes"
        contenido={{ nombre: 'Aportantes de terreno', id: 'aportantes', categoria: 'aportantes' }}
        conPdf={false}
        textos={{
          etiqueta: 'Pide tu revisión sin costo', titulo: 'Pide tu revisión sin costo',
          explicacion: 'Déjanos tu nombre y tu WhatsApp. Seguimos por ahí: te pedimos la ubicación de tu terreno y agendamos la videollamada.',
          boton: 'Quiero mi revisión', consentimiento: 'sobre mi terreno', listo: 'Ya tenemos tus datos. Sigue la conversación por WhatsApp.',
        }}
        campos={[
          { clave: 'zona', placeholder: '¿Dónde está tu terreno? (sector o ciudad, opcional)' },
          { clave: 'm2', placeholder: 'Tamaño aproximado en m² (opcional)', tipo: 'number', inputMode: 'numeric' },
        ]}
      />
    </div>
  )
}
