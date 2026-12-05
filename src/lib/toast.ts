// Global singleton toast system — works in any component without React context
// Usage: import { toast } from '@/lib/toast'
//        toast.success('Mensaje enviado')
//        toast.error('Error al guardar')

import { explicarError } from './errores-ia'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: string
  type: ToastType
  message: string
  createdAt: number
}

type ToastListener = (toast: ToastItem) => void

let _listener: ToastListener | null = null

function emit(type: ToastType, message: string) {
  const item: ToastItem = {
    id: Math.random().toString(36).slice(2),
    type,
    message,
    createdAt: Date.now(),
  }
  _listener?.(item)
}

export const toast = {
  success: (message: string) => emit('success', message),
  // Todo aviso de error dice qué tipo de error es si viene de un servicio (crédito, límite del plan, llave…): lib/errores-ia.ts
  error: (message: string) => emit('error', explicarError(message)),
  /** Error ya explicado con palabras del usuario: no se le agrega la clasificación de servicio (llave, crédito…). */
  errorTal: (message: string) => emit('error', message),
  warning: (message: string) => emit('warning', message),
  info: (message: string) => emit('info', message),
  /** Internal: called by <Toaster> component to register the listener */
  _register: (listener: ToastListener) => { _listener = listener },
  _unregister: () => { _listener = null },
}
