// Portada de byroncujano.company: link tree de una sola columna, pensado para el celular (diseño de referencia de Byron, 2026-12-29):
// lienzo crema, verde profundo y coral; foto en marco de vidrio; tarjetas que son los enlaces. Componente de servidor (sin JavaScript
// de página): carga al instante. Los textos y enlaces salen de lib/hub/lineas.ts (otra persona cambia datos, no componente).
import { BadgeCheck, ChevronRight, Instagram, MessageCircle, Building2, Box, Handshake, Cpu, GraduationCap, ArrowRight, Sparkles } from 'lucide-react'
import { HUB, type LineaHub } from '@/lib/hub/lineas'
import type { Idioma } from '@/lib/pagina/tipos'

const VERDE = '#12302a', CORAL = '#f2653f', CREMA = '#f3eee6', TINTA = '#1b1f1c'
const SERIF = 'var(--font-serif-cine), Georgia, serif'
const externo = (u: string) => (/^https?:\/\//.test(u) && !u.includes('crm.321archlab.com/byron') ? { target: '_blank', rel: 'noopener' } : {})
const ICONO: Record<string, typeof Box> = { cargotectura: Box, negocios: Handshake, aiuda: Cpu, iacademy: GraduationCap, mentoria: Sparkles }

export default function Hub({ lineas, idioma, whatsapp }: { lineas: LineaHub[]; idioma: Idioma; whatsapp?: string }) {
  const t = HUB[idioma]
  const por = (id: string) => lineas.find((l) => l.id === id)!
  const l321 = por('321'), ig = por('instagram'), mentoria = por('mentoria'), academy = por('iacademy')
  const lista = ['cargotectura', 'negocios', 'aiuda'].map(por)
  const otro = idioma === 'en' ? { href: '/', txt: 'ES' } : { href: '/?lang=en', txt: 'EN' }
  const hist = idioma === 'en' ? '/byron?lang=en' : '/byron'
  const fotos = [['retrato-silla', 'center 20%'], ['taller-pizarra', 'center 25%'], ['speaker-escenario', 'center 20%'], ['obra-losa-terminada', 'center 40%']]

  return (
    <div className="hub" style={{ background: CREMA, color: TINTA, minHeight: '100svh' }}>
      <style>{CSS}</style>
      <div className="hub-fondo" aria-hidden />
      <main className="hub-col">
        <header className="hub-top">
          <span className="hub-logo"><i style={{ background: VERDE }}><b style={{ background: CORAL }} /></i>Byron Cujano</span>
          <a href={otro.href} className="hub-lang" aria-label={t.idioma}>{otro.txt}</a>
        </header>

        <section className="hub-perfil">
          <div className="hub-marco" style={{ ['--v' as string]: VERDE }}>
            <svg width="0" height="0" aria-hidden><defs><clipPath id="blob" clipPathUnits="objectBoundingBox"><path d="M.5.02C.72.0.97.1.98.34c.02.24-.12.45-.2.62-.08.17-.3.04-.5.03C.1.98.02.78.02.52S.1.04.5.02Z" /></clipPath></defs></svg>
            <span className="hub-vidrio" aria-hidden />
            <span className="hub-orbe o1" aria-hidden /><span className="hub-orbe o2" aria-hidden /><span className="hub-orbe o3" aria-hidden />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={HUB.portada} alt={HUB.nombre} className="hub-foto" fetchPriority="high" width={600} height={750} />
            <span className="hub-chip">{t.chip}<Sparkles size={13} /></span>
          </div>
          <h1 className="hub-nombre" style={{ fontFamily: SERIF }}>{HUB.nombre}<BadgeCheck size={22} fill={CORAL} color={CREMA} strokeWidth={2} aria-hidden /></h1>
          <p className="hub-lema">{t.lema}</p>
          <p className="hub-bio">{t.bio}</p>
          <div className="hub-botones">
            <a href={mentoria.url} className="hub-boton hub-boton-v" style={{ background: VERDE }}>{t.trabaja}<ArrowRight size={16} /></a>
            <a href={hist} className="hub-boton hub-boton-c">{t.historia}</a>
          </div>
          <nav className="hub-redes" aria-label={t.enlaces}>
            <a href={ig.url} {...externo(ig.url)} aria-label="Instagram @soybyroncujano" style={{ background: CORAL }}><Instagram size={20} /></a>
            <a href={por('negocios').url} {...externo(por('negocios').url)} aria-label="Instagram @tresdosuno.inmo"><Building2 size={20} /></a>
            {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener" aria-label="WhatsApp"><MessageCircle size={20} /></a>}
          </nav>
        </section>

        <section className="hub-bento">
          <a href={l321.url} {...externo(l321.url)} className="hub-grande" style={{ backgroundImage: `url(${l321.foto})`, backgroundPosition: l321.posicion }}>
            <span className="hub-grande-chip"><Sparkles size={13} />{t.destacado}</span>
            <strong style={{ fontFamily: SERIF }}>{l321[idioma].nombre}</strong>
            <small>{l321[idioma].corto}</small>
            <i style={{ background: CORAL }}><ArrowRight size={20} /></i>
          </a>
          <div className="hub-lista">
            {lista.map((l, i) => { const I = ICONO[l.id]; return (
              <a key={l.id} href={l.url} {...externo(l.url)} className="hub-item">
                <span className="hub-ico" style={i === 2 ? { background: VERDE, color: CREMA } : { color: CORAL }}><I size={20} /></span>
                <span className="hub-item-t"><b>{l[idioma].nombre}</b><small>{l[idioma].corto}</small></span>
                <ChevronRight size={16} />
              </a>) })}
          </div>
        </section>

        <a href={academy.url} {...externo(academy.url)} className="hub-oscura" style={{ background: VERDE }}>
          <span className="hub-oscura-foto" style={{ backgroundImage: `url(${academy.foto})`, backgroundPosition: academy.posicion }} />
          <span className="hub-oscura-t"><small>{t.capitulos.ia}</small><b style={{ fontFamily: SERIF }}>{academy[idioma].nombre}</b><em>{academy[idioma].corto}</em></span>
          <span className="hub-onda" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.12}s`, background: CORAL }} />)}</span>
          <span className="hub-play"><ArrowRight size={18} /></span>
        </a>

        <a href={mentoria.url} className="hub-news">
          <span className="hub-ico" style={{ color: CORAL }}><Sparkles size={20} /></span>
          <span className="hub-item-t"><b>{mentoria[idioma].nombre}</b><small>{mentoria[idioma].corto}</small></span>
          <span className="hub-sub" style={{ background: CORAL }}>{idioma === 'en' ? 'Learn more' : 'Conocer'}<ArrowRight size={14} /></span>
        </a>

        <a href={hist} className="hub-fotos" aria-label={t.historia}>
          {fotos.map(([f, pos]) => <span key={f} style={{ backgroundImage: `url(/pagina/byroncujano/${f}.webp)`, backgroundPosition: pos }} />)}
        </a>
        <p className="hub-pie">© Byron Cujano · Quito, Ecuador</p>
      </main>
    </div>
  )
}

const CSS = `
.hub{position:relative;overflow:hidden;font-family:var(--font-inter),system-ui,sans-serif;-webkit-font-smoothing:antialiased}
:where(.hub) a{color:inherit;text-decoration:none;-webkit-tap-highlight-color:transparent}
.hub-fondo{position:absolute;inset:0;background:radial-gradient(60% 40% at 20% 0%,#fff9ef 0,transparent 70%),radial-gradient(50% 35% at 100% 55%,#e5efe2 0,transparent 70%)}
.hub-col{position:relative;max-width:460px;margin:0 auto;padding:calc(env(safe-area-inset-top) + 18px) 18px calc(env(safe-area-inset-bottom) + 30px);display:flex;flex-direction:column;gap:14px}
.hub-col>*{animation:hubin .7s cubic-bezier(.2,.7,.2,1) both}
.hub-col>:nth-child(2){animation-delay:.08s}.hub-col>:nth-child(3){animation-delay:.16s}.hub-col>:nth-child(4){animation-delay:.24s}.hub-col>:nth-child(5){animation-delay:.32s}.hub-col>:nth-child(6){animation-delay:.4s}
@keyframes hubin{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.hub-top{display:flex;justify-content:space-between;align-items:center}
.hub-logo{display:flex;align-items:center;gap:9px;font-weight:600;font-size:17px;letter-spacing:-.01em}
.hub-logo i{width:24px;height:24px;border-radius:8px 8px 8px 3px;display:grid;place-items:center}.hub-logo b{width:9px;height:9px;border-radius:50%}
.hub-lang{width:42px;height:42px;border-radius:50%;background:#fffdf8;display:grid;place-items:center;font-size:12px;font-weight:600;letter-spacing:.08em;box-shadow:0 2px 10px rgba(18,48,42,.1)}
.hub-perfil{position:relative;display:flex;flex-direction:column;align-items:flex-start;padding-right:58px}
.hub-marco{position:relative;width:78%;aspect-ratio:4/5;align-self:center;margin:6px 0 4px -34px}
.hub-vidrio{position:absolute;inset:-3% -4% -2% -3%;clip-path:url(#blob);background:linear-gradient(135deg,#3f8f6b 0%,rgba(255,255,255,.55) 40%,#f5a37f 100%);opacity:.9;animation:hubresp 7s ease-in-out infinite;filter:saturate(1.1)}
.hub-foto{position:absolute;inset:4% 3% 3% 5%;width:92%;height:93%;object-fit:cover;object-position:center 22%;clip-path:url(#blob);border-radius:0}
.hub-chip{position:absolute;left:-2%;top:46%;display:flex;align-items:center;gap:6px;background:rgba(255,253,248,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.7);padding:9px 13px;border-radius:16px;font-size:13px;line-height:1.2;max-width:112px;box-shadow:0 6px 20px rgba(18,48,42,.14);animation:hubflota 6s ease-in-out infinite}
.hub-orbe{position:absolute;border-radius:50%;animation:hubflota 7s ease-in-out infinite}
.o1{width:20px;height:20px;top:2%;right:6%;background:radial-gradient(circle at 30% 30%,#ff9a76,#d9482a)}
.o2{width:26px;height:26px;bottom:20%;right:-6%;background:radial-gradient(circle at 30% 30%,#ff9a76,#d9482a);animation-delay:-2s}
.o3{width:22px;height:22px;top:16%;left:6%;background:radial-gradient(circle at 30% 30%,#2f6b55,#0e2a24);animation-delay:-4s}
@keyframes hubflota{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes hubresp{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.025) rotate(1.2deg)}}
.hub-nombre{display:flex;align-items:center;gap:9px;margin:6px 0 0;font-weight:400;font-size:clamp(40px,12vw,54px);line-height:1;letter-spacing:-.015em}
.hub-lema{margin:8px 0 0;font-size:14px;color:#7a7f78;letter-spacing:.01em}
.hub-bio{margin:10px 0 0;font-size:15px;line-height:1.45;color:#2b302c;max-width:300px}
.hub-botones{display:flex;gap:10px;margin-top:16px;width:calc(100% + 58px);flex-wrap:wrap}
.hub-boton{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:52px;padding:0 20px;border-radius:26px;font-size:15px;font-weight:500;transition:transform .2s}
.hub-boton-v{color:#f3eee6;flex:1.25;box-shadow:0 8px 20px rgba(18,48,42,.28)}
.hub-boton-c{background:rgba(255,253,248,.9);flex:1;box-shadow:0 2px 10px rgba(18,48,42,.08)}
.hub a:active{transform:scale(.97)}
.hub-redes{position:absolute;right:0;top:10px;display:flex;flex-direction:column;gap:6px;padding:8px 6px;border-radius:30px;background:${VERDE};border:2px solid ${CORAL};box-shadow:0 10px 28px rgba(18,48,42,.3)}
.hub-redes a{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:#f3eee6}
.hub-bento{display:grid;grid-template-columns:1.12fr 1fr;gap:12px;margin-top:6px}
.hub-grande{position:relative;min-height:236px;border-radius:26px;background-size:cover;padding:16px;display:flex;flex-direction:column;justify-content:flex-end;color:#fff;overflow:hidden;box-shadow:0 12px 30px rgba(18,48,42,.22)}
.hub-grande::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,25,21,.1) 20%,rgba(10,25,21,.82) 100%)}
.hub-grande>*{position:relative}
.hub-grande-chip{position:absolute!important;top:12px;left:12px;display:flex;align-items:center;gap:5px;background:rgba(255,253,248,.88);color:${TINTA};padding:6px 10px;border-radius:14px;font-size:12px}
.hub-grande strong{font-weight:400;font-size:21px;line-height:1.05;max-width:150px;padding-right:30px}
.hub-grande small{font-size:12px;opacity:.85;margin:5px 0 4px;max-width:100px;line-height:1.3}
.hub-grande i{position:absolute!important;right:12px;bottom:12px;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-style:normal}
.hub-lista{display:flex;flex-direction:column;gap:10px}
.hub-item,.hub-news{display:flex;align-items:center;gap:11px;background:rgba(255,253,248,.92);border-radius:20px;padding:12px 12px;box-shadow:0 4px 16px rgba(18,48,42,.08);flex:1;transition:transform .2s}
.hub-ico{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:#f6efe6}
.hub-item-t{display:flex;flex-direction:column;min-width:0;flex:1}.hub-item-t b{font-weight:600;font-size:13.5px;line-height:1.2}.hub-item-t small{font-size:11.5px;color:#7a7f78;margin-top:2px;line-height:1.25}
.hub-item svg:last-child{flex:none;color:#4b514b}
.hub-oscura{position:relative;display:flex;align-items:center;gap:14px;border-radius:24px;padding:14px;color:#f3eee6;overflow:hidden;box-shadow:0 12px 28px rgba(18,48,42,.28)}
.hub-oscura-foto{flex:none;width:62px;height:62px;border-radius:14px;background-size:cover}
.hub-oscura-t{display:flex;flex-direction:column;min-width:0}.hub-oscura-t small{font-size:12px;opacity:.65}.hub-oscura-t b{font-weight:400;font-size:25px;line-height:1.1}.hub-oscura-t em{font-style:normal;font-size:12px;opacity:.7;margin-top:2px}
.hub-onda{margin-left:auto;display:flex;align-items:center;gap:3px;height:34px}
.hub-onda i{display:block;width:3px;height:100%;border-radius:2px;transform-origin:center;animation:hubonda 1.1s ease-in-out infinite}
@keyframes hubonda{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
.hub-play{flex:none;width:44px;height:44px;border-radius:50%;background:#0b1f1a;display:grid;place-items:center}
.hub-news{flex:none;border-radius:22px;padding:14px}
.hub-sub{flex:none;display:flex;align-items:center;gap:6px;color:#fff;padding:11px 15px;border-radius:20px;font-size:13px;font-weight:600}
.hub-fotos{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}
.hub-fotos span{aspect-ratio:1;border-radius:16px;background-size:cover;box-shadow:0 4px 14px rgba(18,48,42,.14)}
.hub-pie{text-align:center;font-size:11px;color:#8b8f88;margin:6px 0 0}
@media (prefers-reduced-motion:reduce){.hub-col>*{animation:none}.hub-onda i,.hub-vidrio,.hub-orbe,.hub-chip{animation-duration:14s}}
@media (min-width:700px){.hub-col{padding-top:40px}}
`
