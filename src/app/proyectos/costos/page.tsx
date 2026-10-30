'use client'

// Informe público «Cuánto cuesta construir con contenedores en Ecuador». Todos los números salen de
// src/data/cargotectura-costos.json, que genera scripts/presupuesto/cargotectura.py (cantidades de obra × precios con fuente,
// sin IA). Aquí solo se explica y se dibuja. No se publican los datos internos de 321 (indirectos, utilidad, márgenes).
import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import datos from '@/data/cargotectura-costos.json'
import calc from '@/data/calculadora-proyecto.json'
import { whatsappRedes } from '@/lib/empresa'

type Zona = 'sierra' | 'costa' | 'oriente'
type Acabado = 'alto' | 'lujo'
type Esc = (typeof datos.escenarios)[number]

const PINO = '#006434', CARBON = '#23212c', CALENDULA = '#fcbd1c', CREMA = '#f6f1e6', ROJO = '#b42318', AZUL = '#2f5d8a', MADERA = '#b98350'
const COLORES = [PINO, CALENDULA, AZUL, MADERA, '#6b8f71', '#c96f3b', '#7a6fa3', '#4c9aa6', '#a3a3a3', '#d4b483', '#5a5a5a', '#9cc5a1', '#e3a587', '#3d3d6b']
const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')
const ZONAS: { id: Zona; nombre: string; ciudades: string }[] = [
  { id: 'sierra', nombre: 'Sierra', ciudades: 'Quito, valles, Riobamba, Otavalo' },
  { id: 'costa', nombre: 'Costa', ciudades: 'Montañita, Olón, Salinas, Manabí' },
  { id: 'oriente', nombre: 'Amazonía', ciudades: 'Tena, Puyo, Macas' },
]
const ACABADOS: { id: Acabado; nombre: string; detalle: string }[] = [
  { id: 'alto', nombre: 'Alto', detalle: 'Ventanal de aluminio con vidrio laminado, paredes de gypsum resistente a la humedad, piso flotante, agua caliente.' },
  { id: 'lujo', nombre: 'Lujo', detalle: 'Ventanal de piso a techo en vidrio templado, pared de madera, cocina con mesón de granito, mejor aislamiento y casa inteligente.' },
]
const TAMANOS = [15, 30, 45, 60]
const MODULO: Record<number, string> = { 15: 'un contenedor de 20 pies', 30: 'un contenedor de 40 pies alto', 45: 'uno de 40 y uno de 20 pies', 60: 'dos de 40 pies lado a lado' }
const wa = (t: string) => `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(t)}`

const esc = (m2: number, a: Acabado, z: Zona) => datos.escenarios.find((e) => e.m2 === m2 && e.acabado === a && e.zona === z) as Esc

function Seccion({ id, eyebrow, titulo, children }: { id?: string; eyebrow: string; titulo: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-[1100px] px-4 py-14 sm:px-8 sm:py-20">
      <p className="text-[13px] font-normal uppercase tracking-[0.06em]" style={{ color: PINO }}>{eyebrow}</p>
      <h2 className="mt-3 max-w-[22ch] text-[34px] leading-[1.05] tracking-[-0.03em] sm:text-[48px]">{titulo}</h2>
      <div className="mt-8 text-[17px] leading-[1.6] font-normal">{children}</div>
    </section>
  )
}

