'use client'

// GLOSARIO Y CRITERIOS · el diccionario del sistema, en un solo sitio.
//
// Byron, 2026-09-27: «quiero una sección de glosario y criterios de referencia».
//
// Dos cosas distintas y por eso dos pestañas:
//   · **Glosario**: qué significa cada término que aparece en las pantallas. Es el mismo texto que sale
//     al pulsar el icono de ayuda; aquí está todo junto para leerlo de corrido o buscarlo.
//   · **Criterios**: los umbrales con los que el sistema juzga —qué es «sano», qué es «alerta»— con la
//     fuente de dónde sale cada uno. Sin esto, un semáforo en rojo es una opinión disfrazada de dato.

import { useMemo, useState } from 'react'
import { Search, BookOpen, Ruler } from 'lucide-react'
import { PageHeader, Pills } from '@/components/ui'
import { GLOSARIO } from '@/lib/glosario'
import { CRUCES } from '@/lib/cruces'

// Los criterios que no viven en un cruce: son las reglas con las que el resto del CRM decide si algo
// está bien o mal. Cada uno con su fuente, porque un umbral sin origen es una opinión.
const CRITERIOS_DEL_SISTEMA: { tema: string; criterio: string; regla: string; fuente: string }[] = [
  {
    tema: 'Comparables de un avalúo',
    criterio: 'Mínimo 3 comparables',
    regla: 'Un avalúo por comparación necesita al menos tres inmuebles similares y actuales. Con menos, el informe debe decir expresamente que los comparables son escasos.',
    fuente: 'Reglamento del Sistema Pericial Integral de la Función Judicial (Res. 216-2024) y norma de peritos valuadores de la Superintendencia de Bancos',
  },
  {
    tema: 'Dispersión entre comparables',
    criterio: 'Hasta 20 %',
    regla: 'Si los comparables se separan más de un 20 % entre sí, no son equivalentes: hay que ajustar los factores de homologación o cambiar alguno.',
    fuente: 'Exigencia de homologación y análisis de dispersión de la norma de la Superintendencia de Bancos (Anexo 1)',
  },
  {
    tema: 'Avalúo catastral',
    criterio: 'Solo informativo',
    regla: 'El valor del Municipio sirve para cobrar impuestos, no para vender. En un informe se cita como referencia, nunca como valor de mercado.',
    fuente: 'Norma de la Superintendencia de Bancos, Anexo 1 num. 2.2 · COOTAD Art. 495',
  },
  {
    tema: 'Rentabilidad bruta en arriendo',
    criterio: '6 % a 9 % es sano',
    regla: 'Por debajo de 6 % el inmueble tarda demasiado en repagarse; por encima de 9 % conviene revisar si el precio de compra es real o si la zona tiene un riesgo que no se ve.',
    fuente: 'Rango observado en vivienda ecuatoriana · Index 321',
  },
  {
    tema: 'Relación cuota / ingreso',
    criterio: 'Máximo 30 %',
    regla: 'La cuota del crédito no debería pasar del 30 % del ingreso familiar. Los bancos niegan por encima del 30 %–40 %, aun con buen historial.',
    fuente: 'Política de crédito de la banca ecuatoriana',
  },
  {
    tema: 'Incidencia del suelo en un proyecto',
    criterio: '15 % a 20 %',
    regla: 'El terreno debe pesar entre el 15 % y el 20 % del precio de venta del m² terminado. Por encima del 25 % el proyecto nace sin margen.',
    fuente: 'Regla de incidencia del suelo del método residual, práctica del promotor',
  },
  {
    tema: 'Anuncios detrás de un precio de zona',
    criterio: 'Mínimo 30',
    regla: 'Con menos de 30 anuncios, la mediana de una zona es un indicio y no una medición: se muestra marcada y no se usa para concluir ni para encabezar un ranking.',
    fuente: 'Criterio del sistema, fijado el 2026-09-27 tras detectar que una zona con 8 anuncios lideraba la rentabilidad',
  },
  {
    tema: 'Precio de venta por m²',
    criterio: 'Banda de 250 a 6.000 USD',
    regla: 'Fuera de esa banda el dato se descarta y se dice el motivo: casi siempre es el precio del terreno o el total del inmueble leído como si fuera por m².',
    fuente: 'Banda de plausibilidad del Index 321',
  },
  {
    tema: 'Arriendo por m² al mes',
    criterio: 'Banda de 1,5 a 30 USD',
    regla: 'Fuera de esa banda el dato se descarta. Atrapa el arriendo anual leído como mensual, el local comercial y la cifra de otra ciudad.',
    fuente: 'Banda de plausibilidad del Index 321',
  },
  {
    tema: 'Variación del suelo entre parroquias',
    criterio: 'Solo desde 30 USD/m²',
    regla: 'Las parroquias rurales por debajo de 30 USD/m² se excluyen de las comparaciones: un salto de 2 a 3 dólares sale como +50 % y no significa nada.',
    fuente: 'Criterio del Index 321 tras el caso Pacto',
  },
  {
    tema: 'Ventana de WhatsApp',
    criterio: '24 horas',
    regla: 'Solo se puede escribir un mensaje libre dentro de las 24 horas siguientes a que el cliente escriba. Fuera de esa ventana, únicamente plantillas aprobadas.',
    fuente: 'Política de WhatsApp Business de Meta',
  },
  {
    tema: 'Contactos para cerrar una venta',
    criterio: 'Entre 4 y 8',
    regla: 'Menos de 2 seguimientos por lead deja la mayoría del trabajo sin hacer: no se pierden por precio, se pierden por abandono.',
    fuente: 'Medición del propio embudo de 321',
  },
  {
    tema: 'Ocupación en alquiler corto',
    criterio: '13 % a 43 %',
    regla: 'Rango real de 17 mercados turísticos del Ecuador. Una proyección por encima de ese rango hay que sostenerla con datos de esa propiedad, no con el promedio.',
    fuente: 'Medición con AirDNA y AirROI del 2026-09-27',
  },
  {
    tema: 'Datos del Municipio',
    criterio: 'Llegan tal cual',
    regla: 'Lo que publica el Municipio entra al CRM sin corregir ni filtrar. Si un dato viene raro, se avisa en pantalla y se usa la alternativa, pero nunca se corrige en silencio.',
    fuente: 'Regla fijada por Byron el 2026-09-26',
  },
]

