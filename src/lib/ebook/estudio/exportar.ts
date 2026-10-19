// Estudio de ebooks: otros formatos del mismo libro. Markdown (para pegar en tu web, Substack, Notion…) y EPUB 3 (Kindle, Apple Books y cualquier lector).
// Salen del mismo contenido que el PDF; los gráficos se escriben como tablas porque los lectores de ebook no respetan bien el SVG.
import { contraste, mezclar } from '@/lib/vectorial/color'
import type { Look } from '@/lib/vectorial/estilos'
import { zip, type EntradaZip } from '../zip'
import type { MetaLibro } from './pdf'
import type { Bloque, Libro } from './tipos'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const dos = (n: number) => String(n).padStart(2, '0')
const num = (v: number) => (Math.abs(v) >= 1000 ? v.toLocaleString('es-EC') : String(v).replace('.', ','))

// ───────── Markdown
function mdBloque(b: Bloque): string {
  switch (b.t) {
    case 'p': return b.texto
    case 'h': return `### ${b.texto}`
    case 'lista': return b.items.map((x, i) => (b.numerada ? `${i + 1}. ${x}` : `- ${x}`)).join('\n')
    case 'destacado': return `> **${b.titulo || (b.tipo === 'cuidado' ? 'Ojo' : b.tipo === 'dato' ? 'Dato' : 'Idea')}.** ${b.texto}`
    case 'cita': return `> ${b.texto}${b.autor ? `\n>\n> — ${b.autor}` : ''}`
    case 'cifras': return b.items.map((c) => `- **${c.valor}** ${c.etiqueta}${c.fuente ? ` _(${c.fuente})_` : ''}`).join('\n')
    case 'grafico': return `**${b.titulo}**${b.unidad ? ` (${b.unidad})` : ''}\n\n| | |\n|---|---|\n${b.datos.map((d) => `| ${d.etiqueta} | ${num(d.valor)} |`).join('\n')}\n\n_Fuente: ${b.fuente}_`
    case 'tabla': return `${b.titulo ? `**${b.titulo}**\n\n` : ''}| ${b.columnas.join(' | ')} |\n|${b.columnas.map(() => '---').join('|')}|\n${b.filas.map((f) => `| ${f.join(' | ')} |`).join('\n')}${b.fuente ? `\n\n_Fuente: ${b.fuente}_` : ''}`
    case 'caso': return `**${b.tipo === 'real' ? 'Caso real' : 'Caso ilustrativo'} · ${b.titulo}**\n\n- **Contexto:** ${b.contexto}\n- **Qué se hizo:** ${b.accion}\n- **Resultado:** ${b.resultado}\n- **Aprendizaje:** ${b.aprendizaje}`
    case 'pasos': return `${b.titulo ? `**${b.titulo}**\n\n` : ''}${b.items.map((x, i) => `${i + 1}. ${x}`).join('\n')}`
    case 'ejercicio': return `**Ejercicio.** ${b.consigna}`
    case 'checklist': return b.items.map((x) => `- [ ] ${x}`).join('\n')
    case 'imagen': return `![${b.pie || ''}](${b.url})`
    case 'boton': return `[${b.texto}](${b.url})`
  }
}

export function aMarkdown(libro: Libro, meta: MetaLibro): string {
  const e = libro.esquema, p: string[] = [`# ${e.titulo}`]
  if (e.subtitulo) p.push(`_${e.subtitulo}_`)
  p.push(`**${meta.autor.nombre}**${meta.autor.titulo ? ` · ${meta.autor.titulo}` : ''}`)
  if (libro.introduccion) p.push('## Bienvenida', libro.introduccion)
  libro.capitulos.forEach((c, i) => {
    p.push(`## ${dos(i + 1)} · ${c.titulo}`)
    if (c.imagen_url) p.push(`![](${c.imagen_url})`)
    if (c.bajada) p.push(`_${c.bajada}_`)
    for (const b of c.bloques) p.push(mdBloque(b))
  })
  if (libro.cierre) p.push('## Para cerrar', libro.cierre)
  if (libro.glosario?.length) p.push('## Glosario', libro.glosario.map((g) => `- **${g.termino}:** ${g.definicion}`).join('\n'))
  if (libro.fuentes.length) p.push('## Fuentes', libro.fuentes.map((f) => `- ${f.texto} — ${f.url}`).join('\n'))
  p.push('## Sobre el autor', `**${meta.autor.nombre}**${meta.autor.titulo ? ` · ${meta.autor.titulo}` : ''}${meta.autor.bio ? `\n\n${meta.autor.bio}` : ''}`)
  return p.join('\n\n') + '\n'
}

