'use client'

// Portada de byroncujano.company: «link tree» en forma de scroll journey. Cada pantalla es una línea de negocio y su nombre ES el
// enlace (luz que recorre la letra y un trazo que se enciende, sin flechas). Sin JavaScript se ve como una lista de pantallas
// apiladas (los enlaces funcionan); con JavaScript, GSAP ScrollTrigger + Lenis las encadenan en una sola escena fija.
// Celular primero: scrub suave (0,7), pantallas altas, polvo en <canvas> 2D (no se apaga con «reducir movimiento», solo se calma).
import { useEffect, useRef } from 'react'
import { HUB, type LineaHub } from '@/lib/hub/lineas'
import type { Idioma } from '@/lib/pagina/tipos'

const ANTON = 'var(--font-anton), Impact, sans-serif'
const SERIF = 'var(--font-serif-cine), Georgia, serif'
const MONO = 'var(--font-mono-cine), ui-monospace, monospace'
const LIMA = '#d4ff3a'
const LAVA = '#ff5a00'

export default function Hub({ lineas, idioma }: { lineas: LineaHub[]; idioma: Idioma }) {
  const raiz = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const t = HUB[idioma]
  const n = lineas.length + 1 // portada + líneas

  useEffect(() => {
    const el = raiz.current
    const cv = lienzo.current
    if (!el || !cv) return
    let muerto = false
    const limpiar: (() => void)[] = []
    el.classList.add('hub-js')
    // El CRM pone overflow-x: hidden en html y body: el body pasa a ser contenedor de scroll y rompe las secciones fijas (sticky).
    const antes = [document.documentElement.style.overflowX, document.body.style.overflowX]
    document.documentElement.style.overflowX = 'clip'; document.body.style.overflowX = 'clip'
    limpiar.push(() => { document.documentElement.style.overflowX = antes[0]; document.body.style.overflowX = antes[1] })

    // ── Polvo en profundidad + luz que responde al toque (canvas 2D) ──
    const ctx = cv.getContext('2d')!
    const calma = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.35 : 1
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let W = 0, H = 0
    const medir = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    medir(); addEventListener('resize', medir); limpiar.push(() => removeEventListener('resize', medir))
    type P = { x: number; y: number; z: number; vx: number; vy: number }
    const cuantos = W < 700 ? 70 : 140
    const polvo: P[] = Array.from({ length: cuantos }, () => ({ x: Math.random() * W, y: Math.random() * H, z: 0.2 + Math.random() * 0.8, vx: 0, vy: 0 }))
    const ondas: { x: number; y: number; t: number }[] = []
    let ptr = { x: W / 2, y: H / 2, vivo: 0 }
    let avance = 0 // 0..1 de todo el recorrido (lo pone el scroll)
    const mover = (e: PointerEvent) => { ptr = { x: e.clientX, y: e.clientY, vivo: 1 } }
    const toque = (e: PointerEvent) => { ondas.push({ x: e.clientX, y: e.clientY, t: 0 }); ptr = { x: e.clientX, y: e.clientY, vivo: 1 } }
    addEventListener('pointermove', mover, { passive: true }); addEventListener('pointerdown', toque, { passive: true })
    limpiar.push(() => { removeEventListener('pointermove', mover); removeEventListener('pointerdown', toque) })
    let raf = 0, ultimo = performance.now(), visible = true
    const vis = () => { visible = !document.hidden; if (visible) { ultimo = performance.now(); raf = requestAnimationFrame(pintar) } }
    document.addEventListener('visibilitychange', vis); limpiar.push(() => document.removeEventListener('visibilitychange', vis))
    function pintar(ahora: number) {
      if (muerto || !visible) return
      const dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora
      ctx.clearRect(0, 0, W, H)
      ptr.vivo *= 0.97
      // La luz sigue al dedo / cursor y respira.
      const resp = 0.5 + 0.5 * Math.sin(ahora / 1800)
      const g = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 260 + 60 * resp)
      g.addColorStop(0, `rgba(255,90,0,${0.10 + 0.14 * ptr.vivo})`); g.addColorStop(0.5, `rgba(212,255,58,${0.03 + 0.05 * ptr.vivo})`); g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
      for (const p of polvo) {
        const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy
        if (d2 < 22000) { const f = (1 - d2 / 22000) * 60 * p.z * ptr.vivo; const d = Math.sqrt(d2) || 1; p.vx += (dx / d) * f * dt; p.vy += (dy / d) * f * dt }
        for (const o of ondas) { const ox = p.x - o.x, oy = p.y - o.y, od = Math.hypot(ox, oy) || 1; const r = o.t * 420; if (Math.abs(od - r) < 40) { p.vx += (ox / od) * 90 * dt * 10; p.vy += (oy / od) * 90 * dt * 10 } }
        p.vx *= 0.96; p.vy *= 0.96
        p.x += (p.vx + 6 * p.z * calma) * dt; p.y += (p.vy - (10 + 40 * avance) * p.z * calma) * dt
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W } if (p.x > W + 10) p.x = -10; if (p.x < -10) p.x = W + 10; if (p.y > H + 20) p.y = -10
        const lima = p.z > 0.7
        ctx.beginPath(); ctx.arc(p.x, p.y, 0.6 + p.z * 1.6, 0, 6.283)
        ctx.fillStyle = lima ? `rgba(212,255,58,${0.25 + p.z * 0.4})` : `rgba(255,120,40,${0.15 + p.z * 0.4})`; ctx.fill()
      }
      for (let i = ondas.length - 1; i >= 0; i--) {
        const o = ondas[i]; o.t += dt
        if (o.t > 1.1) { ondas.splice(i, 1); continue }
        ctx.beginPath(); ctx.arc(o.x, o.y, o.t * 420, 0, 6.283); ctx.strokeStyle = `rgba(212,255,58,${0.35 * (1 - o.t / 1.1)})`; ctx.lineWidth = 1.5; ctx.stroke()
      }
      raf = requestAnimationFrame(pintar)
    }
    raf = requestAnimationFrame(pintar); limpiar.push(() => cancelAnimationFrame(raf))

    // ── Recorrido: Lenis + ScrollTrigger ──
    ;(async () => {
      const [gsapMod, stMod, lenisMod] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')])
      if (muerto) return
      const gsap = gsapMod.gsap || gsapMod.default
      const ScrollTrigger = stMod.ScrollTrigger
      gsap.registerPlugin(ScrollTrigger)
      const Lenis = lenisMod.default
      const lenis = new Lenis()
      lenis.on('scroll', ScrollTrigger.update)
      const tic = (tm: number) => lenis.raf(tm * 1000)
      gsap.ticker.add(tic); gsap.ticker.lagSmoothing(0)
      limpiar.push(() => { gsap.ticker.remove(tic); lenis.destroy() })
      const SC = 0.7 // scrub suave: en celular el scroll se pasaba muy rápido
      const ctxG = gsap.context(() => {
        const pant = gsap.utils.toArray<HTMLElement>('[data-pant]')
        const rail = gsap.utils.toArray<HTMLElement>('[data-rail]')
        gsap.set(pant, { autoAlpha: 0 }); gsap.set(pant[0], { autoAlpha: 1 })
        const tl = gsap.timeline({ scrollTrigger: { trigger: '#viaje', start: 'top top', end: 'bottom bottom', scrub: SC,
          onUpdate: (s) => { avance = s.progress; const k = Math.min(n - 1, Math.round(s.progress * (n - 1))); rail.forEach((r, i) => { r.dataset.on = i === k ? '1' : '' }); pant.forEach((p, i) => { p.style.pointerEvents = i === k ? 'auto' : 'none' }) } } })
        // Cada pantalla ocupa 1 unidad; entra, se sostiene y sale. La foto respira y se acerca mientras está.
        pant.forEach((p, i) => {
          const foto = p.querySelector<HTMLElement>('[data-foto]'), txt = p.querySelector<HTMLElement>('[data-txt]')
          const a = i
          if (i > 0) { tl.fromTo(p, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'power1.out' }, a - 0.35) }
          if (foto) tl.fromTo(foto, { scale: 1.18, yPercent: 4 }, { scale: 1.04, yPercent: -3, duration: 1, ease: 'none' }, a - 0.35 < 0 ? 0 : a - 0.35)
          if (txt && i > 0) tl.fromTo(txt, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' }, a - 0.25)
          if (i < pant.length - 1) { tl.to(p, { autoAlpha: 0, duration: 0.3, ease: 'power1.in' }, a + 0.35); if (txt) tl.to(txt, { y: -40, opacity: 0, duration: 0.3 }, a + 0.35) }
        })
        tl.to({}, { duration: 0.01 })
      }, el)
      limpiar.push(() => ctxG.revert())
    })()

    return () => { muerto = true; limpiar.forEach((f) => f()); el.classList.remove('hub-js') }
  }, [n])

  const ir = (i: number) => {
    const v = document.getElementById('viaje'); if (!v) return
    const alto = v.offsetHeight - innerHeight
    scrollTo({ top: v.offsetTop + (alto * i) / (n - 1), behavior: 'smooth' })
  }
  let ultimoCap = ''

  return (
    <div ref={raiz} className="hub" style={{ background: '#050607', color: '#f3f1ea', minHeight: '100svh' }}>
      <style>{CSS}</style>
      <canvas ref={lienzo} aria-hidden className="hub-polvo" />
      <header className="hub-barra">
        <a href={idioma === 'en' ? '/?lang=en' : '/'} style={{ fontFamily: MONO, letterSpacing: '.22em' }} className="hub-marca">BYRON CUJANO</a>
        <nav aria-label={t.idioma} style={{ fontFamily: MONO }} className="hub-idioma">
          {(['es', 'en'] as Idioma[]).map((i) => <a key={i} href={i === 'en' ? '/?lang=en' : '/'} data-on={idioma === i ? '1' : ''}>{i}</a>)}
        </nav>
      </header>

      <main id="viaje" className="hub-viaje" style={{ ['--n' as string]: n }}>
        <div className="hub-escena">
          {/* Portada */}
          <section data-pant className="hub-pant" aria-label={t.titulo}>
            <div className="hub-fotoc"><div data-foto className="hub-foto" style={{ backgroundImage: `url(${HUB.portada})`, backgroundPosition: HUB.portadaPosicion }} /></div>
            <div className="hub-vel" />
            <div data-txt className="hub-txt hub-txt-portada">
              <p style={{ fontFamily: MONO }} className="hub-kicker">{t.kicker}</p>
              <h1 style={{ fontFamily: ANTON }} className="hub-h1"><span>{t.titulo.split(' + ')[0]}</span><span className="hub-mas">+</span><span>{t.titulo.split(' + ')[1]}</span></h1>
              <p style={{ fontFamily: SERIF }} className="hub-sub">{t.sub}</p>
              <a href="/byron" className="hub-luz hub-persona" style={{ fontFamily: MONO }}><span>{t.persona}</span></a>
              <p style={{ fontFamily: MONO }} className="hub-seguir">{t.seguir}</p>
            </div>
          </section>
          {lineas.map((l, i) => {
            const cap = t.capitulos[l.capitulo]
            const nuevo = cap !== ultimoCap; ultimoCap = cap
            return (
              <section key={l.id} data-pant className="hub-pant" aria-label={l[idioma].nombre}>
                <div className="hub-fotoc"><div data-foto className="hub-foto" style={{ backgroundImage: `url(${l.foto})`, backgroundPosition: l.posicion }} /></div>
                <div className="hub-vel" />
                <div data-txt className="hub-txt">
                  <p style={{ fontFamily: MONO }} className="hub-kicker">{String(i + 1).padStart(2, '0')} · {cap}{nuevo ? '' : ''}</p>
                  <h2 style={{ fontFamily: ANTON }} className="hub-h2">
                    <a href={l.url} {...(/^https?:\/\/(?!crm\.321archlab\.com\/byron)/.test(l.url) ? { target: '_blank', rel: 'noopener' } : {})} className="hub-luz hub-nombre">{l[idioma].nombre}</a>
                  </h2>
                  <p style={{ fontFamily: SERIF }} className="hub-frase">{l[idioma].frase}</p>
                </div>
              </section>
            )
          })}
        </div>
        <ol className="hub-rail" aria-hidden>
          {Array.from({ length: n }, (_, i) => <li key={i}><button tabIndex={-1} data-rail data-on={i === 0 ? '1' : ''} onClick={() => ir(i)} aria-label={String(i + 1)} /></li>)}
        </ol>
      </main>
    </div>
  )
}

