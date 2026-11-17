// /cargotectura: la página es de cliente (Pagina.tsx); aquí solo se lee el precio vivo del Catálogo 321, que publica el cálculo
// de scripts/presupuesto/cargotectura.py. Guardar un precio invalida la caché («precios»); si nadie la invalida, vence a los 5 min.
import Pagina from './Pagina'
import { preciosCargotectura } from '@/lib/precios/servidor'
import { leerReserva } from '@/lib/cobros/servidor'
import { paraPublico } from '@/lib/oferta-reserva'

export const revalidate = 300

export default async function Cargotectura() {
  // La oferta vigente (Black Friday y las que vengan) sale del ítem de reserva del catálogo; la página la refresca y la apaga sola.
  const [precios, reserva] = await Promise.all([preciosCargotectura(), leerReserva().catch(() => null)])
  // La capa permanente de bonos (lib/bonos-cargotectura.ts) también sale del ítem de reserva; la de promoción viene con la oferta.
  return <Pagina precios={precios} oferta={reserva?.promo ? paraPublico(reserva.promo) : null} bonos={reserva?.bonos ?? []} />
}
