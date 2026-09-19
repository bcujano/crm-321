'use client'

import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, isToday, startOfMonth, startOfWeek, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Clapperboard, GalleryHorizontalEnd, Image as ImageIcon, Plus } from 'lucide-react'
import type { PiezaContenido } from '@/types'
import { ESTADOS, diaEcuador, horaEcuador } from './constantes'

const ICONO_TIPO = { post: ImageIcon, carrusel: GalleryHorizontalEnd, reel: Clapperboard, story: Clapperboard }

export function rangoDelMes(mes: Date) {
  const inicio = startOfWeek(startOfMonth(mes), { weekStartsOn: 1 })
  const fin = endOfWeek(endOfMonth(mes), { weekStartsOn: 1 })
  return { inicio, fin, dias: eachDayOfInterval({ start: inicio, end: fin }) }
}

interface Props {
  mes: Date
  piezas: PiezaContenido[]
  onCambiarMes: (mes: Date) => void
  onAbrir: (pieza: PiezaContenido) => void
  onNuevaEnDia: (dia: Date) => void
}

export function CalendarioMes({ mes, piezas, onCambiarMes, onAbrir, onNuevaEnDia }: Props) {
  const { dias } = rangoDelMes(mes)
  const porDia = new Map<string, PiezaContenido[]>()
  for (const p of piezas) {
    const k = diaEcuador(p.fecha_programada)
    porDia.set(k, [...(porDia.get(k) || []), p])
  }

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <button onClick={() => onCambiarMes(subMonths(mes, 1))} className="p-2 rounded-lg hover:bg-surface-alt" aria-label="Mes anterior">
          <ChevronLeft size={18} />
        </button>
        <div className="flex items-center gap-3">
          <h2 className="font-semibold capitalize">{format(mes, 'MMMM yyyy', { locale: es })}</h2>
          <button onClick={() => onCambiarMes(new Date())} className="text-xs text-text-muted hover:text-accent">Hoy</button>
        </div>
        <button onClick={() => onCambiarMes(addMonths(mes, 1))} className="p-2 rounded-lg hover:bg-surface-alt" aria-label="Mes siguiente">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 text-[11px] font-medium text-text-muted uppercase border-b border-border">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
          <div key={d} className="px-2 py-2 text-center">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {dias.map((dia) => {
          const clave = format(dia, 'yyyy-MM-dd')
          const lista = (porDia.get(clave) || []).sort((a, b) => a.fecha_programada.localeCompare(b.fecha_programada))
          const fuera = !isSameMonth(dia, mes)
          return (
            <div
              key={clave}
              className={`group min-h-[96px] lg:min-h-[120px] border-b border-r border-border p-1.5 ${fuera ? 'bg-gray-50/60' : ''}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`text-xs w-6 h-6 flex items-center justify-center rounded-full ${
                  isToday(dia) ? 'bg-accent text-white font-semibold' : fuera ? 'text-gray-300' : 'text-text-muted'}`}>
                  {format(dia, 'd')}
                </span>
                <button
                  onClick={() => onNuevaEnDia(dia)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-text-muted hover:text-accent hover:bg-surface-alt"
                  aria-label="Nueva pieza este día"
                >
                  <Plus size={14} />
                </button>
              </div>
              <div className="space-y-1">
                {lista.map((p) => {
                  const Icono = ICONO_TIPO[p.tipo] || ImageIcon
                  const est = ESTADOS[p.estado] || ESTADOS.pendiente
                  return (
                    <button
                      key={p.id}
                      onClick={() => onAbrir(p)}
                      title={`${est.label} · ${p.propiedad_nombre}`}
                      className={`w-full flex items-center gap-1 rounded-md border px-1.5 py-1 text-[11px] leading-tight text-left hover:shadow-sm ${est.chip}`}
                    >
                      <span className={`shrink-0 w-1.5 h-1.5 rounded-full ${est.punto}`} />
                      <span className="shrink-0 font-medium">{horaEcuador(p.fecha_programada)}</span>
                      <Icono size={11} className="shrink-0" />
                      <span className="truncate hidden md:inline">{p.propiedad_nombre}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
