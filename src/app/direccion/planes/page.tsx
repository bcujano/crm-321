import { redirect } from 'next/navigation'

// Movido a la sección «SaaS inmo» de la barra lateral (Byron, 2026-12-11). El enlace viejo sigue funcionando.
export default function Planes() { redirect('/saas-inmo') }
