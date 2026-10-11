'use client'

// Estudio de ebooks PRO · Publicar: ficha de venta (para Amazon KDP, Hotmart o tu web), archivos (PDF, EPUB, Markdown, KDP), versiones del libro, notas y etiquetas.
import { useState } from 'react'
import { Copy, Download, ExternalLink, History, Trash2, Wand2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { fechaHora } from '@/lib/academy/cliente'
import { tuMano } from '@/lib/ebook/estudio/humanidad'
import { acaFetch } from '@/lib/academy/cliente'
import type { VentaLibro } from '@/lib/ebook/estudio/tipos'
import { boton, botonSec, campo, miles, tarjeta, type Ctx } from './ctx'

export default function Publicar({ ctx, irNegocio, duplicar, borrar }: { ctx: Ctx; irNegocio?: () => void; duplicar: () => void; borrar: () => void }) {
  const { libro } = ctx
  const esq = libro.esquema!, b = libro.brief, pro = libro.extras?.pro || {}, v: VentaLibro = pro.venta || {}
  const [nombreVersion, setNombreVersion] = useState('')
  const sv = (c: Partial<VentaLibro>) => ctx.editar({ pro: { venta: { ...v, ...c } } })
  const sinRedactar = libro.capitulos.some((c) => !c.redactado)

  // Sugerencia con lo que el libro YA dice (no usa IA ni inventa): título, y descripción con la contraportada, la promesa y los capítulos.
  const sugerir = () => {
    const caps = libro.capitulos.map((c, i) => `• ${c.titulo || esq.capitulos[i]?.titulo}`).join('\n')
    const d = [libro.extras?.contraportada, b.promesa,`Dentro encontrarás:\n${caps}`, b.publico && `Para: ${b.publico}.`, b.autor_nombre && `Por ${b.autor_nombre}${b.autor_titulo ? `, ${b.autor_titulo}` : ''}.`].filter(Boolean).join('\n\n')
    sv({ titulo_venta: v.titulo_venta || `${esq.titulo}${esq.subtitulo ? `: ${esq.subtitulo}` : ''}`.slice(0, 200), descripcion: v.descripcion || d.slice(0, 4000) })
  }
  const copiar = async (t: string, que: string) => { try { await navigator.clipboard.writeText(t); ctx.avisar(`${que} copiado.`) } catch { ctx.fallar('No se pudo copiar.') } }
  const bajarMd = async () => {
    try { const r = await acaFetch<{ texto: string; nombre: string }>(`/api/academy/ebooks-estudio/${libro.id}`, { body: { accion: 'markdown' } }); const u = URL.createObjectURL(new Blob([r.texto], { type: 'text/markdown;charset=utf-8' })); const a = document.createElement('a'); a.href = u; a.download = r.nombre; a.click(); URL.revokeObjectURL(u) } catch (e) { ctx.fallar((e as Error).message) }
  }
  const generar = async () => { const r = await ctx.post({ accion: 'generar' }, 'Generando los archivos'); if (r) ctx.avisar('Archivos listos y guardados en la Biblioteca.') }
  const claves = (v.palabras_clave || [])

  return (
    <div className="grid gap-4">
      <div className={`${tarjeta} grid gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Ficha de venta</h3><button className={botonSec} onClick={sugerir}><Wand2 size={13} />Rellenar con lo que ya dice el libro</button></div>
        <p className="text-xs text-text-muted">Lo que pegas en Amazon KDP, Hotmart o tu web. La sugerencia usa solo textos que ya están en el libro; la revisas y la afinas tú.</p>
        <label className="grid gap-1 text-xs text-text-muted">Título de venta<input className={campo} value={v.titulo_venta || ''} onChange={(e) => sv({ titulo_venta: e.target.value })} placeholder={esq.titulo} /></label>
        <label className="grid gap-1 text-xs text-text-muted"><span className="flex items-center justify-between">Descripción<span className="flex items-center gap-2"><span>{(v.descripcion || '').length} / 4000</span>{v.descripcion && <button className="text-accent" onClick={() => copiar(v.descripcion!, 'La descripción')}><Copy size={12} /></button>}</span></span><textarea className={campo} rows={9} maxLength={4000} value={v.descripcion || ''} onChange={(e) => sv({ descripcion: e.target.value })} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs text-text-muted"><span className="inline-flex items-center gap-1">Palabras clave (una por línea, máx. 7) <Ayuda termino="ebook_palabras_clave" /></span><textarea className={campo} rows={5} value={claves.join('\n')} onChange={(e) => sv({ palabras_clave: e.target.value.split('\n').slice(0, 7) })} onBlur={() => sv({ palabras_clave: claves.map((x) => x.trim()).filter(Boolean) })} placeholder={'cómo construir una casa\nguía para constructores'} /></label>
          <label className="grid gap-1 text-xs text-text-muted">Categorías de la tienda (una por línea, máx. 3)<textarea className={campo} rows={5} value={(v.categorias || []).join('\n')} onChange={(e) => sv({ categorias: e.target.value.split('\n').slice(0, 3) })} onBlur={() => sv({ categorias: (v.categorias || []).map((x) => x.trim()).filter(Boolean) })} placeholder="Arquitectura > Vivienda" /></label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs text-text-muted">Precio pensado (solo referencia; los precios reales se registran en Negocio)<input className={campo} value={v.precio || ''} onChange={(e) => sv({ precio: e.target.value })} placeholder="Ej.: $9,99" /></label>
          <label className="grid gap-1 text-xs text-text-muted">ISBN (si tienes)<input className={campo} value={v.isbn || ''} onChange={(e) => sv({ isbn: e.target.value })} /></label>
        </div>
      </div>

      <div className={tarjeta}>
        <h3 className="text-sm font-semibold">Archivos</h3>
        <p className="mb-3 mt-1 text-xs text-text-muted">{b.nivel >= 4 ? 'Premium genera: PDF de lectura, PDF 6×9 in para Amazon KDP, cubierta de tapa blanda, portada 2:3, mockup para anuncios, EPUB y Markdown.' : b.nivel === 3 ? 'Pro genera: PDF de lectura, EPUB y Markdown.' : 'Estándar genera: PDF de lectura y Markdown.'} No gastan IA. <Ayuda termino="ebook_epub" /></p>
        <div className="flex flex-wrap gap-2">
          <button className={boton} disabled={!!ctx.ocupado || sinRedactar} onClick={generar}>Generar archivos definitivos</button>
          <button className={botonSec} disabled={!!ctx.ocupado || libro.capitulos.every((c) => !c.redactado)} onClick={bajarMd}><Download size={13} />Bajar el texto en Markdown</button>
          <button className={botonSec} onClick={() => ctx.ir('diseno')}>Ver las páginas y la portada</button>
        </div>
        {sinRedactar && <p className="mt-2 text-xs text-amber-700">Faltan capítulos por redactar para generar los archivos definitivos.</p>}
        {libro.archivos?.length > 0 && (
          <ul className="mt-4 grid gap-1.5 text-sm">{libro.archivos.map((a) => <li key={a.clave}><a href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent underline">{a.nombre}<ExternalLink size={11} /></a> <span className="text-xs text-text-muted">{Math.round(a.bytes / 1024)} KB</span></li>)}</ul>
        )}
        {irNegocio && <div className="mt-4 border-t border-border pt-3"><p className="mb-2 text-xs text-text-muted">Cuando lo publiques en una tienda, regístralo en Negocio para medir ventas y ganancia.</p><button className={botonSec} onClick={irNegocio}>Ir a Negocio</button></div>}
      </div>

      <div className={tarjeta}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="inline-flex items-center gap-1 text-sm font-semibold"><History size={14} />Versiones <Ayuda termino="ebook_version" /></h3>
          <div className="flex gap-2"><input className={`${campo} !w-48`} placeholder="Nombre (opcional)" value={nombreVersion} onChange={(e) => setNombreVersion(e.target.value)} maxLength={60} /><button className={botonSec} disabled={!!ctx.ocupado} onClick={async () => { const r = await ctx.post({ accion: 'version_guardar', nombre: nombreVersion }, 'Guardando la versión'); if (r) { setNombreVersion(''); ctx.avisar('Versión guardada.') } }}>Guardar versión</button></div></div>
        {(pro.versiones || []).length === 0 ? <p className="mt-2 text-xs text-text-muted">Todavía no guardaste ninguna. Guarda una antes de rehacer capítulos o el esquema.</p> : (
          <ul className="mt-3 grid gap-1.5">{(pro.versiones || []).map((x) => (
            <li key={x.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"><span className="flex-1"><b>{x.nombre}</b> <span className="text-xs text-text-muted">· {fechaHora(x.fecha)} · {miles(x.palabras)} palabras · {x.capitulos.length} capítulos</span></span>
              <button className={botonSec} disabled={!!ctx.ocupado} onClick={async () => { if (!confirm(`¿Volver a «${x.nombre}»? El estado actual se guarda antes como «Antes de restaurar».`)) return; const r = await ctx.post({ accion: 'version_restaurar', version: x.id }, 'Restaurando la versión'); if (r) ctx.avisar('Versión restaurada.') }}>Restaurar</button>
              <button className="text-text-muted hover:text-red-600" title="Borrar versión" onClick={async () => { if (confirm('¿Borrar esta versión guardada?')) await ctx.post({ accion: 'version_borrar', version: x.id }, 'Borrando') }}><Trash2 size={13} /></button></li>))}</ul>
        )}
      </div>

      {(() => {
        const mano = tuMano(libro.capitulos)
        const sugerido = `Este libro fue escrito por ${b.autor_nombre || 'el autor'} a partir de su experiencia y sus datos propios, con asistencia de herramientas de inteligencia artificial para redactar y ordenar el texto, y editado y revisado por el autor.`
        return (
          <div className={`${tarjeta} grid gap-2`}>
            <h3 className="text-sm font-semibold">Declaración de uso de IA</h3>
            <p className="text-xs text-text-muted">Las tiendas piden decir si el contenido fue generado con IA (Amazon KDP lo exige al subir el libro: distingue «generado con IA» de «asistido con IA»). Decirlo no te perjudica; ocultarlo sí puede costarte la cuenta. {mano.sinBase ? '' : `Hoy ${mano.pct} % de los párrafos los escribiste o corregiste tú.`}</p>
            <textarea className={campo} rows={3} maxLength={1200} value={pro.declaracion?.texto ?? ''} onChange={(e) => ctx.editar({ pro: { declaracion: { texto: e.target.value } } })} placeholder={sugerido} />
            <div className="flex flex-wrap gap-2"><button className={botonSec} onClick={() => ctx.editar({ pro: { declaracion: { texto: sugerido } } })}>Usar el texto sugerido</button><button className={botonSec} onClick={() => copiar(pro.declaracion?.texto || sugerido, 'La declaración')}><Copy size={12} />Copiar</button></div>
          </div>
        )
      })()}

      <div className={`${tarjeta} grid gap-3`}>
        <h3 className="text-sm font-semibold">Notas y etiquetas</h3>
        <label className="grid gap-1 text-xs text-text-muted">Notas internas (no salen en el libro)<textarea className={campo} rows={4} maxLength={6000} value={pro.notas || ''} onChange={(e) => ctx.editar({ pro: { notas: e.target.value } })} placeholder="Ideas para la segunda edición, pendientes, dónde se vende…" /></label>
        <label className="grid gap-1 text-xs text-text-muted">Etiquetas para ordenar tu biblioteca (separadas por coma)<input className={campo} value={(pro.etiquetas || []).join(', ')} onChange={(e) => ctx.editar({ pro: { etiquetas: e.target.value.split(',').map((x) => x.trimStart()) } })} onBlur={() => ctx.editar({ pro: { etiquetas: (pro.etiquetas || []).map((x) => x.trim()).filter(Boolean) } })} placeholder="captación, 2026, kdp" /></label>
      </div>

      <div className={`${tarjeta} flex flex-wrap items-center justify-between gap-2`}>
        <div><h3 className="text-sm font-semibold">Este libro</h3><p className="text-xs text-text-muted">Duplicar crea una copia para probar otra versión del mismo libro (sin archivos ni versiones guardadas).</p></div>
        <div className="flex gap-2"><button className={botonSec} onClick={duplicar}>Duplicar libro</button><button className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600" onClick={borrar}><Trash2 size={13} />Borrar</button></div>
      </div>
    </div>
  )
}
