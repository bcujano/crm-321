"""Creativos de PAUTA de Black Friday de 321 (sesión «Anuncios 321», 2026-11-08).

Byron: «quiero variedad en creativos, ninguno se parece, ni siquiera dice lo mismo; cada creativo como hecho por un diseñador
distinto; solo la identidad de marca se mantiene». Por eso cada pieza es un concepto, una composición y un mensaje propios; lo
común es la marca: emblema y nombre de 321, @tresdosuno.inmo, la paleta del sitio (tinta, crema, madera) y sus fuentes
(Instrument Serif, Bricolage Grotesque, DM Mono).

Los precios NO se escriben aquí: salen del Catálogo 321 en vivo con la misma cuenta que el orgánico (`Datos` de
scripts/redes/black-friday-2026/generar.py: catálogo + flete, menos el descuento, + IVA). Sin catálogo no se dibuja nada.
Fotos: solo propias de 321 (Byron) o captura de nuestra propia calculadora. Ninguna obra ajena va en un anuncio pagado.

Uso (Python del estudio, trae Playwright):
  C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321/black-friday/creativos.py [--solo bf-ticket]
Salida: scripts/anuncios/321/black-friday/salida/<id>.jpg (1080×1350) y piezas.json (texto, título, palabra de cada anuncio).
"""
from __future__ import annotations

import argparse
import base64
import datetime as dt
import importlib.util
import json
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[3]
SALIDA = AQUI / "salida"

_spec = importlib.util.spec_from_file_location("bf_org", RAIZ / "scripts/redes/black-friday-2026/generar.py")
_bf = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_bf)  # type: ignore[union-attr]
usd = _bf.usd


def b64(p: Path) -> str:
    tipo = "image/png" if p.suffix == ".png" else "image/webp" if p.suffix == ".webp" else "image/jpeg"
    return f"data:{tipo};base64," + base64.b64encode(p.read_bytes()).decode()


FUENTES = ("https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Bricolage+Grotesque:opsz,wght@12..96,300..800"
           "&family=DM+Mono:wght@300;400;500&display=block")
TINTA, CREMA, MADERA = "#141210", "#f4efe7", "#b4582b"


def base(cuerpo: str, css: str) -> str:
    return f"""<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{FUENTES}">
<style>*{{margin:0;padding:0;box-sizing:border-box}}html,body{{width:1080px;height:1350px;overflow:hidden}}
.serif{{font-family:'Instrument Serif',serif}}.sans{{font-family:'Bricolage Grotesque',sans-serif}}.mono{{font-family:'DM Mono',monospace}}
{css}</style></head><body>{cuerpo}</body></html>"""


def marca(color: str = CREMA, emblema: str = "blanco") -> str:
    """Firma de marca: emblema + 321 Soluciones Inmobiliarias + cuenta. Igual en todas; cambia solo el color según el fondo."""
    img = RAIZ / ("public/brand/emblema-321-blanco.png" if emblema == "blanco" else "public/brand/icono-321.png")
    return (f'<div class="firma" style="display:flex;align-items:center;gap:14px;color:{color}">'
            f'<img src="{b64(img)}" style="width:46px;height:46px;border-radius:10px">'
            f'<div class="sans" style="font-size:20px;line-height:1.1;font-weight:600">321 Soluciones Inmobiliarias'
            f'<div class="mono" style="font-size:15px;font-weight:400;opacity:.75">@tresdosuno.inmo</div></div></div>')


