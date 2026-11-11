"""Ola 4 de pauta de 321 · Black Friday «full enfoque y agresivo» (Byron, 2026-11-11, vía la madre ADS): «los ads que están corriendo son
nuestro estilo pero quiero más opciones, quiero diseños, posters, ángulos… quiero ver más creativos».

Siete familias de la Biblioteca de anuncios (tablero de la madre, 14 referencias): A sello de ahorro, B precio tachado (oscuro con foto y
blanco solo tipografía), C tabla de ahorro, E catálogo por modelo, F Byron y sello, G barra inferior, H cartel popular. La D (foto real
sin diseño) espera la tanda nueva del banco de material.

Reglas: todo número sale del Catálogo 321 en vivo y de la oferta vigente (10 % en 60 m² o más, 5 % en 30 m², reserva $600, hasta el
27-nov 23:59); precio final con el flete dentro, como el orgánico de Black Friday. Sin factibilidad, sin «hablar con el CEO» como gancho,
sin plazos de fabricación. Palabras de WhatsApp que el agente ya conoce. Renders de IA llevan «render del modelo».
Uso: C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321/ola4/ola4.py [--solo o4-sello-valle]
Salida: ola4/salida/<id>.jpg | <id>-NN.jpg (JPG comprimido) y ola4.json.
"""
from __future__ import annotations

import argparse
import importlib.util
import json
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[3]
SALIDA = AQUI / "salida"
R2 = RAIZ / "scripts/anuncios/321/ola2/fotos"          # renders del modelo (gpt-image-2, ola 2)
MP = RAIZ / "scripts/anuncios/321/ola3/fotos"          # material propio de la Biblioteca (no va al repo)
F4 = AQUI / "fotos"                                     # v2: fotos del banco (tanda iPhone, Drive) y renders nuevos (no van al repo)
_s = importlib.util.spec_from_file_location("ola3", RAIZ / "scripts/anuncios/321/ola3/ola3.py")
o3 = importlib.util.module_from_spec(_s)
_s.loader.exec_module(o3)  # type: ignore[union-attr]
usd, b64, base, marca, boton = o3.usd, o3.b64, o3.base, o3.marca, o3.boton
TINTA, CREMA, MADERA = o3.TINTA, o3.CREMA, o3.MADERA
AMARILLO, ROJO = "#ffd23f", "#d7261e"
FIN = "Hasta el viernes 27 de noviembre, 23:59."
WA = "+593 96 397 0078"
DISPLAY = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo+Black&display=block">'
SIERRA, COSTA = "sierra", "costa"

REF = {
    "vehicentro": {"anunciante": "Vehicentro Camiones (Ecuador)", "enlace": "https://www.facebook.com/ads/library/?id=1844645606809844",
                   "dato": "Activo desde el 10-nov-2026: foto del producto en su paisaje, «BLACK FRIDAY para tu…» y sello «Hasta $5.000 en beneficios», «Cotiza tu…»."},
    "jackery_hasta": {"anunciante": "Jackery (EE. UU.)", "enlace": "https://www.facebook.com/ads/library/?id=998706472591842",
                      "dato": "Activo desde el 4-nov-2026: «EARLY BLACK FRIDAY SALE · UP TO $3,230 OFF»: el ahorro en dólares es el titular."},
    "jackery_tachado": {"anunciante": "Jackery (EE. UU.)", "enlace": "https://www.facebook.com/ads/library/?id=1867427234712792",
                        "dato": "Activo desde el 4-nov-2026: fondo oscuro, precio final enorme, el anterior tachado y pastilla «$1,200 OFF»."},
    "omi": {"anunciante": "Omi (EE. UU.)", "enlace": "https://www.facebook.com/ads/library/?id=1647224853561473",
            "dato": "Activo desde el 10-nov-2026: póster blanco «PRICE DROPPED · 28% OFF», precio viejo tachado y nuevo al lado, producto pequeño."},
    "magichome": {"anunciante": "Magic Home (EE. UU.)", "enlace": "https://www.facebook.com/ads/library/?id=1168852862146944",
                  "dato": "Activo desde el 6-nov-2026: fila de etiquetas «$1,500+ Save $70 … $6,000+ Save $1,100»: cada quien busca su tramo."},
    "almostheaven": {"anunciante": "Almost Heaven Saunas (EE. UU.)", "enlace": "https://www.facebook.com/ads/library/?id=957222780453232",
                     "dato": "Activo desde el 3-nov-2026: un modelo por lámina, recortado sobre blanco, con su precio rebajado en el pie."},
    "vinh": {"anunciante": "Vinh Giang (formación)", "enlace": "https://www.facebook.com/ads/library/?id=1063923416690356",
             "dato": "Activo desde el 8-nov-2026: titular serif, la persona mirando a cámara, sello amarillo redondo y cintas diagonales «BLACK FRIDAY»."},
    "hackmotion": {"anunciante": "HackMotion (EE. UU.)", "enlace": "https://www.facebook.com/ads/library/?id=4607054206218863",
                   "dato": "Activo desde el 9-nov-2026: titular con marcador amarillo, producto al centro y barra inferior «BLACK FRIDAY · UP TO $200 OFF»."},
    "infertec": {"anunciante": "INFERTEC (Ecuador)", "enlace": "https://www.facebook.com/ads/library/?id=2134348670803645",
                 "dato": "Activo desde el 10-nov-2026: rojo y negro, porcentajes grandes y el WhatsApp gigante: lo que más se ve en Ecuador en noviembre."},
    "lunaskin": {"anunciante": "Luna&Skin", "enlace": "https://www.facebook.com/ads/library/?id=1849899152861510",
                 "dato": "Activo desde el 4-nov-2026: cartel negro «BLACK FRIDAY SALE», producto al centro y el porcentaje enorme."},
}


