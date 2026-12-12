/* Estudio de reels · compositor compartido (versión A en el navegador y versión B con HyperFrames).
   Convierte un STORYBOARD (JSON del director) en una sola toma: un escenario, una cámara, texto palabra por palabra con desenfoque,
   transiciones con causa y un timeline de GSAP en pausa. Todo es función del tiempo: sin azar ni temporizadores.
   Contrato HyperFrames: cada escena es un `.clip` con data-start/data-duration y el timeline queda en window.__timelines["main"]. */
(function (raiz) {
  'use strict'
  var W = 1080, H = 1920, SOLAPE = 0.5

  var PALETAS = {
    calido: { bg: ['#FFF1DC', '#FFD9B0'], oscuro: ['#3A1F14', '#1E0F0A'], acento: '#FF5A36', acento2: '#FFB400', tinta: '#2B1810', papel: '#FFF8EE' },
    neon: { bg: ['#1B1040', '#0A0A1E'], oscuro: ['#0A0A1E', '#1B1040'], acento: '#00E5FF', acento2: '#FF2D95', tinta: '#FFFFFF', papel: '#14122B' },
    pastel: { bg: ['#E6F7EE', '#D9D4FF'], oscuro: ['#2E2A55', '#1D1A3A'], acento: '#7C5CFF', acento2: '#FF8FB1', tinta: '#26234A', papel: '#FFFFFF' },
    cine: { bg: ['#0F2B33', '#05090B'], oscuro: ['#05090B', '#0F2B33'], acento: '#FF8A2A', acento2: '#2EC4B6', tinta: '#F4EFE6', papel: '#0B1A1F' },
    retro: { bg: ['#F6D35B', '#EFAE3A'], oscuro: ['#14413F', '#0B2A29'], acento: '#E4572E', acento2: '#17BEBB', tinta: '#1B1B1B', papel: '#FFF4D6' },
    sobrio: { bg: ['#F3EEE5', '#E7E0D2'], oscuro: ['#1A1815', '#2A2622'], acento: '#E8792B', acento2: '#1A1815', tinta: '#1A1815', papel: '#FBF8F2' },
    lujo: { bg: ['#EFE9DD', '#DDD3C0'], oscuro: ['#14110D', '#26201A'], acento: '#B8893B', acento2: '#14110D', tinta: '#14110D', papel: '#F7F2E8' }
  }
  var PLANTILLAS = ['pregunta', 'texto_grande', 'emoji_texto', 'persona', 'dialogo', 'paso', 'dato', 'comparar', 'cta', 'foto', 'plano', 'barras']
  var CAMARAS = ['empuje', 'zoom_out', 'izq', 'der', 'golpe', 'temblor', 'dolly']
  var TRANSICIONES = ['whip', 'zoom', 'flash', 'cortina', 'disolver', 'negro']

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }

  function tinta(pal, modo) {
    if (modo === 'oscuro') return [pal.oscuro[0], (/^#(FFFFFF|F4EFE6)$/i.test(pal.tinta) ? pal.tinta : pal.papel), pal.acento]
    if (modo === 'acento') return [pal.acento, pal.papel, pal.papel]
    return [pal.bg[0], pal.tinta, pal.acento]
  }
  function tamEmoji(emo) { var n = emo.split(/\s+/).filter(Boolean).length; return n <= 1 ? 360 : n === 2 ? 250 : 170 }
  function tam(txt, base) {
    var n = String(txt).length
    return n <= 12 ? base : n <= 22 ? Math.floor(base * 0.86) : n <= 36 ? Math.floor(base * 0.72) : n <= 60 ? Math.floor(base * 0.6) : Math.floor(base * 0.5)
  }
  function palabras(txt, clase) {
    return String(txt).split(/\s+/).filter(Boolean).map(function (p) { return '<span class="m"><span class="w ' + (clase || '') + '">' + esc(p) + '</span></span>' }).join(' ')
  }

  /* Personaje en SVG (la boca se anima aparte). */
  function personaje(pj, expr, uid, escala) {
    var ap = pj.apariencia || {}
    var piel = pj.piel || ap.piel || '#E0A97B', pelo = pj.pelo || ap.pelo || '#2B1810', camisa = pj.camisa || ap.camisa || '#FF5A36'
    var estilo = pj.estilo_pelo || ap.estilo_pelo || 'corto', acc = pj.accesorio || ap.accesorio || ''
    var bocas = { feliz: 'M190 305 Q250 355 310 305', triste: 'M195 335 Q250 295 305 335', enojo: 'M200 330 L300 330', sorprendido: '', pensando: 'M205 325 Q250 335 300 315' }
    var boca = bocas[expr] != null ? bocas[expr] : bocas.feliz
    var cejasT = { enojo: ['M185 200 L235 215', 'M315 200 L265 215'], triste: ['M185 215 L235 200', 'M315 215 L265 200'], sorprendido: ['M185 190 Q210 175 235 190', 'M315 190 Q290 175 265 190'] }
    var cejas = cejasT[expr] || ['M185 205 L235 205', 'M265 205 L315 205']
    var peloT = {
      largo: '<path d="M110 240 Q110 90 250 90 Q390 90 390 240 L390 380 L340 380 L340 230 L160 230 L160 380 L110 380Z" fill="' + pelo + '"/>', calvo: '',
      'moño': '<circle cx="250" cy="82" r="48" fill="' + pelo + '"/><path d="M118 215 Q130 105 250 105 Q370 105 382 215 Q250 160 118 215Z" fill="' + pelo + '"/>',
      gorra: '<path d="M115 200 Q125 95 250 95 Q375 95 385 200Z" fill="' + pelo + '"/><rect x="250" y="180" width="170" height="30" rx="15" fill="' + pelo + '"/>'
    }
    var peloSvg = peloT[estilo] != null ? peloT[estilo] : '<path d="M118 215 Q122 100 250 100 Q378 100 382 215 Q320 150 250 160 Q180 150 118 215Z" fill="' + pelo + '"/>'
    var accT = {
      gafas: '<g fill="none" stroke="#222" stroke-width="9"><circle cx="205" cy="240" r="38"/><circle cx="295" cy="240" r="38"/><path d="M243 240 L257 240"/></g>',
      barba: '<path d="M135 290 Q250 470 365 290 Q320 395 250 395 Q180 395 135 290Z" fill="' + pelo + '"/>',
      sombrero: '<ellipse cx="250" cy="130" rx="190" ry="34" fill="#8A5A2B"/><rect x="170" y="40" width="160" height="100" rx="30" fill="#8A5A2B"/>',
      delantal: '<rect x="150" y="470" width="200" height="190" rx="24" fill="#F6F1E7"/>'
    }
    var ac = accT[acc] || ''
    var sorp = expr === 'sorprendido' ? '<ellipse cx="250" cy="320" rx="26" ry="32" fill="#4A1F14"/>' : ''
    var bocaIn = (boca ? '<path d="' + boca + '" stroke="#4A1F14" stroke-width="12" stroke-linecap="round" fill="none"/>' : '') + sorp
    return '<svg class="pj" id="' + uid + '" viewBox="0 0 500 700" width="' + Math.floor(500 * escala) + '" height="' + Math.floor(700 * escala) + '" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="95" y="430" width="310" height="270" rx="110" fill="' + camisa + '"/>' + (acc === 'delantal' ? ac : '') +
      '<rect x="215" y="360" width="70" height="90" rx="30" fill="' + piel + '"/><circle cx="250" cy="235" r="135" fill="' + piel + '"/>' + peloSvg +
      '<circle cx="205" cy="245" r="15" fill="#2B1810"/><circle cx="295" cy="245" r="15" fill="#2B1810"/>' +
      '<path d="' + cejas[0] + '" stroke="#2B1810" stroke-width="10" stroke-linecap="round" fill="none"/><path d="' + cejas[1] + '" stroke="#2B1810" stroke-width="10" stroke-linecap="round" fill="none"/>' +
      '<g id="' + uid + '-boca" style="transform-box:fill-box;transform-origin:50% 40%">' + bocaIn + '</g>' + (acc !== 'delantal' ? ac : '') + '</svg>'
  }

  /* Plano animado: los ambientes se reparten el área según sus m² (recuadros apilados en filas). */
  function planoSvg(ambs, pal, uid) {
    var total = ambs.reduce(function (a, x) { return a + (Number(x.m2) || 1) }, 0) || 1
    var filas = ambs.length <= 3 ? [ambs] : [ambs.slice(0, Math.ceil(ambs.length / 2)), ambs.slice(Math.ceil(ambs.length / 2))]
    var PW = 880, PH = 760, y = 0, out = '', k = 0
    var sumF = filas.map(function (f) { return f.reduce(function (a, x) { return a + (Number(x.m2) || 1) }, 0) })
    filas.forEach(function (f, fi) {
      var alto = PH * (sumF[fi] / total), x = 0
      f.forEach(function (a) {
        var ancho = PW * ((Number(a.m2) || 1) / sumF[fi])
        out += '<g id="' + uid + 'r' + k + '" class="rm"><rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + ancho.toFixed(1) + '" height="' + alto.toFixed(1) + '" fill="' + pal.papel + '" stroke="' + pal.tinta + '" stroke-width="10" stroke-linejoin="round"/>' +
          '<text x="' + (x + ancho / 2).toFixed(1) + '" y="' + (y + alto / 2 - 6).toFixed(1) + '" text-anchor="middle" font-size="' + Math.max(22, Math.min(40, Math.floor((ancho - 24) / (Math.max(4, String(a.nombre || '').length) * 0.62)))) + '" font-weight="800" fill="' + pal.tinta + '">' + esc(a.nombre || '') + '</text>' +
          '<text x="' + (x + ancho / 2).toFixed(1) + '" y="' + (y + alto / 2 + 48).toFixed(1) + '" text-anchor="middle" font-size="' + Math.max(24, Math.min(46, Math.floor((ancho - 24) / 4.2))) + '" font-weight="800" fill="' + pal.acento + '">' + esc(a.m2 != null ? a.m2 + ' m²' : '') + '</text></g>'
        x += ancho; k++
      })
      y += alto
    })
    return '<svg class="plano" id="' + uid + '" viewBox="-20 -20 ' + (PW + 40) + ' ' + (PH + 40) + '" width="' + (PW + 40) + '" height="' + (PH + 40) + '" xmlns="http://www.w3.org/2000/svg" font-family="Archivo Black,Inter,sans-serif">' + out + '</svg>'
  }

  /* Compara dos valores con barras; la diferencia se CALCULA, no la escribe el modelo. */
  function barrasHtml(e, pal, uid) {
    var a = Number(e.a), b = Number(e.b), mx = Math.max(a, b) || 1
    var pre = e.prefijo || '', uni = e.unidad ? ' ' + e.unidad : ''
    var dif = (isFinite(a) && isFinite(b) && b !== 0) ? Math.round(Math.abs(a - b) / Math.max(a, b) * 100) : null
    function barra(id, nombre, v, col) {
      return '<div class="brw"><div class="brl">' + esc(nombre) + '</div><div class="brt"><div class="brb" id="' + uid + id + '" style="width:' + (100 * v / mx).toFixed(1) + '%;background:' + col + '"></div></div>' +
        '<div class="brv" id="' + uid + id + 'v">' + esc(pre) + Number(v).toLocaleString('es-EC') + esc(uni) + '</div></div>'
    }
    return barra('a', e.etq_a || 'A', a, pal.tinta) + barra('b', e.etq_b || 'B', b, pal.acento) +
      (dif != null ? '<div class="brd" id="' + uid + 'd" style="color:' + pal.acento + '">' + dif + ' % de diferencia</div>' : '')
  }

  /* Limpia y completa el storyboard. Devuelve {sb, avisos}. */
  function validar(sb, ficha) {
    var avisos = [], estilo = PALETAS[sb.estilo] ? sb.estilo : 'sobrio'
    var esc_ = (sb.escenas || []).filter(function (e) { return e && typeof e === 'object' })
    esc_ = esc_.map(function (e) {
      if (e.plantilla === 'titulo_acto' || e.plantilla === 'titulo') return null
      if (PLANTILLAS.indexOf(e.plantilla) < 0) { avisos.push('Plantilla desconocida «' + e.plantilla + '», se usa texto_grande'); e.plantilla = 'texto_grande' }
      if (e.camara && CAMARAS.indexOf(e.camara) < 0) delete e.camara
      if (e.transicion && TRANSICIONES.indexOf(e.transicion) < 0) delete e.transicion
      e.emojis = (e.emojis || []).filter(Boolean).slice(0, 4)
      return e
    }).filter(Boolean)
    if (esc_.length < 4) avisos.push('Muy pocas escenas (' + esc_.length + ')')
    if (esc_.length) esc_[0].transicion = undefined
    // Regla C: ninguna cifra que no venga de la ficha.
    if (ficha) {
      var permitido = cifrasDe(JSON.stringify(ficha) + ' ' + JSON.stringify(sb.fuentes || []))
      esc_.forEach(function (e, i) {
        Object.keys(cifrasDe([e.numero, e.titulo, e.texto, e.malo, e.bueno, e.voz].join(' '))).forEach(function (c) {
          if (!permitido[c]) avisos.push('Escena ' + (i + 1) + ': la cifra «' + c + '» no está en los datos de la propiedad ni en las fuentes')
        })
      })
    }
    return { sb: Object.assign({}, sb, { estilo: estilo, escenas: esc_, personajes: sb.personajes || [] }), avisos: avisos }
  }
  function cifrasDe(t) {
    var m = String(t).replace(/\d{1,3}(?:[.,\s]\d{3})+/g, function (x) { return x.replace(/[.,\s]/g, '') }).match(/\d+(?:[.,]\d+)?/g) || [], o = {}
    m.forEach(function (x) { o[x.replace(',', '.')] = 1 }); return o
  }

  /* Tiempos: la duración de cada escena sale de su voz (si hay) o de las palabras. P.duracionesVoz[i] en segundos o null. */
  function tiempos(sb, voz, objetivo) {
    var durs = sb.escenas.map(function (e, i) {
      var base = voz && voz[i] != null ? voz[i] + 0.10 : (e.voz ? Math.max(1.4, e.voz.split(/\s+/).length / 3.1 + 0.3) : Number(e.dur) || 2.2)
      return Math.min(6, Math.max(1.4, base))
    })
    if (objetivo && durs.reduce(function (a, x) { return a + x }, 0) + 0.5 < objetivo * 0.92) {
      var falta = objetivo - 0.5 - durs.reduce(function (a, x) { return a + x }, 0), pesos = durs.map(function (_, i) { return voz && voz[i] != null ? 0.55 : 1 })
      for (var it = 0; it < 4; it++) {
        var tot = pesos.reduce(function (a, x) { return a + x }, 0)
        durs = durs.map(function (d, i) { return d + Math.min(2.4, falta * pesos[i] / tot) })
        falta = objetivo - 0.5 - durs.reduce(function (a, x) { return a + x }, 0)
        if (falta < 0.5) break
      }
    }
    var t0 = [], acc = 0
    durs.forEach(function (d) { t0.push(acc); acc += d })
    return { durs: durs, tiempos: t0, total: acc + 0.5 }
  }

  var CSS = ':root{--f:"Archivo Black","Inter",sans-serif}*{margin:0;padding:0;box-sizing:border-box}' +
    'html,body{width:1080px;height:1920px;overflow:hidden;background:#000}#root{position:absolute;inset:0;overflow:hidden;font-family:var(--f)}' +
    '.esc{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden}.cam{position:absolute;inset:0;transform-origin:540px 700px}' +
    '.abs{position:absolute;left:0;width:1080px;text-align:center}.suelo{position:absolute;left:0;right:0;bottom:0;height:520px}' +
    '.hero.emo{line-height:1}.hero.num{line-height:1;letter-spacing:-.03em}.hero.cmp{line-height:1}.tach{text-decoration:line-through;text-decoration-thickness:12px}' +
    '.txt{left:80px;width:920px;line-height:1;letter-spacing:-.02em}.m{display:inline-block;overflow:hidden;vertical-align:top;padding:0 6px 10px}.w{display:inline-block}' +
    '.paso{font-size:150px;line-height:1}.btn{left:190px;width:700px;padding:34px 0;border-radius:60px;font-size:64px}.pj{display:block}' +
    '.foto{position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover}.velo{position:absolute;left:0;right:0;bottom:0;height:1100px}' +
    '.plano{position:absolute;left:100px;top:230px}.rm rect{transition:none}' +
    '.brs{position:absolute;left:90px;width:900px}.brw{margin-bottom:54px}.brl{font-size:46px;margin-bottom:14px;letter-spacing:-.02em}.brt{height:96px;background:rgba(0,0,0,.08);border-radius:20px;overflow:hidden}' +
    '.brb{height:100%;border-radius:20px;transform-origin:0 50%}.brv{font-size:84px;margin-top:10px;letter-spacing:-.03em}.brd{font-size:92px;text-align:center;margin-top:30px;letter-spacing:-.03em}' +
    '.chip{position:absolute;top:190px;left:80px;font-size:34px;letter-spacing:.06em;text-transform:uppercase;padding:10px 24px;border-radius:40px}'

  /* Construye el DOM dentro de `contenedor` y devuelve el timeline en pausa. P = {sb, durs, tiempos, total, fotos:{n:url}, voz:[bool]} */
  function componer(contenedor, P, gsap) {
    var sb = P.sb, pal = PALETAS[sb.estilo] || PALETAS.sobrio, pjs = {}
    ;(sb.personajes || []).forEach(function (p) { pjs[p.id] = p })
    var html = [], js = []
    var tl = gsap.timeline({ paused: true })
    sb.escenas.forEach(function (e, i) {
      var t0 = P.tiempos[i], d = P.durs[i], tt = tinta(pal, e.fondo || 'claro'), fondo = tt[0], ink = tt[1], acento = tt[2]
      var pl = e.plantilla, sid = 's' + i, dur = d + (i < sb.escenas.length - 1 ? SOLAPE : 0.5)
      var texto = e.titulo || e.texto || e.voz || '', variante = i % 3, clase = 'v' + variante
      var hero = '', bloques = [], top = 560, tamT = 150, extra = ''
      var suelo = e.ambiente ? '<div class="suelo" style="background:' + ink + ';opacity:.10"></div>' : ''
      var quienes = (e.en_cuadro || (e.personaje ? [{ personaje: e.personaje, pose: e.pose, expresion: e.expresion }] : [])).filter(function (x) { return pjs[x.personaje] })
      if ((pl === 'persona' || pl === 'dialogo') && quienes.length) {
        var n = quienes.length
        quienes.forEach(function (x, k) {
          var uid = sid + 'p' + k, es = n === 1 ? 0.95 : 0.7, izq = n === 1 ? 540 - 250 * es : (k === 0 ? 60 : 520)
          hero += '<div class="abs hero" id="' + uid + 'h" style="left:' + Math.floor(izq) + 'px;width:auto;top:' + (n === 1 ? 300 : 420) + 'px">' + personaje(pjs[x.personaje], x.expresion || 'feliz', uid, es) + '</div>'
        })
        texto = e.voz || texto; tamT = Math.min(96, tam(texto, 104)); top = 1010
      } else if (pl === 'foto') {
        var src = P.fotos && P.fotos[e.foto != null ? e.foto : i % Math.max(1, Object.keys(P.fotos || {}).length)]
        hero = src ? '<img class="foto hero" id="' + sid + 'h" src="' + src + '" alt="">' : ''
        extra = '<div class="velo" style="background:linear-gradient(transparent,rgba(0,0,0,.86))"></div>'
        ink = '#FFFFFF'; top = e.arriba ? 300 : 1230; tamT = Math.min(120, tam(texto, 124))
        if (e.etiqueta) bloques.push('<div class="chip" style="background:' + acento + ';color:' + pal.papel + '">' + esc(e.etiqueta) + '</div>')
      } else if (pl === 'plano') {
        var ambs = (e.ambientes && e.ambientes.length ? e.ambientes : (P.ficha && P.ficha.ambientes) || []).slice(0, 8)
        hero = ambs.length ? '<div class="abs hero" id="' + sid + 'h" style="left:0;top:0;width:1080px">' + planoSvg(ambs, pal, sid + 'pl') + '</div>' : ''
        top = 1090; tamT = Math.min(104, tam(texto, 112))
      } else if (pl === 'barras') {
        hero = '<div class="brs hero" id="' + sid + 'h" style="top:520px">' + barrasHtml(e, pal, sid) + '</div>'
        top = 200; tamT = Math.min(96, tam(texto, 104))
      } else {
        var emo = (e.emojis || []).join(' ').slice(0, 12)
        if (pl === 'dato' && e.numero) { var nl = String(e.numero).length, fs = Math.max(120, Math.min(340, Math.floor(940 / (nl * 0.66)))); hero = '<div class="abs hero num" id="' + sid + 'h" style="top:' + (fs < 250 ? 470 : 380) + 'px;color:' + acento + ';font-size:' + fs + 'px;white-space:nowrap">' + esc(e.numero) + '</div>'; top = 1010; tamT = Math.min(96, tam(texto, 100)) }
        else if (pl === 'comparar') { hero = '<div class="abs hero cmp" id="' + sid + 'h" style="top:300px;font-size:120px;color:' + ink + '"><span class="m"><span class="w tach">' + esc(e.malo || '') + '</span></span></div>'; texto = e.bueno || texto; top = 800; tamT = 130 }
        else if (emo) { hero = '<div class="abs hero emo" id="' + sid + 'h" style="top:' + (pl === 'paso' ? 400 : 250) + 'px;font-size:' + tamEmoji(emo) + 'px;white-space:nowrap">' + esc(emo) + '</div>'; top = 880; tamT = tam(texto, 124) }
        else { top = 560; tamT = tam(texto, 168) }
        if (pl === 'paso' && e.numero) bloques.push('<div class="abs paso" id="' + sid + 'n" style="top:190px;color:' + acento + '">' + esc(e.numero) + '</div>')
      }
      if (pl === 'cta' && e.boton) bloques.push('<div class="abs btn" id="' + sid + 'b" style="top:1180px;background:' + acento + ';color:' + (e.fondo !== 'acento' ? pal.papel : pal.tinta) + '">' + esc(e.boton) + '</div>')
      if (texto) bloques.unshift('<div class="abs txt" id="' + sid + 't" style="top:' + top + 'px;font-size:' + tamT + 'px;color:' + ink + '">' + palabras(texto, clase) + '</div>')
      html.push('<div id="' + sid + '" class="clip esc" data-start="' + t0.toFixed(3) + '" data-duration="' + dur.toFixed(3) + '" data-i="' + i + '" style="background:' + fondo + ';z-index:' + (i + 1) + '">' + suelo + '<div class="cam" id="' + sid + 'c">' + hero + extra + '</div>' + bloques.join('') + '</div>')

      // ── animación ──
      var a = t0 + (i === 0 ? 0 : 0.12)
      if (i > 0) {
        var tr = e.transicion
        if (tr === 'whip') tl.fromTo('#' + sid, { x: 1080 }, { x: 0, duration: 0.32, ease: 'power3.out' }, t0)
        else if (tr === 'disolver' || tr === 'negro') tl.fromTo('#' + sid, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.inOut' }, t0)
        else { var cx = 30 + (i * 23) % 40; tl.fromTo('#' + sid, { clipPath: 'circle(0% at ' + cx + '% 55%)' }, { clipPath: 'circle(150% at ' + cx + '% 55%)', duration: 0.42, ease: 'power2.inOut' }, t0) }
      }
      var cam = e.camara, M = { empuje: [{ scale: 1 }, { scale: 1.1 }], zoom_out: [{ scale: 1.18 }, { scale: 1 }], golpe: [{ scale: 1.22 }, { scale: 1 }], dolly: [{ scale: 1, y: 30 }, { scale: 1.12, y: -10 }], izq: [{ x: 60 }, { x: -40 }], der: [{ x: -60 }, { x: 40 }], temblor: [{ x: -8 }, { x: 8 }] }[cam] || [{ scale: 1.04 }, { scale: 1.1 }]
      var to = Object.assign({}, M[1], { duration: cam === 'golpe' ? 0.35 : d + 0.3, ease: (cam === 'golpe' || cam === 'zoom_out') ? 'power4.out' : 'power1.out' })
      tl.fromTo('#' + sid + 'c', M[0], to, t0)
      if (hero && pl !== 'foto') tl.fromTo('#' + sid + 'c .hero', { opacity: 0, scale: 0.6, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.45, ease: 'back.out(1.4)' }, a)
      if (pl === 'foto' && hero) tl.fromTo('#' + sid + 'h', { scale: 1.0 }, { scale: 1.16, duration: d + 0.5, ease: 'none' }, t0)
      if (texto) {
        var sel = '#' + sid + 't .w'
        if (variante === 0) tl.fromTo(sel, { opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.16, ease: 'power4.out', stagger: 0.08 }, a + 0.1)
        else if (variante === 1) tl.fromTo(sel, { yPercent: 110 }, { yPercent: 0, duration: 0.32, ease: 'power4.out', stagger: 0.07 }, a + 0.1)
        else tl.fromTo(sel, { opacity: 0, scale: 1.3, filter: 'blur(8px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.22, ease: 'power3.out', stagger: 0.08 }, a + 0.1)
      }
      if (pl === 'comparar' && e.malo) { tl.fromTo('#' + sid + 'h .w', { opacity: 0 }, { opacity: 1, duration: 0.2 }, a); tl.to('#' + sid + 'h', { opacity: 0.35, y: -60, duration: 0.3, ease: 'power3.in' }, t0 + d * 0.45) }
      if (pl === 'cta' && e.boton) tl.fromTo('#' + sid + 'b', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.4, ease: 'back.out(1.5)' }, a + 0.5)
      if (pl === 'paso' && e.numero) tl.fromTo('#' + sid + 'n', { opacity: 0, scale: 2, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.3, ease: 'power4.out' }, a)
      if (pl === 'plano') {
        var nr = ((e.ambientes && e.ambientes.length ? e.ambientes : (P.ficha && P.ficha.ambientes) || []).slice(0, 8)).length
        for (var r = 0; r < nr; r++) {
          tl.fromTo('#' + sid + 'plr' + r + ' rect', { strokeDasharray: 4000, strokeDashoffset: 4000, fillOpacity: 0 }, { strokeDashoffset: 0, fillOpacity: 1, duration: 0.7, ease: 'power2.out' }, a + 0.1 + r * 0.22)
          tl.fromTo('#' + sid + 'plr' + r + ' text', { opacity: 0 }, { opacity: 1, duration: 0.3 }, a + 0.45 + r * 0.22)
        }
        var rs = Number(e.resalta)
        if (isFinite(rs) && rs >= 0 && rs < nr) tl.to('#' + sid + 'c', { scale: 1.3, x: -140 + (rs % 2) * 120, y: -120 + Math.floor(rs / 2) * 60, duration: 0.9, ease: 'power2.inOut' }, t0 + Math.min(d * 0.45, 1.6))
      }
      if (pl === 'barras') {
        tl.fromTo('#' + sid + 'a', { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'power3.out' }, a + 0.2)
        tl.fromTo('#' + sid + 'b', { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'power3.out' }, a + 0.55)
        tl.fromTo('#' + sid + 'd', { opacity: 0, scale: 0.7, filter: 'blur(8px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.4, ease: 'back.out(1.6)' }, a + 1.3)
      }
      if (pl === 'dato' && e.numero) {
        var m = String(e.numero).match(/^(\D*)(\d[\d.,]*)(.*)$/)
        if (m && !/[.,]/.test(m[2])) { var obj = { v: 0 }, fin = Number(m[2]); tl.fromTo(obj, { v: 0 }, { v: fin, duration: Math.min(1.1, d * 0.7), ease: 'power2.out', onUpdate: function (o, mm, id) { return function () { var el = document.getElementById(id); if (el) el.textContent = mm[1] + Math.round(o.v) + mm[3] } }(obj, m, sid + 'h') }, a + 0.1) }
      }
      if ((pl === 'persona' || pl === 'dialogo') && quienes.length && P.voz && P.voz[i]) {
        quienes.forEach(function (x, k) {
          if (x.personaje === (e.habla || e.personaje)) {
            var n2 = Math.max(1, Math.floor((d - 0.15 - 0.2) / 0.14))
            for (var q = 0; q < n2; q++) tl.to('#' + sid + 'p' + k + '-boca', { scaleY: q % 2 === 0 ? 1 : 0.35, duration: 0.07, ease: 'none' }, t0 + 0.2 + q * 0.14)
            tl.to('#' + sid + 'p' + k + '-boca', { scaleY: 1, duration: 0.05 }, t0 + 0.2 + n2 * 0.14)
          }
        })
      }
    })
    contenedor.setAttribute('data-composition-id', 'main'); contenedor.setAttribute('data-start', '0'); contenedor.setAttribute('data-duration', P.total.toFixed(3))
    contenedor.setAttribute('data-width', W); contenedor.setAttribute('data-height', H)
    contenedor.innerHTML = html.join('')
    return tl
  }

  /* Cuadro t: deja visibles solo las escenas que están en pantalla (más rápido de dibujar y sin escenas «fantasma»). */
  function mostrarEn(contenedor, P, t) {
    var els = contenedor.querySelectorAll('.esc')
    for (var i = 0; i < els.length; i++) {
      var ini = P.tiempos[i], fin = ini + P.durs[i] + (i < els.length - 1 ? SOLAPE : 0.5)
      els[i].style.display = (t >= ini - 0.001 && t < fin + 0.001) ? '' : 'none'
    }
  }

  raiz.Estudio = { W: W, H: H, PALETAS: PALETAS, PLANTILLAS: PLANTILLAS, CSS: CSS, validar: validar, tiempos: tiempos, componer: componer, mostrarEn: mostrarEn, personaje: personaje, cifrasDe: cifrasDe }
})(typeof window !== 'undefined' ? window : globalThis)