export default function GlosarioPage() {
  const [vista, setVista] = useState<'glosario' | 'criterios'>('glosario')
  const [busca, setBusca] = useState('')

  const terminos = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return Object.entries(GLOSARIO)
      .filter(([clave, t]) =>
        !q || clave.includes(q) || t.titulo.toLowerCase().includes(q) || t.que_es.toLowerCase().includes(q))
      .sort((a, b) => a[1].titulo.localeCompare(b[1].titulo, 'es'))
  }, [busca])

  // Los criterios de los cruces se leen de la misma fuente que usa la pantalla de Cruce de datos:
  // así no pueden quedar desincronizados con lo que el sistema realmente aplica.
  const criteriosCruces = CRUCES.map((c) => ({
    tema: c.nombre, criterio: c.pregunta, regla: c.criterio, fuente: c.fuente_criterio,
  }))
  const criterios = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return [...CRITERIOS_DEL_SISTEMA, ...criteriosCruces]
      .filter((c) => !q || c.tema.toLowerCase().includes(q) || c.regla.toLowerCase().includes(q))
  }, [busca])

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Mercado"
        title="Glosario y criterios"
        subtitle="Qué significa cada término del sistema y con qué regla juzga. Los umbrales llevan su fuente: un semáforo en rojo sin criterio detrás es una opinión disfrazada de dato."
      />

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <Pills
          value={vista}
          onChange={(v) => setVista(v as 'glosario' | 'criterios')}
          items={[
            { id: 'glosario' as const, label: `Glosario (${Object.keys(GLOSARIO).length})` },
            { id: 'criterios' as const, label: `Criterios de referencia (${CRITERIOS_DEL_SISTEMA.length + CRUCES.length})` },
          ]}
        />
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar un término o un criterio…"
            className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
          />
        </div>
      </div>

      {vista === 'glosario' && (
        <>
          <p className="text-xs text-text-muted inline-flex items-center gap-1.5">
            <BookOpen size={13} /> Es el mismo texto que sale al pulsar el icono de ayuda en cualquier pantalla.
          </p>
          {terminos.length === 0 && (
            <div className="bg-white rounded-xl border border-border p-5 text-sm text-text-muted">
              Ningún término coincide con «{busca}».
            </div>
          )}
          <div className="grid md:grid-cols-2 gap-3">
            {terminos.map(([clave, t]) => (
              <div key={clave} className="bg-white rounded-xl border border-border p-4">
                <p className="text-sm font-medium">{t.titulo}</p>
                <p className="text-xs text-text-muted mt-1.5 leading-relaxed">{t.que_es}</p>
                <p className="text-[11px] text-text-muted mt-2">
                  <b className="text-text">De dónde sale:</b> {t.de_donde}
                </p>
                {t.efecto && (
                  <p className="text-[11px] text-text-muted mt-1">
                    <b className="text-text">Cómo afecta:</b> {t.efecto}
                  </p>
                )}
                {t.ejemplo && <p className="text-[11px] text-accent mt-1.5">Ejemplo: {t.ejemplo}</p>}
              </div>
            ))}
          </div>
        </>
      )}

      {vista === 'criterios' && (
        <>
          <p className="text-xs text-text-muted inline-flex items-center gap-1.5">
            <Ruler size={13} /> Estos son los umbrales que el sistema aplica de verdad. Los de los cruces se leen del
            mismo sitio que usa la pantalla de Cruce de datos, así que no pueden quedar desactualizados.
          </p>
          <div className="bg-white rounded-xl border border-border overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-text-muted border-b border-border">
                  <th className="p-4">Tema</th>
                  <th className="p-4">Criterio</th>
                  <th className="p-4">Qué significa</th>
                  <th className="p-4">De dónde sale</th>
                </tr>
              </thead>
              <tbody>
                {criterios.map((c, i) => (
                  <tr key={i} className="border-b border-border last:border-0 align-top">
                    <td className="p-4 font-medium">{c.tema}</td>
                    <td className="p-4 text-accent font-medium whitespace-nowrap">{c.criterio}</td>
                    <td className="p-4 text-xs text-text-muted leading-relaxed">{c.regla}</td>
                    <td className="p-4 text-[11px] text-text-muted leading-relaxed">{c.fuente}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
