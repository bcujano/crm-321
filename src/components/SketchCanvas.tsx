'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import {
  Pen,
  Highlighter,
  Eraser,
  Minus,
  Square,
  Type,
  Undo2,
  Trash2,
  Save,
  Palette,
} from 'lucide-react'

interface SketchCanvasProps {
  width?: number
  height?: number
  initialImage?: string
  onSave?: (dataUrl: string) => void
  className?: string
}

type Tool = 'pen' | 'highlighter' | 'eraser' | 'line' | 'rectangle' | 'text'

const PRESET_COLORS = [
  '#000000', '#ef4444', '#3b82f6', '#22c55e',
  '#f97316', '#a855f7', '#92400e', '#ffffff',
]

const STROKE_WIDTHS = [
  { label: 'Thin', value: 2 },
  { label: 'Med', value: 5 },
  { label: 'Thick', value: 10 },
]

const TOOL_CONFIG: Record<Tool, { icon: typeof Pen; label: string }> = {
  pen:         { icon: Pen, label: 'Pen' },
  highlighter: { icon: Highlighter, label: 'Highlighter' },
  eraser:      { icon: Eraser, label: 'Eraser' },
  line:        { icon: Minus, label: 'Line' },
  rectangle:   { icon: Square, label: 'Rectangle' },
  text:        { icon: Type, label: 'Text' },
}

const MAX_UNDO = 20