/** Precio por m² de cada tamaño contra el valor oficial de la obra tradicional (barras + raya del tope). */
function GraficoPrecio({ a, z }: { a: Acabado; z: Zona }) {
  const filas = TAMANOS.map((m) => esc(m, a, z))
  const tope = filas[0].tope_precio_m2
  const max = Math.max(tope, ...filas.map((f) => f.precio_m2[1])) * 1.1
  const W = 720, H = 320, L = 60, B = 40, T = 20
  const h = H - B - T, gw = (W - L - 10) / filas.length
  const Y = (v: number) => T + h - (h * v) / max
  return (
    <>
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label="Precio por metro cuadrado frente a la obra tradicional">
      {[0, 0.25, 0.5, 0.75, 1].map((k) => (
        <g key={k}><line x1={L} x2={W - 10} y1={Y(max * k)} y2={Y(max * k)} stroke="#e6e1d6" /><text x={L - 8} y={Y(max * k) + 4} fontSize="11" textAnchor="end" fill="#8a8794">{usd(max * k)}</text></g>
      ))}
      {filas.map((f, i) => {
        const x = L + i * gw + gw * 0.28, bw = gw * 0.44
        return (
          <g key={f.m2}>
            <rect x={x} y={Y(f.precio_m2[1])} width={bw} height={Y(f.precio_m2[0]) - Y(f.precio_m2[1])} rx="4" fill={f.precio_m2[1] <= tope ? PINO : f.precio_m2[0] <= tope ? CALENDULA : '#c9c0ae'} />
            <rect x={x} y={Y(f.precio_m2[0])} width={bw} height={T + h - Y(f.precio_m2[0])} rx="4" fill={f.precio_m2[1] <= tope ? PINO : f.precio_m2[0] <= tope ? CALENDULA : '#c9c0ae'} opacity=".35" />
            <text x={x + bw / 2} y={Y(f.precio_m2[1]) - 6} fontSize="12" textAnchor="middle" fill={CARBON}>{usd(f.precio_m2[0])}–{usd(f.precio_m2[1])}</text>
            <text x={x + bw / 2} y={H - B + 18} fontSize="13" textAnchor="middle" fill={CARBON}>{f.m2} m²</text>
          </g>
        )
      })}
      <line x1={L} x2={W - 10} y1={Y(tope)} y2={Y(tope)} stroke={ROJO} strokeWidth="2" strokeDasharray="6 4" />
    </svg>
    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[14px] font-normal">
      <span className="flex items-center gap-2"><span className="inline-block w-6 border-t-2 border-dashed" style={{ borderColor: ROJO }} />Casa tradicional de este nivel: {usd(tope)}/m²</span>
      <span className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-[3px]" style={{ background: PINO }} />Por debajo de la casa tradicional</span>
      <span className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-[3px]" style={{ background: CALENDULA }} />Por debajo solo con el contenedor más barato</span>
      <span className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-[3px]" style={{ background: '#c9c0ae' }} />Por encima</span>
    </div>
    </>
  )
}

