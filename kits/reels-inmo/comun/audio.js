/* Sonido del estudio en el navegador (versión A): música original por código, efectos con causa y voz de Gemini con TU llave de Google.
   Es el mismo oficio que la versión B (estudio_audio.py): ritmo, acordes, bajo, batería y arpegio según el estilo; ducking bajo la voz. */
(function (raiz) {
  'use strict'
  var SR = 24000
  var ESTILOS = {
    alegre: { bpm: 112, raiz: 261.63, prog: [0, 7, 9, 5], mayor: true, en: 1.0 },
    suspenso: { bpm: 96, raiz: 220.0, prog: [0, 5, 3, 7], mayor: false, en: 0.6 },
    epico: { bpm: 104, raiz: 196.0, prog: [0, 8, 3, 10], mayor: false, en: 1.2 },
    chill: { bpm: 84, raiz: 246.94, prog: [0, 5, 9, 7], mayor: true, en: 0.5 },
    energico: { bpm: 124, raiz: 220.0, prog: [0, 8, 3, 7], mayor: false, en: 1.3 }
  }
  var VOCES = { mujer: ['Kore', 'Leda', 'Aoede', 'Zephyr', 'Sulafat', 'Achernar', 'Callirrhoe', 'Vindemiatrix'], hombre: ['Puck', 'Charon', 'Fenrir', 'Orus', 'Gacrux', 'Algenib', 'Umbriel', 'Enceladus'] }
  var MODELOS_VOZ = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts']
  var INSTRUCCION = 'Habla en español latinoamericano con una voz humana y natural, como una persona real contando algo, no un locutor ni un anuncio. Respira, deja las pausas donde caen solas y varía la entonación.'

  function rng(semilla) { var a = semilla >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function gauss(r) { return (r() + r() + r() + r() - 2) * 1.7 }
  function env(n, a, d) { var o = new Float32Array(n); for (var i = 0; i < n; i++) { var t = i / SR; o[i] = Math.min(1, t / Math.max(1e-4, a)) * Math.exp(-t / d) } return o }
  function pegar(dst, src, ini, g) { var i = Math.floor(ini * SR); if (i < 0 || i >= dst.length) return; var n = Math.min(src.length, dst.length - i); for (var k = 0; k < n; k++) dst[i + k] += src[k] * (g == null ? 1 : g) }
  function senoEnv(f, dur, ataque, decae, amp) { var n = Math.floor(dur * SR), o = new Float32Array(n), e = env(n, ataque, decae); for (var i = 0; i < n; i++) o[i] = Math.sin(2 * Math.PI * f * i / SR) * e[i] * (amp || 1); return o }
  function golpe() { var n = Math.floor(0.45 * SR), o = new Float32Array(n); for (var i = 0; i < n; i++) { var t = i / SR; o[i] = Math.sin(2 * Math.PI * (48 + 90 * Math.exp(-t * 28)) * t) * Math.exp(-t * 9) } return o }
  function whoosh() { var n = Math.floor(0.5 * SR), r = rng(3), o = new Float32Array(n), prev = []; for (var i = 0; i < n; i++) { var t = i / SR; var v = gauss(r); prev.push(v); if (prev.length > 24) prev.shift(); var m = prev.reduce(function (a, b) { return a + b }, 0) / prev.length; o[i] = m * Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.5)), 2) * 1.2 } return o }

  var cacheSfx = {}
  function sfx(nombre) {
    if (cacheSfx[nombre]) return cacheSfx[nombre]
    var r = rng(nombre.split('').reduce(function (a, c) { return a + c.charCodeAt(0) }, 0)), o, n, i, t
    switch (nombre) {
      case 'pop': n = Math.floor(0.14 * SR); o = new Float32Array(n); var e1 = env(n, 0.002, 0.05); for (i = 0; i < n; i++) { t = i / SR; o[i] = Math.sin(2 * Math.PI * (520 + 700 * Math.exp(-t * 40)) * t) * e1[i] * 0.9 } break
      case 'ding': n = Math.floor(0.9 * SR); o = new Float32Array(n); var e2 = env(n, 0.002, 0.28); for (i = 0; i < n; i++) { t = i / SR; o[i] = (Math.sin(2 * Math.PI * 988 * t) + 0.45 * Math.sin(2 * Math.PI * 1976 * t) + 0.2 * Math.sin(2 * Math.PI * 2960 * t)) * e2[i] * 0.5 } break
      case 'tick': n = Math.floor(0.05 * SR); o = new Float32Array(n); var e3 = env(n, 0.001, 0.008); for (i = 0; i < n; i++) o[i] = gauss(r) * e3[i] * 0.5; break
      case 'click': o = senoEnv(1800, 0.03, 0.001, 0.006, 0.6); break
      case 'thud': o = golpe().map(function (x) { return x * 0.9 }); break
      case 'whoosh': o = whoosh(); break
      case 'sizzle': n = Math.floor(1.4 * SR); o = new Float32Array(n); for (i = 0; i < n; i++) { var ru = gauss(r), crep = r() > 0.9985 ? gauss(r) : 0; o[i] = (ru * 0.18 + crep * 0.9) * Math.min(1, i / (0.1 * SR)) * Math.exp(-i / (0.9 * SR)) * 0.5 } break
      case 'coin': n = Math.floor(0.5 * SR); o = new Float32Array(n); var e4 = env(n, 0.002, 0.18); for (i = 0; i < n; i++) { t = i / SR; o[i] = Math.sin(2 * Math.PI * (t < 0.08 ? 1318 : 1760) * t) * e4[i] * 0.45 } break
      case 'magic': n = Math.floor(0.8 * SR); o = new Float32Array(n); [784, 988, 1175, 1568, 1976].forEach(function (f, k) { pegar(o, senoEnv(f, 0.8 - k * 0.07, 0.002, 0.2, 0.25), k * 0.07, 1) }); break
      case 'buzz': n = Math.floor(0.35 * SR); o = new Float32Array(n); var e5 = env(n, 0.005, 0.2); for (i = 0; i < n; i++) o[i] = (Math.sin(2 * Math.PI * 110 * i / SR) >= 0 ? 1 : -1) * e5[i] * 0.35; break
      case 'puerta': o = new Float32Array(Math.floor(0.9 * SR)); [0, 0.28].forEach(function (ini) { var k = Math.floor(0.18 * SR), g = new Float32Array(k); for (var q = 0; q < k; q++) { var tt = q / SR; g[q] = Math.sin(2 * Math.PI * (140 * Math.exp(-tt * 20) + 70) * tt) * Math.exp(-tt * 22) + gauss(r) * Math.exp(-tt * 60) * 0.3 } pegar(o, g, ini, 0.8) }); break
      case 'pasos': o = new Float32Array(Math.floor(1.4 * SR)); for (var s = 0; s < 5; s++) { var k2 = Math.floor(0.09 * SR), g2 = new Float32Array(k2); for (var q2 = 0; q2 < k2; q2++) { var t2 = q2 / SR; g2[q2] = gauss(r) * Math.exp(-t2 * 45) * 0.35 + Math.sin(2 * Math.PI * 90 * t2) * Math.exp(-t2 * 35) * 0.5 } pegar(o, g2, s * 0.27, 1) } break
      case 'celular': o = new Float32Array(Math.floor(1.0 * SR)); [0, 0.3].forEach(function (ini) { var k = Math.floor(0.2 * SR), g = new Float32Array(k); for (var q = 0; q < k; q++) { var tt = q / SR; g[q] = Math.sin(2 * Math.PI * 180 * tt) * Math.min(1, tt / 0.01) * Math.exp(-tt * 8) * 0.5 } pegar(o, g, ini, 1) }); break
      case 'notificacion': n = Math.floor(0.6 * SR); o = new Float32Array(n); var e6 = env(n, 0.003, 0.15); for (i = 0; i < n; i++) { t = i / SR; o[i] = Math.sin(2 * Math.PI * (t < 0.12 ? 880 : 1320) * t) * e6[i] * 0.4 } break
      case 'corazon': o = new Float32Array(Math.floor(1.6 * SR)); [0, 0.22, 0.8, 1.02].forEach(function (ini, ix) { var k = Math.floor(0.2 * SR), g = new Float32Array(k); for (var q = 0; q < k; q++) { var tt = q / SR; g[q] = Math.sin(2 * Math.PI * 58 * tt) * Math.exp(-tt * 16) * (ix % 2 === 0 ? 0.9 : 0.6) } pegar(o, g, ini, 1) }); break
      case 'riser': n = Math.floor(1.8 * SR); o = new Float32Array(n); for (i = 0; i < n; i++) { t = i / SR; var u = t / 1.8; o[i] = (gauss(r) * Math.pow(u, 2.2) * 0.5 + Math.sin(2 * Math.PI * (200 + 900 * u * u) * t) * u * u * 0.25) * Math.min(1, (1.8 - t) / 0.05) } break
      case 'impacto': o = golpe(); var e7 = env(o.length, 0.001, 0.12); for (i = 0; i < o.length; i++) o[i] += gauss(r) * e7[i] * 0.5; break
      default: o = new Float32Array(10)
    }
    cacheSfx[nombre] = o
    return o
  }

  function musica(segundos, estilo) {
    var cfg = ESTILOS[estilo] || ESTILOS.chill, n = Math.floor(segundos * SR), out = new Float32Array(n)
    var paso = 60 / cfg.bpm, comp = paso * 4, tercera = cfg.mayor ? 4 : 3, r = rng(5), i
    var kn = Math.floor(0.25 * SR), kick = new Float32Array(kn), ke = env(kn, 0.001, 0.09)
    for (i = 0; i < kn; i++) { var t0 = i / SR; kick[i] = Math.sin(2 * Math.PI * (55 * Math.exp(-t0 * 14) + 42) * t0) * ke[i] }
    var cn = Math.floor(0.12 * SR), clap = new Float32Array(cn), ce = env(cn, 0.001, 0.035); for (i = 0; i < cn; i++) clap[i] = gauss(r) * ce[i]
    var hn = Math.floor(0.04 * SR), hat = new Float32Array(hn), he = env(hn, 0.0005, 0.008); for (i = 0; i < hn; i++) hat[i] = gauss(r) * he[i]
    for (var b = 0; b < Math.floor(segundos / comp) + 1; b++) {
      var tb0 = b * comp, g = cfg.prog[b % 4], rz = cfg.raiz * Math.pow(2, g / 12) / (g > 6 ? 2 : 1)
      var m = Math.floor(comp * SR), ac = new Float32Array(m)
      for (i = 0; i < m; i++) { var tt = i / SR; ac[i] = (Math.sin(2 * Math.PI * rz * tt) + Math.sin(2 * Math.PI * rz * Math.pow(2, tercera / 12) * tt) + Math.sin(2 * Math.PI * rz * Math.pow(2, 7 / 12) * tt)) / 3 * Math.min(1, tt / 0.05) * Math.min(1, (comp - tt) / 0.15) }
      pegar(out, ac, tb0, 0.22)
      for (var q = 0; q < 4; q++) { pegar(out, senoEnv(rz / 2, paso, 0.005, paso * 0.7, 1), tb0 + q * paso, 0.45 * (q % 2 ? 0.8 : 1)) }
      for (q = 0; q < 4; q++) {
        if (cfg.en >= 0.6 || q % 2 === 0) pegar(out, kick, tb0 + q * paso, 0.7 * Math.min(1, cfg.en))
        if (q % 2 === 1) pegar(out, clap, tb0 + q * paso, 0.28 * cfg.en)
      }
      if (cfg.en >= 0.5) for (q = 0; q < 8; q++) pegar(out, hat, tb0 + q * paso / 2, 0.12 * cfg.en)
      if (cfg.en >= 1.0) for (q = 0; q < 8; q++) { var f = rz * 2 * Math.pow(2, [0, tercera, 7, 12][q % 4] / 12); pegar(out, senoEnv(f, paso / 2, 0.003, 0.12, 1), tb0 + q * paso / 2, 0.11) }
    }
    for (i = 0; i < n; i++) out[i] *= Math.min(1, i / (0.5 * SR)) * Math.min(1, (n - i) / (1.0 * SR))
    return out
  }

  /* voces=[{ini, audio}], efectos=[{ini, n, g}]. La música baja cuando habla la voz. */
  function mezclar(total, voces, efectos, estilo) {
    var n = Math.floor(total * SR), voz = new Float32Array(n), i
    voces.forEach(function (v) { pegar(voz, v.audio, v.ini, 1) })
    var mus = musica(total, estilo), fx = new Float32Array(n)
    efectos.forEach(function (e) { pegar(fx, sfx(e.n), e.ini, e.g) })
    var k = Math.floor(0.12 * SR), suave = new Float32Array(n), acc = 0
    for (i = 0; i < n; i++) { acc += Math.abs(voz[i]); if (i >= k) acc -= Math.abs(voz[i - k]); suave[i] = acc / k }
    var y = new Float32Array(n), pico = 0
    for (i = 0; i < n; i++) { var duck = 1 - 0.62 * Math.min(1, Math.max(0, suave[i] * 16)); y[i] = voz[i] + mus[i] * (raiz.Audio321.MUSICA_VOL || 0.34) * duck + fx[i]; pico = Math.max(pico, Math.abs(y[i])) }
    var gn = Math.max(1, pico / 0.92); for (i = 0; i < n; i++) y[i] = Math.max(-1, Math.min(1, y[i] / gn))
    return y
  }

  // ───────────── Voz de Gemini con tu llave ─────────────
  function b64aPcm(b64) { var s = atob(b64), n = s.length, o = new Int16Array(Math.floor(n / 2)); for (var i = 0; i < o.length; i++) { var v = s.charCodeAt(2 * i) | (s.charCodeAt(2 * i + 1) << 8); o[i] = v > 32767 ? v - 65536 : v } return o }
  function pcmAFloat(pcm) { var o = new Float32Array(pcm.length); for (var i = 0; i < pcm.length; i++) o[i] = pcm[i] / 32768; return o }
  function esperar(ms) { return new Promise(function (ok) { setTimeout(ok, ms) }) }
  var modeloOk = null

  /* Devuelve Float32Array a 24 kHz, o lanza Error con la razón (llave mala, cuota del día…). */
  async function vozGemini(texto, voz, clave, tono) {
    var modelos = modeloOk ? [modeloOk] : MODELOS_VOZ, ultimo = 'sin respuesta'
    for (var m = 0; m < modelos.length; m++) {
      for (var intento = 0; intento < 4; intento++) {
        var r
        try {
          r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + modelos[m] + ':generateContent', {
            method: 'POST', headers: { 'x-goog-api-key': clave, 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: INSTRUCCION + ' ' + (tono || '') + '\n\n' + texto }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voz } } } } })
          })
        } catch (e) { ultimo = 'sin conexión con Google'; break }
        var cuerpo = await r.text()
        if (r.ok) {
          var datos = null
          try { datos = JSON.parse(cuerpo).candidates[0].content.parts[0].inlineData.data } catch (e) { datos = null }
          // A veces Google contesta sin audio: se pide de nuevo la misma toma antes de rendirse.
          if (!datos) { ultimo = 'Google contestó sin audio'; if (intento < 3) { await esperar(3000 * (intento + 1)); continue } break }
          modeloOk = modelos[m]
          return pcmAFloat(b64aPcm(datos))
        }
        ultimo = 'Google respondió ' + r.status + ': ' + cuerpo.slice(0, 160)
        if (r.status === 429 && cuerpo.indexOf('PerDay') < 0 && intento < 3) { var rd = cuerpo.match(/"retryDelay":\s*"(\d+(?:\.\d+)?)s"/); await esperar(Math.min(60, rd ? Number(rd[1]) + 1 : 15 * (intento + 1)) * 1000); continue }
        if (r.status === 400 || r.status === 403) throw new Error('La llave de Google no sirve (' + r.status + '). Revísala en aistudio.google.com/apikey.')
        break
      }
    }
    throw new Error(ultimo)
  }

  var PAUSAS = 'Entre un párrafo y el siguiente haz una pausa clara, de un segundo completo. No anuncies ni numeres los párrafos.'

  /* Una sola toma con todo el guion (un solo pedido a Google) partida en un trozo por plano, cortando en las pausas. */
  function partirToma(a, textos) {
    var n = textos.length, paso = Math.floor(0.02 * SR), i, k, s
    if (n < 2) return [a]
    var env = []
    for (i = 0; i < a.length; i += paso) { var t = 0, c = 0; for (k = i; k < Math.min(a.length, i + paso); k++) { t += Math.abs(a[k]); c++ } env.push(t / c) }
    var orden = env.slice().sort(function (x, y) { return x - y }), umbral = Math.max(0.004, orden[Math.floor(0.95 * (orden.length - 1))] * 0.08)
    var suena = env.map(function (v) { return v > umbral }), ini = suena.indexOf(true), fin = suena.lastIndexOf(true)
    if (ini < 0) { ini = 0; fin = env.length - 1 }
    var sil = []
    for (i = ini; i <= fin; i++) if (!suena[i]) { var j = i; while (j <= fin && !suena[j]) j++; if (j - i >= 8) sil.push({ c: Math.floor((i + j) / 2), l: (j - i) * 0.02 }); i = j }
    var pesos = textos.map(function (x) { return x.split(/\s+/).reduce(function (m, p) { return m + p.length + 2 }, 0) }), suma = pesos.reduce(function (x, y) { return x + y }, 0)
    var total = suena.filter(Boolean).length, esperado = [], acum = 0
    for (k = 0; k < n - 1; k++) { acum += pesos[k]; var meta = total * acum / suma, h = 0; for (i = 0; i < env.length; i++) { if (suena[i]) h++; if (h >= meta) break } esperado.push(i) }
    var cortes = null
    if (sil.length >= n - 1) {
      var mejor = { '-1': { p: 0, camino: [] } }
      esperado.forEach(function (e) {
        var nuevo = {}
        Object.keys(mejor).forEach(function (u) { for (s = Number(u) + 1; s < sil.length; s++) { var p = mejor[u].p + Math.min(sil[s].l, 1.2) * 4 - Math.abs(sil[s].c - e) * 0.02; if (!nuevo[s] || p > nuevo[s].p) nuevo[s] = { p: p, camino: mejor[u].camino.concat(sil[s].c) } } })
        mejor = nuevo
      })
      var finales = Object.keys(mejor).map(function (u) { return mejor[u] }).sort(function (x, y) { return y.p - x.p })
      if (finales.length) cortes = finales[0].camino
    }
    if (!cortes) { var previo = 0; cortes = esperado.map(function (e) { var de = Math.max(previo + 5, e - 25), ha = Math.min(env.length - 1, e + 25), m = de; for (var q = de; q < ha; q++) if (env[q] < env[m]) m = q; previo = ha > de ? m : e; return previo }) }
    var lim = [0].concat(cortes.map(function (c) { return c * paso }), a.length)
    return textos.map(function (_, q) { return a.slice(lim[q], lim[q + 1]) })
  }

  /* Voz limpia: recorta el silencio de los extremos, acorta silencios largos (deja 0,2 s) y parejo el volumen. */
  function sanear(a) {
    var umbral = 0.012, ven = Math.floor(0.02 * SR), i, e = new Float32Array(Math.ceil(a.length / ven))
    for (i = 0; i < e.length; i++) { var s = 0, c = 0; for (var k = i * ven; k < Math.min(a.length, (i + 1) * ven); k++) { s += Math.abs(a[k]); c++ } e[i] = s / Math.max(1, c) }
    var ini = 0, fin = e.length - 1
    while (ini < e.length && e[ini] < umbral) ini++
    while (fin > ini && e[fin] < umbral) fin--
    var partes = [], silencio = 0, maxSil = Math.floor(0.35 / 0.02)
    for (i = Math.max(0, ini - 2); i <= Math.min(e.length - 1, fin + 4); i++) {
      if (e[i] < umbral) { silencio++; if (silencio > maxSil) continue } else silencio = 0
      partes.push(a.subarray(i * ven, Math.min(a.length, (i + 1) * ven)))
    }
    var tot = partes.reduce(function (x, p) { return x + p.length }, 0), o = new Float32Array(tot), p0 = 0, pico = 0
    partes.forEach(function (p) { o.set(p, p0); p0 += p.length })
    for (i = 0; i < o.length; i++) pico = Math.max(pico, Math.abs(o[i]))
    var g = pico > 0 ? 0.8 / pico : 1; for (i = 0; i < o.length; i++) o[i] *= g
    return o
  }

  function pronunciar(texto, extra) {
    var lista = String(extra || '').split(';')
    lista.forEach(function (par) { var p = par.split('='); if (p.length === 2) texto = texto.replace(new RegExp('(?<![\\w.,])' + p[0].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w]|[.,]\\d)', 'g'), p[1].trim()) })
    return texto
  }

  raiz.Audio321 = { PAUSAS: PAUSAS, partirToma: partirToma, SR: SR, ESTILOS: Object.keys(ESTILOS), VOCES: VOCES, sfx: sfx, musica: musica, mezclar: mezclar, vozGemini: vozGemini, sanear: sanear, pronunciar: pronunciar }
})(window)
