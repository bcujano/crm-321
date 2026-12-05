'use client'

// Arrastre de tarjetas del Pipeline con eventos de puntero (ratón, dedo y lápiz), sin librerías.
//
//  · Ratón: se levanta la tarjeta al moverla más de unos píxeles; un clic normal sigue abriendo la ficha.
//  · Dedo: presionar y mantener ~0,35 s la levanta (vibra un poco). Si el dedo se mueve antes, es un desplazamiento y no se toca nada,
//    así el tablero se sigue deslizando de lado. Una vez levantada, se bloquea el desplazamiento de la pantalla mientras dura el arrastre.
//  · Cerca de los bordes del tablero (y de la pantalla) se desplaza solo, para llegar a las columnas que no se ven.
//  · Escape cancela. Quien no puede arrastrar usa «Mover a…» de la tarjeta (teclado, lector de pantalla o dedo).
//
// Este hook solo reporta «esta tarjeta se soltó sobre esta columna»; qué etapa toma y cómo se guarda lo decide la pantalla.
import { useCallback, useEffect, useRef, useState } from 'react'
import { MS_PRESIONAR, TOLERANCIA_TACTIL, UMBRAL_RATON, seMovio, velocidadBorde } from '@/lib/arrastre-pipeline'

/** `ox`/`oy`: dónde se agarró la tarjeta (para que la flotante quede bajo el puntero igual que la original); `w`: ancho de la tarjeta (el de la columna). */
export type Arrastre = { id: string; nombre: string; detalle: string; x: number; y: number; ox: number; oy: number; w: number }
/** La tarjeta flotante regresando a su lugar (se canceló o no cambió de columna). */
export type Regreso = { nombre: string; detalle: string; w: number; left: number; top: number; listo: boolean }

type Pendiente = { id: string; nombre: string; detalle: string; el: HTMLElement; ox: number; oy: number; w: number; x0: number; y0: number; pointerId: number; tactil: boolean; timer: ReturnType<typeof setTimeout> | null }

// Controles dentro de la tarjeta que tienen su propia acción (el selector «Mover a…»): no inician arrastre.
const INTERACTIVOS = 'select,button,input,textarea,label'

