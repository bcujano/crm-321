// Verificación pública de certificados (academy.321archlab.com/verificar/ACA-XXXXXXXX).
import { getServiceClient } from '@/lib/supabase'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Verificar certificado', robots: { index: false } }

export default async function Verificar({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params
  const valido = /^ACA-[0-9A-F]{8}$/i.test(codigo)
  const { data } = valido
    ? await getServiceClient().from('academy_inscripciones').select('certificado_at, academy_leads(nombre), academy_cursos(titulo)').eq('certificado_codigo', codigo.toUpperCase()).maybeSingle()
    : { data: null }
  const d = data as unknown as { certificado_at: string; academy_leads: { nombre: string }; academy_cursos: { titulo: string } } | null
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center">
        {d ? (
          <>
            <p className="text-emerald-600 text-sm font-semibold">Certificado válido ✔</p>
            <h1 className="text-2xl font-semibold mt-3">{d.academy_leads.nombre}</h1>
            <p className="text-slate-600 mt-2">asistió a <b>{d.academy_cursos.titulo}</b></p>
            <p className="text-xs text-slate-400 mt-4">Emitido el {new Date(d.certificado_at).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })} · {codigo.toUpperCase()}</p>
          </>
        ) : (
          <>
            <p className="text-red-600 text-sm font-semibold">No encontramos este certificado</p>
            <p className="text-slate-500 mt-2 text-sm">Revisa que el código esté completo: {codigo}</p>
          </>
        )}
      </div>
    </main>
  )
}
