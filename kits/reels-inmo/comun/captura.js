/* Captura de cuadros para el armador: carga la composición que escribió Claude (HTML + GSAP, contrato de HyperFrames) en un iframe,
   la mueve al segundo exacto y la dibuja en un canvas, cuadro por cuadro, sin grabar la pantalla.
   Cada cuadro es el DOM de los planos visibles serializado dentro de un SVG (foreignObject) con las letras y las fotos incrustadas. */
(function (raiz) {
  'use strict'
  var fuentesCss = ''
  var FAMILIAS = { Inter: 'Inter:wght@400;700;800;900', Oswald: 'Oswald:wght@400;700', 'Archivo Black': 'Archivo+Black', 'League Gothic': 'League+Gothic', Montserrat: 'Montserrat:wght@400;700;800;900',
    Outfit: 'Outfit:wght@400;700;900', Nunito: 'Nunito:wght@400;700;900', Poppins: 'Poppins:wght@400;700;900', Roboto: 'Roboto:wght@400;700;900', 'Open Sans': 'Open+Sans:wght@400;700;800', Lato: 'Lato:wght@400;700;900',
    'EB Garamond': 'EB+Garamond:wght@400;700', 'Playfair Display': 'Playfair+Display:wght@400;700;900', 'Space Mono': 'Space+Mono:wght@400;700', 'IBM Plex Mono': 'IBM+Plex+Mono:wght@400;700',
    'JetBrains Mono': 'JetBrains+Mono:wght@400;700', 'Source Code Pro': 'Source+Code+Pro:wght@400;700' }

  function aBase64(buf) { var b = new Uint8Array(buf), s = '', n = 0x8000; for (var i = 0; i < b.length; i += n) s += String.fromCharCode.apply(null, b.subarray(i, i + n)); return btoa(s) }
  function blobADataUrl(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result) }; r.onerror = no; r.readAsDataURL(blob) }) }
  function familiasDe(html) { return Object.keys(FAMILIAS).filter(function (f) { return html.indexOf(f) >= 0 }) }
  function linkFuentes(html) {
    var f = familiasDe(html); if (!f.length) f = ['Inter']
    return 'https://fonts.googleapis.com/css2?' + f.map(function (x) { return 'family=' + FAMILIAS[x] }).join('&') + '&display=block'
  }

  /* Baja las letras que usa la composición y las deja como data: URI (un SVG-imagen no puede pedir recursos de afuera). */
  async function prepararFuentes(html) {
    var css = await (await fetch(linkFuentes(html))).text(), bloques = css.match(/@font-face\s*{[^}]*}/g) || [], salida = []
    for (var i = 0; i < bloques.length; i++) {
      var b = bloques[i], m = b.match(/url\((https:[^)]+)\)/); if (!m) continue
      var buf = await (await fetch(m[1])).arrayBuffer()
      salida.push(b.replace(m[0], 'url(data:font/woff2;base64,' + aBase64(buf) + ')'))
    }
    fuentesCss = salida.join('\n')
    return fuentesCss.length
  }

  /* Foto → JPEG reducido en data: URI (pesa menos en cada cuadro). */
  async function fotoReducida(archivo, ancho) {
    var bmp = await createImageBitmap(archivo), esc = Math.min(1, (ancho || 1400) / bmp.width), w = Math.round(bmp.width * esc), h = Math.round(bmp.height * esc)
    var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h)
    return blobADataUrl(await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.84) }))
  }

  /* Prepara el HTML de la composición: fotos incrustadas, enlace a las letras y la medida del lienzo. */
  function prepararHtml(html, fotos) {
    (fotos || []).forEach(function (f, i) {
      html = html.split('assets/foto' + i + '.jpg').join(f).split('assets/foto' + i + '.jpeg').join(f).split('assets/foto' + i + '.png').join(f).split('assets/foto' + i + '.webp').join(f)
    })
    var link = '<link rel="stylesheet" href="' + linkFuentes(html) + '">'
    return html.indexOf('</head>') >= 0 ? html.replace('</head>', link + '</head>') : link + html
  }

  /* Abre la composición en un iframe oculto y devuelve {win, doc, tl, raiz, total}. */
  async function abrir(html, fotos, contenedor) {
    var ifr = document.createElement('iframe')
    ifr.style.cssText = 'position:fixed;left:-6000px;top:0;width:1080px;height:1920px;border:0'
    ifr.setAttribute('scrolling', 'no')
    contenedor.appendChild(ifr)
    var listo = new Promise(function (ok) { ifr.addEventListener('load', ok, { once: true }) })
    ifr.srcdoc = prepararHtml(html, fotos)
    await listo
    var w = ifr.contentWindow, d = ifr.contentDocument
    for (var i = 0; i < 60 && !(w.__timelines && w.__timelines.main); i++) await new Promise(function (r) { setTimeout(r, 100) })
    if (!(w.__timelines && w.__timelines.main)) { ifr.remove(); throw new Error('La composición no registró su timeline (window.__timelines["main"]).') }
    try { await d.fonts.ready } catch (e) {}
    var r = d.querySelector('[data-composition-id]') || d.getElementById('root')
    if (!r) { ifr.remove(); throw new Error('La composición no tiene la raíz data-composition-id.') }
    return { ifr: ifr, win: w, doc: d, tl: w.__timelines.main, raiz: r, total: Number(r.getAttribute('data-duration')) || w.__timelines.main.duration() }
  }

  /* Subtítulos sincronizados con la voz: grupos de hasta 3 palabras, la palabra activa en el acento, sin pisarse entre grupos. */
  function subtitulos(c, voz, acento, y) {
    var doc = c.doc, tl = c.tl, gsapw = c.win.gsap
    acento = acento || '#FFD23F'; y = y || 1190
    var st = doc.createElement('style')
    st.textContent = '#caps{position:absolute;left:0;top:' + y + 'px;width:1080px;height:140px;z-index:50}.cg{position:absolute;left:0;top:20px;width:1080px;text-align:center;opacity:0}' +
      ".cw{display:inline-block;font-family:'Oswald';font-weight:700;font-size:80px;text-transform:uppercase;color:#fff;background:rgba(0,0,0,.84);padding:6px 20px 2px;margin:0 3px;border-radius:14px}"
    doc.head.appendChild(st)
    var caps = doc.createElement('div'); caps.id = 'caps'; c.raiz.appendChild(caps)
    var grupos = []
    voz.escenas.forEach(function (e) {
      var g = []
      ;(e.palabras || []).forEach(function (w) { if (g.length >= 3) { grupos.push(g); g = [] } g.push(w); if (/[.?!]$/.test(w.p)) { grupos.push(g); g = [] } })
      if (g.length) grupos.push(g)
    })
    grupos.forEach(function (g, gi) {
      var ini = Math.max(0.12, g[0].ini - 0.05), fin = g[g.length - 1].fin + 0.28
      if (gi + 1 < grupos.length) fin = Math.min(fin, Math.max(grupos[gi + 1][0].ini - 0.08, g[g.length - 1].fin + 0.05), Math.max(0.12, grupos[gi + 1][0].ini - 0.05))
      var d = doc.createElement('div'); d.className = 'cg'; d.id = 'c' + gi
      d.innerHTML = g.map(function (w, k) { return '<span class="cw" id="c' + gi + 'w' + k + '">' + String(w.p).toUpperCase().replace(/[&<>]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m] }) + '</span> ' }).join('')
      caps.appendChild(d)
      tl.set('#c' + gi, { opacity: 1 }, ini)
      tl.fromTo('#c' + gi, { y: 14, filter: 'blur(6px)' }, { y: 0, filter: 'blur(0px)', duration: 0.14, ease: 'power4.out' }, ini)
      g.forEach(function (w, k) { tl.set('#c' + gi + 'w' + k, { color: acento }, w.ini); tl.set('#c' + gi + 'w' + k, { color: '#FFFFFF' }, w.fin) })
      tl.to('#c' + gi, { opacity: 0, duration: 0.1, ease: 'power2.in' }, fin - 0.1)
      tl.set('#c' + gi, { opacity: 0, visibility: 'hidden' }, fin)
    })
    return grupos.length
  }

  var ser = new XMLSerializer()
  function ponerEn(c, t) {
    c.tl.seek(t, false)
    var clips = c.doc.querySelectorAll('.clip')
    for (var i = 0; i < clips.length; i++) {
      var s = parseFloat(clips[i].getAttribute('data-start')), d = parseFloat(clips[i].getAttribute('data-duration'))
      if (isFinite(s) && isFinite(d)) clips[i].style.display = (t >= s - 0.001 && t < s + d + 0.001) ? '' : 'none'
    }
  }

  /* Dibuja el instante t en el canvas (1080×1920). */
  async function cuadro(c, t, ctx) {
    ponerEn(c, t)
    var estilos = ''; c.doc.querySelectorAll('style').forEach(function (s) { estilos += s.textContent + '\n' })
    var xhtml = ser.serializeToString(c.raiz)
    var base = 'html,body{margin:0}'
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><defs><style>' + fuentesCss + base + estilos.replace(/<\/?style>/g, '') + '</style></defs>' +
      '<foreignObject x="0" y="0" width="1080" height="1920"><div xmlns="http://www.w3.org/1999/xhtml" style="position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden;background:#000">' + xhtml + '</div></foreignObject></svg>'
    var img = new Image(); img.decoding = 'sync'
    var cargado = new Promise(function (ok, no) { img.onload = ok; img.onerror = function () { no(new Error('No se pudo dibujar el cuadro')) } })
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    await cargado
    ctx.clearRect(0, 0, 1080, 1920); ctx.drawImage(img, 0, 0)
  }

  /* Revisión automática: lo que un director mediría. Devuelve una lista de hallazgos en palabras. */
  async function revisar(c, ctxPrueba, voz) {
    var hallazgos = [], paso = 0.5, total = c.total
    var peque = document.createElement('canvas'); peque.width = 54; peque.height = 96; var pc = peque.getContext('2d', { willReadFrequently: true })
    var ant = null, quietoDesde = null
    for (var t = 0.05; t < total; t += paso) {
      ponerEn(c, t)
      var vis = []; c.doc.querySelectorAll('[data-composition-id] *').forEach(function (el) {
        if (el.closest('#caps') || el.children.length > 0 && !/^(SPAN|B|I|DIV)$/.test(el.tagName)) return
        var tx = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim() }).map(function (n) { return n.textContent.trim() }).join(' ')
        if (!tx) return
        var cs = c.win.getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return
        var op = 1, p = el; while (p && p !== c.doc.body) { op *= parseFloat(c.win.getComputedStyle(p).opacity); if (c.win.getComputedStyle(p).display === 'none') { op = 0; break } p = p.parentElement }
        if (op < 0.6) return
        var r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2
        if (cx < 0 || cx > 1080 || cy < 0 || cy > 1920) return                       // fuera del cuadro: es una salida o una entrada, no un defecto
        vis.push({ tx: tx.slice(0, 28), x: r.left, y: r.top, w: r.width, h: r.height, fs: parseFloat(cs.fontSize), libre: !!el.closest('[data-layout-allow-overlap]'), clip: el.closest('.clip') })
      })
      vis.forEach(function (v) {
        if (v.x < -4 || v.x + v.w > 1084) hallazgos.push('t=' + t.toFixed(1) + ' s · «' + v.tx + '» se sale del cuadro por los lados → acórtalo o redúcelo')
        else if (v.y < 160 && v.fs >= 30) hallazgos.push('t=' + t.toFixed(1) + ' s · «' + v.tx + '» invade los 168 px de arriba que tapa la app → bájalo')
        else if (v.y + v.h > 1335 && v.y < 1180) hallazgos.push('t=' + t.toFixed(1) + ' s · «' + v.tx + '» llega a la banda de subtítulos (y 1190–1330) → súbelo o acórtalo')
        if (v.fs > 0 && v.fs < 28) hallazgos.push('t=' + t.toFixed(1) + ' s · «' + v.tx + '» mide ' + Math.round(v.fs) + ' px: no se lee en el celular (mínimo 28 px)')
      })
      for (var i = 0; i < vis.length; i++) for (var j = i + 1; j < vis.length; j++) {
        var a = vis[i], b = vis[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
        if (a.clip === b.clip && !a.libre && !b.libre && a.fs >= 40 && b.fs >= 40 && ox > 0 && oy > 0 && ox * oy > 0.6 * Math.min(a.w * a.h, b.w * b.h) && a.tx !== b.tx) hallazgos.push('t=' + t.toFixed(1) + ' s · «' + a.tx + '» y «' + b.tx + '» se encimen → sepáralos (si es un sello a propósito, ponle data-layout-allow-overlap)')
      }
      await cuadro(c, t, ctxPrueba)
      pc.drawImage(ctxPrueba.canvas, 0, 0, 54, 96)
      var d = pc.getImageData(0, 0, 54, 96).data, dif = 0
      if (ant) { for (var k = 0; k < d.length; k += 4) dif += Math.abs(d[k] - ant[k]) + Math.abs(d[k + 1] - ant[k + 1]) + Math.abs(d[k + 2] - ant[k + 2]); dif /= (54 * 96 * 3) }
      else dif = 99
      ant = Uint8ClampedArray.from(d)
      if (dif < 0.35 && t < total - 3.2) { if (quietoDesde == null) quietoDesde = t } else { if (quietoDesde != null && t - quietoDesde >= 1.0) hallazgos.push('t=' + quietoDesde.toFixed(1) + ' s · ' + (t - quietoDesde).toFixed(1) + ' s sin cambio visible → agrega ahí una acción grande (sello, corte, cámara)'); quietoDesde = null }
    }
    // cuadro 0 vacío
    ponerEn(c, 0.0); await cuadro(c, 0.0, ctxPrueba)
    var z = ctxPrueba.getImageData(0, 200, 1080, 1100).data, claros = 0, oscuros = 0
    for (var q = 0; q < z.length; q += 400) { var l = z[q] + z[q + 1] + z[q + 2]; if (l > 700) claros++; if (l < 40) oscuros++ }
    if (oscuros > 0.92 * (z.length / 400)) hallazgos.push('t=0 s · el primer cuadro está casi negro → el gancho debe verse ya en el cuadro 0 (es la miniatura)')
    // mismo hallazgo en varios instantes → un solo renglón con su rango de tiempo
    var grupos = {}, orden = []
    hallazgos.forEach(function (h) { var m = h.match(/^t=([\d.]+) s · (.*)$/); if (!m) { if (!grupos[h]) { grupos[h] = [0, 0, h]; orden.push(h) } return } var k = m[2]; if (!grupos[k]) { grupos[k] = [+m[1], +m[1], k]; orden.push(k) } else grupos[k][1] = +m[1] })
    return orden.map(function (k) { var g = grupos[k]; return g[2] === k && !/^t=/.test(k) && g[0] === 0 && g[1] === 0 && k.indexOf('t=0 s') === 0 ? k : (g[0] === g[1] ? 't=' + g[0].toFixed(1) + ' s · ' + k : 't=' + g[0].toFixed(1) + '–' + g[1].toFixed(1) + ' s · ' + k) }).slice(0, 25)
  }

  raiz.Captura = { prepararFuentes: prepararFuentes, fotoReducida: fotoReducida, abrir: abrir, subtitulos: subtitulos, cuadro: cuadro, revisar: revisar, ponerEn: ponerEn }
})(window)
