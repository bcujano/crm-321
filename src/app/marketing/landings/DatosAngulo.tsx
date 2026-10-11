'use client'

// Editor de las secciones de datos de cada ángulo (unidades, plan de pagos, avance, planos, amenidades, ubicación, inversión, equipo, documentos).
// Son datos REALES que escribe una persona: la IA nunca los inventa. Una sección vacía no aparece en la página pública.
import { Trash2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { ANGULOS, AVISO_LEGAL_BASE, type AnguloLanding, type BloqueDatos, type LandingTextos, type Unidad } from '@/lib/landings/tipos'

const campo = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'
const quitar = (onClick: () => void) => <button type="button" title="Quitar" className="shrink-0 text-text-muted hover:text-red-600" onClick={onClick}><Trash2 size={13} /></button>
const mas = (txt: string, onClick: () => void) => <button type="button" className="text-left text-xs text-accent" onClick={onClick}>+ {txt}</button>

const TITULO: Record<BloqueDatos, string> = {
  recorrido: 'Recorrido por scroll (fotos que se suceden al bajar la página; solo imágenes)', unidades: 'Unidades (tipologías con precio y disponibilidad)', plan_pagos: 'Plan de pagos', avance: 'Avance del proyecto / hitos', amenidades: 'Amenidades', ubicacion: 'Ubicación',
  planos: 'Planos y renders (enlaces de imágenes https)', inversion: 'Estructura de inversión', equipo: 'Equipo', documentos: 'Documentos descargables',
}


/** Editor de los pasos del recorrido por scroll (se usa en la pestaña Datos y en el modo Scroll journey de la pestaña Landing). */
export function PasosRecorrido({ t, set, fotos = [] }: { t: LandingTextos; set: <K extends keyof LandingTextos>(k: K, v: LandingTextos[K]) => void; fotos?: string[] }) {
  const R = t.recorrido || []
  const pool = [...new Set([...fotos, ...R.map((x) => x.foto)].filter(Boolean))]
  return (
    <>
      <p className="text-xs text-text-muted">Elige entre 2 y 8 fotos en el orden en que quieres contar el proyecto (llegada, espacios comunes, tu unidad…). Al bajar la página, las fotos se van sucediendo con su título. Si la persona tiene activado «reducir movimiento», se muestran en fila.</p>
      {R.map((x, i) => (
        <div key={i} className="grid gap-1.5 rounded-lg bg-surface p-2">
          <div className="flex items-center gap-2">{/* eslint-disable-next-line @next/next/no-img-element */}{x.foto ? <img src={x.foto} alt="" referrerPolicy="no-referrer" className="h-12 w-12 shrink-0 rounded object-cover" /> : null}
            <select className={campo} value={x.foto} onChange={(e) => set('recorrido', R.map((y, j) => (j === i ? { ...y, foto: e.target.value } : y)))}><option value="">Elige una foto…</option>{pool.map((u, n) => <option key={u} value={u}>Foto {n + 1} · …{u.slice(-22)}</option>)}</select>
            <button type="button" title="Subir un lugar" disabled={i === 0} className="shrink-0 px-1 text-text-muted disabled:opacity-30" onClick={() => { const n = [...R]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set('recorrido', n) }}>↑</button>
            <button type="button" title="Bajar un lugar" disabled={i === R.length - 1} className="shrink-0 px-1 text-text-muted disabled:opacity-30" onClick={() => { const n = [...R]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; set('recorrido', n) }}>↓</button>
            {quitar(() => set('recorrido', R.filter((_, j) => j !== i)))}</div>
          <input className={campo} placeholder="Título de este paso (ej. La llegada)" value={x.titulo || ''} onChange={(e) => set('recorrido', R.map((y, j) => (j === i ? { ...y, titulo: e.target.value } : y)))} />
          <input className={campo} placeholder="Texto corto (opcional)" value={x.texto || ''} onChange={(e) => set('recorrido', R.map((y, j) => (j === i ? { ...y, texto: e.target.value } : y)))} />
        </div>))}
      <div className="flex flex-wrap gap-3">
        {R.length < 8 && mas('Agregar paso', () => set('recorrido', [...R, { foto: pool[R.length] || '' }]))}
        {R.length === 0 && pool.length >= 2 && mas(`Armar con mis ${Math.min(pool.length, 6)} primeras fotos`, () => set('recorrido', pool.slice(0, 6).map((foto) => ({ foto }))))}
      </div>
      {pool.length === 0 && <p className="text-xs text-amber-700">Primero agrega fotos en la pestaña Landing (portada, galería o planos): aquí se eligen de ahí.</p>}
    </>
  )
}

export default function DatosAngulo({ angulo, t, set, fotos = [] }: { angulo: AnguloLanding; t: LandingTextos; set: <K extends keyof LandingTextos>(k: K, v: LandingTextos[K]) => void; fotos?: string[] }) {
  const bloques = ANGULOS[angulo].bloques
  const U = t.unidades || [], P = t.plan_pagos || [], A = t.avance || [], E = t.equipo || [], D = t.documentos || [], I = t.inversion || {}, L = t.ubicacion || {}
  const setU = (i: number, c: Partial<Unidad>) => set('unidades', U.map((x, j) => (j === i ? { ...x, ...c } : x)))
  const seccion = (b: BloqueDatos, hijo: React.ReactNode, ayuda?: string) => (
    <div key={b} className="rounded-lg border border-border p-3 grid gap-2">
      <p className="inline-flex items-center gap-1 text-xs font-semibold">{TITULO[b]}{ayuda ? <Ayuda termino={ayuda} /> : null}</p>{hijo}
    </div>
  )
  const suma = (I.uso_fondos || []).reduce((a, x) => a + (Number(x.pct) || 0), 0)
  return (
    <div className="rounded-xl border border-border bg-white p-5 grid gap-3">
      <h3 className="text-sm font-semibold">Datos del {angulo === 'servicio' ? 'servicio' : angulo === 'producto' ? 'producto' : 'proyecto'} para este ángulo</h3>
      <p className="text-xs text-text-muted">Escribe solo lo que es cierto y está confirmado. Lo que dejes vacío no se muestra en la página.</p>
      {bloques.map((b) => {
        if (b === 'recorrido') return seccion(b, <PasosRecorrido t={t} set={set} fotos={fotos} />)
        if (b === 'unidades') return seccion(b, <>
          {U.map((x, i) => (
            <div key={i} className="grid gap-1.5 rounded-lg bg-surface p-2">
              <div className="flex gap-1.5"><input className={campo} placeholder="Nombre (ej. Depto 5C · 3 dorm.)" value={x.nombre} onChange={(e) => setU(i, { nombre: e.target.value })} />{quitar(() => set('unidades', U.filter((_, j) => j !== i)))}</div>
              <div className="grid gap-1.5 sm:grid-cols-5">
                <input className={campo} placeholder="Área (ej. 78 m²)" value={x.area || ''} onChange={(e) => setU(i, { area: e.target.value })} />
                <input className={campo} placeholder="Dormitorios" value={x.dormitorios || ''} onChange={(e) => setU(i, { dormitorios: e.target.value })} />
                <input className={campo} placeholder="Baños" value={x.banos || ''} onChange={(e) => setU(i, { banos: e.target.value })} />
                <input className={campo} inputMode="decimal" placeholder="Precio $" value={x.precio || ''} onChange={(e) => setU(i, { precio: Number(e.target.value.replace(/[^\d.]/g, '')) || undefined })} />
                <select className={campo} value={x.estado} onChange={(e) => setU(i, { estado: e.target.value as Unidad['estado'] })}><option value="disponible">Disponible</option><option value="reservada">Reservada</option><option value="vendida">Vendida</option></select>
              </div>
              <input className={campo} placeholder="Nota (opcional, ej. vista al parque)" value={x.nota || ''} onChange={(e) => setU(i, { nota: e.target.value })} />
            </div>))}
          {U.length < 60 && mas('Agregar unidad', () => set('unidades', [...U, { nombre: '', estado: 'disponible' }]))}
        </>)
        if (b === 'plan_pagos') return seccion(b, <>
          {P.map((x, i) => <div key={i} className="flex gap-1.5"><input className={campo} placeholder="Etapa (ej. Reserva)" value={x.etiqueta} onChange={(e) => set('plan_pagos', P.map((y, j) => (j === i ? { ...y, etiqueta: e.target.value } : y)))} /><input className={campo} placeholder="Valor (ej. $2.000 o 20 % en 12 cuotas)" value={x.valor} onChange={(e) => set('plan_pagos', P.map((y, j) => (j === i ? { ...y, valor: e.target.value } : y)))} />{quitar(() => set('plan_pagos', P.filter((_, j) => j !== i)))}</div>)}
          {P.length < 8 && mas('Agregar paso del plan', () => set('plan_pagos', [...P, { etiqueta: '', valor: '' }]))}
        </>)
        if (b === 'avance') return seccion(b, <>
          {A.map((x, i) => (
            <div key={i} className="grid gap-1.5 rounded-lg bg-surface p-2">
              <div className="flex gap-1.5"><input className={campo} placeholder="Etapa o hito" value={x.etapa} onChange={(e) => set('avance', A.map((y, j) => (j === i ? { ...y, etapa: e.target.value } : y)))} />{quitar(() => set('avance', A.filter((_, j) => j !== i)))}</div>
              <div className="grid gap-1.5 sm:grid-cols-3"><select className={campo} value={x.estado} onChange={(e) => set('avance', A.map((y, j) => (j === i ? { ...y, estado: e.target.value as 'hecho' } : y)))}><option value="hecho">Hecho</option><option value="en_curso">En curso</option><option value="proximo">Próximo</option></select><input className={campo} placeholder="Fecha (ej. Oct 2026)" value={x.fecha || ''} onChange={(e) => set('avance', A.map((y, j) => (j === i ? { ...y, fecha: e.target.value } : y)))} /><input className={campo} placeholder="Detalle (opcional)" value={x.detalle || ''} onChange={(e) => set('avance', A.map((y, j) => (j === i ? { ...y, detalle: e.target.value } : y)))} /></div>
            </div>))}
          {A.length < 12 && mas('Agregar hito', () => set('avance', [...A, { etapa: '', estado: 'proximo' }]))}
        </>)
        if (b === 'amenidades') return seccion(b, <>
          {(t.amenidades || []).map((x, i) => <div key={i} className="flex gap-1.5"><input className={campo} value={x} onChange={(e) => set('amenidades', (t.amenidades || []).map((y, j) => (j === i ? e.target.value : y)))} />{quitar(() => set('amenidades', (t.amenidades || []).filter((_, j) => j !== i)))}</div>)}
          {(t.amenidades || []).length < 18 && mas('Agregar amenidad', () => set('amenidades', [...(t.amenidades || []), '']))}
        </>)
        if (b === 'ubicacion') return seccion(b, <>
          <textarea className={campo} rows={2} placeholder="Dónde está y qué lo rodea" value={L.texto || ''} onChange={(e) => set('ubicacion', { ...L, texto: e.target.value })} />
          {(L.puntos || []).map((x, i) => <div key={i} className="flex gap-1.5"><input className={campo} placeholder="Lugar cercano" value={x.lugar} onChange={(e) => set('ubicacion', { ...L, puntos: (L.puntos || []).map((y, j) => (j === i ? { ...y, lugar: e.target.value } : y)) })} /><input className={campo} placeholder="Distancia (ej. 5 min)" value={x.distancia} onChange={(e) => set('ubicacion', { ...L, puntos: (L.puntos || []).map((y, j) => (j === i ? { ...y, distancia: e.target.value } : y)) })} />{quitar(() => set('ubicacion', { ...L, puntos: (L.puntos || []).filter((_, j) => j !== i) }))}</div>)}
          {(L.puntos || []).length < 8 && mas('Agregar lugar cercano', () => set('ubicacion', { ...L, puntos: [...(L.puntos || []), { lugar: '', distancia: '' }] }))}
          <input className={campo} placeholder="Enlace del mapa (https://… ; si es «Insertar un mapa» de Google, se muestra dentro de la página)" value={L.mapa_url || ''} onChange={(e) => set('ubicacion', { ...L, mapa_url: e.target.value })} />
        </>)
        if (b === 'planos') return seccion(b, <textarea className={campo} rows={3} placeholder="Un enlace por línea (planos de tipologías, renders, implantación…)" value={(t.fotos?.planos || []).join('\n')} onChange={(e) => set('fotos', { ...t.fotos, planos: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean) })} />)
        if (b === 'inversion') return seccion(b, <>
          <div className="grid gap-1.5 sm:grid-cols-2"><input className={campo} placeholder="Ticket mínimo (ej. $25.000)" value={I.ticket_minimo || ''} onChange={(e) => set('inversion', { ...I, ticket_minimo: e.target.value })} /><input className={campo} placeholder="Plazo de la inversión (ej. 24 meses)" value={I.plazo || ''} onChange={(e) => set('inversion', { ...I, plazo: e.target.value })} /></div>
          <textarea className={campo} rows={4} placeholder="Cómo está estructurada (vehículo legal, qué recibe el inversionista, cómo se reporta). Sin prometer rentabilidades." value={I.estructura || ''} onChange={(e) => set('inversion', { ...I, estructura: e.target.value })} />
          <p className="text-xs font-semibold">Uso de los fondos (porcentajes)</p>
          {(I.uso_fondos || []).map((x, i) => <div key={i} className="flex gap-1.5"><input className={campo} placeholder="Concepto" value={x.concepto} onChange={(e) => set('inversion', { ...I, uso_fondos: (I.uso_fondos || []).map((y, j) => (j === i ? { ...y, concepto: e.target.value } : y)) })} /><input className={`${campo} max-w-[90px]`} inputMode="decimal" placeholder="%" value={x.pct || ''} onChange={(e) => set('inversion', { ...I, uso_fondos: (I.uso_fondos || []).map((y, j) => (j === i ? { ...y, pct: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 } : y)) })} />{quitar(() => set('inversion', { ...I, uso_fondos: (I.uso_fondos || []).filter((_, j) => j !== i) }))}</div>)}
          {(I.uso_fondos || []).length < 8 && mas('Agregar concepto', () => set('inversion', { ...I, uso_fondos: [...(I.uso_fondos || []), { concepto: '', pct: 0 }] }))}
          {(I.uso_fondos || []).length > 0 && <p className={`text-xs ${Math.round(suma) === 100 ? 'text-emerald-700' : 'text-amber-700'}`}>Suman {Math.round(suma)} %{Math.round(suma) === 100 ? '' : ' (deberían sumar 100 %)'}</p>}
          <p className="text-xs font-semibold">Riesgos (obligatorio: una página de inversión sin riesgos no se publica)</p>
          {(I.riesgos || []).map((x, i) => <div key={i} className="flex gap-1.5"><textarea className={campo} rows={2} value={x} onChange={(e) => set('inversion', { ...I, riesgos: (I.riesgos || []).map((y, j) => (j === i ? e.target.value : y)) })} />{quitar(() => set('inversion', { ...I, riesgos: (I.riesgos || []).filter((_, j) => j !== i) }))}</div>)}
          {(I.riesgos || []).length < 10 && mas('Agregar riesgo', () => set('inversion', { ...I, riesgos: [...(I.riesgos || []), ''] }))}
          <p className="text-xs font-semibold">Aviso legal</p>
          <textarea className={campo} rows={4} value={I.aviso_legal || ''} onChange={(e) => set('inversion', { ...I, aviso_legal: e.target.value })} placeholder="Texto legal que acompaña la oferta" />
          <button type="button" className="text-left text-xs text-accent" onClick={() => set('inversion', { ...I, aviso_legal: AVISO_LEGAL_BASE })}>Usar el texto base (es genérico: revísalo con tu abogado antes de publicar)</button>
          <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Captar fondos de terceros está regulado. Antes de publicar, valida con un abogado que la estructura y la forma de promocionarla cumplan la normativa, y no prometas ni garantices rentabilidades: Meta también restringe los anuncios financieros engañosos.</p>
        </>, 'landing_inversion')
        if (b === 'equipo') return seccion(b, <>
          {E.map((x, i) => (
            <div key={i} className="grid gap-1.5 rounded-lg bg-surface p-2">
              <div className="flex gap-1.5"><input className={campo} placeholder="Nombre" value={x.nombre} onChange={(e) => set('equipo', E.map((y, j) => (j === i ? { ...y, nombre: e.target.value } : y)))} /><input className={campo} placeholder="Cargo" value={x.cargo || ''} onChange={(e) => set('equipo', E.map((y, j) => (j === i ? { ...y, cargo: e.target.value } : y)))} />{quitar(() => set('equipo', E.filter((_, j) => j !== i)))}</div>
              <input className={campo} placeholder="Resumen de su experiencia (solo lo verificable)" value={x.bio || ''} onChange={(e) => set('equipo', E.map((y, j) => (j === i ? { ...y, bio: e.target.value } : y)))} />
              <input className={campo} placeholder="Foto (https://…, opcional)" value={x.foto || ''} onChange={(e) => set('equipo', E.map((y, j) => (j === i ? { ...y, foto: e.target.value } : y)))} />
            </div>))}
          {E.length < 9 && mas('Agregar persona', () => set('equipo', [...E, { nombre: '' }]))}
        </>)
        if (b === 'documentos') return seccion(b, <>
          {D.map((x, i) => <div key={i} className="flex gap-1.5"><input className={campo} placeholder="Nombre del documento" value={x.nombre} onChange={(e) => set('documentos', D.map((y, j) => (j === i ? { ...y, nombre: e.target.value } : y)))} /><input className={campo} placeholder="Enlace https://…" value={x.url} onChange={(e) => set('documentos', D.map((y, j) => (j === i ? { ...y, url: e.target.value } : y)))} />{quitar(() => set('documentos', D.filter((_, j) => j !== i)))}</div>)}
          {D.length < 10 && mas('Agregar documento', () => set('documentos', [...D, { nombre: '', url: '' }]))}
        </>)
        return null
      })}
    </div>
  )
}
