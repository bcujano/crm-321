// EPUB 3 del ebook (Premium): texto reflowable para Kindle/Amazon KDP, Apple Books y cualquier lector. Los gráficos del PDF se escriben aquí como
// listas y tablas (los lectores de ebook no respetan bien el SVG en línea). El contenido sale del mismo `ContenidoEbook` que el PDF.
import { contraste, mezclar } from '@/lib/vectorial/color'
import type { Look } from '@/lib/vectorial/estilos'
import { zip, type EntradaZip } from './zip'
import type { ContenidoEbook } from './tipos'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const dosDig = (n: number) => String(n).padStart(2, '0')
const horas = (h: number) => (h ? `${String(h).replace('.', ',')} h` : '')

export function crearEpub(c: ContenidoEbook, o: { look: Look; portadaPng: Buffer; autorFoto?: Buffer; idUnico: string }): Buffer {
  const { base } = c
  const acento = contraste(o.look.acento, '#ffffff') >= 3 ? o.look.acento : mezclar(o.look.acento, '#000000', 0.45)
  const suave = mezclar(o.look.acento, '#ffffff', 0.9)
  const fecha = new Date().toISOString().replace(/\.\d+Z$/, 'Z')
  const css = `body{font-family:Georgia,serif;line-height:1.5;margin:0 5%}h1{font-size:1.6em;line-height:1.2;margin:1.2em 0 .3em;color:#111}h2{font-size:1.05em;text-transform:uppercase;letter-spacing:.06em;color:${acento};margin:1.6em 0 .4em}
p{margin:.6em 0}.num{font-size:3em;font-weight:bold;color:${mezclar(o.look.acento, '#ffffff', 0.5)};margin:0;line-height:1}.meta{color:#6b7280;font-size:.85em}
.idea,.practica{background:${suave};border-left:4px solid ${o.look.acento};padding:.6em .9em;margin:1em 0;border-radius:3px}.idea b,.practica b{display:block;font-size:.75em;text-transform:uppercase;letter-spacing:.08em;color:${acento}}
.cifras{width:100%;border-collapse:separate;border-spacing:6px}.cifras td{background:${suave};text-align:center;padding:.5em;border-radius:5px}.cifras big{display:block;font-size:1.5em;font-weight:bold;color:${acento}}.cifras small{font-size:.7em;text-transform:uppercase;color:#6b7280}
ol.proceso{padding-left:1.4em}ol.proceso li{margin:.4em 0}ul.checks{list-style:none;padding-left:.2em}ul.checks li{margin:.3em 0}.cmp{width:100%;border-collapse:separate;border-spacing:6px}.cmp th{font-size:.75em;text-transform:uppercase;text-align:left;padding:.4em .6em}.cmp td{vertical-align:top;padding:.2em .6em;font-size:.92em}
.sin{background:#f3f4f6}.con{background:${suave}}.ejercicio{border:1.5px solid ${o.look.acento};border-radius:5px;padding:.6em .9em;margin:1em 0}.renglon{border-bottom:1px solid #cbd5e1;height:1.6em;margin:0}
.plantilla{width:100%;border-collapse:collapse;margin:1em 0}.plantilla th{background:${suave};text-align:left;padding:.5em .7em;color:${acento}}.plantilla td{border-bottom:1px solid #94a3b8;padding:1em .7em .2em;color:#6b7280;font-size:.85em}
blockquote{margin:1em 0;padding-left:1em;border-left:3px solid ${o.look.acento};font-style:italic}.centro{text-align:center}img.autor{width:7em;height:7em;border-radius:50%;object-fit:cover}.glos dt{font-weight:bold;color:${acento};margin-top:.8em}.glos dd{margin:0}
.cubierta{margin:0;padding:0;text-align:center}.cubierta img{max-width:100%;max-height:100vh}.cierre a{display:inline-block;margin:.4em .3em;padding:.5em 1em;border:1.5px solid ${o.look.acento};border-radius:4px;text-decoration:none;color:${acento}}`
  const pagina = (titulo: string, cuerpo: string, extra = '') => `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="es" xml:lang="es"><head><meta charset="utf-8"/><title>${esc(titulo)}</title><link rel="stylesheet" type="text/css" href="styles.css"/></head><body${extra}>${cuerpo}</body></html>`
  const lista = (xs: string[], cls = '') => (xs.length ? `<ul${cls ? ` class="${cls}"` : ''}>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')

  const paginas: { id: string; archivo: string; titulo: string; html: string; nav: boolean }[] = []
  if (c.introduccion) paginas.push({ id: 'intro', archivo: 'intro.xhtml', titulo: 'Bienvenida', nav: true, html: pagina('Bienvenida', `<h1>Bienvenida</h1>${c.introduccion.split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('')}${base.aprenderas.length ? `<h2>En este ebook</h2>${lista(base.aprenderas.slice(0, 6))}` : ''}`) })
  c.capitulos.forEach((k, i) => {
    const id = `cap${dosDig(i + 1)}`
    const cuerpo = [
      `<p class="num">${dosDig(i + 1)}</p><h1>${esc(k.titulo)}</h1><p class="meta">${esc([`Módulo ${i + 1} de ${c.capitulos.length}`, horas(k.horas)].filter(Boolean).join(' · '))}</p>`,
      `<table class="cifras"><tr><td><big>${k.horas ? String(k.horas).replace('.', ',') : '—'}</big><small>${k.horas === 1 ? 'hora' : 'horas'}</small></td><td><big>${k.temas.length}</big><small>${k.temas.length === 1 ? 'tema' : 'temas'}</small></td><td><big>${k.objetivos.length}</big><small>${k.objetivos.length === 1 ? 'objetivo' : 'objetivos'}</small></td></tr></table>`,
      k.idea_clave ? `<div class="idea"><b>Idea clave</b>${esc(k.idea_clave)}</div>` : '',
      k.resumen ? `<p>${esc(k.resumen)}</p>` : '',
      k.proceso?.length ? `<h2>Cómo se hace</h2><ol class="proceso">${k.proceso.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : '',
      k.objetivos.length ? `<h2>Lo que lograrás</h2>${lista(k.objetivos)}` : '',
      k.temas.length ? `<h2>Temas</h2>${lista(k.temas)}` : '',
      k.comparacion ? `<table class="cmp"><tr><th class="sin">Sin el método</th><th class="con">Con el método</th></tr><tr><td class="sin">${lista(k.comparacion.antes)}</td><td class="con">${lista(k.comparacion.despues)}</td></tr></table>` : '',
      k.practica ? `<div class="practica"><b>Práctica</b>${esc(k.practica)}</div>` : '',
      k.checklist?.length ? `<h2>Lista de verificación</h2><ul class="checks">${k.checklist.map((x) => `<li>☐ ${esc(x)}</li>`).join('')}</ul>` : '',
      k.ejercicio ? `<div class="ejercicio"><b>Ejercicio</b><p>${esc(k.ejercicio.consigna)}</p>${'<p class="renglon">&#160;</p>'.repeat(k.ejercicio.lineas)}</div>` : '',
      k.plantilla ? `<table class="plantilla"><tr><th>${esc(k.plantilla.titulo)}</th></tr>${k.plantilla.campos.map((x) => `<tr><td>${esc(x)}</td></tr>`).join('')}</table>` : '',
      k.reflexion ? `<h2>Para pensar</h2><blockquote>${esc(k.reflexion)}</blockquote>` : '',
    ].join('')
    paginas.push({ id, archivo: `${id}.xhtml`, titulo: `${dosDig(i + 1)} · ${k.titulo}`, nav: true, html: pagina(k.titulo, cuerpo) })
  })
  if (c.glosario?.length) paginas.push({ id: 'glosario', archivo: 'glosario.xhtml', titulo: 'Glosario', nav: true, html: pagina('Glosario', `<h1>Glosario</h1><dl class="glos">${c.glosario.map((g) => `<dt>${esc(g.termino)}</dt><dd>${esc(g.definicion)}</dd>`).join('')}</dl>`) })
  const ideas = c.capitulos.map((k, i) => (k.idea_clave ? `<div class="idea"><b>${dosDig(i + 1)}</b>${esc(k.idea_clave)}</div>` : '')).join('')
  const acciones = c.capitulos.map((k, i) => ({ i, t: k.titulo, a: k.checklist?.[0] || k.practica || '' })).filter((x) => x.a)
  paginas.push({ id: 'bonos', archivo: 'bonos.xhtml', titulo: 'Bonos', nav: true, html: pagina('Bonos', `<h1>Bonos</h1><h2>Bono 1 · Tarjeta de ideas clave</h2>${ideas}<h2>Bono 2 · Plan de acción</h2><ul class="checks">${acciones.map((x) => `<li>☐ <b>Paso ${x.i + 1} · ${esc(x.t)}.</b> ${esc(x.a)}</li>`).join('')}</ul>`) })
  paginas.push({ id: 'autor', archivo: 'autor.xhtml', titulo: 'Sobre el autor', nav: true, html: pagina('Sobre el autor', `<h1>Sobre el autor</h1>${o.autorFoto ? '<p class="centro"><img class="autor" src="autor.jpg" alt=""/></p>' : ''}<h2>${esc(base.autor.nombre)}</h2>${base.autor.titulo ? `<p class="meta">${esc(base.autor.titulo)}</p>` : ''}${base.autor.bio ? `<p>${esc(base.autor.bio)}</p>` : ''}<p class="meta">${esc(base.organizacion)}</p>`) })
  const wa = `https://wa.me/${base.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hola, leí el ebook «${base.titulo}» (ACA-${base.slug})`)}`
  paginas.push({ id: 'siguiente', archivo: 'siguiente.xhtml', titulo: 'Tu siguiente paso', nav: true, html: pagina('Tu siguiente paso', `<h1>Tu siguiente paso</h1><p>${esc(c.cierre || `Lo aprendido solo sirve si lo aplicas en tu negocio. Si quieres hacerlo con acompañamiento, ${base.organizacion} te ayuda a llevarlo a la práctica.`)}</p><p class="cierre"><a href="${esc(wa)}">Escríbenos por WhatsApp</a> <a href="${esc(base.url)}">Conoce el curso</a></p><p class="meta">© ${new Date().getFullYear()} ${esc(base.organizacion)}. Todos los derechos reservados.</p>`) })

  const portada = pagina(base.titulo, '<div class="cubierta"><img src="cover.png" alt="Portada"/></div>', ' epub:type="cover" class="cubierta"')
  const idLibro = `urn:uuid:${o.idUnico}`
  const archivos: EntradaZip[] = [
    { nombre: 'mimetype', datos: 'application/epub+zip', sinComprimir: true },
    { nombre: 'META-INF/container.xml', datos: '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>' },
    { nombre: 'OEBPS/styles.css', datos: css },
    { nombre: 'OEBPS/cover.png', datos: o.portadaPng },
    { nombre: 'OEBPS/cover.xhtml', datos: portada },
    ...(o.autorFoto ? [{ nombre: 'OEBPS/autor.jpg', datos: o.autorFoto }] : []),
    ...paginas.map((p) => ({ nombre: `OEBPS/${p.archivo}`, datos: p.html })),
  ]
  const nav = `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="es" xml:lang="es"><head><meta charset="utf-8"/><title>Contenido</title></head><body><nav epub:type="toc" id="toc"><h1>Contenido</h1><ol>${paginas.filter((p) => p.nav).map((p) => `<li><a href="${p.archivo}">${esc(p.titulo)}</a></li>`).join('')}</ol></nav></body></html>`
  archivos.push({ nombre: 'OEBPS/nav.xhtml', datos: nav })
  const opf = `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="es"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${idLibro}</dc:identifier><dc:title>${esc(base.titulo + (base.subtitulo ? ': ' + base.subtitulo : ''))}</dc:title><dc:language>es</dc:language><dc:creator>${esc(base.autor.nombre)}</dc:creator><dc:publisher>${esc(base.organizacion)}</dc:publisher><meta property="dcterms:modified">${fecha}</meta><meta name="cover" content="cover-img"/></metadata>`
    + `<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="styles.css" media-type="text/css"/><item id="cover-img" href="cover.png" media-type="image/png" properties="cover-image"/><item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>${o.autorFoto ? '<item id="autor-img" href="autor.jpg" media-type="image/jpeg"/>' : ''}${paginas.map((p) => `<item id="${p.id}" href="${p.archivo}" media-type="application/xhtml+xml"/>`).join('')}</manifest>`
    + `<spine><itemref idref="cover" linear="no"/><itemref idref="nav"/>${paginas.map((p) => `<itemref idref="${p.id}"/>`).join('')}</spine><guide><reference type="cover" title="Portada" href="cover.xhtml"/></guide></package>`
  archivos.push({ nombre: 'OEBPS/content.opf', datos: opf })
  return zip(archivos)
}