export function SketchCanvas({
  width,
  height = 500,
  initialImage,
  onSave,
  className = '',
}: SketchCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)

  const [tool, setTool] = useState<Tool>('pen')
  const [color, setColor] = useState('#000000')
  const [strokeWidth, setStrokeWidth] = useState(5)
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [canvasSize, setCanvasSize] = useState({ w: width ?? 800, h: height })

  const isDrawing = useRef(false)
  const lastPoint = useRef<{ x: number; y: number } | null>(null)
  const shapeStart = useRef<{ x: number; y: number } | null>(null)
  const undoStack = useRef<ImageData[]>([])
  const initialImageLoaded = useRef(false)
  const points = useRef<{ x: number; y: number }[]>([])

  // --- Canvas sizing with devicePixelRatio ---

  const syncCanvasSize = useCallback(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    const overlay = overlayRef.current
    if (!container || !canvas || !overlay) return

    const w = width ?? container.clientWidth
    const h = height
    const dpr = window.devicePixelRatio || 1

    setCanvasSize({ w, h })

    for (const c of [canvas, overlay]) {
      c.width = w * dpr
      c.height = h * dpr
      c.style.width = `${w}px`
      c.style.height = `${h}px`
      c.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
  }, [width, height])

  // Init & resize
  useEffect(() => {
    syncCanvasSize()
    const onResize = () => syncCanvasSize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [syncCanvasSize])

  // Load initial image
  useEffect(() => {
    if (!initialImage || initialImageLoaded.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvasSize.w, canvasSize.h)
      pushUndo()
      initialImageLoaded.current = true
    }
    img.src = initialImage
  }, [initialImage, canvasSize])

  // --- Undo stack ---

  function pushUndo() {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
    undoStack.current.push(data)
    if (undoStack.current.length > MAX_UNDO) {
      undoStack.current.shift()
    }
  }

  function undo() {
    const canvas = canvasRef.current
    if (!canvas || undoStack.current.length === 0) return
    const ctx = canvas.getContext('2d')!
    const data = undoStack.current.pop()!
    ctx.putImageData(data, 0, 0)
  }

  function clearAll() {
    const canvas = canvasRef.current
    if (!canvas) return
    pushUndo()
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvasSize.w, canvasSize.h)
  }

  function handleSave() {
    const canvas = canvasRef.current
    if (!canvas || !onSave) return
    // Render at logical resolution for export
    const exportCanvas = document.createElement('canvas')
    exportCanvas.width = canvasSize.w
    exportCanvas.height = canvasSize.h
    const ectx = exportCanvas.getContext('2d')!
    ectx.fillStyle = '#ffffff'
    ectx.fillRect(0, 0, canvasSize.w, canvasSize.h)
    ectx.drawImage(canvas, 0, 0, canvasSize.w, canvasSize.h)
    onSave(exportCanvas.toDataURL('image/png'))
  }

  // --- Coordinate helpers ---

  function getPos(e: React.MouseEvent | React.TouchEvent): { x: number; y: number; pressure: number } {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    let clientX: number, clientY: number, pressure = 0.5

    if ('touches' in e) {
      const touch = e.touches[0] || (e as React.TouchEvent).changedTouches[0]
      clientX = touch.clientX
      clientY = touch.clientY
      if ((touch as any).force > 0) pressure = (touch as any).force
    } else {
      clientX = e.clientX
      clientY = e.clientY
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
      pressure,
    }
  }

  // --- Drawing context setup ---

  function setupCtx(ctx: CanvasRenderingContext2D, pressure = 0.5) {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.globalAlpha = 1
      ctx.strokeStyle = 'rgba(0,0,0,1)'
      ctx.lineWidth = strokeWidth * 3
    } else if (tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 0.3
      ctx.strokeStyle = color
      ctx.lineWidth = strokeWidth * 4 * pressure
    } else {
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.strokeStyle = color
      ctx.fillStyle = color
      ctx.lineWidth = strokeWidth * pressure
    }
  }

  // --- Event handlers ---

  function handleStart(e: React.MouseEvent | React.TouchEvent) {
    if ('touches' in e) e.preventDefault()
    const pos = getPos(e)

    if (tool === 'text') {
      const text = prompt('Enter text:')
      if (text) {
        pushUndo()
        const ctx = canvasRef.current!.getContext('2d')!
        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = 1
        ctx.fillStyle = color
        ctx.font = `${strokeWidth * 4}px sans-serif`
        ctx.fillText(text, pos.x, pos.y)
      }
      return
    }

    pushUndo()
    isDrawing.current = true
    lastPoint.current = pos
    shapeStart.current = pos
    points.current = [pos]

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      const ctx = canvasRef.current!.getContext('2d')!
      setupCtx(ctx, pos.pressure)
      ctx.beginPath()
      ctx.moveTo(pos.x, pos.y)
      ctx.lineTo(pos.x, pos.y)
      ctx.stroke()
    }
  }

  function handleMove(e: React.MouseEvent | React.TouchEvent) {
    if ('touches' in e) e.preventDefault()
    if (!isDrawing.current) return
    const pos = getPos(e)

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      points.current.push(pos)
      const ctx = canvasRef.current!.getContext('2d')!
      setupCtx(ctx, pos.pressure)

      // Draw using the last few points for smooth quadratic curves
      const pts = points.current
      if (pts.length >= 3) {
        const slice = pts.slice(-3)
        ctx.beginPath()
        ctx.moveTo(slice[0].x, slice[0].y)
        const midX = (slice[1].x + slice[2].x) / 2
        const midY = (slice[1].y + slice[2].y) / 2
        ctx.quadraticCurveTo(slice[1].x, slice[1].y, midX, midY)
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.moveTo(lastPoint.current!.x, lastPoint.current!.y)
        ctx.lineTo(pos.x, pos.y)
        ctx.stroke()
      }
      lastPoint.current = pos
    }

    if (tool === 'line' || tool === 'rectangle') {
      const overlay = overlayRef.current!
      const octx = overlay.getContext('2d')!
      octx.clearRect(0, 0, canvasSize.w, canvasSize.h)
      setupCtx(octx, pos.pressure)
      octx.globalCompositeOperation = 'source-over'
      octx.globalAlpha = 1

      const start = shapeStart.current!
      if (tool === 'line') {
        octx.beginPath()
        octx.moveTo(start.x, start.y)
        octx.lineTo(pos.x, pos.y)
        octx.stroke()
      } else {
        octx.strokeRect(
          Math.min(start.x, pos.x),
          Math.min(start.y, pos.y),
          Math.abs(pos.x - start.x),
          Math.abs(pos.y - start.y),
        )
      }
    }
  }

  function handleEnd(e: React.MouseEvent | React.TouchEvent) {
    if ('touches' in e) e.preventDefault()
    if (!isDrawing.current) return
    isDrawing.current = false

    if (tool === 'line' || tool === 'rectangle') {
      const pos = getPos(e)
      const ctx = canvasRef.current!.getContext('2d')!
      setupCtx(ctx, pos.pressure)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1

      const start = shapeStart.current!
      if (tool === 'line') {
        ctx.beginPath()
        ctx.moveTo(start.x, start.y)
        ctx.lineTo(pos.x, pos.y)
        ctx.stroke()
      } else {
        ctx.strokeRect(
          Math.min(start.x, pos.x),
          Math.min(start.y, pos.y),
          Math.abs(pos.x - start.x),
          Math.abs(pos.y - start.y),
        )
      }

      // Clear overlay
      const overlay = overlayRef.current!
      overlay.getContext('2d')!.clearRect(0, 0, canvasSize.w, canvasSize.h)
    }

    points.current = []
    lastPoint.current = null
    shapeStart.current = null
  }

  // --- Toolbar button helper ---

  function ToolBtn({
    active,
    onClick,
    title,
    children,
  }: {
    active?: boolean
    onClick: () => void
    title: string
    children: React.ReactNode
  }) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title}
        className={`p-1.5 rounded transition-colors ${
          active
            ? 'bg-blue-600 text-white'
            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
        }`}
      >
        {children}
      </button>
    )
  }

  return (
    <div ref={containerRef} className={`flex flex-col ${className}`}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-gray-50 border border-gray-200 rounded-t-lg">
        {/* Drawing tools */}
        <div className="flex items-center gap-0.5 mr-2">
          {(Object.entries(TOOL_CONFIG) as [Tool, typeof TOOL_CONFIG[Tool]][]).map(
            ([key, cfg]) => {
              const Icon = cfg.icon
              return (
                <ToolBtn key={key} active={tool === key} onClick={() => setTool(key)} title={cfg.label}>
                  <Icon size={16} />
                </ToolBtn>
              )
            },
          )}
        </div>

        {/* Separator */}
        <div className="w-px h-6 bg-gray-300 mr-2" />

        {/* Color presets */}
        <div className="flex items-center gap-0.5 mr-1">
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              title={c}
              className={`w-5 h-5 rounded-full border-2 transition-transform ${
                color === c ? 'border-blue-600 scale-125' : 'border-gray-300'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        {/* Custom color */}
        <div className="relative mr-2">
          <ToolBtn
            onClick={() => setShowColorPicker(!showColorPicker)}
            title="Custom color"
          >
            <Palette size={16} />
          </ToolBtn>
          {showColorPicker && (
            <div className="absolute top-full left-0 mt-1 z-50 bg-white shadow-lg rounded-lg p-2 border">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-8 h-8 cursor-pointer border-0 p-0"
              />
            </div>
          )}
        </div>

        {/* Separator */}
        <div className="w-px h-6 bg-gray-300 mr-2" />

        {/* Stroke widths */}
        <div className="flex items-center gap-0.5 mr-2">
          {STROKE_WIDTHS.map((sw) => (
            <ToolBtn
              key={sw.value}
              active={strokeWidth === sw.value}
              onClick={() => setStrokeWidth(sw.value)}
              title={sw.label}
            >
              <span className="text-[10px] font-bold w-4 text-center block">{sw.label[0]}</span>
            </ToolBtn>
          ))}
        </div>

        {/* Separator */}
        <div className="w-px h-6 bg-gray-300 mr-2" />

        {/* Actions */}
        <div className="flex items-center gap-0.5">
          <ToolBtn onClick={undo} title="Undo">
            <Undo2 size={16} />
          </ToolBtn>
          <ToolBtn onClick={clearAll} title="Clear all">
            <Trash2 size={16} />
          </ToolBtn>
          {onSave && (
            <ToolBtn onClick={handleSave} title="Save as PNG">
              <Save size={16} />
            </ToolBtn>
          )}
        </div>
      </div>

      {/* Canvas area */}
      <div
        className="relative border border-t-0 border-gray-200 rounded-b-lg overflow-hidden bg-white cursor-crosshair"
        style={{ width: canvasSize.w, height: canvasSize.h }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0"
          style={{ touchAction: 'none' }}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
          onTouchCancel={handleEnd}
        />
        <canvas
          ref={overlayRef}
          className="absolute inset-0 pointer-events-none"
        />
      </div>
    </div>
  )
}
