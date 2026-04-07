'use client'

import { useEffect, useState, useCallback } from 'react'
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { toast, ToastItem, ToastType } from '@/lib/toast'

const DURATION = 4000

const CONFIG: Record<ToastType, { icon: React.ReactNode; bar: string; bg: string; border: string; text: string }> = {
  success: {
    icon: <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" />,
    bar: 'bg-emerald-500',
    bg: 'bg-white',
    border: 'border-emerald-200',
    text: 'text-gray-800',
  },
  error: {
    icon: <XCircle size={18} className="text-red-500 shrink-0 mt-0.5" />,
    bar: 'bg-red-500',
    bg: 'bg-white',
    border: 'border-red-200',
    text: 'text-gray-800',
  },
  warning: {
    icon: <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />,
    bar: 'bg-amber-500',
    bg: 'bg-white',
    border: 'border-amber-200',
    text: 'text-gray-800',
  },
  info: {
    icon: <Info size={18} className="text-blue-500 shrink-0 mt-0.5" />,
    bar: 'bg-blue-500',
    bg: 'bg-white',
    border: 'border-blue-200',
    text: 'text-gray-800',
  },
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const [visible, setVisible] = useState(false)
  const cfg = CONFIG[item.type]

  useEffect(() => {
    // Trigger enter animation
    const t1 = setTimeout(() => setVisible(true), 10)
    // Start exit animation
    const t2 = setTimeout(() => setVisible(false), DURATION - 300)
    // Remove from list
    const t3 = setTimeout(() => onDismiss(item.id), DURATION)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [item.id, onDismiss])

  return (
    <div
      className={`
        relative flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg border
        transition-all duration-300 ease-out min-w-[280px] max-w-[380px]
        ${cfg.bg} ${cfg.border} ${cfg.text}
        ${visible ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'}
      `}
    >
      {/* Progress bar */}
      <div
        className={`absolute bottom-0 left-0 h-0.5 rounded-b-xl ${cfg.bar}`}
        style={{
          animation: `shrink ${DURATION}ms linear forwards`,
        }}
      />

      {cfg.icon}

      <p className="text-sm leading-snug flex-1 pr-1">{item.message}</p>

      <button
        onClick={() => { setVisible(false); setTimeout(() => onDismiss(item.id), 300) }}
        className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"
      >
        <X size={14} />
      </button>

      <style jsx>{`
        @keyframes shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  )
}

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const addToast = useCallback((item: ToastItem) => {
    setToasts((prev) => [...prev.slice(-4), item]) // max 5 visible
  }, [])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  useEffect(() => {
    toast._register(addToast)
    return () => toast._unregister()
  }, [addToast])

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-6 right-4 z-[9999] flex flex-col gap-2 items-end pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <ToastCard item={t} onDismiss={dismiss} />
        </div>
      ))}
    </div>
  )
}
