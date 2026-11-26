import type { Metadata } from 'next'
import { EMPRESA, appUrl } from '@/lib/empresa'
import { bricolage, anton, monoCine, serifCine } from '@/fuentes'
import Embudo from '@/components/proyectos/Embudo'
import programa from '@/data/aliados-programa.json'
import { SLUG_ALIADOS } from '@/lib/aliados-embudo'

const titulo = `Programa de aliados: trae un cliente y gana el ${programa.comision_pct} % · ${EMPRESA.nombre}`
const descripcion = `Inmobiliarias, corredores, lotizadoras y arquitectos de ${programa.zonas}: refiere clientes a 321 y cobra el ${programa.comision_pct} % del contrato firmado.`
const url = `${appUrl()}/aliados`

// Hasta que Byron dé el «dale» la página no se indexa ni se enlaza (se quita `robots` al publicarla, ver docs/handoff/webs-landings.md).
export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  robots: { index: false, follow: false },
  alternates: { canonical: url },
  openGraph: { title: titulo, description: descripcion, url, type: 'website', locale: 'es_EC' },
  twitter: { card: 'summary_large_image', title: titulo, description: descripcion },
}

export default function LayoutAliados({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${bricolage.variable} ${anton.variable} ${monoCine.variable} ${serifCine.variable}`}>
      {children}
      {/* Todo enlace a WhatsApp de la página pasa por aquí: registra al aliado (no como cliente) y abre el chat. */}
      <Embudo
        pixelId={process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID || null}
        pagina={SLUG_ALIADOS}
        endpoint="/api/publico/aliados"
        contenido={{ nombre: 'Programa de aliados', id: 'aliados', categoria: 'aliados' }}
        conPdf={false}
        textos={{
          etiqueta: 'Hazte aliado de 321', titulo: 'Hazte aliado de 321',
          explicacion: 'Déjanos tu nombre y tu WhatsApp. Te registramos como aliado y seguimos por WhatsApp.',
          boton: 'Quiero ser aliado', consentimiento: 'sobre el programa de aliados', listo: 'Ya estás registrado como aliado. Sigue la conversación por WhatsApp.',
        }}
        campos={[{ clave: 'empresa', placeholder: 'Tu empresa o inmobiliaria (opcional)' }]}
      />
    </div>
  )
}
