/* Reels Inmo IA · motor de motion graphics (licencia de uso personal: ver Licencia.txt; no se revende ni se redistribuye).
 * Un solo escenario y una cámara; cada fotograma es una función pura del tiempo t (segundos), con las curvas de GSAP.
 * Lo usan el armador del navegador (versión A) y la composición de HyperFrames (versión B).
 * datos = { estilo: 'plano'|'recorrido'|'cifras'|'comparativa', acento, escenas: [{ tipo: 'gancho'|'escena'|'cierre', texto, ini, fin, marcas: [{ p, ini, fin }] }],
 *           precio, lugar, contacto, datos: [{ etq, valor, unidad, prefijo }], ambientes: [{ nombre, m2 }], compara: { etqA, a, etqB, b, unidad, prefijo } }
 * recursos = { fotos: [imagen] }
 */
(function (raiz) {
  'use strict'
  var W = 1080, H = 1920, ARRIBA = 168, ABAJO = 1330
  var FONDO = '#F3EFE7', TINTA = '#171614', SUAVE = 'rgba(23,22,20,.55)', LINEA = 'rgba(23,22,20,.14)'
  var FUENTE = 'Inter, "Helvetica Neue", Arial, sans-serif'

  function curva(nombre) {
    var g = raiz.gsap
    if (g && g.parseEase) return g.parseEase(nombre)
    // Respaldo sin GSAP: las mismas formas, aproximadas.
    if (nombre.indexOf('expo.out') === 0) return function (p) { return p === 1 ? 1 : 1 - Math.pow(2, -10 * p) }
    if (nombre.indexOf('power4.out') === 0) return function (p) { return 1 - Math.pow(1 - p, 5) }
    if (nombre.indexOf('power3.in') === 0) return function (p) { return p * p * p * p }
    if (nombre.indexOf('power2.inOut') === 0) return function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2 }
    return function (p) { return p }
  }
  var LLEGA = curva('power4.out'), CUENTA = curva('expo.out'), SALE = curva('power3.in'), CAMARA = curva('power2.inOut')
  var lim = function (x, a, b) { return Math.max(a, Math.min(b, x)) }
  var prog = function (t, ini, dur) { return lim((t - ini) / dur, 0, 1) }
  var mezcla = function (a, b, p) { return a + (b - a) * p }

  // ── Números: «$168.000» → { prefijo: '$', valor: 168000, sufijo: '' }; se cuentan con el mismo formato ──
  function leerNumero(s) {
    var m = String(s || '').match(/^([^\d-]*)(-?[\d.,]+)(.*)$/)
    if (!m) return null
    var crudo = m[2], valor
    if (/^\d{1,3}([.,]\d{3})+$/.test(crudo)) valor = Number(crudo.replace(/[.,]/g, ''))
    else valor = Number(crudo.replace(',', '.'))
    if (!isFinite(valor)) return null
    var dec = /[.,]\d{1,2}$/.test(crudo) && !/^\d{1,3}([.,]\d{3})+$/.test(crudo) ? (crudo.split(/[.,]/)[1] || '').length : 0
    return { prefijo: m[1], valor: valor, sufijo: m[3], dec: dec }
  }
  function formato(v, dec) {
    var partes = Math.abs(v).toFixed(dec).split('.')
    partes[0] = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    return (v < 0 ? '−' : '') + partes.join(',')
  }

  // ── Ruido fijo (grano) con semilla: el mismo en cada render ──
  function grano() {
    var c = document.createElement('canvas'); c.width = c.height = 256
    var g = c.getContext('2d'), img = g.createImageData(256, 256), s = 1234567
    for (var i = 0; i < img.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; var v = s % 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255 }
    g.putImageData(img, 0, 0)
    return c
  }

  function crear(datos, recursos) {
    recursos = recursos || {}
    // Las fotos pueden terminar de cargar después: se revisa en cada cuadro si ya tienen tamaño.
    var fotos = (recursos.fotos || []).filter(function (f) { return !!f })
    var escenas = datos.escenas || []
    var ACENTO = datos.acento || '#B5543B'
    var dur = escenas.length ? escenas[escenas.length - 1].fin : 1
    var estilo = datos.estilo
    var ambientes = (datos.ambientes || []).filter(function (a) { return a.m2 > 0 }).slice(0, 8)
    var lista = (datos.datos || []).filter(function (d) { return isFinite(d.valor) })
    var cmp = datos.compara && isFinite(datos.compara.a) && isFinite(datos.compara.b) ? datos.compara : null
    if (estilo === 'plano' && ambientes.length < 2) estilo = lista.length ? 'cifras' : 'recorrido'
    if (estilo === 'comparativa' && !cmp) estilo = lista.length ? 'cifras' : 'recorrido'
    if (estilo === 'cifras' && !lista.length) estilo = 'recorrido'
    var cuerpo = escenas.filter(function (e) { return e.tipo === 'escena' })
    var precio = leerNumero(datos.precio)
    var ruido = typeof document !== 'undefined' ? grano() : null
    var patron = null

    // ── Plano: reparte los ambientes en el rectángulo por su área (cortes alternos, el más grande primero) ──
    var salas = []
    if (estilo === 'plano') {
      var orden = ambientes.slice().sort(function (a, b) { return b.m2 - a.m2 })
      var partir = function (items, r) {
        if (items.length === 1) { salas.push({ a: items[0], r: r }); return }
        var total = items.reduce(function (s, x) { return s + x.m2 }, 0), acc = 0, k = 0
        while (k < items.length - 1 && acc + items[k].m2 <= total / 2) { acc += items[k].m2; k++ }
        if (k === 0) { acc = items[0].m2; k = 1 }
        var f = acc / total, A = items.slice(0, k), B = items.slice(k)
        if (r.w >= r.h) { partir(A, { x: r.x, y: r.y, w: r.w * f, h: r.h }); partir(B, { x: r.x + r.w * f, y: r.y, w: r.w * (1 - f), h: r.h }) }
        else { partir(A, { x: r.x, y: r.y, w: r.w, h: r.h * f }); partir(B, { x: r.x, y: r.y + r.h * f, w: r.w, h: r.h * (1 - f) }) }
      }
      partir(orden, { x: 130, y: 330, w: 820, h: 820 })
    }
    // La escena j habla del ambiente j en el orden en que los escribió el usuario (no en el orden del dibujo).
    function salaDeEscena(j) {
      var a = ambientes[j % ambientes.length]
      for (var k = 0; k < salas.length; k++) if (salas[k].a === a) return salas[k]
      return salas[0]
    }

    // ── Cámara: un objetivo por escena; se pasa al siguiente con power2.inOut en 0,8 s, empezando antes del corte ──
    function objetivo(i) {
      var e = escenas[i], j = cuerpo.indexOf(e)
      if (estilo === 'plano') {
        if (e.tipo !== 'escena' || !salas.length) return { x: 540, y: 740, s: 1 }
        var r = salaDeEscena(j).r, s = lim(560 / Math.max(r.w, r.h), 1, 1.7)
        return { x: r.x + r.w / 2, y: r.y + r.h / 2, s: s }
      }
      if (estilo === 'recorrido') {
        var k = e.tipo === 'gancho' ? 0 : e.tipo === 'cierre' ? Math.max(0, (j < 0 ? cuerpo.length : j)) : j + 1
        return { x: 540 + (fotos.length ? (k % fotos.length) : 0) * 980, y: 740, s: e.tipo === 'cierre' ? 0.92 : 1 }
      }
      return { x: 540, y: 740, s: 1 }
    }
    function camara(t) {
      // La cámara empieza a ir al objetivo de la escena siguiente 0,25 s antes del corte (sin saltos: parte de 0).
      var k = 0
      for (var n = 0; n < escenas.length; n++) if (t >= escenas[n].ini - 0.25) k = n
      var o = objetivo(k), prev = k > 0 ? objetivo(k - 1) : o
      var p = CAMARA(prog(t, escenas[k].ini - 0.25, 0.8))
      var c = { x: mezcla(prev.x, o.x, p), y: mezcla(prev.y, o.y, p), s: mezcla(prev.s, o.s, p) }
      // Empuje lento dentro de la escena (la cámara nunca está muerta), continuo de una escena a la otra.
      c.s *= 1 + 0.035 * lim(t / dur, 0, 1)
      return c
    }
    function indice(t) {
      for (var i = 0; i < escenas.length; i++) if (t < escenas[i].fin) return i
      return escenas.length - 1
    }

    // Palabras con su tiempo. Si la voz devolvió las mismas palabras que el texto, se muestran las del texto (con sus comas y tildes).
    // Si no son las mismas (la voz quita signos o junta números), se emparejan por letras y números; si no se puede, quedan las de la voz.
    var limpio = function (x) { return String(x).toLowerCase().normalize('NFD').replace(/[^a-z0-9ñ]/g, '') }
    escenas.forEach(function (e) {
      var ps = String(e.texto || '').split(/\s+/).filter(Boolean), ms = e.marcas || []
      if (!ms.length) return
      if (ms.length === ps.length) { e.marcas = ms.map(function (m, k) { return { p: ps[k], ini: m.ini, fin: m.fin } }); return }
      var k = 0, salida = []
      for (var i = 0; i < ps.length; i++) {
        var buscado = limpio(ps[i]), j = k
        if (!buscado) { var ant = salida[salida.length - 1] || ms[0]; salida.push({ p: ps[i], ini: ant.ini, fin: ant.fin }); continue }
        while (j < ms.length && limpio(ms[j].p) !== buscado) j++
        if (j >= ms.length) return
        salida.push({ p: ps[i], ini: ms[j].ini, fin: ms[j].fin }); k = j + 1
      }
      e.marcas = salida
    })

    // ── Texto ──
    function fuente(px, peso) { return (peso || 800) + ' ' + px + 'px ' + FUENTE }
    function envolver(ctx, palabras, ancho) {
      var lineas = [], l = []
      palabras.forEach(function (w) {
        var prueba = l.map(function (x) { return x.p }).concat(w.p).join(' ')
        if (l.length && ctx.measureText(prueba).width > ancho) { lineas.push(l); l = [] }
        l.push(w)
      })
      if (l.length) lineas.push(l)
      return lineas
    }
    // Palabra por palabra: llega con desenfoque 10→0 px en 0,16 s; sale con desenfoque en 0,14 s.
    function frase(ctx, palabras, t, o) {
      ctx.font = fuente(o.px, o.peso)
      ctx.textBaseline = 'alphabetic'
      var lineas = envolver(ctx, palabras, o.ancho), alto = o.px * 1.12
      var y0 = o.abajo ? o.y - (lineas.length - 1) * alto : o.y
      lineas.forEach(function (ln, li) {
        var anchoLinea = ctx.measureText(ln.map(function (x) { return x.p }).join(' ')).width
        var x = o.centro ? (W - anchoLinea) / 2 : o.x
        ln.forEach(function (w) {
          var ent = o.fijo ? 1 : LLEGA(prog(t, w.ini, 0.16)), sal = o.sale != null ? SALE(prog(t, o.sale, 0.14)) : 0
          var a = ent * (1 - sal)
          if (a > 0.01) {
            var b = (1 - ent) * 10 + sal * 8
            ctx.filter = b > 0.2 ? 'blur(' + b.toFixed(1) + 'px)' : 'none'
            ctx.globalAlpha = a
            ctx.fillStyle = o.activa && t >= w.ini && t < w.fin + 0.05 ? o.activa : o.color
            ctx.fillText(w.p, x, y0 + li * alto)
            ctx.filter = 'none'; ctx.globalAlpha = 1
          }
          x += ctx.measureText(w.p + ' ').width
        })
      })
      return lineas.length * alto
    }

    // ── Capas comunes ──
    function fondo(ctx, t) {
      ctx.fillStyle = FONDO; ctx.fillRect(0, 0, W, H)
    }
    function granoEncima(ctx, t) {
      if (!ruido) return
      patron = patron || ctx.createPattern(ruido, 'repeat')
      var f = Math.floor(t * 30)
      ctx.save(); ctx.globalAlpha = 0.05; ctx.globalCompositeOperation = 'multiply'
      ctx.translate(-((f * 37) % 256), -((f * 91) % 256)); ctx.fillStyle = patron; ctx.fillRect(0, 0, W + 256, H + 256); ctx.restore()
    }
    // Elemento de continuidad: regla de acento a la izquierda que crece con el video y el contador de escenas.
    function continuidad(ctx, t) {
      var i = indice(t), total = escenas.length
      ctx.fillStyle = LINEA; ctx.fillRect(60, 300, 6, 1030)
      ctx.fillStyle = ACENTO; ctx.fillRect(60, 300, 6, 1030 * lim(t / dur, 0, 1))
      ctx.font = fuente(30, 600); ctx.fillStyle = SUAVE; ctx.textBaseline = 'alphabetic'
      ctx.fillText(String(i + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), 96, 236)
      if (datos.lugar) { var lw = ctx.measureText(datos.lugar).width; ctx.fillText(datos.lugar, W - 96 - lw, 236) }
    }
    function subtitulo(ctx, t) {
      var i = indice(t), e = escenas[i]
      if (e.tipo !== 'escena') return
      var ms = e.marcas || [], grupos = [], g = []
      ms.forEach(function (m) {
        if (g.length && (g.length >= 5 || g.map(function (x) { return x.p }).join(' ').length + m.p.length > 30)) { grupos.push(g); g = [] }
        g.push(m)
        if (/[.,;:!?]$/.test(m.p) && g.length >= 3) { grupos.push(g); g = [] }
      })
      if (g.length) grupos.push(g)
      var actual = null
      for (var k = 0; k < grupos.length; k++) if (t >= grupos[k][0].ini - 0.05 && t < (grupos[k + 1] ? grupos[k + 1][0].ini - 0.05 : e.fin)) actual = grupos[k]
      if (!actual) return
      // Fondo de papel bajo el subtítulo para que se lea sobre el plano o la foto.
      ctx.font = fuente(66, 800)
      var nl = envolver(ctx, actual, W - 220).length, a0 = LLEGA(prog(t, actual[0].ini - 0.05, 0.2))
      ctx.save(); ctx.globalAlpha = 0.9 * a0; ctx.fillStyle = FONDO
      redondo(ctx, 84, ABAJO - 10 - nl * 74 - 24, W - 168, nl * 74 + 56, 18); ctx.fill(); ctx.restore()
      frase(ctx, actual, t, { px: 66, peso: 800, x: 110, y: ABAJO - 10, ancho: W - 220, abajo: true, color: TINTA, activa: ACENTO, sale: (grupos[grupos.indexOf(actual) + 1] ? null : e.fin - 0.14) })
    }
    function gancho(ctx, t) {
      var e = escenas[0]
      if (!e || e.tipo !== 'gancho' || t >= e.fin) return
      var palabras = (e.marcas && e.marcas.length ? e.marcas : e.texto.split(/\s+/).map(function (p) { return { p: p, ini: 0, fin: e.fin } }))
      // El fotograma 0 ya muestra el gancho completo (es la miniatura).
      ctx.save()
      ctx.fillStyle = FONDO; ctx.globalAlpha = 0.92 * (1 - SALE(prog(t, e.fin - 0.3, 0.3)))
      ctx.font = fuente(88, 800)
      var lineas = envolver(ctx, palabras, W - 260), alto = lineas.length * 88 * 1.12 + 70
      ctx.fillRect(96, 330, W - 192, alto); ctx.globalAlpha = 1
      frase(ctx, palabras, t, { px: 88, peso: 800, x: 130, y: 330 + 35 + 88, ancho: W - 260, color: TINTA, activa: ACENTO, fijo: true, sale: e.fin - 0.14 })
      ctx.restore()
    }
    function cierre(ctx, t) {
      var e = escenas[escenas.length - 1]
      if (!e || e.tipo !== 'cierre' || t < e.ini) return
      var p = LLEGA(prog(t, e.ini, 0.5))
      ctx.save(); ctx.globalAlpha = 0.9 * p; ctx.fillStyle = FONDO; ctx.fillRect(0, 0, W, H); ctx.restore()
      var y = 470
      var palabras = (e.marcas && e.marcas.length ? e.marcas : e.texto.split(/\s+/).map(function (w, k) { return { p: w, ini: e.ini + k * 0.08, fin: e.fin } }))
      y += frase(ctx, palabras, t, { px: 60, peso: 700, x: 110, y: y, ancho: W - 220, color: TINTA, activa: ACENTO })
      y += 140
      if (datos.precio) {
        var pp = CUENTA(prog(t, e.ini + 0.35, 1.1))
        var texto = precio ? precio.prefijo + formato(precio.valor * pp, precio.dec) + precio.sufijo : datos.precio
        ctx.font = fuente(150, 800); ctx.fillStyle = ACENTO; ctx.globalAlpha = lim(pp * 3, 0, 1)
        ctx.fillText(texto, 110, y + 60); ctx.globalAlpha = 1; y += 120
      }
      if (datos.lugar) { ctx.font = fuente(54, 600); ctx.fillStyle = TINTA; ctx.globalAlpha = LLEGA(prog(t, e.ini + 0.6, 0.3)); ctx.fillText(datos.lugar, 110, y + 40); ctx.globalAlpha = 1; y += 70 }
      if (datos.contacto) {
        var a = LLEGA(prog(t, e.ini + 0.8, 0.3))
        ctx.font = fuente(48, 700)
        var w = ctx.measureText(datos.contacto).width + 70
        ctx.globalAlpha = a; ctx.fillStyle = TINTA
        redondo(ctx, 110, y + 40, Math.min(w, W - 220), 96, 48); ctx.fill()
        ctx.fillStyle = FONDO; ctx.fillText(datos.contacto, 145, y + 104, W - 290); ctx.globalAlpha = 1
      }
    }
    function redondo(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h) }
    function ficha(ctx, texto, x, y, a) {
      if (a <= 0.01) return
      ctx.font = fuente(40, 700)
      var w = ctx.measureText(texto).width + 56
      ctx.save(); ctx.globalAlpha = a; ctx.filter = a < 0.98 ? 'blur(' + ((1 - a) * 8).toFixed(1) + 'px)' : 'none'
      ctx.fillStyle = TINTA; redondo(ctx, x, y, w, 76, 38); ctx.fill()
      ctx.fillStyle = FONDO; ctx.fillText(texto, x + 28, y + 52); ctx.restore()
    }
    // «3 dormitorios», «30 m² de área»: número, unidad y la etiqueta tal como la escribió el usuario.
  function textoDato(d) { return (d.prefijo || '') + formato(d.valor, Math.round(d.valor) === d.valor ? 0 : 1) + (d.unidad ? ' ' + d.unidad : '') + (d.etq ? ' ' + d.etq : '') }

    // ── Escenarios ──
    function plano(ctx, t) {
      salas.forEach(function (s, k) {
        var r = s.r, p = CAMARA(prog(t, 0.1 + k * 0.14, 0.9))
        // Muro: se dibuja el perímetro de cada ambiente
        var per = 2 * (r.w + r.h)
        var j = cuerpo.indexOf(escenas[indice(t)]), activa = j >= 0 && salaDeEscena(j) === s
        if (activa) { ctx.fillStyle = ACENTO; ctx.globalAlpha = 0.16 * LLEGA(prog(t, escenas[indice(t)].ini, 0.4)); ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1 }
        ctx.strokeStyle = TINTA; ctx.lineWidth = 7; ctx.lineJoin = 'miter'
        ctx.setLineDash([per * p, per]); ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.setLineDash([])
        var a = LLEGA(prog(t, 0.5 + k * 0.14, 0.3))
        if (a > 0.01) {
          var fs = lim(Math.min(r.w, r.h) / 6.5, 22, 40)
          ctx.globalAlpha = a; ctx.filter = a < 0.98 ? 'blur(' + ((1 - a) * 8).toFixed(1) + 'px)' : 'none'
          ctx.fillStyle = activa ? ACENTO : SUAVE; ctx.font = fuente(fs, 600); ctx.fillText(s.a.nombre, r.x + 18, r.y + fs + 14, r.w - 30)
          ctx.fillStyle = TINTA; ctx.font = fuente(fs * 1.45, 800); ctx.fillText(formato(s.a.m2, s.a.m2 % 1 ? 1 : 0) + ' m²', r.x + 18, r.y + fs * 2.6 + 18, r.w - 30)
          ctx.filter = 'none'; ctx.globalAlpha = 1
        }
      })
      // Cota del conjunto (la suma de los ambientes, calculada)
      var total = ambientes.reduce(function (s, x) { return s + x.m2 }, 0), at = LLEGA(prog(t, 1.2, 0.4))
      ctx.globalAlpha = at; ctx.strokeStyle = SUAVE; ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(130, 1190); ctx.lineTo(950, 1190); ctx.moveTo(130, 1178); ctx.lineTo(130, 1202); ctx.moveTo(950, 1178); ctx.lineTo(950, 1202); ctx.stroke()
      ctx.font = fuente(30, 600); ctx.fillStyle = SUAVE; var tx = formato(total, total % 1 ? 1 : 0) + ' m² en ambientes'
      ctx.fillText(tx, 540 - ctx.measureText(tx).width / 2, 1232); ctx.globalAlpha = 1
    }
    function recorrido(ctx, t) {
      var n = Math.max(1, fotos.length)
      for (var k = 0; k < n; k++) {
        var x = 110 + k * 980, y = 330, w = 860, h = 820
        ctx.save(); redondo(ctx, x, y, w, h, 14); ctx.clip()
        var f = fotos[k]
        if (f && (f.naturalWidth || f.width)) {
          var fw = f.naturalWidth || f.width, fh = f.naturalHeight || f.height, s = Math.max(w / fw, h / fh)
          ctx.drawImage(f, x + (w - fw * s) / 2, y + (h - fh * s) / 2, fw * s, fh * s)
        } else { ctx.fillStyle = LINEA; ctx.fillRect(x, y, w, h) }
        ctx.restore()
      }
      // Ficha de dato sobre la foto de cada escena
      var i = indice(t), e = escenas[i], j = cuerpo.indexOf(e)
      if (j >= 0 && lista.length) {
        var d = lista[j % lista.length], k2 = (j + 1) % n
        ficha(ctx, textoDato(d), 110 + k2 * 980 + 34, 330 + 820 - 110, LLEGA(prog(t, e.ini + 0.3, 0.25)) * (1 - SALE(prog(t, e.fin - 0.14, 0.14))))
      }
    }
    function cifras(ctx, t) {
      var i = indice(t), e = escenas[i], j = cuerpo.indexOf(e)
      if (j < 0) return
      var d = lista[j % lista.length], p = CUENTA(prog(t, e.ini + 0.15, 0.9)), sal = SALE(prog(t, e.fin - 0.16, 0.16))
      var a = lim(p * 2.5, 0, 1) * (1 - sal)
      ctx.save(); ctx.globalAlpha = a; ctx.filter = sal > 0.02 ? 'blur(' + (sal * 10).toFixed(1) + 'px)' : 'none'
      var dec = Math.round(d.valor) === d.valor ? 0 : 1
      var num = (d.prefijo || '') + formato(d.valor * p, dec)
      // El número cabe siempre: se mide con su valor final y la unidad, y se achica si hace falta.
      var final = (d.prefijo || '') + formato(d.valor, dec), px = 250
      ctx.font = fuente(px, 800)
      var ancho = ctx.measureText(final).width + (d.unidad ? ctx.measureText(d.unidad).width * 0.36 + 18 : 0)
      if (ancho > W - 220) px = Math.floor(px * (W - 220) / ancho)
      ctx.font = fuente(px, 800); ctx.fillStyle = TINTA; ctx.fillText(num, 110, 760)
      var nw = ctx.measureText(num).width
      if (d.unidad) { ctx.font = fuente(px * 0.36, 700); ctx.fillStyle = ACENTO; ctx.fillText(d.unidad, 110 + nw + 18, 760) }
      ctx.font = fuente(52, 600); ctx.fillStyle = SUAVE; ctx.fillText(d.etq || '', 110, 860, W - 220)
      // Subrayado de acento que se traza al terminar de contar
      ctx.fillStyle = ACENTO; ctx.fillRect(110, 905, (W - 220) * CAMARA(prog(t, e.ini + 0.6, 0.6)), 10)
      ctx.restore()
    }
    function comparativa(ctx, t) {
      var c = cmp, max = Math.max(c.a, c.b) || 1, base = 1120, alto = 600
      var col = [{ x: 170, etq: c.etqA || 'Esta propiedad', v: c.a, color: ACENTO, d: 0 }, { x: 590, etq: c.etqB || 'Comparable', v: c.b, color: 'rgba(23,22,20,.28)', d: 0.15 }]
      var ini = (cuerpo[0] || escenas[0]).ini
      col.forEach(function (k) {
        var p = CUENTA(prog(t, ini + k.d, 1.2)), h = alto * (k.v / max) * p
        ctx.fillStyle = k.color; ctx.fillRect(k.x, base - h, 320, h)
        ctx.font = fuente(72, 800); ctx.fillStyle = TINTA; ctx.globalAlpha = lim(p * 3, 0, 1)
        ctx.fillText((c.prefijo || '') + formato(k.v * p, Math.round(k.v) === k.v ? 0 : 1), k.x, base - h - 28, 360)
        ctx.font = fuente(38, 600); ctx.fillStyle = SUAVE; ctx.fillText(k.etq, k.x, base + 56, 340)
        ctx.globalAlpha = 1
      })
      if (c.unidad) { ctx.font = fuente(30, 600); ctx.fillStyle = SUAVE; ctx.globalAlpha = LLEGA(prog(t, ini + 0.4, 0.3)); ctx.fillText(c.unidad, 170, base + 104); ctx.globalAlpha = 1 }
      // Diferencia calculada con los dos valores (nunca escrita a mano)
      var e2 = cuerpo[1] || cuerpo[0]
      if (e2 && c.b) {
        var dif = (c.a - c.b) / c.b * 100, a = LLEGA(prog(t, e2.ini + 0.2, 0.3))
        ficha(ctx, (dif > 0 ? '+' : '') + formato(dif, Math.abs(dif) < 10 ? 1 : 0) + ' %', 170, 360, a)
      }
    }

    function dibujar(ctx, t) {
      t = lim(t, 0, dur)
      ctx.save()
      fondo(ctx, t)
      var c = camara(t)
      ctx.save()
      ctx.translate(540, 740); ctx.scale(c.s, c.s); ctx.translate(-c.x, -c.y)
      if (estilo === 'plano') plano(ctx, t)
      else if (estilo === 'recorrido') recorrido(ctx, t)
      ctx.restore()
      if (estilo === 'cifras') cifras(ctx, t)
      else if (estilo === 'comparativa') comparativa(ctx, t)
      continuidad(ctx, t)
      gancho(ctx, t)
      subtitulo(ctx, t)
      cierre(ctx, t)
      granoEncima(ctx, t)
      ctx.restore()
    }
    return { dur: dur, estilo: estilo, dibujar: dibujar }
  }

  raiz.MotorReel = { crear: crear, leerNumero: leerNumero, W: W, H: H }
})(typeof window !== 'undefined' ? window : this)
