// En qué se diferencian el Estudio ACM y el Avalúo.
//
// Byron preguntó exactamente esto el 2026-09-26 y las dos pantallas no lo decían en ninguna parte.
// Va en las dos, marcando cuál estás usando, para que la elección se haga antes de perder el tiempo
// llenando la herramienta equivocada. Es texto fijo: no lo escribe un modelo de lenguaje.
import Link from 'next/link'

export default function AcmOAvaluo({ aqui }: { aqui: 'acm' | 'avaluo' }) {
  const filas: [string, string, string][] = [
    ['La pregunta que responde', '¿A qué precio sale esto al mercado?', '¿Cuánto vale este inmueble?'],
    ['Sobre qué', 'Una zona y un segmento', 'Un bien concreto, con su ficha catastral'],
    ['Cómo lo calcula', 'Oferta publicada, tu demanda real y coyuntura, con fuentes citadas', 'Cuatro métodos ponderados: comparativo, costo, renta y residual'],
    ['Qué entrega', 'Informe comercial con rangos y tendencia', 'Valor comercial, rango y valor de realización'],
    ['Para qué lo usas', 'Fijar el precio de salida y sustentarlo ante el propietario', 'Sostener el valor de un bien con memoria técnica, y firmarlo'],
    ['Cuánto se demora', 'Minutos, sin visitar el inmueble', 'Necesita inspección, fotos y comparables del bien'],
  ]
  const claseCol = (col: 'acm' | 'avaluo') =>
    col === aqui ? 'py-2 px-3 text-text bg-accent/5' : 'py-2 px-3 text-text-muted'

  return (
    <details className="mb-6 rounded-xl border border-border bg-white p-4">
      <summary className="text-sm font-medium cursor-pointer">
        ¿Estudio ACM o Avalúo? — cuál de los dos necesitas
      </summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-xs min-w-[560px]">
          <thead>
            <tr className="text-left border-b border-border">
              <th className="py-2 px-3 font-medium text-text-muted"></th>
              <th className={`py-2 px-3 font-semibold ${aqui === 'acm' ? 'text-accent' : 'text-text'}`}>
                Estudio ACM {aqui === 'acm' && <span className="font-normal">· estás aquí</span>}
              </th>
              <th className={`py-2 px-3 font-semibold ${aqui === 'avaluo' ? 'text-accent' : 'text-text'}`}>
                Avalúo {aqui === 'avaluo' && <span className="font-normal">· estás aquí</span>}
              </th>
            </tr>
          </thead>
          <tbody>
            {filas.map(([etiqueta, acm, avaluo]) => (
              <tr key={etiqueta} className="border-b border-border last:border-0">
                <td className="py-2 px-3 text-text-muted whitespace-nowrap">{etiqueta}</td>
                <td className={claseCol('acm')}>{acm}</td>
                <td className={claseCol('avaluo')}>{avaluo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-muted mt-3">
        En corto: <b className="text-text">el ACM te dice cómo está el mercado; el avalúo te dice cuánto vale el bien.</b>{' '}
        Se complementan: el ACM sirve para captar y para fijar el precio de salida, y el avalúo para sostener
        ese número con memoria técnica.{' '}
        {aqui === 'acm'
          ? <Link href="/mercado/avaluo" className="text-accent underline">Ir a Avalúos</Link>
          : <Link href="/mercado/acm" className="text-accent underline">Ir al Estudio ACM</Link>}
      </p>
    </details>
  )
}
