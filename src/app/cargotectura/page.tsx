// /cargotectura: la página es de cliente (Pagina.tsx); aquí solo se lee el precio vivo del Catálogo 321, que publica el cálculo
// de scripts/presupuesto/cargotectura.py. Guardar un precio invalida la caché («precios»); si nadie la invalida, vence a los 5 min.
import Pagina from './Pagina'
import { preciosCargotectura } from '@/lib/precios/servidor'

export const revalidate = 300

export default async function Cargotectura() {
  return <Pagina precios={await preciosCargotectura()} />
}