class Ola4:
    def __init__(self) -> None:
        self.o = o3.Ola3()
        self.d = self.o.d

    def p(self, c: str, r: str) -> tuple[int, int, int]:
        return self.o.precios(c, r)

    def pct(self, c: str) -> int:
        return self.d.descuento(c)

    def tope(self) -> tuple[int, str]:
        return self.o.tope()

    # ═══ A · Sello de ahorro ═══════════════════════════════════════════════════════════════════════════════════════
    def _sello(self, foto: str, cod: str, reg: str, titular: str, para: str, palabra: str, extra: str) -> str:
        antes, bf, ah = self.p(cod, reg)
        return base(f"""{DISPLAY}
<img class="bg" src="{b64(R2 / foto)}"><div class="velo"></div>
<div class="arriba"><div class="bfx">BLACK FRIDAY</div><div class="para serif">{titular}</div></div>
<div class="sello"><div class="s1 sans">Te ahorras</div><div class="s2">{usd(ah)}</div><div class="s3 mono">−{self.pct(cod)} % · HASTA EL 27·11</div></div>
<div class="abajo">
  <div><div class="mono k">{para}</div><div class="pr sans">{usd(bf)} <small>+ IVA</small> <s>{usd(antes)}</s></div></div>
  {boton(palabra, extra, oscuro=True)}
</div>
<div class="pie">{marca()}</div><div class="rot mono">render del modelo</div>""", f"""
.bg{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,16,.8) 0%,rgba(20,18,16,.05) 30%,rgba(20,18,16,0) 55%,rgba(20,18,16,.9) 82%)}}
.arriba{{position:absolute;left:64px;top:56px;color:#fff}}.bfx{{font-family:'Archivo Black';font-size:110px;line-height:.9;letter-spacing:-.01em}}
.para{{font-size:58px;font-style:italic;margin-top:6px}}
.sello{{position:absolute;right:56px;top:420px;width:360px;height:360px;border-radius:50%;background:#e8692c;color:#fff;transform:rotate(-8deg);
 display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 18px 40px rgba(0,0,0,.35);border:6px solid #fff}}
.s1{{font-size:34px;font-weight:700}}.s2{{font-family:'Archivo Black';font-size:92px;line-height:1}}.s3{{font-size:20px;letter-spacing:.06em;margin-top:6px}}
.abajo{{position:absolute;left:64px;right:64px;bottom:130px;display:flex;justify-content:space-between;align-items:flex-end;color:#fff}}
.k{{font-size:19px;letter-spacing:.1em;opacity:.9}}.pr{{font-size:76px;font-weight:800;line-height:1.05}}.pr small{{font-size:28px;font-weight:400}}
.pr s{{font-size:34px;font-weight:400;opacity:.7;margin-left:8px}}
.pie{{position:absolute;left:64px;bottom:44px}}.rot{{position:absolute;right:24px;bottom:18px;color:#fff;opacity:.55;font-size:15px}}""")

    def o4_sello_valle(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        return {"html": self._sello("valle-exterior.png", c, r, "para tu casa de lujo.", "CASA 60 m² · 2 DORMITORIOS · QUITO Y VALLES", "TERRENO", "y cotiza la tuya"),
                "familia": "A · Sello de ahorro", "ref": "vehicentro", "palabra": "TERRENO",
                "titulo": f"Black Friday: te ahorras {usd(ah)} en tu casa",
                "texto": (f"Black Friday para tu casa de lujo: te ahorras {usd(ah)}.\nCasa de 60 m², 2 dormitorios y 2 baños, para tu terreno en Quito o los valles: "
                          f"{usd(antes)} → {usd(bf)} + IVA (−{self.pct(c)} %).\nReservas con $600, que se descuentan completos del total. {FIN}\n"
                          "Escríbenos TERRENO y cotiza la tuya.")}

    def o4_sello_mar(self) -> dict:
        c, r = "CARGO_S60_1D", COSTA
        antes, bf, ah = self.p(c, r)
        return {"html": self._sello("amanecer.png", c, r, "para tu suite frente al mar.", "SUITE 60 m² · COSTA · FLETE INCLUIDO", "AIRBNB", "y cotiza la tuya"),
                "familia": "A · Sello de ahorro", "ref": "vehicentro", "palabra": "AIRBNB",
                "titulo": f"Black Friday: te ahorras {usd(ah)} en tu suite en la Costa",
                "texto": (f"Black Friday para tu suite frente al mar: te ahorras {usd(ah)}.\nSuite de lujo de 60 m² en la Costa, con el flete incluido: "
                          f"{usd(antes)} → {usd(bf)} + IVA (−{self.pct(c)} %).\nReservas con $600, que se descuentan completos del total. {FIN}\n"
                          "Escríbenos AIRBNB y cotiza la tuya.")}

    # ═══ B · Precio tachado ════════════════════════════════════════════════════════════════════════════════════════
    def o4_tachado_noche(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        html = base(f"""{DISPLAY}
<img class="bg" src="{b64(R2 / 'valle-interior.png')}"><div class="velo"></div>
<div class="top"><div class="mono k">BLACK FRIDAY · CASA DE LUJO 60 m² · QUITO Y VALLES</div><div class="t serif">Black Friday <i>Sale</i></div></div>
<div class="precio"><span class="nuevo">{usd(bf)}</span><span class="viejo sans">{usd(antes)}</span></div>
<div class="mono iva">+ IVA · 2 DORMITORIOS Y 2 BAÑOS · {FIN.upper()}</div>
<div class="botones">{boton('TERRENO', 'te mandamos el precio para tu terreno')}<div class="pill sans">{usd(ah)} MENOS</div></div>
<div class="pie">{marca()}</div><div class="rot mono">render del modelo</div>""", f"""
.bg{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,12,10,.92) 0%,rgba(14,12,10,.55) 38%,rgba(14,12,10,.35) 55%,rgba(14,12,10,.92) 80%)}}
.top{{position:absolute;left:64px;top:60px;color:{CREMA}}}.k{{font-size:19px;letter-spacing:.12em;color:#e9b48f}}.t{{font-size:96px;line-height:1;margin-top:10px}}.t i{{color:#e9b48f}}
.precio{{position:absolute;left:64px;right:64px;top:290px;color:#fff}}
.nuevo{{display:block;font-family:'Archivo Black';font-size:200px;line-height:.9;letter-spacing:-.02em}}
.viejo{{display:inline-block;font-size:60px;opacity:.8;text-decoration:line-through;text-decoration-color:{ROJO};text-decoration-thickness:6px;margin-top:10px}}
.iva{{position:absolute;left:64px;top:580px;color:{CREMA};font-size:20px;letter-spacing:.06em}}
.botones{{position:absolute;left:64px;right:64px;bottom:130px;display:flex;gap:24px;align-items:center}}
.pill{{background:{AMARILLO};color:{TINTA};font-size:44px;font-weight:800;padding:22px 30px;border-radius:999px}}
.pie{{position:absolute;left:64px;bottom:44px}}.rot{{position:absolute;right:24px;bottom:18px;color:#fff;opacity:.55;font-size:15px}}""")
        return {"html": html, "familia": "B · Precio tachado (oscuro con foto)", "ref": "jackery_tachado", "palabra": "TERRENO",
                "titulo": f"{usd(bf)} + IVA. Antes {usd(antes)}.",
                "texto": (f"Black Friday: casa de lujo de 60 m², 2 dormitorios y 2 baños, para tu terreno en Quito o los valles. {usd(bf)} + IVA; antes {usd(antes)}. "
                          f"Son {usd(ah)} menos.\nReservas con $600, que se descuentan completos del total. {FIN}\nEscríbenos TERRENO y te mandamos el precio para tu terreno.")}

    def o4_bajo(self) -> dict:
        c, r = "CARGO_S60_1D", SIERRA
        antes, bf, ah = self.p(c, r)
        html = base(f"""{DISPLAY}
<div class="t">BAJÓ DE<br>PRECIO</div>
<div class="fila"><div class="pct">−{self.pct(c)}<span>%</span></div><img class="mod" src="{b64(R2 / 'valle-exterior.png')}">
 <div class="pre"><span class="n">{usd(bf)}</span><span class="mono iva">+ IVA</span><s class="sans">{usd(antes)}</s></div></div>
<div class="mono q">SUITE DE LUJO 60 m² · 1 DORMITORIO AMPLIO · QUITO Y VALLES</div>
<div class="cta">{boton('PRECIO', 'y te mandamos el de tu suite')}</div>
<div class="mono f">BLACK FRIDAY · HASTA EL 27·11 · 23:59 · RESERVA $600</div>
<div class="pie">{marca(TINTA, 'icono')}</div><div class="rot mono">render del modelo</div>""", f"""
body{{background:#fff;color:{TINTA}}}
.t{{position:absolute;left:0;right:0;top:70px;text-align:center;font-family:'Archivo Black';font-size:150px;line-height:.88;letter-spacing:-.02em}}
.fila{{position:absolute;left:60px;right:60px;top:380px;display:grid;grid-template-columns:1fr 300px;grid-template-rows:auto auto;column-gap:30px;align-items:center}}
.pct{{font-family:'Archivo Black';font-size:200px;color:{ROJO};line-height:1;transform:rotate(-6deg)}}.pct span{{font-size:120px}}
.mod{{width:300px;height:300px;object-fit:cover;border-radius:50%;border:8px solid {TINTA};grid-row:1 / span 2;grid-column:2}}
.pre{{grid-column:1;display:flex;align-items:baseline;gap:20px;flex-wrap:wrap}}.pre s{{font-size:48px;color:#8d857b;text-decoration-color:{ROJO};text-decoration-thickness:5px}}
.n{{font-family:'Archivo Black';font-size:110px;line-height:1}}.iva{{font-size:24px}}
.q{{position:absolute;left:0;right:0;top:860px;text-align:center;font-size:22px;letter-spacing:.1em}}
.cta{{position:absolute;left:0;right:0;top:920px;display:flex;justify-content:center}}
.f{{position:absolute;left:0;right:0;bottom:120px;text-align:center;font-size:20px;letter-spacing:.12em;color:#5d554c}}
.pie{{position:absolute;left:64px;bottom:44px}}.rot{{position:absolute;right:24px;bottom:18px;opacity:.5;font-size:15px}}""")
        return {"html": html, "familia": "B · Precio tachado (blanco, tipografía)", "ref": "omi", "palabra": "PRECIO",
                "titulo": f"Bajó de precio: {usd(bf)} + IVA",
                "texto": (f"Bajó de precio. Suite de lujo de 60 m², 1 dormitorio amplio, Quito y los valles: antes {usd(antes)}, con Black Friday {usd(bf)} + IVA "
                          f"(−{self.pct(c)} %, {usd(ah)} menos).\nReservas con $600, que se descuentan completos del total. {FIN}\nEscríbenos PRECIO y te mandamos el de tu suite.")}

    # ═══ C · Tabla de ahorro ═══════════════════════════════════════════════════════════════════════════════════════
    def o4_tabla(self) -> dict:
        mods = [("CARGO_O30", SIERRA, "Oficina 30 m²"), ("CARGO_M30_SUITE", SIERRA, "Suite 30 m²"), ("CARGO_C60_2D", SIERRA, "Casa 60 m²"),
                ("CARGO_M60_4X15", "oriente", "Glamping 4 suites"), ("CARGO_C90_3D", SIERRA, "Casa 90 m²"), ("CARGO_C120_3D", SIERRA, "Casa 120 m²")]
        filas = [(n, *self.p(c, r), r) for c, r, n in mods]
        reg = {"sierra": "Quito y valles", "oriente": "Amazonía, flete incluido", "costa": "Costa"}
        et = "".join(f'<div class="et"><div class="n sans">{n}</div><div class="r mono">{reg[r]}</div><div class="a">−{usd(ah)}</div><div class="b mono">queda en {usd(bf)}</div></div>'
                     for n, antes, bf, ah, r in filas)
        html = base(f"""{DISPLAY}
<div class="cab"><div class="t serif">Black Friday <i>Sale</i></div><div class="sans s">Busca tu modelo y mira cuánto te ahorras.</div></div>
<img class="foto" src="{b64(R2 / 'valle-interior.png')}">
<div class="grid">{et}</div>
<div class="barra mono"><span>+ IVA · RESERVA $600 QUE SE DESCUENTA DEL TOTAL</span><span>HASTA EL 27·11 · 23:59</span></div>
<div class="cta">{boton('PRECIO', 'y te mandamos el de tu modelo')}</div>
<div class="pie">{marca(TINTA, 'icono')}</div><div class="rot mono">render del modelo</div>""", f"""
body{{background:#f6efe4;color:{TINTA}}}
.cab{{position:absolute;left:64px;top:52px}}.t{{font-size:92px;line-height:1}}.t i{{color:#b4582b}}.s{{font-size:30px;margin-top:4px}}
.foto{{position:absolute;left:0;right:0;top:250px;width:1080px;height:360px;object-fit:cover}}
.grid{{position:absolute;left:44px;right:44px;top:560px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px}}
.et{{background:linear-gradient(180deg,#2b2016,#141210);color:#f6e6c8;border:3px solid #c9a24b;border-radius:16px;padding:18px 18px 16px;text-align:center;box-shadow:0 10px 24px rgba(0,0,0,.25)}}
.n{{font-size:28px;font-weight:700}}.r{{font-size:15px;opacity:.75;letter-spacing:.04em;margin-top:2px}}
.a{{font-family:'Archivo Black';font-size:52px;color:{AMARILLO};line-height:1.15;margin-top:6px}}.b{{font-size:16px;opacity:.85}}
.barra{{position:absolute;left:44px;right:44px;top:1000px;display:flex;justify-content:space-between;font-size:17px;letter-spacing:.06em;color:#5d554c}}
.cta{{position:absolute;left:0;right:0;top:1050px;display:flex;justify-content:center}}
.pie{{position:absolute;left:64px;bottom:44px}}.rot{{position:absolute;right:24px;top:262px;color:#fff;opacity:.6;font-size:15px}}""")
        return {"html": html, "familia": "C · Tabla de ahorro", "ref": "magichome", "palabra": "PRECIO",
                "titulo": f"Busca tu modelo: te ahorras hasta {usd(max(f[3] for f in filas))}",
                "texto": ("Black Friday: busca tu modelo y mira cuánto te ahorras.\n" + "\n".join(f"· {n} ({reg[r]}): −{usd(ah)}, queda en {usd(bf)} + IVA." for n, a, bf, ah, r in filas)
                          + f"\nReservas con $600, que se descuentan completos del total. {FIN}\nEscríbenos PRECIO y te mandamos el de tu modelo.")}

    # ═══ E · Catálogo por modelo (carrusel) ════════════════════════════════════════════════════════════════════════
    def o4_catalogo(self) -> dict:
        mods = [("cerca.png", "CARGO_M30_SUITE", SIERRA, "Suite de lujo 30 m²", "1 suite con baño · Quito y valles"),
                ("estudio.png", "CARGO_O30", SIERRA, "Oficina de lujo 30 m²", "baño y mesón · Quito y valles"),
                ("valle-exterior.png", "CARGO_C60_2D", SIERRA, "Casa de lujo 60 m²", "2 dormitorios y 2 baños · Quito y valles"),
                ("amanecer.png", "CARGO_S60_1D", COSTA, "Suite de lujo 60 m²", "1 dormitorio amplio · Costa, flete incluido")]
        total = len(mods) + 1
        lams = []
        for i, (f, c, r, n, sub) in enumerate(mods, 1):
            antes, bf, ah = self.p(c, r)
            lams.append(base(f"""{DISPLAY}
<div class="mono tag">BLACK FRIDAY · −{self.pct(c)} %</div><div class="num mono">{i:02d} / {total:02d}</div>
<div class="marco"><img src="{b64(R2 / f)}"></div>
<div class="pieza"><div class="n sans">{n}</div><div class="sub sans">{sub}</div>
 <div class="pr"><span class="bf">{usd(bf)}</span><span class="iva mono">+ IVA</span><s class="sans">{usd(antes)}</s></div></div>
<div class="pie">{marca(TINTA, 'icono')}</div><div class="rot mono">render del modelo</div>""", f"""
body{{background:#fff;color:{TINTA}}}.tag{{position:absolute;left:64px;top:60px;font-size:22px;letter-spacing:.14em;background:{TINTA};color:#fff;padding:10px 16px}}
.num{{position:absolute;right:64px;top:66px;font-size:22px;opacity:.6}}
.marco{{position:absolute;left:64px;right:64px;top:140px;height:760px;border-radius:24px;overflow:hidden}}.marco img{{width:100%;height:100%;object-fit:cover}}
.pieza{{position:absolute;left:64px;right:64px;top:930px}}.n{{font-size:54px;font-weight:800}}.sub{{font-size:28px;color:#5d554c;margin-top:4px}}
.pr{{display:flex;align-items:baseline;gap:16px;margin-top:14px}}.bf{{font-family:'Archivo Black';font-size:84px}}.iva{{font-size:22px}}
.pr s{{font-size:38px;color:#8d857b;text-decoration-color:{ROJO};text-decoration-thickness:4px}}
.pie{{position:absolute;left:64px;bottom:44px}}.rot{{position:absolute;right:76px;top:868px;color:#fff;opacity:.7;font-size:15px}}"""))
        lams.append(base(f"""{DISPLAY}
<div class="num mono">{total:02d} / {total:02d}</div>
<div class="t">BLACK<br>FRIDAY</div>
<div class="sans s">Precio final con el flete dentro.<br>Reservas con $600, que se descuentan del total.</div>
<div class="mono f">HASTA EL VIERNES 27·11 · 23:59</div>
<div class="cta">{boton('PRECIO', 'y te mandamos el de tu modelo', oscuro=False)}</div>
<div class="pie">{marca(CREMA)}</div>""", f"""
body{{background:{TINTA};color:#fff}}.num{{position:absolute;right:64px;top:66px;font-size:22px;opacity:.6}}
.t{{position:absolute;left:64px;top:200px;font-family:'Archivo Black';font-size:200px;line-height:.86}}
.s{{position:absolute;left:64px;top:620px;font-size:38px;line-height:1.3}}.f{{position:absolute;left:64px;top:780px;font-size:24px;letter-spacing:.12em;color:{AMARILLO}}}
.cta{{position:absolute;left:64px;top:860px}}.pie{{position:absolute;left:64px;bottom:44px}}"""))
        lineas = []
        for f, c, r, n, sub in mods:
            a, bf, ah = self.p(c, r)
            lineas.append(f"· {n} ({sub}): {usd(bf)} + IVA, antes {usd(a)}.")
        return {"laminas": lams, "familia": "E · Catálogo por modelo (carrusel)", "ref": "almostheaven", "palabra": "PRECIO",
                "titulo": "Black Friday, modelo por modelo",
                "texto": ("Black Friday, modelo por modelo:\n" + "\n".join(lineas) + f"\nReservas con $600, que se descuentan completos del total. {FIN}\nEscríbenos PRECIO y te mandamos el de tu modelo.")}

    # ═══ F · Byron y sello ═════════════════════════════════════════════════════════════════════════════════════════
    def o4_byron_sello(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        html = base(f"""{DISPLAY}
<div class="t serif">Tu casa de lujo,<br><i>construida por<br>nuestro equipo.</i></div>
<div class="sans s">Fábrica e instalación con 321.<br>Este Black Friday, con {self.pct(c)} % menos.</div>
<img class="foto" src="{b64(MP / o3.CASCO)}">
<div class="sello"><span class="g">−{self.pct(c)}</span><span class="pc">%</span></div>
<div class="cinta c1 mono">BLACK FRIDAY · BLACK FRIDAY · BLACK FRIDAY · BLACK FRIDAY</div>
<div class="dato"><div class="mono k">CASA 60 m² · QUITO Y VALLES</div><div class="pr sans">{usd(bf)} <small>+ IVA</small></div><s class="sans">{usd(antes)}</s></div>
<div class="cta">{boton('TERRENO', 'y te mandamos el precio para tu terreno')}</div>
<div class="pie">{marca(TINTA, 'icono')}</div>""", f"""
body{{background:#fbf8f2;color:{TINTA}}}
.t{{position:absolute;left:60px;top:60px;width:440px;font-size:70px;line-height:1;z-index:2}}.t i{{color:{MADERA}}}
.s{{position:absolute;left:60px;top:380px;width:440px;font-size:27px;line-height:1.35;color:#3b352f;z-index:2}}
.foto{{position:absolute;right:0;top:0;width:540px;height:1350px;object-fit:cover;object-position:4% 85%}}
.sello{{position:absolute;left:210px;top:540px;width:290px;height:290px;border-radius:50%;background:{AMARILLO};display:flex;align-items:center;justify-content:center;
 transform:rotate(-10deg);box-shadow:0 14px 30px rgba(0,0,0,.25);z-index:3}}.g{{font-family:'Archivo Black';font-size:112px;line-height:1}}.pc{{font-family:'Archivo Black';font-size:54px}}
.cinta{{position:absolute;left:-80px;right:-80px;bottom:300px;background:{TINTA};color:#fff;font-size:26px;letter-spacing:.2em;padding:14px 0;transform:rotate(-6deg);white-space:nowrap;z-index:2}}
.dato{{position:absolute;left:60px;top:880px;z-index:2}}.k{{font-size:18px;letter-spacing:.1em}}.pr{{font-size:72px;font-weight:800;line-height:1.05}}.pr small{{font-size:26px;font-weight:400}}
.dato s{{font-size:32px;color:#8d857b;text-decoration-color:{ROJO};text-decoration-thickness:4px}}
.cta{{position:absolute;left:60px;bottom:120px;z-index:4}}.pie{{position:absolute;left:60px;bottom:44px;z-index:4}}""")
        return {"html": html, "familia": "F · Byron y sello", "ref": "vinh", "palabra": "TERRENO",
                "titulo": f"Tu casa de lujo, con {self.pct(c)} % menos",
                "texto": (f"Tu casa de lujo, construida por nuestro equipo: fábrica e instalación con 321. Este Black Friday, con {self.pct(c)} % menos.\n"
                          f"Casa de 60 m², 2 dormitorios, Quito y los valles: {usd(antes)} → {usd(bf)} + IVA.\nReservas con $600, que se descuentan completos del total. {FIN}\n"
                          "Escríbenos TERRENO y te mandamos el precio para tu terreno."),
                "revisa": "Foto real de Byron en obra (Biblioteca, material propio, 9-nov). El foco es el servicio, no «hablar con el CEO»."}

    # ═══ G · Barra inferior (4:5 y 9:16) ═══════════════════════════════════════════════════════════════════════════
    def _barra(self, alto: int) -> str:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        hasta, _ = self.tope()
        img_h = 560 if alto == 1350 else 720
        return base(f"""{DISPLAY}
<div class="t sans"><mark>{usd(ah)} menos</mark><br>en tu casa de lujo<br>de 60 m².</div>
<img class="mod" src="{b64(R2 / 'valle-exterior.png')}">
<div class="dato mono">QUITO Y VALLES · 2 DORMITORIOS · {usd(antes)} → {usd(bf)} + IVA · RESERVA $600</div>
<div class="cta">{boton('TERRENO', 'y cotiza la tuya')}</div>
<div class="barra"><span class="bfx">BLACK<br>FRIDAY</span><span class="hasta sans">TE AHORRAS HASTA</span><span class="cifra">{usd(hasta)}</span><span class="fin mono">HASTA EL<br>27·11 · 23:59</span></div>
<div class="rot mono">render del modelo</div><div class="firmab">{marca(TINTA, 'icono')}</div>""", f"""
.firmab{{position:absolute;right:60px;top:{1060 if alto == 1350 else 1290}px}}
html,body{{height:{alto}px}}body{{background:#f2f2f0;color:{TINTA}}}
.t{{position:absolute;left:60px;top:60px;font-size:{88 if alto == 1350 else 104}px;font-weight:800;line-height:1.02;letter-spacing:-.02em}}
mark{{background:{AMARILLO};color:{TINTA};padding:0 10px}}
.mod{{position:absolute;left:60px;right:60px;top:{340 if alto == 1350 else 450}px;width:960px;height:{img_h}px;object-fit:cover;border-radius:20px}}
.dato{{position:absolute;left:60px;right:60px;top:{920 if alto == 1350 else 1200}px;font-size:19px;letter-spacing:.04em;color:#4a443d}}
.cta{{position:absolute;left:60px;top:{970 if alto == 1350 else 1250}px}}
.barra{{position:absolute;left:40px;right:40px;bottom:{50 if alto == 1350 else 380}px;background:{AMARILLO};border:4px solid {TINTA};display:flex;align-items:center;gap:22px;padding:18px 26px}}
.bfx{{font-family:'Archivo Black';font-size:34px;line-height:.95}}.hasta{{font-size:24px;font-weight:700}}.cifra{{font-family:'Archivo Black';font-size:70px;line-height:1}}
.fin{{margin-left:auto;font-size:18px;text-align:right}}.rot{{position:absolute;right:76px;top:{870 if alto == 1350 else 1140}px;color:#fff;opacity:.7;font-size:15px}}""")

    def _g_meta(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        hasta, donde = self.tope()
        return {"familia": "G · Barra inferior", "ref": "hackmotion", "palabra": "TERRENO",
                "titulo": f"{usd(ah)} menos en tu casa de lujo",
                "texto": (f"{usd(ah)} menos en tu casa de lujo de 60 m². Quito y los valles, 2 dormitorios: {usd(antes)} → {usd(bf)} + IVA.\n"
                          f"Black Friday: te ahorras hasta {usd(hasta)} según el modelo ({donde}). Reservas con $600, que se descuentan completos del total. {FIN}\n"
                          "Escríbenos TERRENO y cotiza la tuya.")}

    def o4_barra(self) -> dict:
        return {"html": self._barra(1350), **self._g_meta()}

    def o4_barra_historia(self) -> dict:
        return {"html": self._barra(1920), "alto": 1920, **self._g_meta(), "familia": "G · Barra inferior (historia 9:16)"}

    # ═══ H · Cartel popular (negro y rojo) ═════════════════════════════════════════════════════════════════════════
    def o4_cartel_negro(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        html = base(f"""{DISPLAY}
<div class="t">BLACK FRIDAY</div>
<div class="sub mono">CASAS DE LUJO EN CONTENEDOR · 321</div>
<img class="mod" src="{b64(R2 / 'valle-exterior.png')}">
<div class="pct">{self.pct(c)}<span>%</span></div><div class="off sans">MENOS</div>
<div class="txt sans">Casa 60 m² en Quito y valles: <b>{usd(bf)} + IVA</b> <s>{usd(antes)}</s></div>
<div class="wa sans"><span class="ic">WhatsApp</span> {WA}</div>
<div class="mono f">ESCRIBE «PRECIO» · HASTA EL 27·11 · 23:59 · RESERVA $600</div>
<div class="pie">{marca()}</div><div class="rot mono">render del modelo</div>""", f"""
body{{background:#0b0b0b;color:#fff}}.t{{position:absolute;left:0;right:0;top:60px;text-align:center;font-family:'Archivo Black';font-size:118px;letter-spacing:-.01em}}
.sub{{position:absolute;left:0;right:0;top:205px;text-align:center;font-size:22px;letter-spacing:.2em;color:{AMARILLO}}}
.mod{{position:absolute;left:70px;top:290px;width:470px;height:470px;object-fit:cover;border-radius:50%;border:6px solid #fff}}
.pct{{position:absolute;right:50px;top:300px;font-family:'Archivo Black';font-size:250px;line-height:1;color:{AMARILLO}}}.pct span{{font-size:130px}}
.off{{position:absolute;right:70px;top:600px;font-size:64px;font-weight:800}}
.txt{{position:absolute;left:0;right:0;top:880px;text-align:center;font-size:40px}}.txt s{{opacity:.6;font-size:32px;margin-left:8px}}
.wa{{position:absolute;left:90px;right:90px;top:970px;background:#25d366;color:#08240f;border-radius:20px;text-align:center;font-size:70px;font-weight:800;padding:18px 0}}
.wa .ic{{font-size:30px;font-weight:700;margin-right:10px;vertical-align:middle}}
.f{{position:absolute;left:0;right:0;top:1130px;text-align:center;font-size:20px;letter-spacing:.1em}}
.pie{{position:absolute;left:64px;bottom:44px}}.rot{{position:absolute;right:24px;bottom:18px;opacity:.5;font-size:15px}}""")
        return {"html": html, "familia": "H · Cartel popular (negro)", "ref": "lunaskin", "palabra": "PRECIO",
                "titulo": f"BLACK FRIDAY: {self.pct(c)} % menos",
                "texto": (f"BLACK FRIDAY en casas de lujo en contenedor: {self.pct(c)} % menos en los modelos de 60 m² o más.\n"
                          f"Casa de 60 m² en Quito y los valles: {usd(bf)} + IVA (antes {usd(antes)}).\nReservas con $600. {FIN}\n"
                          f"Escríbenos PRECIO al WhatsApp {WA}.")}

    def o4_cartel_rojo(self) -> dict:
        hasta, donde = self.tope()
        html = base(f"""{DISPLAY}
<div class="banda"></div>
<div class="t">BLACK<br>FRIDAY</div>
<div class="mono sub">EN CASAS DE LUJO EN CONTENEDOR</div>
<div class="hasta sans">TE AHORRAS HASTA</div>
<div class="cifra">{usd(hasta)}</div>
<div class="sans q">según el modelo y la región · + IVA · reserva $600</div>
<div class="wa sans">WhatsApp {WA}</div>
<div class="sans esc">Escribe <b>PRECIO</b> y te mandamos el de tu modelo</div>
<div class="mono f">HASTA EL VIERNES 27 DE NOVIEMBRE · 23:59</div>
<div class="pie">{marca()}</div>""", f"""
body{{background:{ROJO};color:#fff}}.banda{{position:absolute;left:0;right:0;top:0;height:470px;background:#0b0b0b}}
.t{{position:absolute;left:64px;top:56px;font-family:'Archivo Black';font-size:170px;line-height:.88}}
.sub{{position:absolute;left:64px;top:400px;font-size:22px;letter-spacing:.18em;color:{AMARILLO}}}
.hasta{{position:absolute;left:64px;top:520px;font-size:48px;font-weight:800}}
.cifra{{position:absolute;left:56px;top:570px;font-family:'Archivo Black';font-size:250px;line-height:1;letter-spacing:-.03em;color:#fff;text-shadow:0 8px 0 #0b0b0b}}
.q{{position:absolute;left:64px;top:840px;font-size:28px;opacity:.95}}
.wa{{position:absolute;left:64px;right:64px;top:910px;background:#fff;color:#0b0b0b;border-radius:18px;text-align:center;font-size:72px;font-weight:800;padding:16px 0}}
.esc{{position:absolute;left:64px;right:64px;top:1060px;text-align:center;font-size:32px}}.f{{position:absolute;left:0;right:0;top:1120px;text-align:center;font-size:20px;letter-spacing:.12em}}
.pie{{position:absolute;left:64px;bottom:44px}}""")
        return {"html": html, "familia": "H · Cartel popular (rojo)", "ref": "infertec", "palabra": "PRECIO",
                "titulo": f"BLACK FRIDAY: te ahorras hasta {usd(hasta)}",
                "texto": (f"BLACK FRIDAY en casas de lujo en contenedor: te ahorras hasta {usd(hasta)}, según el modelo y la región ({donde}).\n"
                          f"10 % menos en los de 60 m² o más; 5 % en los de 30 m². Precio final con el flete dentro, + IVA. Reservas con $600. {FIN}\n"
                          f"Escríbenos PRECIO al WhatsApp {WA} y te mandamos el de tu modelo.")}


BF_GIGANTE = "font-family:'Archivo Black';letter-spacing:-.02em;line-height:.86"
FOTO_REAL = "foto real · obra de 321"


class Ola4v2(Ola4):
    """Segunda versión (Byron, 2026-11-11, vía la madre): «35.36.37.38 mejorando la foto que sea más visible. 39 pero más stopscrolling…
    41 con material del banco… necesito que haya variedad… me gusta que se vea black friday gigante». Cada pieza con una imagen distinta
    (fotos reales del banco de material propio donde sirven; renders distintos donde no hay foto real), BLACK FRIDAY gigante en todas,
    menos velo oscuro. La 321-43 (historia) no se toca: sigue con el método de la v1."""

    def _sello(self, img, cod: str, reg: str, titular: str, para: str, palabra: str, extra: str, rot: str = "render del modelo") -> str:  # type: ignore[override]
        img = R2 / img if isinstance(img, str) else img
        antes, bf, ah = self.p(cod, reg)
        return base(f"""{DISPLAY}
<img class="bg" src="{b64(img)}"><div class="velo"></div>
<div class="arriba"><div class="bfx">BLACK<br>FRIDAY</div><div class="para serif">{titular}</div></div>
<div class="sello"><div class="s1 sans">Te ahorras</div><div class="s2">{usd(ah)}</div><div class="s3 mono">−{self.pct(cod)} % · HASTA EL 27·11</div></div>
<div class="abajo">
  <div><div class="mono k">{para}</div><div class="pr sans">{usd(bf)} <small>+ IVA</small> <s>{usd(antes)}</s></div></div>
  {boton(palabra, extra, oscuro=True)}
</div>
<div class="pie">{marca()}</div><div class="rot mono">{rot}</div>""", f"""
.bg{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover;filter:brightness(1.08) saturate(1.05)}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,16,.55) 0%,rgba(20,18,16,0) 26%,rgba(20,18,16,0) 66%,rgba(20,18,16,.78) 88%)}}
.arriba{{position:absolute;left:56px;top:44px;color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.35)}}.bfx{{{BF_GIGANTE};font-size:170px}}
.para{{font-size:54px;font-style:italic;margin-top:10px}}
.sello{{position:absolute;right:50px;top:520px;width:330px;height:330px;border-radius:50%;background:#e8692c;color:#fff;transform:rotate(-8deg);
 display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 18px 40px rgba(0,0,0,.35);border:6px solid #fff}}
.s1{{font-size:32px;font-weight:700}}.s2{{font-family:'Archivo Black';font-size:84px;line-height:1}}.s3{{font-size:19px;letter-spacing:.06em;margin-top:6px}}
.abajo{{position:absolute;left:56px;right:56px;bottom:128px;display:flex;justify-content:space-between;align-items:flex-end;color:#fff}}
.k{{font-size:19px;letter-spacing:.1em}}.pr{{font-size:76px;font-weight:800;line-height:1.05}}.pr small{{font-size:28px;font-weight:400}}
.pr s{{font-size:34px;font-weight:400;opacity:.8;margin-left:8px}}
.pie{{position:absolute;left:56px;bottom:44px}}.rot{{position:absolute;right:24px;bottom:18px;color:#fff;opacity:.6;font-size:15px}}""")

    def o4_sello_valle(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        d = super().o4_sello_valle()
        d["html"] = self._sello(R2 / "valle-exterior.png", c, r, "para tu casa de lujo.", "CASA 60 m² · 2 DORMITORIOS · QUITO Y VALLES", "TERRENO", "y cotiza la tuya", "render del modelo")
        return d

    def o4_sello_mar(self) -> dict:
        c, r = "CARGO_S60_1D", COSTA
        d = super().o4_sello_mar()
        d["html"] = self._sello(F4 / "ef4285f9435a-561764f5-1c22-450b-817d-f41e0a25884a.jpg", c, r, "para tu suite frente al mar.",
                                "SUITE 60 m² · COSTA · FLETE INCLUIDO", "AIRBNB", "y cotiza la tuya", FOTO_REAL)
        d["revisa"] = "Foto real del banco de material propio (habitación terminada con ventanal al mar). Precios del catálogo en vivo, flete dentro."
        return d

    def o4_tachado_noche(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        d = super().o4_tachado_noche()
        d["html"] = base(f"""{DISPLAY}
<img class="bg" src="{b64(F4 / 'eea517ca7ef5-img_2700.jpg')}"><div class="velo"></div>
<div class="bfx">BLACK<br>FRIDAY</div>
<div class="mono k">CASA DE LUJO 60 m² · 2 DORMITORIOS · QUITO Y VALLES</div>
<div class="precio"><span class="nuevo">{usd(bf)}</span><span class="viejo sans">{usd(antes)}</span><span class="iva mono">+ IVA</span></div>
<div class="botones">{boton('TERRENO', 'te mandamos el precio para tu terreno')}<div class="pill sans">{usd(ah)} MENOS</div></div>
<div class="pie">{marca()}</div><div class="rot mono">{FOTO_REAL} · interior de contenedor</div>""", f"""
.bg{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover;filter:brightness(1.05)}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,12,10,.7) 0%,rgba(14,12,10,.15) 32%,rgba(14,12,10,.1) 55%,rgba(14,12,10,.85) 82%)}}
.bfx{{position:absolute;left:56px;top:44px;color:#fff;{BF_GIGANTE};font-size:180px;text-shadow:0 4px 30px rgba(0,0,0,.4)}}
.k{{position:absolute;left:60px;top:370px;font-size:20px;letter-spacing:.1em;color:{AMARILLO}}}
.precio{{position:absolute;left:56px;right:56px;bottom:290px;color:#fff;display:flex;align-items:baseline;flex-wrap:wrap;gap:22px}}
.nuevo{{font-family:'Archivo Black';font-size:170px;line-height:.9;letter-spacing:-.02em;text-shadow:0 4px 30px rgba(0,0,0,.5)}}
.viejo{{font-size:58px;text-decoration:line-through;text-decoration-color:{ROJO};text-decoration-thickness:6px}}.iva{{font-size:24px}}
.botones{{position:absolute;left:56px;right:56px;bottom:128px;display:flex;gap:24px;align-items:center}}
.pill{{background:{AMARILLO};color:{TINTA};font-size:44px;font-weight:800;padding:22px 30px;border-radius:999px}}
.pie{{position:absolute;left:56px;bottom:44px}}.rot{{position:absolute;right:24px;bottom:18px;color:#fff;opacity:.6;font-size:15px}}""")
        d["revisa"] = "Foto real del banco de material propio (interior de un contenedor transformado). Precios del catálogo en vivo."
        return d

    def o4_bajo(self) -> dict:
        c, r = "CARGO_S60_1D", SIERRA
        antes, bf, ah = self.p(c, r)
        d = super().o4_bajo()
        d["html"] = base(f"""{DISPLAY}
<div class="bfx">BLACK FRIDAY</div>
<div class="t">BAJÓ DE PRECIO</div>
<img class="foto" src="{b64(R2 / 'valle-interior.png')}">
<div class="pct">−{self.pct(c)}<span>%</span></div>
<div class="fila"><span class="n">{usd(bf)}</span><span class="mono iva">+ IVA</span><s class="sans">{usd(antes)}</s></div>
<div class="mono q">SUITE DE LUJO 60 m² · 1 DORMITORIO AMPLIO · QUITO Y VALLES · HASTA EL 27·11 · 23:59</div>
<div class="cta">{boton('PRECIO', 'y te mandamos el de tu suite')}</div>
<div class="pie">{marca(TINTA, 'icono')}</div><div class="rot mono">render del modelo</div>""", f"""
body{{background:#fff;color:{TINTA}}}
.bfx{{position:absolute;left:0;right:0;top:40px;text-align:center;{BF_GIGANTE};font-size:128px}}
.t{{position:absolute;left:0;right:0;top:170px;text-align:center;font-family:'Archivo Black';font-size:64px;color:{ROJO}}}
.foto{{position:absolute;left:0;top:270px;width:1080px;height:600px;object-fit:cover}}
.pct{{position:absolute;right:50px;top:700px;width:250px;height:250px;border-radius:50%;background:{ROJO};color:#fff;display:flex;align-items:center;justify-content:center;
 font-family:'Archivo Black';font-size:100px;transform:rotate(-8deg);box-shadow:0 12px 30px rgba(0,0,0,.3)}}.pct span{{font-size:56px}}
.fila{{position:absolute;left:56px;top:900px;display:flex;align-items:baseline;gap:18px}}.n{{font-family:'Archivo Black';font-size:120px;line-height:1}}
.iva{{font-size:24px}}.fila s{{font-size:48px;color:#8d857b;text-decoration-color:{ROJO};text-decoration-thickness:5px}}
.q{{position:absolute;left:56px;right:56px;top:1050px;font-size:19px;letter-spacing:.06em}}
.cta{{position:absolute;left:56px;top:1100px}}
.pie{{position:absolute;right:56px;bottom:56px}}.rot{{position:absolute;left:24px;top:840px;color:#fff;opacity:.7;font-size:15px}}""")
        return d

    def o4_tabla(self) -> dict:
        mods = [("CARGO_C120_3D", SIERRA, "Casa 120 m²", "3 dorm. y estudio"), ("CARGO_C90_3D", SIERRA, "Casa 90 m²", "3 dormitorios"),
                ("CARGO_M60_4X15", "oriente", "Glamping", "4 suites · Amazonía"), ("CARGO_C60_2D", SIERRA, "Casa 60 m²", "2 dormitorios"),
                ("CARGO_M30_SUITE", SIERRA, "Suite 30 m²", "1 suite"), ("CARGO_O30", SIERRA, "Oficina 30 m²", "con baño")]
        filas = [(n, sub, *self.p(c, r)) for c, r, n, sub in mods]
        lis = "".join(f'<div class="f"><div class="izq"><div class="n sans">{n}</div><div class="s mono">{sub.upper()} · QUEDA EN {usd(bf)}</div></div>'
                      f'<div class="a">−{usd(ah)}</div></div>' for n, sub, antes, bf, ah in filas)
        d = super().o4_tabla()
        d["html"] = base(f"""{DISPLAY}
<img class="foto" src="{b64(F4 / 'd804a94aaef8-img_2904.jpg')}"><div class="velo"></div>
<div class="bfx">BLACK<br>FRIDAY</div>
<div class="sub sans">Lo que te ahorras,<br><b>modelo por modelo.</b></div>
<div class="lista">{lis}</div>
<div class="barra mono">QUITO Y VALLES SALVO EL GLAMPING · + IVA · RESERVA $600 · HASTA EL 27·11 · 23:59</div>
<div class="cta">{boton('PRECIO', 'y te mandamos el de tu modelo', oscuro=False)}</div>
<div class="pie">{marca()}</div>""", f"""
body{{background:#0b0b0b;color:#fff}}
.foto{{position:absolute;right:0;top:0;width:470px;height:420px;object-fit:cover;object-position:30% 60%}}
.velo{{position:absolute;right:0;top:0;width:470px;height:420px;background:linear-gradient(90deg,#0b0b0b 0%,rgba(11,11,11,0) 40%)}}
.bfx{{position:absolute;left:50px;top:40px;color:{AMARILLO};{BF_GIGANTE};font-size:150px}}
.sub{{position:absolute;left:54px;top:320px;font-size:34px;line-height:1.15}}
.lista{{position:absolute;left:40px;right:40px;top:440px}}
.f{{display:flex;justify-content:space-between;align-items:center;border-top:2px solid #333;padding:12px 10px}}
.n{{font-size:38px;font-weight:800}}.s{{font-size:15px;letter-spacing:.06em;color:#bdb6aa;margin-top:2px}}
.a{{font-family:'Archivo Black';font-size:76px;color:{AMARILLO};line-height:1}}
.barra{{position:absolute;left:40px;right:40px;top:1070px;font-size:16px;letter-spacing:.06em;color:#bdb6aa}}
.cta{{position:absolute;left:40px;top:1110px}}.pie{{position:absolute;right:40px;bottom:44px}}""")
        d["revisa"] = "Foto real del banco de material propio (contenedor en el patio). Las cifras son la resta exacta de dos precios del catálogo en vivo."
        return d

    def o4_catalogo(self) -> dict:
        mods = [(R2 / "cerca.png", "CARGO_M30_SUITE", SIERRA, "Suite de lujo 30 m²", "1 suite con baño · Quito y valles"),
                (R2 / "estudio.png", "CARGO_O30", SIERRA, "Oficina de lujo 30 m²", "baño y mesón · Quito y valles"),
                (F4 / "r-casa60-noche.png", "CARGO_C60_2D", SIERRA, "Casa de lujo 60 m²", "2 dormitorios y 2 baños · Quito y valles"),
                (R2 / "amanecer.png", "CARGO_S60_1D", COSTA, "Suite de lujo 60 m²", "1 dormitorio amplio · Costa, flete incluido")]
        total = len(mods) + 1
        lams = []
        for i, (f, c, r, n, sub) in enumerate(mods, 1):
            antes, bf, ah = self.p(c, r)
            lams.append(base(f"""{DISPLAY}
<div class="bfx">BLACK FRIDAY</div><div class="num mono">{i:02d} / {total:02d}</div>
<div class="marco"><img src="{b64(f)}"><div class="tag sans">−{self.pct(c)} % · −{usd(ah)}</div></div>
<div class="pieza"><div class="n sans">{n}</div><div class="sub sans">{sub}</div>
 <div class="pr"><span class="bf">{usd(bf)}</span><span class="iva mono">+ IVA</span><s class="sans">{usd(antes)}</s></div></div>
<div class="pie">{marca(TINTA, 'icono')}</div><div class="rot mono">render del modelo</div>""", f"""
body{{background:#fff;color:{TINTA}}}.bfx{{position:absolute;left:56px;top:40px;{BF_GIGANTE};font-size:118px}}
.num{{position:absolute;left:56px;top:1265px;font-size:22px;opacity:.6}}
.marco{{position:absolute;left:56px;right:56px;top:170px;height:740px;border-radius:24px;overflow:hidden}}.marco img{{width:100%;height:100%;object-fit:cover}}
.tag{{position:absolute;left:24px;top:24px;background:{AMARILLO};color:{TINTA};font-size:40px;font-weight:800;padding:12px 22px;border-radius:999px}}
.pieza{{position:absolute;left:56px;right:56px;top:935px}}.n{{font-size:52px;font-weight:800}}.sub{{font-size:27px;color:#5d554c;margin-top:4px}}
.pr{{display:flex;align-items:baseline;gap:16px;margin-top:10px}}.bf{{font-family:'Archivo Black';font-size:88px}}.iva{{font-size:22px}}
.pr s{{font-size:38px;color:#8d857b;text-decoration-color:{ROJO};text-decoration-thickness:4px}}
.pie{{position:absolute;right:56px;bottom:44px}}.rot{{position:absolute;right:76px;top:878px;color:#fff;opacity:.75;font-size:15px}}"""))
        lams.append(base(f"""{DISPLAY}
<div class="num mono">{total:02d} / {total:02d}</div>
<div class="t">BLACK<br>FRIDAY</div>
<div class="sans s">Precio final con el flete dentro.<br>Reservas con $600, que se descuentan del total.</div>
<div class="mono f">HASTA EL VIERNES 27·11 · 23:59</div>
<div class="cta">{boton('PRECIO', 'y te mandamos el de tu modelo', oscuro=False)}</div>
<div class="pie">{marca(CREMA)}</div>""", f"""
body{{background:{TINTA};color:#fff}}.num{{position:absolute;right:64px;top:66px;font-size:22px;opacity:.6}}
.t{{position:absolute;left:56px;top:150px;{BF_GIGANTE};font-size:240px;color:{AMARILLO}}}
.s{{position:absolute;left:64px;top:620px;font-size:38px;line-height:1.3}}.f{{position:absolute;left:64px;top:780px;font-size:24px;letter-spacing:.12em;color:{AMARILLO}}}
.cta{{position:absolute;left:64px;top:860px}}.pie{{position:absolute;left:64px;bottom:44px}}"""))
        d = super().o4_catalogo()
        d["laminas"] = lams
        return d

    def o4_byron_sello(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        d = super().o4_byron_sello()
        d["html"] = base(f"""{DISPLAY}
<img class="foto" src="{b64(F4 / '9be31d90dbe1-img_5229.jpg')}"><div class="velo"></div>
<div class="bfx">BLACK<br>FRIDAY</div>
<div class="sello"><span class="g">−{self.pct(c)}</span><span class="pc">%</span></div>
<div class="caja"><div class="t serif">Tu casa de lujo,<br><i>construida por nuestro equipo.</i></div>
 <div class="mono k">CASA 60 m² · QUITO Y VALLES · FÁBRICA E INSTALACIÓN CON 321</div>
 <div class="fila"><span class="pr sans">{usd(bf)} <small>+ IVA</small></span><s class="sans">{usd(antes)}</s></div>
 {boton('TERRENO', 'y te mandamos el precio para tu terreno', oscuro=False)}</div>
<div class="pie">{marca(TINTA, 'icono')}</div>""", f"""
.foto{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover;object-position:50% 40%;filter:brightness(1.05)}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,12,10,.55) 0%,rgba(14,12,10,0) 28%,rgba(14,12,10,0) 52%)}}
.bfx{{position:absolute;left:50px;top:40px;color:#fff;{BF_GIGANTE};font-size:180px;text-shadow:0 4px 30px rgba(0,0,0,.35)}}
.sello{{position:absolute;right:60px;top:420px;width:240px;height:240px;border-radius:50%;background:{AMARILLO};color:{TINTA};display:flex;align-items:center;justify-content:center;
 transform:rotate(-10deg);box-shadow:0 14px 30px rgba(0,0,0,.3)}}.g{{font-family:'Archivo Black';font-size:96px;line-height:1}}.pc{{font-family:'Archivo Black';font-size:48px}}
.caja{{position:absolute;left:0;right:0;bottom:0;height:520px;background:#fbf8f2;color:{TINTA};padding:40px 56px}}
.t{{font-size:64px;line-height:1}}.t i{{color:{MADERA}}}.k{{font-size:17px;letter-spacing:.08em;margin-top:16px;color:#5d554c}}
.fila{{display:flex;align-items:baseline;gap:16px;margin:8px 0 18px}}.pr{{font-size:70px;font-weight:800}}.pr small{{font-size:26px;font-weight:400}}
.fila s{{font-size:32px;color:#8d857b;text-decoration-color:{ROJO};text-decoration-thickness:4px}}
.pie{{position:absolute;right:56px;bottom:44px}}""")
        d["revisa"] = "Foto real de Byron en obra (banco de material propio, otra distinta a la de la ola 3). El foco es el servicio, no «hablar con el CEO»."
        return d

    def o4_barra(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        hasta, _ = self.tope()
        d = super().o4_barra()
        d["html"] = base(f"""{DISPLAY}
<div class="bfx">BLACK FRIDAY</div>
<div class="t sans"><mark>{usd(ah)} menos</mark> en tu casa de lujo de 60&nbsp;m².</div>
<img class="mod" src="{b64(F4 / 'r-suite-sala.png')}">
<div class="dato mono">QUITO Y VALLES · 2 DORMITORIOS · {usd(antes)} → {usd(bf)} + IVA · RESERVA $600</div>
<div class="cta">{boton('TERRENO', 'y cotiza la tuya')}</div><div class="firmab">{marca(TINTA, 'icono')}</div>
<div class="barra"><span class="b2">BLACK<br>FRIDAY</span><span class="hasta sans">TE AHORRAS HASTA</span><span class="cifra">{usd(hasta)}</span><span class="fin mono">HASTA EL<br>27·11 · 23:59</span></div>
<div class="rot mono">render del modelo</div>""", f"""
body{{background:#f2f2f0;color:{TINTA}}}
.bfx{{position:absolute;left:0;right:0;top:36px;text-align:center;{BF_GIGANTE};font-size:132px}}
.t{{position:absolute;left:56px;right:56px;top:170px;font-size:54px;font-weight:800;line-height:1.08;letter-spacing:-.01em}}
mark{{background:{AMARILLO};color:{TINTA};padding:0 8px}}
.mod{{position:absolute;left:56px;right:56px;top:310px;width:968px;height:600px;object-fit:cover;border-radius:20px}}
.dato{{position:absolute;left:56px;right:56px;top:930px;font-size:19px;letter-spacing:.04em;color:#4a443d}}
.cta{{position:absolute;left:56px;top:975px}}.firmab{{position:absolute;right:56px;top:1010px}}
.barra{{position:absolute;left:40px;right:40px;bottom:50px;background:{AMARILLO};border:4px solid {TINTA};display:flex;align-items:center;gap:22px;padding:18px 26px}}
.b2{{font-family:'Archivo Black';font-size:34px;line-height:.95}}.hasta{{font-size:24px;font-weight:700}}.cifra{{font-family:'Archivo Black';font-size:70px;line-height:1}}
.fin{{margin-left:auto;font-size:18px;text-align:right}}.rot{{position:absolute;right:76px;top:880px;color:#fff;opacity:.75;font-size:15px}}""")
        return d

    def o4_cartel_negro(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        d = super().o4_cartel_negro()
        d["html"] = base(f"""{DISPLAY}
<div class="t">BLACK<br>FRIDAY</div>
<div class="sub mono">CASAS DE LUJO EN CONTENEDOR · 321</div>
<img class="mod" src="{b64(F4 / 'eefd28ee9125-img_2906.jpg')}">
<div class="hasta sans">HASTA</div><div class="pct">10<span>%</span></div><div class="off sans">MENOS</div>
<div class="txt sans">10 % en 60 m² o más · 5 % en 30 m²<br>Casa 60 m² Quito y valles: <b>{usd(bf)} + IVA</b> <s>{usd(antes)}</s></div>
<div class="wa sans"><span class="ic">WhatsApp</span> {WA}</div>
<div class="mono f">ESCRIBE «PRECIO» · HASTA EL 27·11 · 23:59 · RESERVA $600</div>
<div class="pie">{marca()}</div><div class="rot mono">{FOTO_REAL}</div>""", f"""
body{{background:#0b0b0b;color:#fff}}.t{{position:absolute;left:50px;top:36px;{BF_GIGANTE};font-size:190px}}
.sub{{position:absolute;left:56px;top:380px;font-size:22px;letter-spacing:.2em;color:{AMARILLO}}}
.mod{{position:absolute;right:56px;top:410px;width:270px;height:270px;object-fit:cover;border-radius:50%;border:6px solid #fff}}
.hasta{{position:absolute;left:56px;top:440px;font-size:56px;font-weight:800;color:{AMARILLO}}}
.pct{{position:absolute;left:44px;top:480px;font-family:'Archivo Black';font-size:330px;line-height:1;color:{AMARILLO}}}.pct span{{font-size:160px}}
.off{{position:absolute;right:60px;top:690px;font-size:80px;font-weight:800}}
.txt{{position:absolute;left:56px;right:56px;top:860px;font-size:34px;line-height:1.35}}.txt s{{opacity:.6;font-size:28px;margin-left:8px}}
.wa{{position:absolute;left:56px;right:56px;top:990px;background:#25d366;color:#08240f;border-radius:20px;text-align:center;font-size:70px;font-weight:800;padding:16px 0}}
.wa .ic{{font-size:30px;font-weight:700;margin-right:10px;vertical-align:middle}}
.f{{position:absolute;left:0;right:0;top:1140px;text-align:center;font-size:20px;letter-spacing:.1em}}
.pie{{position:absolute;left:56px;bottom:44px}}.rot{{position:absolute;right:24px;bottom:18px;opacity:.5;font-size:15px}}""")
        d["titulo"] = "BLACK FRIDAY: hasta 10 % menos"
        d["texto"] = (f"BLACK FRIDAY en casas de lujo en contenedor: hasta 10 % menos (10 % en los modelos de 60 m² o más, 5 % en los de 30 m²).\n"
                      f"Casa de 60 m² en Quito y los valles: {usd(bf)} + IVA (antes {usd(antes)}).\nReservas con $600. {FIN}\nEscríbenos PRECIO al WhatsApp {WA}.")
        d["revisa"] = "Foto real del banco de material propio (Byron revisando un contenedor). Dice «hasta 10 %»: los de 30 m² tienen 5 %."
        return d

    def o4_cartel_rojo(self) -> dict:
        d = super().o4_cartel_rojo()
        d["html"] = d["html"].replace("font-size:170px;line-height:.88", "font-size:200px;line-height:.86")
        return d


class Ola4v3(Ola4v2):
    """Tercera versión de seis piezas (Byron, 2026-11-11 noche, vía la madre): «35 mucho zoom. 36 mala foto, no dice nada. 37 mala foto.
    39 mala foto. 41 mala foto. 44 mala foto. Elige adecuadamente según lo que dice la pieza». La imagen tiene que decir lo mismo que el
    texto: renders nuevos de una sola planta y dos contenedores (60 m²) donde la pieza habla de la casa; la tabla sin foto; Byron con un
    retrato nítido en obra. 321-38, 40, 42, 43 y 45 no se tocan (heredan su versión)."""

    def _sello3(self, img: Path, cod: str, reg: str, titular: str, para: str, palabra: str, extra: str, rot: str, top: int, pos: str) -> str:
        antes, bf, ah = self.p(cod, reg)
        return base(f"""{DISPLAY}
<img class="bg" src="{b64(img)}"><div class="velo"></div>
<div class="arriba"><div class="bfx">BLACK<br>FRIDAY</div><div class="para serif">{titular}</div></div>
<div class="sello"><div class="s1 sans">Te ahorras</div><div class="s2">{usd(ah)}</div><div class="s3 mono">−{self.pct(cod)} % · HASTA EL 27·11</div></div>
<div class="abajo">
  <div><div class="mono k">{para}</div><div class="pr sans">{usd(bf)} <small>+ IVA</small> <s>{usd(antes)}</s></div></div>
  {boton(palabra, extra, oscuro=True)}
</div>
<div class="pie">{marca()}</div><div class="rot mono">{rot}</div>""", f"""
.bg{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover;object-position:{pos}}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,16,.5) 0%,rgba(20,18,16,0) 24%,rgba(20,18,16,0) 70%,rgba(20,18,16,.8) 90%)}}
.arriba{{position:absolute;left:56px;top:40px;color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.4)}}.bfx{{{BF_GIGANTE};font-size:160px}}
.para{{font-size:50px;font-style:italic;margin-top:8px}}
.sello{{position:absolute;right:46px;top:{top}px;width:270px;height:270px;border-radius:50%;background:#e8692c;color:#fff;transform:rotate(-8deg);
 display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 18px 40px rgba(0,0,0,.35);border:6px solid #fff}}
.s1{{font-size:28px;font-weight:700}}.s2{{font-family:'Archivo Black';font-size:70px;line-height:1}}.s3{{font-size:16px;letter-spacing:.05em;margin-top:6px}}
.abajo{{position:absolute;left:56px;right:56px;bottom:128px;display:flex;justify-content:space-between;align-items:flex-end;color:#fff}}
.k{{font-size:19px;letter-spacing:.1em}}.pr{{font-size:76px;font-weight:800;line-height:1.05}}.pr small{{font-size:28px;font-weight:400}}
.pr s{{font-size:34px;font-weight:400;opacity:.85;margin-left:8px}}
.pie{{position:absolute;left:56px;bottom:44px}}.rot{{position:absolute;right:24px;bottom:18px;color:#fff;opacity:.6;font-size:15px}}""")

    def o4_sello_valle(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        d = super().o4_sello_valle()
        d["html"] = self._sello3(F4 / "r3-valle-amplio.png", c, r, "para tu casa de lujo.", "CASA 60 m² · 2 DORMITORIOS · QUITO Y VALLES", "TERRENO",
                                 "y cotiza la tuya", "render del modelo", 400, "50% 40%")
        d["revisa"] = "Render nuevo (gpt-image-2): casa de una planta, dos contenedores, completa y con el valle alrededor."
        return d

    def o4_sello_mar(self) -> dict:
        c, r = "CARGO_S60_1D", COSTA
        d = super().o4_sello_mar()
        d["html"] = self._sello3(F4 / "r3-suite-mar.png", c, r, "para tu suite frente al mar.", "SUITE 60 m² · COSTA · FLETE INCLUIDO", "AIRBNB",
                                 "y cotiza la tuya", "render del modelo", 400, "50% 50%")
        d["revisa"] = "Render nuevo (gpt-image-2): suite de madera con terraza y el mar turquesa enfrente."
        return d

    def o4_tachado_noche(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        d = super().o4_tachado_noche()
        d["html"] = base(f"""{DISPLAY}
<img class="bg" src="{b64(F4 / 'r3-dormitorio.png')}"><div class="velo"></div>
<div class="bfx">BLACK<br>FRIDAY</div>
<div class="mono k">CASA DE LUJO 60 m² · 2 DORMITORIOS · QUITO Y VALLES</div>
<div class="precio"><span class="nuevo">{usd(bf)}</span><span class="viejo sans">{usd(antes)}</span><span class="iva mono">+ IVA</span></div>
<div class="botones">{boton('TERRENO', 'te mandamos el precio para tu terreno')}<div class="pill sans">{usd(ah)} MENOS</div></div>
<div class="pie">{marca()}</div><div class="rot mono">render del modelo</div>""", f"""
.bg{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover;object-position:50% 55%}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,12,10,.6) 0%,rgba(14,12,10,0) 30%,rgba(14,12,10,0) 52%,rgba(14,12,10,.85) 80%)}}
.bfx{{position:absolute;left:56px;top:40px;color:#fff;{BF_GIGANTE};font-size:170px;text-shadow:0 4px 30px rgba(0,0,0,.45)}}
.k{{position:absolute;left:60px;top:360px;font-size:19px;letter-spacing:.1em;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6)}}
.precio{{position:absolute;left:56px;right:56px;bottom:290px;color:#fff;display:flex;align-items:baseline;flex-wrap:wrap;gap:22px}}
.nuevo{{font-family:'Archivo Black';font-size:170px;line-height:.9;letter-spacing:-.02em;text-shadow:0 4px 30px rgba(0,0,0,.5)}}
.viejo{{font-size:58px;text-decoration:line-through;text-decoration-color:{ROJO};text-decoration-thickness:6px}}.iva{{font-size:24px}}
.botones{{position:absolute;left:56px;right:56px;bottom:128px;display:flex;gap:24px;align-items:center}}
.pill{{background:{AMARILLO};color:{TINTA};font-size:44px;font-weight:800;padding:22px 30px;border-radius:999px}}
.pie{{position:absolute;left:56px;bottom:44px}}.rot{{position:absolute;right:24px;bottom:18px;color:#fff;opacity:.6;font-size:15px}}""")
        d["revisa"] = "Render nuevo (gpt-image-2): dormitorio principal de lujo con vista a la montaña. Precios del catálogo en vivo."
        return d

    def o4_tabla(self) -> dict:
        d = super().o4_tabla()
        h = d["html"]
        i, j = h.index('<img class="foto"'), h.index('<div class="velo"></div>') + len('<div class="velo"></div>')
        d["html"] = (h[:i] + h[j:]).replace("font-size:150px}", "font-size:180px}").replace("<br><b>modelo por modelo.</b>", " <b>modelo por modelo.</b>").replace(".sub{position:absolute;left:54px;top:320px;font-size:34px", ".sub{position:absolute;left:54px;top:372px;font-size:32px").replace(".lista{position:absolute;left:40px;right:40px;top:440px}", ".lista{position:absolute;left:40px;right:40px;top:428px}")
        d["revisa"] = "Sin foto: manda la tipografía. Las cifras son la resta exacta de dos precios del catálogo en vivo."
        return d

    def o4_byron_sello(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        d = super().o4_byron_sello()
        d["html"] = base(f"""{DISPLAY}
<div class="marco"><img class="foto" src="{b64(RAIZ / 'public/pagina/byroncujano/retrato.webp')}"></div>
<div class="sello"><span class="g">−{self.pct(c)}</span><span class="pc">%</span></div>
<div class="caja"><div class="bfx">BLACK FRIDAY</div>
 <div class="t serif">Tu casa de lujo, <i>construida por nuestro equipo.</i></div>
 <div class="mono k">CASA 60 m² · QUITO Y VALLES · FÁBRICA E INSTALACIÓN CON 321</div>
 <div class="fila"><span class="pr sans">{usd(bf)} <small>+ IVA</small></span><s class="sans">{usd(antes)}</s></div>
 {boton('TERRENO', 'y te mandamos el precio para tu terreno', oscuro=False)}</div>
<div class="pie">{marca(TINTA, 'icono')}</div>""", f"""
.marco{{position:absolute;left:0;top:0;width:1080px;height:760px;overflow:hidden}}.foto{{position:absolute;left:0;top:-90px;width:1080px;filter:brightness(1.04) contrast(1.03)}}
.sello{{position:absolute;right:40px;top:40px;width:230px;height:230px;border-radius:50%;background:{AMARILLO};color:{TINTA};display:flex;align-items:center;justify-content:center;
 transform:rotate(-10deg);box-shadow:0 14px 30px rgba(0,0,0,.3)}}.g{{font-family:'Archivo Black';font-size:100px;line-height:1}}.pc{{font-family:'Archivo Black';font-size:50px}}
.caja{{position:absolute;left:0;right:0;top:760px;bottom:0;background:#fbf8f2;color:{TINTA};padding:26px 56px}}
.bfx{{{BF_GIGANTE};font-size:132px}}.t{{font-size:46px;line-height:1.05;margin-top:12px}}.t i{{color:{MADERA}}}
.k{{font-size:16px;letter-spacing:.08em;margin-top:10px;color:#5d554c}}
.fila{{display:flex;align-items:baseline;gap:16px;margin:4px 0 12px}}.pr{{font-size:62px;font-weight:800}}.pr small{{font-size:24px;font-weight:400}}
.fila s{{font-size:30px;color:#8d857b;text-decoration-color:{ROJO};text-decoration-thickness:4px}}
.pie{{position:absolute;right:56px;bottom:40px}}""")
        d["revisa"] = "Retrato real de Byron en obra (banco de material propio): retrato profesional en terraza (public/pagina/byroncujano/retrato.webp): ninguna foto en obra del banco llegó a nítida, bien encuadrada y de lujo; luz y contraste retocados suavemente."
        return d

    def o4_cartel_negro(self) -> dict:
        d = super().o4_cartel_negro()
        h = d["html"]
        h = h.replace(f'src="{b64(F4 / "eefd28ee9125-img_2906.jpg")}"', f'src="{b64(F4 / "r3-producto.png")}"')
        h = h.replace(".mod{{position:absolute;right:56px;top:410px;width:270px;height:270px;object-fit:cover;border-radius:50%;border:6px solid #fff}}".replace("{{", "{").replace("}}", "}"),
                      ".mod{position:absolute;right:50px;top:440px;width:340px;height:260px;object-fit:cover;border-radius:18px;border:5px solid #fff}")
        h = h.replace(".pct{position:absolute;left:44px;top:480px;font-family:'Archivo Black';font-size:330px", ".pct{position:absolute;left:44px;top:500px;font-family:'Archivo Black';font-size:270px")
        h = h.replace(".off{position:absolute;right:60px;top:690px;", ".off{position:absolute;right:70px;top:720px;")
        h = h.replace(f'<div class="rot mono">{FOTO_REAL}</div>', '<div class="rot mono">render del modelo</div>')
        d["html"] = h
        d["revisa"] = "Render nuevo (gpt-image-2): casa de lujo de una planta, dos contenedores, en jardín. Dice «hasta 10 %»: los de 30 m² tienen 5 %."
        return d


class Ola4Obra(Ola4v3):
    """Cuatro piezas ADICIONALES con Byron en obra (Byron, 2026-11-11 noche, vía la madre): «Toma fotos mías en obra, buenas fotos… que se
    vea bien sin cortar, que comunique la foto algo… a 4 de las 10 mételes obra. Sin borrar las que ya tenemos». 321-46 a 49, archivos
    o4-obra-*.jpg; no se reemplaza ningún JPG. Regla: Byron entero (cabeza, manos y pies) y nada encima de él; el recorte se lleva cielo o
    suelo. Son obras de construcción tradicional de 321: los textos no dicen «así queda tu casa»."""

    REAL = "foto real · obra de 321"

    def o4_obra_byron(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        d = super().o4_byron_sello()
        d["html"] = base(f"""{DISPLAY}
<div class="marco"><img class="foto" src="{b64(F4 / '4087e03e9229-img_5479.jpg')}"></div>
<div class="sello"><span class="g">−{self.pct(c)}</span><span class="pc">%</span></div>
<div class="caja"><div class="bfx">BLACK FRIDAY</div>
 <div class="t serif">Tu casa de lujo, <i>construida por nuestro equipo.</i></div>
 <div class="mono k">CASA 60 m² · QUITO Y VALLES · FÁBRICA E INSTALACIÓN CON 321</div>
 <div class="fila"><span class="pr sans">{usd(bf)} <small>+ IVA</small></span><s class="sans">{usd(antes)}</s></div>
 {boton('TERRENO', 'y te mandamos el precio para tu terreno', oscuro=False)}</div>
<div class="pie">{marca(TINTA, 'icono')}</div><div class="rot mono">{self.REAL}</div>""", f"""
.marco{{position:absolute;left:0;top:0;width:1080px;height:760px;overflow:hidden}}
.foto{{position:absolute;left:0;top:-360px;width:1080px;filter:brightness(1.04) contrast(1.05) saturate(1.04)}}
.sello{{position:absolute;left:50px;top:450px;width:240px;height:240px;border-radius:50%;background:{AMARILLO};color:{TINTA};display:flex;align-items:center;justify-content:center;
 transform:rotate(-10deg);box-shadow:0 14px 30px rgba(0,0,0,.3)}}.g{{font-family:'Archivo Black';font-size:96px;line-height:1}}.pc{{font-family:'Archivo Black';font-size:48px}}
.caja{{position:absolute;left:0;right:0;top:760px;bottom:0;background:#fbf8f2;color:{TINTA};padding:26px 56px}}
.bfx{{{BF_GIGANTE};font-size:132px}}.t{{font-size:46px;line-height:1.05;margin-top:12px}}.t i{{color:{MADERA}}}
.k{{font-size:16px;letter-spacing:.08em;margin-top:10px;color:#5d554c}}
.fila{{display:flex;align-items:baseline;gap:16px;margin:4px 0 12px}}.pr{{font-size:62px;font-weight:800}}.pr small{{font-size:24px;font-weight:400}}
.fila s{{font-size:30px;color:#8d857b;text-decoration-color:{ROJO};text-decoration-thickness:4px}}
.pie{{position:absolute;right:56px;bottom:40px}}.rot{{position:absolute;right:20px;top:728px;color:#fff;opacity:.75;font-size:15px}}""")
        d["familia"] = "F · Byron y sello (con obra)"
        d["revisa"] = "Variante con obra de 321-41. Foto real de Byron caminando sobre el encofrado de una losa (banco de material propio); entero y sin nada encima."
        return d

    def o4_obra_sello(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        d = super().o4_sello_valle()
        d["html"] = base(f"""{DISPLAY}
<div class="marco"><img class="foto" src="{b64(F4 / '8028c816a5ea-img_6127.jpg')}"></div><div class="velo"></div>
<div class="bfx">BLACK<br>FRIDAY</div>
<div class="sello"><div class="s1 sans">Te ahorras</div><div class="s2">{usd(ah)}</div><div class="s3 mono">−{self.pct(c)} % · HASTA EL 27·11</div></div>
<div class="abajo">
  <div><div class="serif q">La construye nuestro equipo.</div><div class="mono k">CASA 60 m² · 2 DORMITORIOS · QUITO Y VALLES</div>
  <div class="pr sans">{usd(bf)} <small>+ IVA</small> <s>{usd(antes)}</s></div></div>
  {boton('TERRENO', 'y cotiza la tuya', oscuro=True)}
</div>
<div class="pie">{marca()}</div><div class="rot mono">{self.REAL}</div>""", f"""
.marco{{position:absolute;inset:0;overflow:hidden}}.foto{{position:absolute;left:0;top:-470px;width:1080px;filter:brightness(1.05) contrast(1.06) saturate(1.08)}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,16,.45) 0%,rgba(20,18,16,0) 18%,rgba(20,18,16,0) 79%,rgba(20,18,16,.85) 92%)}}
.bfx{{position:absolute;left:56px;top:34px;color:#fff;{BF_GIGANTE};font-size:112px;text-shadow:0 4px 24px rgba(0,0,0,.35)}}
.sello{{position:absolute;right:40px;top:300px;width:260px;height:260px;border-radius:50%;background:#e8692c;color:#fff;transform:rotate(-8deg);
 display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 18px 40px rgba(0,0,0,.35);border:6px solid #fff}}
.s1{{font-size:27px;font-weight:700}}.s2{{font-family:'Archivo Black';font-size:66px;line-height:1}}.s3{{font-size:15px;letter-spacing:.05em;margin-top:6px}}
.abajo{{position:absolute;left:56px;right:56px;bottom:120px;display:flex;justify-content:space-between;align-items:flex-end;color:#fff}}
.q{{font-size:40px;font-style:italic;margin-bottom:4px}}.k{{font-size:18px;letter-spacing:.1em}}.pr{{font-size:70px;font-weight:800;line-height:1.05}}.pr small{{font-size:26px;font-weight:400}}
.pr s{{font-size:32px;font-weight:400;opacity:.85;margin-left:8px}}
.pie{{position:absolute;left:56px;bottom:40px}}.rot{{position:absolute;right:24px;bottom:16px;color:#fff;opacity:.7;font-size:15px}}""")
        d["familia"] = "A · Sello de ahorro (con obra)"
        d["titulo"] = f"Black Friday: te ahorras {usd(ah)}. La construye nuestro equipo."
        d["revisa"] = "Variante con obra de 321-35. Foto real de Byron caminando sobre una losa recién fundida, con el valle detrás; entero y sin nada encima."
        return d

    def o4_obra_barra(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        hasta, _ = self.tope()
        d = super().o4_barra()
        d["html"] = base(f"""{DISPLAY}
<div class="bfx">BLACK FRIDAY</div>
<div class="t sans"><mark>{usd(ah)} menos</mark> en tu casa de lujo de 60&nbsp;m².</div>
<div class="marco"><img class="foto" src="{b64(F4 / '551ccd7af517-img_5588.jpg')}"></div>
<div class="lado"><div class="h sans">La construye<br>nuestro equipo.</div>
 <div class="mono dato">QUITO Y VALLES<br>2 DORMITORIOS<br>{usd(antes)} → {usd(bf)} + IVA<br>RESERVA $600</div>
 {boton('TERRENO', 'y cotiza la tuya')}<div class="firmab">{marca(TINTA, 'icono')}</div></div>
<div class="barra"><span class="b2">BLACK<br>FRIDAY</span><span class="hasta sans">TE AHORRAS HASTA</span><span class="cifra">{usd(hasta)}</span><span class="fin mono">HASTA EL<br>27·11 · 23:59</span></div>
<div class="rot mono">{self.REAL}</div>""", f"""
body{{background:#f2f2f0;color:{TINTA}}}
.bfx{{position:absolute;left:0;right:0;top:34px;text-align:center;{BF_GIGANTE};font-size:132px}}
.t{{position:absolute;left:56px;right:56px;top:166px;font-size:50px;font-weight:800;line-height:1.08}}mark{{background:{AMARILLO};color:{TINTA};padding:0 8px}}
.marco{{position:absolute;left:56px;top:300px;width:500px;height:830px;overflow:hidden;border-radius:18px}}
.foto{{position:absolute;left:-62px;top:0;width:562px;filter:brightness(1.08) contrast(1.08) saturate(1.06)}}
.lado{{position:absolute;left:600px;right:50px;top:330px}}.h{{font-size:54px;font-weight:800;line-height:1.02}}
.dato{{font-size:19px;letter-spacing:.05em;line-height:1.6;color:#4a443d;margin:24px 0}}.firmab{{margin-top:40px}}
.barra{{position:absolute;left:40px;right:40px;bottom:50px;background:{AMARILLO};border:4px solid {TINTA};display:flex;align-items:center;gap:22px;padding:18px 26px}}
.b2{{font-family:'Archivo Black';font-size:34px;line-height:.95}}.hasta{{font-size:24px;font-weight:700}}.cifra{{font-family:'Archivo Black';font-size:70px;line-height:1}}
.fin{{margin-left:auto;font-size:18px;text-align:right}}.rot{{position:absolute;left:66px;top:1138px;font-size:14px;opacity:.6}}""")
        d["familia"] = "G · Barra inferior (con obra)"
        d["titulo"] = f"{usd(ah)} menos en tu casa de lujo. La construye nuestro equipo."
        d["texto"] = d["texto"].replace(f"{usd(ah)} menos en tu casa de lujo de 60 m².", f"{usd(ah)} menos en tu casa de lujo de 60 m². La construye nuestro equipo.")
        d["revisa"] = ("Variante con obra de 321-42. Foto real de Byron con casco sobre el encofrado, con una compañera del equipo (551ccd7af517, la reserva): "
                       "la del apretón de manos (50a4a84e3ad0) viene cortada en el original (Byron de espaldas, sin pies), y la regla es Byron entero.")
        return d

    def o4_obra_cartel(self) -> dict:
        c, r = "CARGO_C60_2D", SIERRA
        antes, bf, ah = self.p(c, r)
        d = super().o4_cartel_negro()
        d["html"] = base(f"""{DISPLAY}
<div class="t">BLACK<br>FRIDAY</div>
<div class="sub mono">CASAS DE LUJO · 321 · OBRA PROPIA</div>
<div class="marco"><img class="foto" src="{b64(F4 / 'e4b05752e2a0-img_1938.jpg')}"></div>
<div class="hasta sans">HASTA</div><div class="pct">10<span>%</span></div><div class="off sans">MENOS</div>
<div class="txt sans">10 % en 60 m² o más · 5 % en 30 m²<br>Casa 60 m² Quito y valles: <b>{usd(bf)} + IVA</b> <s>{usd(antes)}</s></div>
<div class="wa sans"><span class="ic">WhatsApp</span> {WA}</div>
<div class="mono f">ESCRIBE «TERRENO» · HASTA EL 27·11 · 23:59 · RESERVA $600</div>
<div class="pie">{marca()}</div><div class="rot mono">{self.REAL}</div>""", f"""
body{{background:#0b0b0b;color:#fff}}.t{{position:absolute;left:50px;top:30px;{BF_GIGANTE};font-size:180px}}
.sub{{position:absolute;left:56px;top:355px;font-size:20px;letter-spacing:.18em;color:{AMARILLO}}}
.marco{{position:absolute;left:540px;top:400px;width:490px;height:560px;overflow:hidden;border-radius:18px;border:5px solid #fff}}
.foto{{position:absolute;left:-139px;top:-291px;width:630px;filter:brightness(1.03) contrast(1.05)}}
.hasta{{position:absolute;left:56px;top:410px;font-size:52px;font-weight:800;color:{AMARILLO}}}
.pct{{position:absolute;left:44px;top:450px;font-family:'Archivo Black';font-size:220px;line-height:1;color:{AMARILLO}}}.pct span{{font-size:110px}}
.off{{position:absolute;left:56px;top:690px;font-size:72px;font-weight:800}}
.txt{{position:absolute;left:56px;right:56px;top:985px;font-size:30px;line-height:1.35}}.txt s{{opacity:.6;font-size:26px;margin-left:8px}}
.wa{{position:absolute;left:56px;right:56px;top:1085px;background:#25d366;color:#08240f;border-radius:20px;text-align:center;font-size:62px;font-weight:800;padding:12px 0}}
.wa .ic{{font-size:28px;font-weight:700;margin-right:10px;vertical-align:middle}}
.f{{position:absolute;left:0;right:0;top:1200px;text-align:center;font-size:19px;letter-spacing:.1em}}
.pie{{position:absolute;left:56px;bottom:30px}}.rot{{position:absolute;right:56px;top:968px;opacity:.6;font-size:14px}}""")
        d["familia"] = "H · Cartel popular negro (con obra)"
        d["palabra"] = "TERRENO"
        d["texto"] = d["texto"].replace("Escríbenos PRECIO al WhatsApp", "Escríbenos TERRENO al WhatsApp")
        d["revisa"] = "Variante con obra de 321-44. Foto real de Byron en un terreno junto a la retroexcavadora; entero y sin nada encima. Palabra TERRENO."
        return d


ORDEN = ["o4_sello_valle", "o4_sello_mar", "o4_tachado_noche", "o4_bajo", "o4_tabla", "o4_catalogo", "o4_byron_sello", "o4_barra",
         "o4_barra_historia", "o4_cartel_negro", "o4_cartel_rojo",
         "o4_obra_byron", "o4_obra_sello", "o4_obra_barra", "o4_obra_cartel"]


def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--solo")
    x = a.parse_args()
    SALIDA.mkdir(exist_ok=True)
    o = Ola4Obra()
    ids = [x.solo.replace("-", "_")] if x.solo else ORDEN
    ruta = AQUI / "ola4.json"
    salida = {p["id"]: p for p in (json.loads(ruta.read_text(encoding="utf-8")) if ruta.exists() else [])}
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel="chrome")
        for f in ids:
            p = getattr(o, f)()
            pid = f.replace("_", "-")
            alto = p.get("alto", 1350)
            pag = nav.new_page(viewport={"width": 1080, "height": alto})

            def dibuja(html: str, destino: Path) -> None:
                pag.set_content(html, wait_until="networkidle")
                pag.evaluate("document.fonts.ready")
                pag.screenshot(path=str(destino), type="jpeg", quality=82)   # JPG liviano (Supabase solo lo necesario)

            if "html" in p:
                dibuja(p["html"], SALIDA / f"{pid}.jpg")
                archivos = [f"salida/{pid}.jpg"]
            else:
                archivos = []
                for i, h in enumerate(p["laminas"], 1):
                    dibuja(h, SALIDA / f"{pid}-{i:02d}.jpg")
                    archivos.append(f"salida/{pid}-{i:02d}.jpg")
            pag.close()
            formato = ("historia 9:16" if alto == 1920 else f"carrusel 4:5 · {len(archivos)} láminas" if len(archivos) > 1 else "foto 4:5")
            previo = salida.get(pid, {})
            salida[pid] = {"id": pid, "familia": p["familia"], "formato": formato, "archivos": archivos, "black_friday": True,
                           "referente": REF[p["ref"]], "titulo": p["titulo"], "texto": p["texto"], "palabra": p["palabra"],
                           "revisa": p.get("revisa", "Precios del Catálogo 321 en vivo, precio final con el flete dentro (+ IVA). Renders de IA con «render del modelo»."),
                           **({"urls": previo["urls"]} if "urls" in previo else {})}
            print("ok", pid, archivos[0], flush=True)
        nav.close()
    orden = [i.replace("_", "-") for i in ORDEN]
    ruta.write_text(json.dumps([salida[k] for k in orden if k in salida], ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