/** En qué se va el dinero: composición por capítulo del escenario elegido (barra apilada horizontal + lista). */
function Composicion({ e }: { e: Esc }) {
  const caps = [...e.capitulos].sort((a, b) => b.pct - a.pct)
  return (
    <div>
      <div className="flex h-10 w-full overflow-hidden rounded-[10px]">
        {caps.map((c, i) => <div key={c.nombre} title={`${c.nombre}: ${c.pct} %`} style={{ width: `${c.pct}%`, background: COLORES[i % COLORES.length] }} />)}
      </div>
      <ul className="mt-5 grid gap-x-8 gap-y-2 sm:grid-cols-2">
        {caps.map((c, i) => (
          <li key={c.nombre} className="flex items-center justify-between gap-3 border-b py-1.5 text-[15px]" style={{ borderColor: 'rgba(35,33,44,.08)' }}>
            <span className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-[3px]" style={{ background: COLORES[i % COLORES.length] }} />{c.nombre}</span>
            <span className="tabular-nums">{c.pct.toLocaleString('es-EC')} %</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Chips<T extends string | number>({ opciones, valor, onCambiar }: { opciones: { id: T; nombre: string }[]; valor: T; onCambiar: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opciones.map((o) => (
        <button key={String(o.id)} type="button" onClick={() => onCambiar(o.id)} aria-pressed={valor === o.id}
          className="rounded-full border px-4 py-2 text-[15px] font-normal transition-colors"
          style={valor === o.id ? { background: CARBON, color: '#fff', borderColor: CARBON } : { borderColor: 'rgba(35,33,44,.25)' }}>{o.nombre}</button>
      ))}
    </div>
  )
}

export default function CostosContenedor() {
  const [zona, setZona] = useState<Zona>('sierra')
  const [acabado, setAcabado] = useState<Acabado>('lujo')
  const [m2, setM2] = useState(30)
  const e = esc(m2, acabado, zona)
  const t = calc.tiempos
  const semanas = (m: number) => (t.semanas_por_tamano as Record<string, number>)[String(m)] + t.semanas_instalacion

  // Lecturas calculadas sobre los datos (nada escrito a mano).
  const resumen = useMemo(() => {
    const lujoSierra30 = esc(30, 'lujo', 'sierra'), lujoSierra60 = esc(60, 'lujo', 'sierra')
    const ahorro = (1 - lujoSierra30.precio_m2[0] / lujoSierra30.tope_precio_m2) * 100
    const dentro = datos.escenarios.filter((x) => x.precio_m2[1] <= x.tope_precio_m2)
    return { lujoSierra30, lujoSierra60, ahorro, dentro }
  }, [])

  return (
    <main className="min-h-screen font-[family-name:var(--font-inter)]" style={{ background: '#fffdf6', color: CARBON }}>
      {/* Portada */}
      <header className="mx-auto max-w-[1100px] px-4 pb-10 pt-14 sm:px-8 sm:pt-24">
        <a href="/proyectos" className="text-[14px] font-normal underline underline-offset-4" style={{ color: PINO }}>← Ver los proyectos</a>
        <p className="mt-8 text-[13px] font-normal uppercase tracking-[0.06em]" style={{ color: PINO }}>Informe abierto · actualizado el {new Date(datos.generado + 'T12:00:00').toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <h1 className="mt-4 max-w-[18ch] text-[44px] leading-[1] tracking-[-0.04em] sm:text-[76px]">¿Cuánto cuesta construir con contenedores en Ecuador?</h1>
        <p className="mt-6 max-w-[60ch] text-[19px] leading-[1.55] font-normal">
          Hicimos la cuenta completa, rubro por rubro, con precios oficiales de la construcción en Quito, para cada tamaño, nivel de
          acabado y región del país. Y la comparamos con lo que vale una casa tradicional del mismo nivel según el catastro municipal.
          Aquí está el resultado, explicado para cualquier persona.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <div className="rounded-[20px] bg-white p-6">
            <p className="text-[13px] font-normal uppercase opacity-70">Casa tradicional de lujo en Quito</p>
            <p className="mt-2 text-[42px] leading-none tracking-[-0.03em]">{usd(datos.topes.sierra.lujo)}<span className="text-[18px]">/m²</span></p>
            <p className="mt-2 text-[14px] font-normal opacity-70">Valor oficial del catastro municipal 2024-2025</p>
          </div>
          <div className="rounded-[20px] p-6 text-white" style={{ background: PINO }}>
            <p className="text-[13px] font-normal uppercase opacity-80">Cabaña de lujo en contenedor de 30 m², Sierra</p>
            <p className="mt-2 text-[42px] leading-none tracking-[-0.03em]">{usd(resumen.lujoSierra30.precio_m2[0])}–{usd(resumen.lujoSierra30.precio_m2[1])}<span className="text-[18px]">/m²</span></p>
            <p className="mt-2 text-[14px] font-normal opacity-80">Precio de venta antes de IVA, según el estado del contenedor</p>
          </div>
          <div className="rounded-[20px] p-6" style={{ background: CALENDULA }}>
            <p className="text-[13px] font-normal uppercase opacity-80">Lista para usar en</p>
            <p className="mt-2 text-[42px] leading-none tracking-[-0.03em]">{semanas(30)} semanas</p>
            <p className="mt-2 text-[14px] font-normal opacity-80">Obra e instalación de un módulo de 30 m²</p>
          </div>
        </div>
      </header>

      <Seccion eyebrow="En corto" titulo="Lo que hay que saber">
        <ol className="grid gap-5 sm:grid-cols-2">
          {[
            ['El contenedor no es lo más caro.', 'El acero ya viene hecho, pero convertirlo en una casa cómoda lleva aislamiento, ventanas, baño, cocina, instalaciones y protección contra el clima. Eso es la mayor parte del costo.'],
            ['El tamaño cambia todo.', 'Baño, cocina, puerta y grúa cuestan casi lo mismo en 15 que en 60 m². Por eso el metro cuadrado de un módulo grande sale mucho más barato que el de uno chico.'],
            ['El lujo es donde el contenedor más conviene.', `En la Sierra, una cabaña de lujo en contenedor de 30 m² queda hasta ${Math.round(resumen.ahorro)} % por debajo de lo que vale el metro cuadrado de una casa tradicional de lujo.`],
            ['Cada región pide otra casa.', 'En la Costa el aire salino corroe el acero y el techo se calienta; en la Amazonía llueve muchísimo; en la Sierra las noches son frías. Construir bien en cada lugar cuesta distinto, y lo mostramos.'],
          ].map(([t1, t2], i) => (
            <li key={i} className="rounded-[20px] bg-white p-6"><p className="text-[20px] tracking-[-0.01em]">{t1}</p><p className="mt-2 font-normal opacity-80">{t2}</p></li>
          ))}
        </ol>
      </Seccion>

      <section className="py-4" style={{ background: CREMA }}>
        <Seccion id="precio" eyebrow="Precio por metro cuadrado" titulo="Contenedor frente a casa tradicional">
          <p className="max-w-[65ch] font-normal">
            Elige la región y el acabado. Cada barra es el precio por metro cuadrado de un módulo en contenedor, antes de IVA. La parte
            clara es el rango: depende sobre todo del estado del contenedor usado que se compra. La raya roja es el valor oficial del metro
            cuadrado de una casa tradicional de hormigón del mismo nivel. Verde: el contenedor queda por debajo de la raya.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Chips opciones={ZONAS} valor={zona} onCambiar={setZona} />
            <Chips opciones={ACABADOS} valor={acabado} onCambiar={setAcabado} />
          </div>
          <div className="mt-6 rounded-[20px] bg-white p-4 sm:p-6"><GraficoPrecio a={acabado} z={zona} /></div>
          <p className="mt-3 text-[14px] font-normal opacity-70">{ZONAS.find((x) => x.id === zona)!.nombre}: {ZONAS.find((x) => x.id === zona)!.ciudades}. {ACABADOS.find((x) => x.id === acabado)!.detalle}</p>
        </Seccion>
      </section>

      <Seccion eyebrow="Dónde se va el dinero" titulo="Así se reparte el costo de un módulo">
        <p className="max-w-[65ch] font-normal">Cada porcentaje es la parte del costo de obra que se lleva ese capítulo. Cambia el tamaño, el acabado o la región y mira cómo se mueve.</p>
        <div className="mt-6 flex flex-col gap-3">
          <Chips opciones={TAMANOS.map((t) => ({ id: t, nombre: `${t} m²` }))} valor={m2} onCambiar={setM2} />
          <div className="flex flex-wrap gap-3"><Chips opciones={ZONAS} valor={zona} onCambiar={setZona} /><Chips opciones={ACABADOS} valor={acabado} onCambiar={setAcabado} /></div>
        </div>
        <div className="mt-6 rounded-[20px] bg-white p-5 sm:p-7">
          <p className="mb-4 text-[15px] font-normal opacity-75">{m2} m² = {MODULO[m2]} · acabado {ACABADOS.find((x) => x.id === acabado)!.nombre} · {ZONAS.find((x) => x.id === zona)!.nombre}</p>
          <Composicion e={e} />
        </div>
      </Seccion>

      <section className="py-4" style={{ background: CREMA }}>
        <Seccion eyebrow="Un país, tres climas" titulo="Cómo se adapta la casa a cada región">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ['Sierra', 'Noches frías y sol muy fuerte', ['Espuma aislante pegada al acero para que no se forme humedad por dentro.', 'Una segunda capa de aislamiento contra el frío.', 'Limpieza del acero y pintura anticorrosiva con esmalte.']],
              ['Costa', 'Aire salino y techo que se calienta', ['Se cuida la pintura marina de fábrica del contenedor y se refuerza con una capa que resiste sal y sol.', 'Pintura de techo frío que refleja el sol: cumple lo que pide la norma en la Costa y baja la temperatura del techo.', 'Base elevada sobre el suelo húmedo y ventanas altas para que corra el aire.']],
              ['Amazonía', 'Lluvia intensa y humedad', ['Aleros amplios y canales para la lluvia.', 'Pintura de protección para ambiente húmedo.', 'Base elevada y ventilación cruzada.']],
            ].map(([t1, t2, lista]) => (
              <div key={t1 as string} className="rounded-[20px] bg-white p-6">
                <p className="text-[24px] tracking-[-0.02em]">{t1}</p><p className="text-[15px] font-normal opacity-70">{t2}</p>
                <ul className="mt-4 space-y-2 text-[15px] font-normal">{(lista as string[]).map((x) => <li key={x}>· {x}</li>)}</ul>
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-[70ch] text-[15px] font-normal opacity-80">
            Base técnica: Norma Ecuatoriana de la Construcción de eficiencia energética (NEC-HS-EE, obligatoria), estudios de corrosión
            del acero medidos en la costa de Manabí y las intensidades de lluvia del INAMHI. En Galápagos la ley exige mano de obra local
            e inspección de toda la carga, por eso se cotiza aparte.
          </p>
        </Seccion>
      </section>

      <Seccion eyebrow="Tiempo" titulo="Semanas, no meses">
        <div className="grid gap-4 sm:grid-cols-4">
          {TAMANOS.map((m) => (
            <div key={m} className="rounded-[20px] bg-white p-6"><p className="text-[15px] font-normal opacity-70">{m} m²</p><p className="mt-1 text-[36px] tracking-[-0.03em]">{semanas(m)} sem.</p><p className="text-[13px] font-normal opacity-70">obra e instalación</p></div>
          ))}
        </div>
        <p className="mt-6 max-w-[65ch] font-normal">
          El módulo se arma en taller mientras se preparan las bases en el terreno, y se instala con grúa en un día. Varias unidades se
          construyen a la vez. A eso se suman los permisos municipales, que dependen de cada ciudad.
        </p>
      </Seccion>

      <section className="py-4" style={{ background: CREMA }}>
        <Seccion eyebrow="Cómo hicimos la cuenta" titulo="Sin adivinar: cantidades por precios oficiales">
          <ol className="max-w-[70ch] space-y-4 font-normal">
            <li><b className="font-medium">1. Medimos cada módulo.</b> Con las medidas estándar de los contenedores (norma ISO 668) calculamos cuántos metros de pared, piso, techo, ventanas y tubería lleva cada uno.</li>
            <li><b className="font-medium">2. Le pusimos precio oficial a cada cosa.</b> Usamos los precios de construcción que publica la Cámara de la Industria de la Construcción (CAMICON) para Quito, actualizados con el índice de precios de la construcción del INEC; precios públicos verificados de entidades del Estado y del generador de precios CYPE para Ecuador cuando la Cámara no tiene el rubro; y lo que de verdad paga el constructor por el contenedor, el transporte y la grúa.</li>
            <li><b className="font-medium">3. Sumamos los costos de la obra y la empresa.</b> Dirección, administración e imprevistos, además de la utilidad del constructor. El IVA va aparte.</li>
            <li><b className="font-medium">4. Comparamos con la casa tradicional.</b> El valor oficial del metro cuadrado de construcción del catastro de Quito (ordenanza 065-2023) y de Guayaquil (bienio 2024-2025), para el mismo nivel de acabado.</li>
          </ol>
          <p className="mt-6 max-w-[70ch] text-[15px] font-normal opacity-80">
            Es una referencia seria, no una cotización: el terreno, el diseño final y los permisos cambian cada proyecto. Lo que no tiene
            un precio publicado (mosquiteros, permisos, Galápagos) no está sumado.
          </p>
        </Seccion>
      </section>

      <Seccion eyebrow="Fuentes" titulo="De dónde salen los números">
        <ul className="max-w-[80ch] space-y-2 text-[15px] font-normal">
          <li>· CAMICON, revista de costos de la construcción, octubre-diciembre 2025 (Quito): rubros e insumos.</li>
          <li>· INEC, índice de precios de la construcción (IPCO), boletín septiembre 2026.</li>
          <li>· Municipio de Quito, Ordenanza Metropolitana 065-2023 de valoración inmobiliaria, Tabla 1 (bienio 2024-2025).</li>
          <li>· Municipio de Guayaquil, Gaceta Municipal 17, Anexo A, valoración de tipologías constructivas (bienio 2024-2025).</li>
          <li>· MIDUVI, Norma Ecuatoriana de la Construcción NEC-HS-EE (eficiencia energética) y NEC-SE-DS (sismo).</li>
          <li>· Guerra-Mera et al., corrosión atmosférica del acero en Manabí (Materials and Corrosion, 2018).</li>
          <li>· INAMHI, ecuaciones de intensidades máximas de lluvia (2015, v2 2019).</li>
          <li>· Generador de precios CYPE para Ecuador; análisis de precios unitarios publicados por el GAD de Daule y el GAD de Quinindé (2025).</li>
        </ul>
      </Seccion>

      <section className="mx-auto max-w-[1100px] px-4 pb-24 sm:px-8">
        <div className="rounded-[28px] p-8 text-white sm:p-12" style={{ background: CARBON }}>
          <p className="max-w-[24ch] text-[32px] leading-[1.1] tracking-[-0.03em] sm:text-[44px]">¿Quieres la cuenta exacta de tu proyecto?</p>
          <p className="mt-4 max-w-[55ch] text-[17px] font-normal opacity-80">Dinos el tamaño, la región y el terreno, y te enviamos la cotización formal con este mismo método.</p>
          <a href={wa('Hola, leí el informe de costos de construir con contenedores y quiero cotizar mi proyecto.')} target="_blank" rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-2 rounded-[16px] px-6 py-4 text-[19px] font-normal" style={{ background: CALENDULA, color: CARBON }}>
            Quiero mi cotización <ArrowRight size={18} />
          </a>
        </div>
      </section>
    </main>
  )
}
