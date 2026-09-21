import { redirect } from 'next/navigation'

// Mercado no tiene portada: abre directo en el estudio de mercado.
export default function MercadoPage() {
  redirect('/mercado/acm')
}