export function useArrastreTarjetas({
  alSoltar,
  contenedor,
}: {
  /** `columna` es el id de la columna donde se soltó, o null si fue fuera de todas. Devuelve `true` si la tarjeta cambió de columna (si no, la flotante regresa a su lugar). */
  alSoltar: (leadId: string, columna: string | null) => boolean | void
  /** El tablero que se desplaza de lado (para el desplazamiento automático en los bordes). */
  contenedor: React.RefObject<HTMLElement | null>
}) {
  const [arrastre, setArrastre] = useState<Arrastre | null>(null)
  const [columnaSobre, setColumnaSobre] = useState<string | null>(null)
  const [regreso, setRegreso] = useState<Regreso | null>(null)

  const pendiente = useRef<Pendiente | null>(null)
  const activo = useRef(false)
  const pos = useRef({ x: 0, y: 0 })
  const sobre = useRef<string | null>(null)
  const raf = useRef<number | null>(null)
  const sinClic = useRef(false)
  const soltarRef = useRef(alSoltar)
  soltarRef.current = alSoltar

  const columnaEn = (x: number, y: number): string | null => {
    for (const el of document.elementsFromPoint(x, y)) {
      const col = (el as HTMLElement).closest?.('[data-columna]') as HTMLElement | null
      if (col) return col.dataset.columna || null
    }
    return null
  }

  const detenerBucle = () => {
    if (raf.current != null) cancelAnimationFrame(raf.current)
    raf.current = null
  }

  /** Quita todo rastro del arrastre. `soltar` = entregar la tarjeta a la columna donde está el puntero. */
  const terminar = useCallback((soltar: boolean) => {
    const p = pendiente.current
    if (p?.timer) clearTimeout(p.timer)
    pendiente.current = null
    detenerBucle()
    window.removeEventListener('pointermove', alMover)
    window.removeEventListener('pointerup', alLevantar)
    window.removeEventListener('pointercancel', alCancelar)
    window.removeEventListener('keydown', alTeclear)
    document.body.classList.remove('pipeline-arrastrando')
    if (activo.current) {
      activo.current = false
      sinClic.current = true // el clic que sigue al soltar no debe abrir la ficha
      setTimeout(() => { sinClic.current = false }, 0)
      const cambio = soltar && p ? soltarRef.current(p.id, sobre.current) === true : false
      // Cancelada, soltada fuera o en su misma columna: la tarjeta flotante vuelve a su sitio en vez de desaparecer de golpe.
      if (!cambio && p) {
        const dest = p.el.getBoundingClientRect()
        setRegreso({ nombre: p.nombre, detalle: p.detalle, w: p.w, left: pos.current.x - p.ox, top: pos.current.y - p.oy, listo: false })
        requestAnimationFrame(() => requestAnimationFrame(() => setRegreso((r) => (r ? { ...r, left: dest.left, top: dest.top, listo: true } : r))))
        setTimeout(() => setRegreso(null), 300)
      }
    }
    sobre.current = null
    setArrastre(null)
    setColumnaSobre(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Las funciones que se registran en `window` leen todo de refs: se pueden definir una sola vez y quitar con la misma referencia.
  const alMover = useRef((e: PointerEvent) => {
    const p = pendiente.current
    if (!p || e.pointerId !== p.pointerId) return
    pos.current = { x: e.clientX, y: e.clientY }
    if (!activo.current) {
      const lejos = seMovio(e.clientX - p.x0, e.clientY - p.y0, p.tactil ? TOLERANCIA_TACTIL : UMBRAL_RATON)
      if (!lejos) return
      if (p.tactil) { terminarRef.current(false); return } // se movió antes de tiempo: es un desplazamiento
      levantar()
    }
    const c = columnaEn(e.clientX, e.clientY)
    if (c !== sobre.current) { sobre.current = c; setColumnaSobre(c) }
    setArrastre({ id: p.id, nombre: p.nombre, detalle: p.detalle, x: e.clientX, y: e.clientY, ox: p.ox, oy: p.oy, w: p.w })
  }).current
  const alLevantar = useRef((e: PointerEvent) => {
    if (pendiente.current && e.pointerId === pendiente.current.pointerId) terminarRef.current(activo.current)
  }).current
  const alCancelar = useRef((e: PointerEvent) => {
    if (pendiente.current && e.pointerId === pendiente.current.pointerId) terminarRef.current(false)
  }).current
  const alTeclear = useRef((e: KeyboardEvent) => { if (e.key === 'Escape') terminarRef.current(false) }).current
  const terminarRef = useRef(terminar)
  terminarRef.current = terminar

  /** Levanta la tarjeta: desde aquí se bloquea el desplazamiento y se arranca el desplazamiento automático en los bordes. */
  function levantar() {
    const p = pendiente.current
    if (!p || activo.current) return
    activo.current = true
    if (p.timer) { clearTimeout(p.timer); p.timer = null }
    document.body.classList.add('pipeline-arrastrando')
    try { navigator.vibrate?.(15) } catch { /* sin vibración: no pasa nada */ }
    const c = columnaEn(pos.current.x, pos.current.y)
    sobre.current = c
    setColumnaSobre(c)
    setArrastre({ id: p.id, nombre: p.nombre, detalle: p.detalle, x: pos.current.x, y: pos.current.y, ox: p.ox, oy: p.oy, w: p.w })
    const cuadro = () => {
      if (!activo.current) return
      const caja = contenedor.current?.getBoundingClientRect()
      let movido = false
      if (contenedor.current && caja) {
        const dx = velocidadBorde(pos.current.x, caja.left, caja.right)
        if (dx) { const antes = contenedor.current.scrollLeft; contenedor.current.scrollLeft += dx; movido = contenedor.current.scrollLeft !== antes }
      }
      const dy = velocidadBorde(pos.current.y, 0, window.innerHeight, 80, 16)
      if (dy) { const antes = window.scrollY; window.scrollBy(0, dy); movido = movido || window.scrollY !== antes }
      if (movido) { // al desplazarse, la columna bajo el puntero cambió aunque el puntero no se haya movido
        const c2 = columnaEn(pos.current.x, pos.current.y)
        if (c2 !== sobre.current) { sobre.current = c2; setColumnaSobre(c2) }
      }
      raf.current = requestAnimationFrame(cuadro)
    }
    raf.current = requestAnimationFrame(cuadro)
  }

  // Mientras la tarjeta está levantada, el dedo no debe desplazar la pantalla. El «touchmove» debe ser no pasivo para poder impedirlo.
  useEffect(() => {
    const bloquear = (e: TouchEvent) => { if (activo.current && e.cancelable) e.preventDefault() }
    window.addEventListener('touchmove', bloquear, { passive: false })
    return () => { window.removeEventListener('touchmove', bloquear); terminarRef.current(false) }
  }, [])

  const alPresionar = (id: string, nombre: string, detalle: string) => (e: React.PointerEvent) => {
    if (pendiente.current) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if ((e.target as HTMLElement).closest(INTERACTIVOS)) return
    const tactil = e.pointerType !== 'mouse'
    pos.current = { x: e.clientX, y: e.clientY }
    const caja = e.currentTarget.getBoundingClientRect()
    pendiente.current = {
      id, nombre, detalle, el: e.currentTarget as HTMLElement, ox: e.clientX - caja.left, oy: e.clientY - caja.top, w: caja.width, x0: e.clientX, y0: e.clientY, pointerId: e.pointerId, tactil,
      timer: tactil ? setTimeout(() => levantar(), MS_PRESIONAR) : null,
    }
    window.addEventListener('pointermove', alMover)
    window.addEventListener('pointerup', alLevantar)
    window.addEventListener('pointercancel', alCancelar)
    window.addEventListener('keydown', alTeclear)
  }

  /** Atributos para el contenedor de cada tarjeta. */
  const props = (id: string, nombre: string, detalle = '') => ({
    onPointerDown: alPresionar(id, nombre, detalle),
    // Sin menú del dedo largo ni arrastre nativo del enlace: el arrastre lo manejamos nosotros.
    onContextMenu: (e: React.MouseEvent) => { if (pendiente.current?.tactil || activo.current) e.preventDefault() },
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
    onClickCapture: (e: React.MouseEvent) => { if (sinClic.current) { e.preventDefault(); e.stopPropagation() } },
  })

  return { arrastre, columnaSobre, regreso, props }
}
