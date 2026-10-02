// Portada de academy.321archlab.com: los cursos abiertos.
import Link from 'next/link'
import { getServiceClient } from '@/lib/supabase'
import { getMarca } from '@/lib/academy/servidor'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Cursos' }

export default async function Portada() {
  const marca = await getMarca()
  const { data } = await getServiceClient().from('academy_cursos').select('slug,titulo,tema,landing,duracion_horas,modalidad,lugar').eq('estado', 'publicado').order('publicado_at', { ascending: false })
  const cursos = data || []
  return (
    <main className="min-h-screen bg-[#0b1020] text-[#e8ecff]">
      <div className="max-w-4xl mx-auto px-5 py-16">
        <p className="text-sm tracking-widest uppercase text-[#9aa6d0]">{marca.nombre}</p>
        <h1 className="text-4xl sm:text-5xl font-semibold mt-3">Aprende a trabajar con IA en tu negocio</h1>
        <p className="text-[#9aa6d0] mt-4 max-w-xl">Cursos prácticos y presenciales. Elige el que necesitas.</p>
        <div className="grid gap-4 mt-10 sm:grid-cols-2">
          {cursos.map((c) => (
            <Link key={c.slug} href={`/${c.slug}`} className="rounded-2xl border border-white/10 bg-white/5 p-6 hover:bg-white/10 transition">
              <h2 className="text-xl font-semibold">{c.landing?.hero_titulo || c.titulo}</h2>
              <p className="text-sm text-[#9aa6d0] mt-2">{c.landing?.hero_subtitulo || c.tema}</p>
              <p className="text-xs text-[#9aa6d0] mt-4">{c.duracion_horas ? `${c.duracion_horas} horas · ` : ''}{c.modalidad}{c.lugar ? ` · ${c.lugar}` : ''}</p>
            </Link>
          ))}
          {!cursos.length && <p className="text-[#9aa6d0]">Pronto abriremos nuevos cursos.</p>}
        </div>
      </div>
    </main>
  )
}
