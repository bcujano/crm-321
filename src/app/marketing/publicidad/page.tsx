'use client'

// Publicidad iA · entorno propio.
//
// Antes las cuatro herramientas de Marketing montaban el mismo componente y compartían el selector
// de cuatro tarjetas de arriba. Byron lo dijo claro el 2026-09-26: Publicidad es otro trabajo
// —se gasta plata real en Meta— y merece su propia pantalla. Contenido abre lo que abría, sin AdsBoom.

import { Suspense, useState } from 'react'
import { BarChart3, ClipboardList, GraduationCap, Loader2, Megaphone, Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Atajos from '@/components/Atajos'
import { AdsBoomPanel } from '@/app/marketing-ia/AdsBoomPanel'
import { AdsBoomIAPanel } from '@/app/marketing-ia/AdsBoomIAPanel'
import { AdsManagerPanel } from '@/app/marketing-ia/AdsManagerPanel'
import { LandingsAcademyPanel } from '@/app/marketing-ia/LandingsAcademyPanel'
import { LecturaAnunciosPanel } from '@/app/marketing-ia/LecturaAnunciosPanel'
import { CuentaMetaProvider, SelectorCuentaMeta } from '@/components/SelectorCuentaMeta'

type Sub = 'administrador' | 'lectura' | 'ia' | 'campanas' | 'academy'

const SUBS: { id: Sub; label: string; icono: typeof Megaphone; para: string }[] = [
  { id: 'administrador', label: 'Administrador de anuncios', icono: BarChart3, para: 'Lo que está corriendo ahora mismo en Meta y qué está costando.' },
  { id: 'lectura', label: 'Lectura diaria', icono: ClipboardList, para: 'Cada mañana el sistema lee la pauta de todas las cuentas, la cruza con los leads y propone qué apagar o revisar. No cambia nada solo.' },
  { id: 'ia', label: 'Crear con IA', icono: Sparkles, para: 'La IA arma el plan completo —público, presupuesto y creativos— y tú apruebas antes de que se gaste un dólar.' },
  { id: 'campanas', label: 'Campañas y modo manual', icono: Megaphone, para: 'Armar la campaña paso a paso cuando ya sabes exactamente qué quieres.' },
  { id: 'academy', label: 'Landings de Academy', icono: GraduationCap, para: 'Los cursos de Academy publicados: copia el enlace con sus marcas de campaña y los textos listos para anunciarlos.' },
]

export default function PublicidadPage() {
  const [sub, setSub] = useState<Sub>('administrador')
  const actual = SUBS.find((s) => s.id === sub)!

  return (
    <CuentaMetaProvider>
    <div className="space-y-5">
      <PageHeader
        eyebrow="Marketing"
        title="Publicidad iA"
        subtitle="Anuncios de Meta en la cuenta que elijas: crear con IA, administrar lo que está al aire y medir lo que devuelve cada dólar."
      />
      <Atajos items={[{ href: '/marketing/anuncios', label: 'Producto y precio de cada anuncio' }, { href: '/marketing/resultados', label: 'Resultados de marketing' }]} />

      <div className="rounded-xl border border-border bg-white p-4">
        <p className="text-xs text-text-muted">
          <b className="text-text">Cómo leer esta pantalla.</b> Aquí se gasta dinero real, así que el orden
          importa: mira primero el <b className="text-text">Administrador</b> para saber qué está corriendo y
          cuánto llevas gastado; usa <b className="text-text">Crear con IA</b> para proponer campañas nuevas,
          que siempre quedan en borrador hasta que las apruebas; y <b className="text-text">Campañas y modo
          manual</b> cuando ya tienes decidido el público y el presupuesto. Ninguna campaña se publica sola.
        </p>
      </div>

      {sub !== 'academy' && sub !== 'lectura' && <SelectorCuentaMeta />}

      <div className="flex gap-1 border-b border-border overflow-x-auto">
        {SUBS.map((p) => (
          <button key={p.id} onClick={() => setSub(p.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px ${
              sub === p.id ? 'border-accent text-accent font-medium' : 'border-transparent text-text-muted hover:text-text'}`}>
            <p.icono size={16} /> {p.label}
          </button>
        ))}
      </div>

      <p className="text-xs text-text-muted -mt-2">{actual.para}</p>

      {sub === 'administrador' ? <AdsManagerPanel />
        : sub === 'lectura' ? <LecturaAnunciosPanel />
        : sub === 'ia' ? <AdsBoomIAPanel />
        : sub === 'academy' ? <LandingsAcademyPanel />
        : <Suspense fallback={<Loader2 className="animate-spin text-text-muted mx-auto" />}><AdsBoomPanel /></Suspense>}
    </div>
    </CuentaMetaProvider>
  )
}