const CSS = `
.hub{position:relative;overflow-x:clip;-webkit-font-smoothing:antialiased}
.hub-polvo{position:fixed;inset:0;width:100%;height:100%;z-index:5;pointer-events:none;mix-blend-mode:screen}
.hub-barra{position:fixed;top:0;left:0;right:0;z-index:20;display:flex;justify-content:space-between;align-items:center;padding:calc(env(safe-area-inset-top) + 16px) 20px 0;font-size:11px;pointer-events:none}
.hub-barra a{pointer-events:auto;color:#f3f1ea;text-decoration:none}
.hub-idioma{display:flex;gap:14px;text-transform:uppercase;letter-spacing:.2em}
.hub-idioma a{opacity:.5;padding:6px 2px;border-bottom:2px solid transparent}
.hub-idioma a[data-on="1"]{opacity:1;border-color:${LIMA}}
/* Sin JS: pantallas apiladas y legibles. */
.hub-pant{position:relative;min-height:100svh;overflow:hidden;display:flex;align-items:flex-end}
.hub-fotoc{position:absolute;inset:0;overflow:hidden}
.hub-foto{position:absolute;inset:-6%;background-size:cover;will-change:transform;filter:saturate(1.05) contrast(1.05)}
.hub-vel{position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,6,7,.55) 0%,rgba(5,6,7,.05) 30%,rgba(5,6,7,.55) 62%,rgba(5,6,7,.96) 100%),radial-gradient(120% 70% at 50% 100%,rgba(217,45,10,.28),transparent 60%)}
.hub-txt{position:relative;z-index:10;width:100%;max-width:980px;padding:0 24px calc(env(safe-area-inset-bottom) + 12vh)}
.hub-kicker{font-size:11px;letter-spacing:.26em;text-transform:uppercase;color:${LIMA};margin:0 0 14px}
.hub-h1{margin:0;font-weight:400;line-height:.9;text-transform:uppercase;font-size:clamp(56px,15vw,190px);display:flex;flex-wrap:wrap;gap:0 .18em;align-items:baseline}
.hub-mas{color:${LAVA};text-shadow:0 0 40px rgba(255,90,0,.55)}
.hub-sub{margin:20px 0 0;font-size:clamp(18px,3.4vw,28px);line-height:1.3;max-width:640px;font-style:italic;color:rgba(243,241,234,.85)}
.hub-seguir{margin:34px 0 0;font-size:10px;letter-spacing:.3em;text-transform:uppercase;opacity:.55}
.hub-h2{margin:0;font-weight:400;line-height:1;text-transform:none;letter-spacing:.01em;font-size:clamp(40px,9.5vw,128px)}
.hub-frase{margin:18px 0 0;font-size:clamp(17px,3vw,26px);line-height:1.32;max-width:620px;color:rgba(243,241,234,.88)}
/* El enlace es la palabra: luz que la recorre y un trazo que se enciende debajo. Sin flechas. */
.hub-luz{position:relative;display:inline-block;color:transparent;text-decoration:none;background-image:linear-gradient(100deg,#f3f1ea 0%,#f3f1ea 38%,${LIMA} 47%,#fff 50%,${LAVA} 56%,#f3f1ea 66%,#f3f1ea 100%);background-size:260% 100%;background-position:100% 0;-webkit-background-clip:text;background-clip:text;animation:hubluz 5.5s ease-in-out infinite;padding-bottom:.08em}
.hub-luz::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,${LIMA},${LAVA});transform-origin:left;transform:scaleX(.22);animation:hubtrazo 5.5s ease-in-out infinite;box-shadow:0 0 18px rgba(255,90,0,.7)}
.hub-luz:hover::after,.hub-luz:focus-visible::after{animation:none;transform:scaleX(1)}
.hub-persona{font-size:12px;letter-spacing:.24em;text-transform:uppercase;margin-top:26px}
@keyframes hubluz{0%,100%{background-position:100% 0}50%{background-position:0% 0}}
@keyframes hubtrazo{0%,100%{transform:scaleX(.18)}50%{transform:scaleX(1)}}
.hub-rail{display:none}
/* Con JS: una sola escena fija. Altura alta por pantalla (celular: el scroll pasaba muy rápido). */
.hub-js .hub-viaje{height:calc(var(--n) * 240vh)}
.hub-js .hub-escena{position:sticky;top:0;height:100svh;overflow:hidden}
.hub-js .hub-pant{position:absolute;inset:0;min-height:0;visibility:hidden}
.hub-js .hub-rail{display:flex;flex-direction:column;gap:10px;position:fixed;right:14px;top:50%;transform:translateY(-50%);z-index:20;list-style:none;margin:0;padding:0}
.hub-rail button{width:7px;height:7px;min-height:0;min-width:0;display:block;border-radius:50%;border:0;padding:0;background:rgba(243,241,234,.35);transition:all .3s;cursor:pointer}
.hub-rail button[data-on="1"]{background:${LIMA};height:22px;border-radius:4px;box-shadow:0 0 12px ${LIMA}}
@media (min-width:900px){.hub-fotoc{left:34%;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 34%);mask-image:linear-gradient(90deg,transparent 0,#000 34%)}.hub-h1{font-size:clamp(56px,8.4vw,150px)}.hub-js .hub-viaje{height:calc(var(--n) * 200vh)}.hub-txt{padding-left:7vw}}
@media (prefers-reduced-motion:reduce){.hub-luz,.hub-luz::after{animation-duration:12s}}
`