class Piezas:
    def __init__(self) -> None:
        self.d = _bf.Datos()
        self.hoy = dt.date.today()

    # ── 1. Ticket: la cuenta del ahorro, como una factura impresa ─────────────────────────────────────────────
    def bf_ticket(self) -> tuple[str, dict]:
        c, r = "CARGO_S60_1D", "costa"
        lista, final = self.d.precio_final(c, r), self.d.precio_bf(c, r)
        pct = self.d.descuento(c)
        filas = [("Suite de lujo 60 m² · Costa", usd(lista)), ("Flete al terreno", "incluido"),
                 (f"Black Friday −{pct} %", "−" + usd(lista - final))]
        lineas = "".join(f'<div class="fila"><span>{a}</span><span>{b}</span></div>' for a, b in filas)
        barras = "".join(f'<i style="width:{w}px"></i>' for w in [3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 3, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 3, 2, 1, 1, 3, 2, 1])
        html = base(f"""
<div class="fondo"></div>
<div class="tk mono">
  <div class="cab"><b class="sans">321</b><span>COMPROBANTE DE AHORRO</span><span>N.º BF-2026 · {self.hoy:%d/%m/%Y}</span></div>
  <div class="raya"></div>{lineas}<div class="raya"></div>
  <div class="total"><span>TOTAL</span><span class="sans">{usd(final)}</span></div>
  <div class="iva">+ IVA · precio 2026 congelado</div>
  <div class="raya"></div>
  <div class="fila"><span>Reserva hoy</span><span>$600</span></div>
  <div class="nota">se descuenta completa del total · 10 días para firmar</div>
  <div class="raya"></div>
  <div class="valido">VÁLIDO HASTA EL 27·11·2026 · 23:59</div>
  <div class="barras">{barras}</div>
  <div class="esc">ESCRIBE <b>AIRBNB</b> Y TE MANDAMOS CUÁNTO FACTURA TU PLAYA</div>
</div>
<div class="titulo serif">Haz la cuenta<br><i>antes</i> que nadie.</div>
<div class="pie">{marca()}</div>""", f"""
body{{background:{TINTA}}}.fondo{{position:absolute;inset:0;background:radial-gradient(900px 700px at 70% 30%,#3a2a20,{TINTA})}}
.titulo{{position:absolute;left:70px;top:70px;color:{CREMA};font-size:96px;line-height:.95}}.titulo i{{color:{MADERA}}}
.tk{{position:absolute;left:300px;top:330px;width:640px;background:#fbf8f2;color:#1d1a17;padding:48px 50px 40px;transform:rotate(-3deg);
box-shadow:0 40px 80px rgba(0,0,0,.55);font-size:23px;
-webkit-mask:radial-gradient(14px at 50% 100%,#0000 98%,#000) 0 0/28px 100%}}
.cab{{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:18px;letter-spacing:.12em}}.cab b{{font-size:54px;letter-spacing:0}}
.raya{{border-top:2px dashed #8d857b;margin:22px 0}}.fila{{display:flex;justify-content:space-between;margin:10px 0}}
.total{{display:flex;justify-content:space-between;align-items:baseline;font-size:30px;font-weight:500}}.total .sans{{font-size:64px;font-weight:800}}
.iva{{text-align:right;font-size:18px;color:#6a625a}}.nota{{font-size:16px;color:#6a625a}}.valido{{text-align:center;font-size:19px;letter-spacing:.08em}}
.barras{{display:flex;gap:3px;justify-content:center;height:56px;margin:20px 0 14px}}.barras i{{background:#1d1a17;display:block}}
.esc{{text-align:center;font-size:17px;letter-spacing:.06em}}.esc b{{color:{MADERA}}}
.pie{{position:absolute;left:70px;bottom:60px}}""")
        return html, {"palabra": "AIRBNB", "segmento": "costa",
                      "titulo": f"Suite frente al mar: {usd(final)} + IVA",
                      "texto": (f"La cuenta completa, sin letra chica: suite de lujo de 60 m² en la Costa, con el flete incluido, {usd(lista)} + IVA. "
                                f"Con Black Friday baja {pct} %: {usd(final)} + IVA.\n"
                                "Reservas con $600, que se descuentan completos del total, y tienes 10 días para firmar.\n"
                                "Hasta el viernes 27 de noviembre, 23:59.\n"
                                "Escríbenos AIRBNB y te mandamos cuánto factura un alojamiento en tu playa."),
                      "descripcion": "Precio 2026 congelado hasta el 27-nov"}

    # ── 2. Plano: la lámina de arquitectura de una casa de 60 m² ──────────────────────────────────────────────
    def bf_plano(self) -> tuple[str, dict]:
        c, r = "CARGO_C60_2D", "sierra"
        final = self.d.precio_bf(c, r)
        html = base(f"""
<div class="hoja">
 <div class="grid"></div>
 <div class="pre serif">Tu terreno<br>ya tiene <i>plano.</i></div>
 <svg class="planta" viewBox="0 0 1220 520" fill="none" stroke="#eaf1ff" stroke-width="5">
  <rect x="10" y="10" width="1200" height="500"/>
  <line x1="610" y1="10" x2="610" y2="510"/>
  <line x1="300" y1="10" x2="300" y2="300"/><line x1="10" y1="300" x2="610" y2="300"/>
  <line x1="920" y1="10" x2="920" y2="260"/><line x1="610" y1="260" x2="1210" y2="260"/>
  <path d="M300 230 A70 70 0 0 1 370 300" stroke-width="2"/><path d="M610 400 A70 70 0 0 1 680 470" stroke-width="2"/>
  <rect x="640" y="300" width="560" height="190" stroke-width="2" stroke-dasharray="10 8"/>
  <g font-family="DM Mono" font-size="26" fill="#eaf1ff" stroke="none">
   <text x="60" y="160">DORMITORIO 1</text><text x="330" y="160">BAÑO</text><text x="640" y="140">DORMITORIO 2</text>
   <text x="950" y="140">BAÑO 2</text><text x="60" y="420">SALA · COMEDOR</text><text x="700" y="410">COCINA ABIERTA</text>
  </g>
 </svg>
 <div class="cota mono">←────────────── 12,00 m ──────────────→</div>
 <div class="rotulo mono">
  <div class="c1"><span>PROYECTO</span><b class="sans">Casa de lujo · 60 m² · 2 dormitorios</b></div>
  <div class="c2"><span>UBICACIÓN</span>Quito y los valles</div>
  <div class="c2"><span>OBRA</span>4 sem. fábrica + 1 instalación</div>
  <div class="c3"><span>PRECIO BLACK FRIDAY</span><b class="sans">{usd(final)} <small>+ IVA</small></b></div>
  <div class="c2"><span>LÁMINA</span>BF-01 · hasta 27/11</div>
  <div class="c2"><span>ESCRIBE</span><b>TERRENO</b></div>
 </div>
 <div class="pie">{marca('#eaf1ff')}</div>
</div>""", """
body{background:#123a7a}.hoja{position:absolute;inset:0;background:linear-gradient(160deg,#1a4a94,#0e2e63)}
.grid{position:absolute;inset:0;background-image:linear-gradient(#ffffff12 1px,transparent 1px),linear-gradient(90deg,#ffffff12 1px,transparent 1px);background-size:36px 36px}
.pre{position:absolute;left:70px;top:70px;color:#eaf1ff;font-size:104px;line-height:.95}.pre i{color:#ffcf9e}
.planta{position:absolute;left:70px;top:400px;width:940px}
.cota{position:absolute;left:70px;top:790px;width:940px;text-align:center;color:#eaf1ff;font-size:22px;letter-spacing:.05em}
.rotulo{position:absolute;left:70px;right:70px;bottom:150px;display:grid;grid-template-columns:2fr 1fr 1fr;border:3px solid #eaf1ff;color:#eaf1ff;font-size:20px}
.rotulo>div{padding:16px 18px;border:1.5px solid #eaf1ff88;display:flex;flex-direction:column;gap:6px}.rotulo span{font-size:14px;opacity:.7;letter-spacing:.1em}
.rotulo b{font-size:26px}.rotulo .c3 b{font-size:44px;color:#ffcf9e}.rotulo small{font-size:20px}
.pie{position:absolute;left:70px;bottom:50px}""")
        return html, {"palabra": "TERRENO", "segmento": "sierra",
                      "titulo": "Tu terreno ya tiene plano",
                      "texto": (f"Casa de lujo de 60 m², 2 dormitorios y 2 baños, para tu terreno en Quito o los valles: {usd(final)} + IVA con Black Friday.\n"
                                "4 semanas en fábrica y 1 de instalación, con el terreno listo.\n"
                                "Hasta el viernes 27 de noviembre, 23:59. Reservas con $600, que se descuentan del total.\n"
                                "Escríbenos TERRENO y te mandamos el precio para tu terreno."),
                      "descripcion": "Quito y los valles · Black Friday"}

    # ── 3. Portada de revista: el CEO, sin precio ─────────────────────────────────────────────────────────────
    def bf_ceo(self) -> tuple[str, dict]:
        foto = b64(RAIZ / "public/pagina/byroncujano/retrato-oficina.webp")
        html = base(f"""
<div class="foto" style="background-image:url('{foto}')"></div><div class="velo"></div>
<div class="mast sans">321<span class="mono">EDICIÓN BLACK FRIDAY · NOV 2026</span></div>
<div class="cita serif">«Antes de que pagues un dólar, <i>hablamos</i> veinte minutos.»</div>
<div class="quien mono">CBR. BYRON CUJANO · EMPRESARIO, CONSTRUCTOR Y CEO DE 321 SOLUCIONES INMOBILIARIAS</div>
<div class="lat sans"><b>20 min</b>videollamada<br>gratis<hr><b>CEO</b>escribe esta<br>palabra</div>
<div class="pie">{marca()}</div>""", f"""
body{{background:{TINTA}}}.foto{{position:absolute;inset:0;background-size:cover;background-position:center 20%}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,#14121066 0%,#14121000 30%,#141210cc 70%,{TINTA} 100%)}}
.mast{{position:absolute;left:60px;top:40px;color:{CREMA};font-size:210px;font-weight:800;line-height:.9;letter-spacing:-8px}}
.mast span{{display:block;font-size:20px;letter-spacing:.2em;font-weight:400;margin-top:10px}}
.cita{{position:absolute;left:60px;right:300px;bottom:250px;color:{CREMA};font-size:78px;line-height:1}}.cita i{{color:#e7a27c}}
.quien{{position:absolute;left:60px;right:300px;bottom:180px;color:{CREMA};font-size:17px;letter-spacing:.08em;opacity:.85}}
.lat{{position:absolute;right:60px;bottom:200px;width:200px;color:{CREMA};font-size:20px;text-align:right}}
.lat b{{display:block;font-size:64px;color:#e7a27c;line-height:1}}.lat hr{{border:0;border-top:1px solid #f4efe766;margin:18px 0}}
.pie{{position:absolute;left:60px;bottom:50px}}""")
        return html, {"palabra": "CEO", "segmento": "ceo",
                      "titulo": "20 minutos con quien decide",
                      "texto": ("Antes de reservar nada, hablas 20 minutos por videollamada con CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias. "
                                "Gratis y sin compromiso.\n"
                                "Le cuentas tu terreno o tu idea, y sales con el camino claro: qué se puede, cuánto cuesta y en qué plazo.\n"
                                "Solo hasta el viernes 27 de noviembre.\n"
                                "Escríbenos CEO y te agendamos."),
                      "descripcion": "Videollamada gratis hasta el 27-nov"}

    # ── 4. Cartel suizo: la fecha y el precio que no sube ─────────────────────────────────────────────────────
    def bf_fecha(self) -> tuple[str, dict]:
        c, r = "CARGO_M30_SUITE", "sierra"
        final = self.d.precio_bf(c, r)
        html = base(f"""
<div class="g sans">
 <div class="n">27</div><div class="m">11</div>
 <div class="t1">El precio 2027<br>sube.</div><div class="t2">El tuyo<br>no.</div>
 <div class="dato mono">SUITE 30 m² · LUJO · DESDE<br><b class="sans">{usd(final)}</b> + IVA<br>RESERVA $600 · HASTA 23:59</div>
 <div class="esc mono">ESCRIBE<br><b class="sans">PRECIO</b></div>
</div>
<div class="pie">{marca(TINTA, 'color')}</div>""", f"""
body{{background:{CREMA}}}.g{{position:absolute;inset:0;color:{TINTA}}}
.n{{position:absolute;left:40px;top:-40px;font-size:560px;font-weight:800;letter-spacing:-30px;line-height:1}}
.m{{position:absolute;right:40px;top:300px;font-size:560px;font-weight:800;letter-spacing:-30px;line-height:1;color:{MADERA}}}
.t1{{position:absolute;left:60px;top:560px;font-size:56px;font-weight:300;line-height:1}}
.t2{{position:absolute;left:60px;top:700px;font-size:120px;font-weight:800;line-height:.9;color:{MADERA}}}
.dato{{position:absolute;left:60px;bottom:170px;font-size:20px;letter-spacing:.06em;line-height:1.5;border-left:8px solid {TINTA};padding-left:22px}}
.dato b{{font-size:58px;letter-spacing:-1px}}
.esc{{position:absolute;right:60px;bottom:170px;text-align:right;font-size:20px;letter-spacing:.1em}}.esc b{{font-size:64px;color:{MADERA};letter-spacing:0}}
.pie{{position:absolute;left:60px;bottom:50px}}""")
        return html, {"palabra": "PRECIO", "segmento": "general",
                      "titulo": "El precio 2027 sube. El tuyo no.",
                      "texto": (f"En el primer trimestre de 2027 entran los precios nuevos del año. Si reservas hasta el viernes 27 de noviembre, 23:59, te quedas con el precio 2026 "
                                f"y con Black Friday: hasta 10 % menos. La suite de lujo de 30 m² parte en {usd(final)} + IVA.\n"
                                "Reserva de $600, que se descuenta completa del total.\n"
                                "Escríbenos PRECIO y te mandamos el de tu suite."),
                      "descripcion": "Reserva hasta el 27 de noviembre"}

    # ── 5. Perfil del Ecuador: Costa, Sierra y Amazonía con su precio, para quien vive fuera ─────────────────
    def bf_perfil(self) -> tuple[str, dict]:
        c = "CARGO_C90_3D"
        p = {r: self.d.precio_bf(c, r) for r in ("costa", "sierra", "oriente")}
        html = base(f"""
<div class="cielo"></div>
<div class="t serif">Vives en Madrid, Nueva York o Milán.<br><i>Tu casa, en Ecuador.</i></div>
<svg class="perfil" viewBox="0 0 1080 520" preserveAspectRatio="none">
 <path d="M0 470 L120 455 L220 430 L300 380 L360 300 L420 170 L470 90 L520 140 L560 60 L610 120 L660 210 L720 330 L800 400 L900 430 L1080 445 L1080 520 L0 520Z" fill="{TINTA}"/>
 <path d="M0 470 L120 455 L220 430 L300 380 L360 300 L420 170 L470 90 L520 140 L560 60 L610 120 L660 210 L720 330 L800 400 L900 430 L1080 445" fill="none" stroke="{MADERA}" stroke-width="4"/>
</svg>
<div class="pin mono" style="left:90px;top:640px"><b class="sans">Costa</b>{usd(p['costa'])}</div>
<div class="pin mono" style="left:420px;top:520px"><b class="sans">Sierra</b>{usd(p['sierra'])}</div>
<div class="pin mono" style="left:790px;top:690px"><b class="sans">Amazonía</b>{usd(p['oriente'])}</div>
<div class="leyenda mono">CASA DE LUJO · 90 m² · 3 DORMITORIOS · + IVA · BLACK FRIDAY HASTA EL 27/11</div>
<div class="pasos sans"><span>1 · Videollamada</span><span>2 · Reservas con un enlace de pago</span><span>3 · Ves la obra por video</span></div>
<div class="esc mono">ESCRIBE <b>ECUADOR</b></div>
<div class="pie">{marca()}</div>""", f"""
body{{background:{TINTA}}}.cielo{{position:absolute;inset:0;background:linear-gradient(180deg,#e9d9c4 0%,#d9a983 45%,#b4582b 75%)}}
.t{{position:absolute;left:60px;top:70px;right:60px;color:{TINTA};font-size:70px;line-height:1}}.t i{{color:#fff8ee}}
.perfil{{position:absolute;left:0;top:560px;width:1080px;height:520px}}
.pin{{position:absolute;color:{TINTA};background:{CREMA};padding:12px 18px;border-radius:4px;font-size:24px;box-shadow:0 8px 24px #0004}}
.pin b{{display:block;font-size:20px;color:{MADERA}}}
.leyenda{{position:absolute;left:60px;right:60px;top:1100px;color:{CREMA};font-size:17px;letter-spacing:.06em}}
.pasos{{position:absolute;left:60px;right:60px;top:1150px;display:flex;justify-content:space-between;color:{CREMA};font-size:21px}}
.esc{{position:absolute;right:60px;bottom:55px;color:{CREMA};font-size:20px;letter-spacing:.1em}}.esc b{{color:#e7a27c;font-size:34px}}
.pie{{position:absolute;left:60px;bottom:45px}}""")
        return html, {"palabra": "ECUADOR", "segmento": "migrante",
                      "titulo": "Tu casa en Ecuador, desde donde vivas",
                      "texto": ("Para el ecuatoriano que vive fuera y quiere volver a algo suyo. Casa de lujo de 90 m² y 3 dormitorios, con Black Friday: "
                                f"Costa {usd(p['costa'])}, Sierra {usd(p['sierra'])}, Amazonía {usd(p['oriente'])}, más IVA.\n"
                                "Hablas por videollamada, reservas con un enlace de pago desde tu país y ves la obra por video.\n"
                                "Hasta el viernes 27 de noviembre, 23:59.\n"
                                "Escríbenos ECUADOR y te mandamos el precio y cómo reservar."),
                      "descripcion": "Reserva desde el exterior"}

    # ── 6. Gráfico: cuánto cuesta el m² de lujo, contenedor vs. tradicional (regalo: el informe abierto) ───────
    def bf_costos(self) -> tuple[str, dict]:
        c, r = "CARGO_C60_2D", "sierra"
        m2 = self.d.precio_bf(c, r) / 60
        trad = self.d.topes["sierra"]["lujo"]
        alto = 520
        h1, h2 = alto * m2 / trad, alto
        html = base(f"""
<div class="k mono">INFORME ABIERTO · COSTO DEL m² DE LUJO · QUITO Y LOS VALLES</div>
<div class="t sans">Mismo lujo.<br><span>{round((1 - m2 / trad) * 100)} % menos</span> por m².</div>
<div class="barras">
 <div class="b"><div class="v mono">{usd(trad)}</div><div class="col" style="height:{h2}px;background:#2b2724"></div><div class="l sans">Construcción tradicional de lujo</div></div>
 <div class="b"><div class="v mono">{usd(m2)}</div><div class="col" style="height:{h1}px;background:{MADERA}"></div><div class="l sans">Cargotectura de lujo 321<br><small class="mono">casa 60 m² · Black Friday</small></div></div>
</div>
<div class="regalo sans">Te regalamos el informe completo, con fuentes. <b>Escribe TERRENO.</b></div>
<div class="nota mono">Precios + IVA, sin terreno. Tradicional: tope de lujo de nuestro informe de costos. Black Friday hasta el 27/11, 23:59.</div>
<div class="pie">{marca(TINTA, 'color')}</div>""", f"""
body{{background:#ece6dc}}.k{{position:absolute;left:70px;top:70px;font-size:18px;letter-spacing:.12em;color:#5b534b}}
.t{{position:absolute;left:70px;top:120px;font-size:96px;font-weight:700;line-height:.95;color:{TINTA}}}.t span{{color:{MADERA}}}
.barras{{position:absolute;left:110px;right:110px;top:360px;height:620px;display:flex;align-items:flex-end;gap:90px;border-bottom:3px solid {TINTA}}}
.b{{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;position:relative}}
.col{{width:100%;border-radius:6px 6px 0 0}}.v{{font-size:40px;margin-bottom:12px;color:{TINTA}}}
.l{{position:absolute;top:calc(100% + 16px);font-size:22px;text-align:center;color:{TINTA};width:120%}}.l small{{font-size:15px;color:#5b534b}}
.regalo{{position:absolute;left:70px;right:70px;top:1150px;font-size:28px;color:{TINTA}}}.regalo b{{color:{MADERA}}}
.nota{{position:absolute;left:70px;right:70px;top:1200px;font-size:14px;color:#5b534b}}
.pie{{position:absolute;right:70px;bottom:40px}}""")
        return html, {"palabra": "TERRENO", "segmento": "sierra-datos",
                      "titulo": f"Lujo a {usd(m2)} por m²",
                      "texto": (f"El m² de construcción tradicional de lujo en Quito y los valles llega a {usd(trad)}. Una casa de lujo de 60 m² en contenedor, con Black Friday, "
                                f"sale a {usd(m2)} por m², + IVA y sin terreno.\n"
                                "Te regalamos el informe abierto de costos, con sus fuentes, para que compares por tu cuenta.\n"
                                "Black Friday hasta el viernes 27 de noviembre, 23:59.\n"
                                "Escríbenos TERRENO y te lo mandamos con el precio para tu terreno."),
                      "descripcion": "Informe de costos gratis"}

    # ── 7. Celular: nuestra calculadora, en vivo (regalo: tu precio y tu renta en 1 minuto) ────────────────────
    def bf_calculadora(self, captura: Path) -> tuple[str, dict]:
        img = b64(captura)
        html = base(f"""
<div class="t serif">Arma tu suite.<br><i>Mira cuánto factura.</i></div>
<div class="tel"><div class="pant" style="background-image:url('{img}')"></div><div class="isla"></div></div>
<div class="lista sans"><div><b class="n">1</b>Eliges tamaño y región</div><div><b class="n">2</b>Ves el precio Black Friday</div><div><b class="n">3</b>Ves la renta de tu zona</div>
<div class="g mono">GRATIS · 1 MINUTO · SIN REGISTRO PREVIO</div><div class="esc mono">ESCRIBE <b>PRECIO</b><br>Y TE MANDAMOS EL ENLACE</div></div>
<div class="pie">{marca()}</div>""", f"""
body{{background:linear-gradient(135deg,#1f1b18,#3b2b22)}}.t{{position:absolute;left:70px;top:70px;color:{CREMA};font-size:88px;line-height:.95}}.t i{{color:#e7a27c}}
.tel{{position:absolute;left:70px;top:330px;width:440px;height:900px;border-radius:64px;background:#0b0a09;padding:18px;box-shadow:0 40px 90px #000a,0 0 0 3px #4a3f36}}
.pant{{width:100%;height:100%;border-radius:48px;background-size:cover;background-position:top center}}
.isla{{position:absolute;top:34px;left:50%;transform:translateX(-50%);width:130px;height:34px;border-radius:20px;background:#0b0a09}}
.lista{{position:absolute;left:570px;right:60px;top:420px;color:{CREMA};font-size:30px;display:flex;flex-direction:column;gap:34px}}
.lista .n{{display:inline-grid;place-items:center;width:52px;height:52px;border-radius:50%;background:{MADERA};margin-right:16px;font-size:26px}}
.g{{font-size:17px;letter-spacing:.1em;opacity:.8;margin-top:20px}}.esc{{font-size:20px;letter-spacing:.08em}}.esc b{{color:#e7a27c;font-size:40px}}
.pie{{position:absolute;right:60px;bottom:50px}}""")
        return html, {"palabra": "PRECIO", "segmento": "calculadora",
                      "titulo": "Tu precio y tu renta en 1 minuto",
                      "texto": ("Nuestra calculadora te dice en un minuto cuánto cuesta tu suite o tu casa de lujo en contenedor, con el precio Black Friday, "
                                "y cuánto renta un alojamiento en tu zona. Gratis.\n"
                                "Black Friday hasta el viernes 27 de noviembre, 23:59: hasta 10 % menos y reserva de $600, que se descuenta del total.\n"
                                "Escríbenos PRECIO y te mandamos el enlace."),
                      "descripcion": "Calculadora gratis"}

    # ── 8. Póster de viaje en dos tintas: glamping en la Amazonía ─────────────────────────────────────────────
    def bf_glamping(self) -> tuple[str, dict]:
        c, r = "CARGO_M60_4X15", "oriente"
        final = self.d.precio_bf(c, r)
        arboles = "".join(f'<div class="ar" style="left:{x}px;height:{h}px;width:{w}px"></div>' for x, h, w in
                          [(-40, 620, 220), (120, 520, 180), (260, 700, 240), (480, 560, 200), (640, 660, 230), (820, 540, 190), (950, 640, 220)])
        html = base(f"""
<div class="sol"></div>{arboles}
<div class="caja"><i></i><i></i><i></i><i></i></div>
<div class="t sans">AMAZONÍA</div><div class="s serif">cuatro suites,<br>un solo bosque.</div>
<div class="dato mono">4 SUITES DE 15 m² · LUJO · CON FLETE<br><b class="sans">{usd(final)}</b> + IVA · BLACK FRIDAY −10 %</div>
<div class="esc mono">ESCRIBE <b>GLAMPING</b></div>
<div class="pie">{marca(CREMA)}</div>""", f"""
body{{background:#e8e1cf}}.sol{{position:absolute;left:600px;top:150px;width:360px;height:360px;border-radius:50%;background:{MADERA};mix-blend-mode:multiply}}
.ar{{position:absolute;bottom:420px;border-radius:50% 50% 8px 8px;background:#1f4a3a;mix-blend-mode:multiply;opacity:.92}}
.caja{{position:absolute;left:200px;right:200px;bottom:430px;height:110px;display:flex;gap:14px}}.caja i{{flex:1;background:{TINTA};border-top:10px solid {MADERA}}}
.t{{position:absolute;left:60px;top:60px;font-size:150px;font-weight:800;letter-spacing:-4px;color:#1f4a3a;mix-blend-mode:multiply}}
.s{{position:absolute;left:64px;top:230px;font-size:62px;line-height:1;color:{TINTA}}}
body::after{{content:'';position:absolute;left:0;right:0;bottom:0;height:430px;background:#1f4a3a}}
.dato{{position:absolute;z-index:2;left:60px;bottom:190px;color:{CREMA};font-size:20px;letter-spacing:.06em;line-height:1.6}}.dato b{{font-size:60px;letter-spacing:-1px}}
.esc{{position:absolute;z-index:2;right:60px;bottom:200px;color:{CREMA};font-size:20px;letter-spacing:.1em}}.esc b{{color:#f0b48f;font-size:36px}}
.pie{{position:absolute;z-index:2;left:60px;bottom:50px}}""")
        return html, {"palabra": "GLAMPING", "segmento": "amazonia",
                      "titulo": "Tu glamping en la Amazonía",
                      "texto": (f"Cuatro suites de lujo de 15 m², listas para rentar entre los árboles: {usd(final)} + IVA, con el flete a la Amazonía incluido y 10 % menos por Black Friday.\n"
                                "Fabricadas en diciembre y rentando antes de Carnaval, si tu terreno está listo.\n"
                                "Hasta el viernes 27 de noviembre, 23:59. Reserva de $600, que se descuenta del total.\n"
                                "Escríbenos GLAMPING y te mandamos el precio y la renta de la zona."),
                      "descripcion": "Black Friday · 4 suites"}

    # ── 9. Cronograma: 5 semanas contra meses de obra (oficina o local) ───────────────────────────────────────
    def bf_cronograma(self) -> tuple[str, dict]:
        c, r = "CARGO_O30", "sierra"
        final = self.d.precio_bf(c, r)
        sem = "".join(f'<div class="s mono">S{n}</div>' for n in range(1, 21))
        html = base(f"""
<div class="t sans">Tu oficina abre<br>en <span>5 semanas.</span></div>
<div class="gantt">
 <div class="cab">{sem}</div>
 <div class="fila"><div class="et sans">Oficina en contenedor · 321</div><div class="barra a" style="left:0;width:20%"><span class="mono">FÁBRICA 4</span></div><div class="barra b" style="left:20%;width:5%"></div></div>
 <div class="fila"><div class="et sans">Obra tradicional (referencial)</div><div class="barra c" style="left:0;width:100%"><span class="mono">PERMISOS · CIMIENTOS · ESTRUCTURA · ACABADOS …</span></div></div>
</div>
<div class="dato mono">OFICINA DE LUJO · 30 m² · BAÑO Y MESÓN · QUITO Y LOS VALLES<br><b class="sans">{usd(final)}</b> + IVA · BLACK FRIDAY −5 %</div>
<div class="esc mono">ESCRIBE <b>OFICINA</b></div>
<div class="pie">{marca(TINTA, 'color')}</div>""", f"""
body{{background:#fbfaf7}}.t{{position:absolute;left:70px;top:80px;font-size:104px;font-weight:700;line-height:.95;color:{TINTA}}}.t span{{color:{MADERA}}}
.gantt{{position:absolute;left:70px;right:70px;top:440px}}.cab{{display:grid;grid-template-columns:repeat(20,1fr);border-bottom:2px solid {TINTA};margin-left:0}}
.s{{font-size:13px;color:#7a7168;padding:6px 0;text-align:center;border-left:1px solid #e3ddd3}}
.fila{{position:relative;height:200px;border-bottom:1px solid #e3ddd3}}.et{{position:absolute;top:24px;left:0;font-size:24px;color:{TINTA}}}
.barra{{position:absolute;top:80px;height:70px;border-radius:6px;display:flex;align-items:center;padding-left:14px;color:#fff;font-size:15px;white-space:nowrap}}
.a{{background:{TINTA}}}.b{{background:{MADERA}}}.c{{background:repeating-linear-gradient(45deg,#cfc6b8 0 14px,#ddd5c9 14px 28px);color:{TINTA}}}
.dato{{position:absolute;left:70px;bottom:180px;font-size:20px;letter-spacing:.05em;line-height:1.6;color:{TINTA}}}.dato b{{font-size:64px;letter-spacing:-1px}}
.esc{{position:absolute;right:70px;bottom:190px;font-size:20px;letter-spacing:.1em;color:{TINTA}}}.esc b{{color:{MADERA};font-size:38px}}
.pie{{position:absolute;left:70px;bottom:50px}}""")
        return html, {"palabra": "OFICINA", "segmento": "comercial",
                      "titulo": "Tu oficina abre en 5 semanas",
                      "texto": (f"Oficina de lujo de 30 m² en contenedor, con baño y mesón, en Quito y los valles: {usd(final)} + IVA con Black Friday.\n"
                                "4 semanas en fábrica y 1 de instalación, con el terreno listo. Mientras tanto, tu negocio sigue.\n"
                                "Hasta el viernes 27 de noviembre, 23:59. Reserva de $600, que se descuenta del total.\n"
                                "Escríbenos OFICINA y te mandamos el precio de tu oficina o local."),
                      "descripcion": "Oficina o local · Black Friday"}


