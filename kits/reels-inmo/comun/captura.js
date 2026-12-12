/* Captura de cuadros para la versión A: dibuja la composición del Estudio (DOM + GSAP) en un canvas, cuadro por cuadro, sin grabar la pantalla.
   Cada cuadro es el DOM de las escenas visibles, serializado dentro de un SVG (foreignObject) con las letras y las fotos incrustadas. */
(function (raiz) {
  'use strict'
  var fuentesCss = ''

  function aBase64(buf) {
    var b = new Uint8Array(buf), s = '', n = 0x8000
    for (var i = 0; i < b.length; i += n) s += String.fromCharCode.apply(null, b.subarray(i, i + n))
    return btoa(s)
  }
  function blobADataUrl(blob) {
    return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result) }; r.onerror = no; r.readAsDataURL(blob) })
  }

  /* Baja las letras de Google Fonts y las deja como data: URI (un SVG-imagen no puede pedir recursos de afuera). */
  async function prepararFuentes(familias) {
    var url = 'https://fonts.googleapis.com/css2?' + (familias || ['Archivo+Black', 'Inter:wght@400;800']).map(function (f) { return 'family=' + f }).join('&') + '&display=block'
    var css = await (await fetch(url)).text()
    var bloques = css.match(/@font-face\s*{[^}]*}/g) || []
    var salida = []
    for (var i = 0; i < bloques.length; i++) {
      var b = bloques[i], m = b.match(/url\((https:[^)]+)\)/)
      if (!m) continue
      var sub = (b.match(/\/\*\s*([a-z-]+)\s*\*\//) || [])[1]
      var r = await fetch(m[1]); var buf = await r.arrayBuffer()
      salida.push(b.replace(m[0], 'url(data:font/woff2;base64,' + aBase64(buf) + ')'))
    }
    fuentesCss = salida.join('\n')
    return fuentesCss.length
  }

  /* Fotos → JPEG reducido en data: URI (pesan menos en cada cuadro). */
  async function fotoReducida(archivo, ancho) {
    var bmp = await createImageBitmap(archivo)
    var esc = Math.min(1, (ancho || 1200) / bmp.width), w = Math.round(bmp.width * esc), h = Math.round(bmp.height * esc)
    var c = document.createElement('canvas'); c.width = w; c.height = h
    c.getContext('2d').drawImage(bmp, 0, 0, w, h)
    var blob = await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.82) })
    return blobADataUrl(blob)
  }

  var ser = new XMLSerializer()
  /* Dibuja el instante t en el canvas (1080×1920). `estudio` = window.Estudio, `tl` = timeline, `P` = datos. */
  async function cuadro(contenedor, estudio, tl, P, t, ctx) {
    tl.seek(t, false)
    estudio.mostrarEn(contenedor, P, t)
    var visibles = [], els = contenedor.querySelectorAll('.esc')
    for (var i = 0; i < els.length; i++) if (els[i].style.display !== 'none') visibles.push(ser.serializeToString(els[i]))
    var xhtml = '<div xmlns="http://www.w3.org/1999/xhtml" id="root" style="position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden;font-family:\'Archivo Black\',\'Inter\',sans-serif;background:#000">' + visibles.join('') + '</div>'
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><defs><style>' + fuentesCss + estudio.CSS.replace(/html,body\{[^}]*\}/, '') + '</style></defs><foreignObject x="0" y="0" width="1080" height="1920">' + xhtml + '</foreignObject></svg>'
    var img = new Image()
    img.decoding = 'sync'
    var cargado = new Promise(function (ok, no) { img.onload = ok; img.onerror = function () { no(new Error('No se pudo dibujar el cuadro')) } })
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    await cargado
    ctx.clearRect(0, 0, 1080, 1920)
    ctx.drawImage(img, 0, 0)
  }

  raiz.Captura = { prepararFuentes: prepararFuentes, fotoReducida: fotoReducida, cuadro: cuadro }
})(window)