// ───────── EPUB
function xBloque(b: Bloque): string {
  switch (b.t) {
    case 'p': return `<p>${esc(b.texto)}</p>`
    case 'h': return `<h2>${esc(b.texto)}</h2>`
    case 'lista': return `<${b.numerada ? 'ol' : 'ul'}>${b.items.map((x) => `<li>${esc(x)}</li>`).join('')}</${b.numerada ? 'ol' : 'ul'}>`
    case 'destacado': return `<div class="idea"><b>${esc(b.titulo || (b.tipo === 'cuidado' ? 'Ojo' : b.tipo === 'dato' ? 'Dato' : 'Idea'))}</b>${esc(b.texto)}</div>`
    case 'cita': return `<blockquote>${esc(b.texto)}${b.autor ? `<br/>— ${esc(b.autor)}` : ''}</blockquote>`
    case 'cifras': return `<table class="cifras"><tr>${b.items.map((c) => `<td><big>${esc(c.valor)}</big><small>${esc(c.etiqueta)}</small></td>`).join('')}</tr></table>`
    case 'grafico': return `<h2>${esc(b.titulo)}</h2><table class="cmp"><tr><th>${esc(b.unidad || 'Valor')}</th><th></th></tr>${b.datos.map((d) => `<tr><td>${esc(d.etiqueta)}</td><td>${esc(num(d.valor))}</td></tr>`).join('')}</table><p class="meta">Fuente: ${esc(b.fuente)}</p>`
    case 'tabla': return `${b.titulo ? `<h2>${esc(b.titulo)}</h2>` : ''}<table class="cmp"><tr>${b.columnas.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${b.filas.map((f) => `<tr>${f.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>${b.fuente ? `<p class="meta">Fuente: ${esc(b.fuente)}</p>` : ''}`
    case 'caso': return `<div class="idea"><b>${b.tipo === 'real' ? 'Caso real' : 'Caso ilustrativo'} · ${esc(b.titulo)}</b><p>${esc(b.contexto)}</p><p>${esc(b.accion)}</p><p>${esc(b.resultado)}</p><p><i>${esc(b.aprendizaje)}</i></p></div>`
    case 'pasos': return `${b.titulo ? `<h2>${esc(b.titulo)}</h2>` : ''}<ol>${b.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`
    case 'ejercicio': return `<div class="ejercicio"><b>Ejercicio</b><p>${esc(b.consigna)}</p>${'<p class="renglon">&#160;</p>'.repeat(Math.min(6, b.lineas))}</div>`
    case 'checklist': return `<ul class="checks">${b.items.map((x) => `<li>☐ ${esc(x)}</li>`).join('')}</ul>`
    case 'imagen': return /^https:\/\//.test(b.url) ? `<p class="meta">${esc(b.pie || 'Imagen')}</p>` : ''
    case 'boton': return /^https:\/\//.test(b.url) ? `<p class="centro"><a href="${esc(b.url)}">${esc(b.texto)}</a></p>` : ''
  }
}

export function crearEpubLibro(libro: Libro, meta: MetaLibro, o: { look: Look; portadaPng: Buffer; imagenes?: (Buffer | undefined)[]; idUnico: string }): Buffer {
  const e = libro.esquema, acento = contraste(o.look.acento, '#ffffff') >= 3 ? o.look.acento : mezclar(o.look.acento, '#000000', 0.45), suave = mezclar(o.look.acento, '#ffffff', 0.9)
  const css = `body{font-family:Georgia,serif;line-height:1.55;margin:0 5%}h1{font-size:1.6em;line-height:1.2;margin:1.2em 0 .3em;color:#111}h2{font-size:1.1em;color:${acento};margin:1.4em 0 .4em}
p{margin:.6em 0}.num{font-size:3em;font-weight:bold;color:${mezclar(o.look.acento, '#ffffff', 0.5)};margin:0;line-height:1}.meta{color:#6b7280;font-size:.85em}.baj{font-style:italic;color:#4b5563}
.idea{background:${suave};border-left:4px solid ${o.look.acento};padding:.6em .9em;margin:1em 0;border-radius:3px}.idea b{display:block;font-size:.75em;text-transform:uppercase;letter-spacing:.08em;color:${acento}}
.cifras{width:100%;border-collapse:separate;border-spacing:6px}.cifras td{background:${suave};text-align:center;padding:.5em;border-radius:5px}.cifras big{display:block;font-size:1.5em;font-weight:bold;color:${acento}}.cifras small{font-size:.7em;text-transform:uppercase;color:#6b7280}
ul.checks{list-style:none;padding-left:.2em}.cmp{width:100%;border-collapse:collapse;margin:.8em 0}.cmp th{font-size:.75em;text-transform:uppercase;text-align:left;padding:.4em .6em;background:${suave}}.cmp td{vertical-align:top;padding:.3em .6em;border-bottom:1px solid #e5e7eb;font-size:.92em}
.ejercicio{border:1.5px solid ${o.look.acento};border-radius:5px;padding:.6em .9em;margin:1em 0}.renglon{border-bottom:1px solid #cbd5e1;height:1.6em;margin:0}blockquote{margin:1em 0;padding-left:1em;border-left:3px solid ${o.look.acento};font-style:italic}
.glos dt{font-weight:bold;color:${acento};margin-top:.8em}.glos dd{margin:0}.cubierta{margin:0;padding:0;text-align:center}.cubierta img{max-width:100%;max-height:100vh}img.cap{max-width:100%;border-radius:4px}`
  const pag = (t: string, cuerpo: string, extra = '') => `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="es" xml:lang="es"><head><meta charset="utf-8"/><title>${esc(t)}</title><link rel="stylesheet" type="text/css" href="styles.css"/></head><body${extra}>${cuerpo}</body></html>`
  const parr = (t: string) => t.split(/\n+/).filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('')
  const paginas: { id: string; archivo: string; titulo: string; html: string }[] = []
  const imgs: EntradaZip[] = []
  if (libro.introduccion) paginas.push({ id: 'intro', archivo: 'intro.xhtml', titulo: 'Bienvenida', html: pag('Bienvenida', `<h1>Bienvenida</h1>${parr(libro.introduccion)}`) })
  libro.capitulos.forEach((c, i) => {
    const im = o.imagenes?.[i]
    if (im) imgs.push({ nombre: `OEBPS/cap${dos(i + 1)}.png`, datos: im })
    paginas.push({ id: `cap${dos(i + 1)}`, archivo: `cap${dos(i + 1)}.xhtml`, titulo: `${dos(i + 1)} · ${c.titulo}`, html: pag(c.titulo, `<p class="num">${dos(i + 1)}</p><h1>${esc(c.titulo)}</h1>${c.bajada ? `<p class="baj">${esc(c.bajada)}</p>` : ''}${im ? `<p><img class="cap" src="cap${dos(i + 1)}.png" alt=""/></p>` : ''}${c.bloques.map(xBloque).join('')}`) })
  })
  if (libro.cierre) paginas.push({ id: 'cierre', archivo: 'cierre.xhtml', titulo: 'Para cerrar', html: pag('Para cerrar', `<h1>Para cerrar</h1>${parr(libro.cierre)}`) })
  if (libro.glosario?.length) paginas.push({ id: 'glosario', archivo: 'glosario.xhtml', titulo: 'Glosario', html: pag('Glosario', `<h1>Glosario</h1><dl class="glos">${libro.glosario.map((g) => `<dt>${esc(g.termino)}</dt><dd>${esc(g.definicion)}</dd>`).join('')}</dl>`) })
  if (libro.fuentes.length) paginas.push({ id: 'fuentes', archivo: 'fuentes.xhtml', titulo: 'Fuentes', html: pag('Fuentes', `<h1>Fuentes</h1><ul>${libro.fuentes.map((f) => `<li>${esc(f.texto)} — <a href="${esc(f.url)}">${esc(f.url)}</a></li>`).join('')}</ul>`) })
  paginas.push({ id: 'autor', archivo: 'autor.xhtml', titulo: 'Sobre el autor', html: pag('Sobre el autor', `<h1>Sobre el autor</h1><h2>${esc(meta.autor.nombre)}</h2>${meta.autor.titulo ? `<p class="meta">${esc(meta.autor.titulo)}</p>` : ''}${meta.autor.bio ? `<p>${esc(meta.autor.bio)}</p>` : ''}<p class="meta">© ${new Date().getFullYear()} ${esc(meta.organizacion)}. Todos los derechos reservados.</p>`) })
  const fecha = new Date().toISOString().replace(/\.\d+Z$/, 'Z')
  const nav = `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="es" xml:lang="es"><head><meta charset="utf-8"/><title>Contenido</title></head><body><nav epub:type="toc" id="toc"><h1>Contenido</h1><ol>${paginas.map((p) => `<li><a href="${p.archivo}">${esc(p.titulo)}</a></li>`).join('')}</ol></nav></body></html>`
  const opf = `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="es"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:uuid:${o.idUnico}</dc:identifier><dc:title>${esc(e.titulo + (e.subtitulo ? ': ' + e.subtitulo : ''))}</dc:title><dc:language>es</dc:language><dc:creator>${esc(meta.autor.nombre)}</dc:creator><dc:publisher>${esc(meta.organizacion)}</dc:publisher><meta property="dcterms:modified">${fecha}</meta><meta name="cover" content="cover-img"/></metadata>`
    + `<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="styles.css" media-type="text/css"/><item id="cover-img" href="cover.png" media-type="image/png" properties="cover-image"/><item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>${imgs.map((im, k) => `<item id="img${k}" href="${im.nombre.replace('OEBPS/', '')}" media-type="image/png"/>`).join('')}${paginas.map((p) => `<item id="${p.id}" href="${p.archivo}" media-type="application/xhtml+xml"/>`).join('')}</manifest>`
    + `<spine><itemref idref="cover" linear="no"/><itemref idref="nav"/>${paginas.map((p) => `<itemref idref="${p.id}"/>`).join('')}</spine><guide><reference type="cover" title="Portada" href="cover.xhtml"/></guide></package>`
  return zip([
    { nombre: 'mimetype', datos: 'application/epub+zip', sinComprimir: true },
    { nombre: 'META-INF/container.xml', datos: '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>' },
    { nombre: 'OEBPS/styles.css', datos: css }, { nombre: 'OEBPS/cover.png', datos: o.portadaPng },
    { nombre: 'OEBPS/cover.xhtml', datos: pag(e.titulo, '<div class="cubierta"><img src="cover.png" alt="Portada"/></div>', ' epub:type="cover" class="cubierta"') },
    ...imgs, ...paginas.map((p) => ({ nombre: `OEBPS/${p.archivo}`, datos: p.html })), { nombre: 'OEBPS/nav.xhtml', datos: nav }, { nombre: 'OEBPS/content.opf', datos: opf },
  ])
}