def captura_calculadora(pw, destino: Path) -> Path:
    """Captura de nuestra propia calculadora (/cargotectura#arma) en un celular. Se bloquea Meta para no ensuciar el píxel."""
    nav = pw.chromium.launch(channel="chrome")
    ctx = nav.new_context(viewport={"width": 402, "height": 874}, device_scale_factor=2, is_mobile=True)
    ctx.route("**/*facebook*/**", lambda r: r.abort())
    ctx.route("**/connect.facebook.net/**", lambda r: r.abort())
    p = ctx.new_page()
    p.goto("https://crm.321archlab.com/cargotectura#arma", wait_until="networkidle", timeout=60000)
    p.wait_for_timeout(2500)
    # Se cierra la ventana de bienvenida: el anuncio muestra la calculadora, no el resumen.
    for sel in ["[aria-label='Cerrar']", "button:has-text('×')", "text=Ver la página completa"]:
        try:
            p.locator(sel).first.click(timeout=1500)
            break
        except Exception:  # noqa: BLE001
            continue
    p.wait_for_timeout(800)
    p.evaluate("document.querySelector('#arma')?.scrollIntoView()")
    p.wait_for_timeout(1500)
    p.screenshot(path=str(destino))
    nav.close()
    return destino


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--solo")
    a = ap.parse_args()
    from playwright.sync_api import sync_playwright

    SALIDA.mkdir(exist_ok=True)
    pz = Piezas()
    meta: dict = {}
    with sync_playwright() as pw:
        cap = captura_calculadora(pw, SALIDA / "_calculadora.png") if a.solo in (None, "bf-calculadora") else None
        trabajos = {"bf-ticket": pz.bf_ticket, "bf-plano": pz.bf_plano, "bf-ceo": pz.bf_ceo, "bf-fecha": pz.bf_fecha,
                    "bf-perfil": pz.bf_perfil, "bf-costos": pz.bf_costos, "bf-calculadora": lambda: pz.bf_calculadora(cap),
                    "bf-glamping": pz.bf_glamping, "bf-cronograma": pz.bf_cronograma}
        nav = pw.chromium.launch(channel="chrome")
        pg = nav.new_page(viewport={"width": 1080, "height": 1350})
        for k, f in trabajos.items():
            if a.solo and a.solo != k:
                continue
            html, datos = f()
            pg.set_content(html, wait_until="networkidle")
            pg.evaluate("document.fonts.ready")
            pg.wait_for_timeout(400)
            pg.screenshot(path=str(SALIDA / f"{k}.jpg"), type="jpeg", quality=92)
            meta[k] = datos
            print("listo", k, flush=True)
        nav.close()
    previo = json.loads((SALIDA / "piezas.json").read_text(encoding="utf-8")) if (SALIDA / "piezas.json").exists() else {}
    previo.update(meta)
    (SALIDA / "piezas.json").write_text(json.dumps(previo, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
