"""Ola 2 de pauta de 321 (sesión «Anuncios 321», 2026-11-09). Orden de Byron vía la madre ADS: «dame más sin borrar las que ya existen,
no solo vectoriales, mete fotos, genera realismo… reels… carruseles… usa todos los recursos… busca en la Ads Library qué funciona».

10 creativos: 4 fotos (2 reales de 321, 3 de IA con gpt-image-2: Google en plan gratis no da imágenes y Higgsfield está sin créditos),
3 carruseles (láminas con código, como la Fábrica de carruseles) y 3 reels (HyperFrames, una sola toma). Nada se sube a Meta: Byron los ve antes.
Precios en vivo del Catálogo 321 con la misma cuenta que el orgánico (`Datos`); datos de renta de AirROI con su enlace. Nada escrito a mano.

Uso (Python del estudio, trae Playwright):
  C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321/ola2/ola2.py [--solo o2-mar] [--sin-reels]
Salida: scripts/anuncios/321/ola2/salida/<id>.jpg | <id>-NN.jpg | <id>.mp4 y ola2.json.
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import shutil
import subprocess
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[3]
SALIDA = AQUI / "salida"
FOTOS = AQUI / "fotos"
BYRON = RAIZ / "public/pagina/byroncujano"

_spec = importlib.util.spec_from_file_location("bf_ads", RAIZ / "scripts/anuncios/321/black-friday/creativos.py")
cr = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(cr)  # type: ignore[union-attr]
usd, b64, base, marca = cr.usd, cr.b64, cr.base, cr.marca
TINTA, CREMA, MADERA = cr.TINTA, cr.CREMA, cr.MADERA
CIERRE_BF = "Hasta el viernes 27 de noviembre, 23:59."

# Referentes de la Biblioteca de anuncios de Meta (activos al 2026-11-09, verificados con ads_library_search; «ganador» = activo ≥30 días
# o ≥5 versiones del anunciante). Se copia la idea que funciona, nunca su foto ni su texto.
REF = {
    "ecocasitas": {"anunciante": "Eco Casitas Life", "enlace": "https://www.facebook.com/ads/library/?id=1343094901283722",
                   "dato": "«Tu Ecocasita te espera»: activo desde el 2-jul-2026 (más de 4 meses), con más de 15 versiones activas; video de la casa en la naturaleza y botón a WhatsApp («Imagina despertar rodeado de naturaleza…»)."},
    "containersolutions": {"anunciante": "ContainerSolutions", "enlace": "https://www.facebook.com/ads/library/?id=1100344975876851",
                           "dato": "«The Price You're Quoted Is the Price You Pay» (activo desde el 23-sep-2026) y «Move In Months Sooner» (desde el 3-jul-2026, https://www.facebook.com/ads/library/?id=872352332136060): precio sin sorpresas y plazo corto."},
    "lasventanas": {"anunciante": "Casitas by LasVentanas", "enlace": "https://www.facebook.com/ads/library/?id=3301509683572263",
                    "dato": "Anuncia desde el 13-ago-2025 (más de un año) y rota versiones nuevas: «Two Separate Homes Could Be the Answer to Living Close Without Feeling Crowded» y «built by a family known for luxury custom homes»."},
    "residencesquito": {"anunciante": "Residences Quito (JW Marriott)", "enlace": "https://www.facebook.com/ads/library/?id=1329757869241424",
                        "dato": "Quito, activo desde el 16-jul-2026: «Con Hola Valor, analiza la proyección financiera de cada unidad» y «Chatea con nosotros» en muchas versiones: datos de rentabilidad + chat."},
    "wolf": {"anunciante": "Wolf Industries (ADU y casas modulares)", "enlace": "https://www.facebook.com/ads/library/?id=2717230985338908",
             "dato": "«Discover the modular advantage… turn-key» activo desde el 6-ago-2026 y «Discover Your Property's Potential» (https://www.facebook.com/ads/library/?id=1070623841968875): empieza por el terreno del cliente."},
    # Guardados de Instagram de Byron (madre ADS, 2026-11-09; docs/handoff/anuncios.md). Viral = vistas ≥ 10 × seguidores del autor.
    "stupy": {"anunciante": "@stupy.doo (Instagram, guardado de Byron)", "enlace": "https://www.instagram.com/reel/DfCRoEnlM5j/",
              "dato": "7,7 M de vistas, 26 × sus seguidores; 6 de sus 12 últimos reels pasan sus 300 K seguidores. «Ese tubo que sale de tu boiler… NO está de adorno»: esquema que arma la instalación problema por problema y cierra con una pregunta."},
    "thea": {"anunciante": "@theainmobiliaria (Instagram, guardado de Byron)", "enlace": "https://www.instagram.com/reel/DfaAtoMR9yg/",
             "dato": "95 K vistas, 47 × sus seguidores. «Tu casa tiene un precio emocional y un valor de mercado. Solo uno la vende.» + el método explicado. Se suma la idea de @martilleropro (DfOBfFREneB, 49 K, 18×: «¿el balcón vale lo mismo que la sala?»)."},
    "guzman": {"anunciante": "@arqalejandroguzman (Instagram, guardado de Byron)", "enlace": "https://www.instagram.com/reel/DfQ5DyeAdgK/",
               "dato": "34 K vistas, 16 × sus seguidores; la cuenta repite. Humor de obra: una sola frase («Estudia para que no andes en el sol, decían…») sobre la obra vista en primera persona, con música lofi."},
}


def foto(p: Path) -> str:
    return b64(p)


def boton(palabra: str, extra: str, oscuro: bool = True) -> str:
    fondo, letra = (CREMA, TINTA) if oscuro else (TINTA, CREMA)
    return (f'<div class="btn sans" style="display:inline-flex;flex-direction:column;gap:4px;background:{fondo};color:{letra};'
            f'border-radius:18px;padding:22px 30px"><span style="font-size:34px;font-weight:800">Escribe {palabra}</span>'
            f'<span style="font-size:22px;opacity:.8">{extra}</span></div>')


class Ola2:
    def __init__(self) -> None:
        self.d = cr._bf.Datos()
        self.air = self.d.airroi

    def pb(self, c: str, r: str) -> float:
        return self.d.precio_bf(c, r)

    def pf(self, c: str, r: str) -> float:
        return self.d.precio_final(c, r)

    # ═══ FOTOS ═════════════════════════════════════════════════════════════════════════════════════════════════════
    def o2_mar(self) -> dict:
        c, r = "CARGO_S60_1D", "costa"
        lista, final, pct = self.pf(c, r), self.pb(c, r), self.d.descuento(c)
        html = base(f"""
<img class="bg" src="{foto(FOTOS / 'amanecer.png')}">
<div class="velo"></div>
<div class="t serif">Despierta frente al mar.<br><i>En algo tuyo.</i></div>
<div class="caja">
  <div class="mono k">SUITE DE LUJO 60 m² · COSTA · FLETE INCLUIDO</div>
  <div class="p sans">{usd(final)} <small>+ IVA</small></div>
  <div class="mono s">antes {usd(lista)} · Black Friday −{pct} % hasta el 27·11 · 23:59</div>
  {boton('MAR', 'y te mandamos cuánto factura un alojamiento en tu playa')}
</div>
<div class="pie">{marca()}</div><div class="rot mono">render del modelo</div>""", f"""
.bg{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,16,.78) 0%,rgba(20,18,16,.1) 34%,rgba(20,18,16,0) 50%,rgba(20,18,16,.88) 78%)}}
.t{{position:absolute;left:70px;top:70px;color:{CREMA};font-size:92px;line-height:.98}}.t i{{color:#e9b48f}}
.caja{{position:absolute;left:70px;right:70px;bottom:150px;color:{CREMA}}}.k{{font-size:22px;letter-spacing:.12em;opacity:.85}}
.p{{font-size:96px;font-weight:800;line-height:1.05;margin:6px 0}}.p small{{font-size:36px;font-weight:400}}.s{{font-size:22px;opacity:.85;margin-bottom:22px}}
.pie{{position:absolute;left:70px;bottom:50px}}.rot{{position:absolute;right:30px;bottom:18px;color:{CREMA};opacity:.5;font-size:15px}}""")
        return {"html": html, "formato": "foto 4:5", "palabra": "MAR", "ref": "ecocasitas", "bf": True,
                "angulo": "Deseo: la mañana de tu vida en tu propia suite frente al mar (no el contenedor, el amanecer)",
                "en_negocio": f"Suite de lujo 60 m² en la Costa con flete: {usd(lista)} + IVA; Black Friday −{pct} % = {usd(final)} + IVA. Lleva al segmento Airbnb/segunda vivienda en la playa.",
                "por_que": "Eco Casitas Life sostiene el mismo anuncio más de 4 meses con «Imagina despertar…» y botón a WhatsApp: vende la escena de vida, no la construcción.",
                "por_que_engancha": "Primer plano humano y luz de amanecer: se detiene el pulgar antes de leer; el precio aparece recién como prueba.",
                "titulo": f"Despierta frente al mar: {usd(final)} + IVA",
                "texto": (f"Imagina que esta es tu mañana: tu suite de lujo de 60 m² en la Costa, con el flete incluido, {usd(lista)} + IVA. "
                          f"Con Black Friday baja {pct} %: {usd(final)} + IVA.\nReservas con $600, que se descuentan completos del total.\n{CIERRE_BF}\n"
                          "Escríbenos MAR y te mandamos cuánto factura de verdad un alojamiento en tu playa, con datos públicos."),
                "revisa": "La foto es de IA (gpt-image-2) y lleva «render del modelo» abajo a la derecha: no es una obra entregada. Confirmar que se acepta así en pauta."}

    def o2_cerca(self) -> dict:
        c, r = "CARGO_M30_SUITE", "sierra"
        p = self.pf(c, r)
        html = base(f"""
<img class="bg" src="{foto(FOTOS / 'cerca.png')}">
<div class="velo"></div>
<div class="t serif">Cerca de tus papás.<br><i>Cada uno en su casa.</i></div>
<div class="caja">
  <div class="sans d">Una suite de lujo de 30 m² con su dormitorio, en el patio de tu casa. Quito y los valles.</div>
  <div class="p sans">{usd(p)} <small>+ IVA</small></div>
  {boton('CERCA', 'y te decimos si tu patio da para una suite')}
</div>
<div class="pie">{marca()}</div><div class="rot mono">render del modelo</div>""", f"""
.bg{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,16,.75) 0%,rgba(20,18,16,.05) 30%,rgba(20,18,16,0) 48%,rgba(20,18,16,.9) 80%)}}
.t{{position:absolute;left:70px;top:70px;color:{CREMA};font-size:90px;line-height:.98}}.t i{{color:#e9b48f}}
.caja{{position:absolute;left:70px;right:70px;bottom:150px;color:{CREMA}}}.d{{font-size:32px;line-height:1.25;max-width:880px}}
.p{{font-size:92px;font-weight:800;line-height:1.05;margin:8px 0 22px}}.p small{{font-size:34px;font-weight:400}}
.pie{{position:absolute;left:70px;bottom:50px}}.rot{{position:absolute;right:30px;bottom:18px;color:{CREMA};opacity:.5;font-size:15px}}""")
        return {"html": html, "formato": "foto 4:5", "palabra": "CERCA", "ref": "lasventanas", "bf": False,
                "angulo": "Familia: tener a los papás (o al hijo que crece) al lado, sin vivir apretados",
                "en_negocio": f"Módulo de 30 m² con 1 suite en la Sierra: {usd(p)} + IVA (precio normal, sin Black Friday: sirve antes y después del 28-nov).",
                "por_que": "Casitas by LasVentanas anuncia sin parar desde agosto de 2025 con la misma idea: «dos casas separadas para vivir cerca sin sentirse apretados».",
                "por_que_engancha": "Toca una conversación que casi toda familia tiene pendiente (los papás que envejecen) y da una salida concreta con precio.",
                "titulo": "Cerca de tus papás. Cada uno en su casa.",
                "texto": (f"Una suite de lujo de 30 m² con su dormitorio, en el patio de tu casa en Quito o los valles: {usd(p)} + IVA.\n"
                          "Tus papás cerca, con su espacio y su puerta. Y tú, con el tuyo.\n"
                          "Escríbenos CERCA y te decimos si tu patio da para una suite y cuánto cuesta en tu caso."),
                "revisa": "Foto de IA con «render del modelo». Precio normal (sin BF): confirmar que esta pieza corre también después del 28-nov. Permisos municipales para una segunda unidad en el lote no se prometen en el texto."}

    def o2_estudio(self) -> dict:
        c, r = "CARGO_O30", "sierra"
        lista, final, pct = self.pf(c, r), self.pb(c, r), self.d.descuento(c)
        html = base(f"""
<img class="bg" src="{foto(FOTOS / 'estudio.png')}">
<div class="banda">
  <div class="t serif">Tu oficina, a 20 pasos<br>de tu casa.</div>
  <div class="fila">
    <div><div class="mono k">OFICINA DE LUJO 30 m² · CON BAÑO Y MESÓN · QUITO Y VALLES</div>
    <div class="p sans">{usd(final)} <small>+ IVA</small></div>
    <div class="mono s">antes {usd(lista)} · Black Friday −{pct} % · hasta el 27·11 · 23:59</div></div>
  </div>
  {boton('ESTUDIO', 'y te mandamos el precio para tu patio', oscuro=False)}
  <div class="pie">{marca(TINTA, 'icono')}</div>
</div><div class="rot mono">render del modelo</div>""", f"""
.bg{{position:absolute;left:0;top:0;width:1080px;height:760px;object-fit:cover}}
.banda{{position:absolute;left:0;right:0;top:760px;bottom:0;background:{CREMA};padding:44px 70px;color:{TINTA}}}
.t{{font-size:74px;line-height:1}}.k{{font-size:19px;letter-spacing:.1em;margin-top:22px;color:#5d554c}}
.p{{font-size:80px;font-weight:800;line-height:1.05}}.p small{{font-size:30px;font-weight:400}}.s{{font-size:19px;color:#5d554c;margin-bottom:22px}}
.pie{{position:absolute;right:70px;bottom:44px}}.rot{{position:absolute;right:24px;top:726px;color:{CREMA};opacity:.6;font-size:15px}}""")
        return {"html": html, "formato": "foto 4:5", "palabra": "ESTUDIO", "ref": "wolf", "bf": True,
                "angulo": "Trabajo desde casa sin la casa encima: el estudio separado en el patio",
                "en_negocio": f"Oficina de 30 m² con baño y mesón en la Sierra: {usd(lista)} + IVA; Black Friday −{pct} % = {usd(final)} + IVA.",
                "por_que": "Wolf Industries corre desde agosto «turn-key… ADU» empezando por lo que el cliente ya tiene (su terreno, su patio): el producto como extensión de su casa.",
                "por_que_engancha": "La escena es la del que trabaja en el comedor con ruido: se reconoce en un segundo; el «20 pasos» lo vuelve concreto.",
                "titulo": f"Tu oficina en el patio: {usd(final)} + IVA",
                "texto": (f"Oficina de lujo de 30 m², con baño y mesón, en el patio de tu casa en Quito o los valles: {usd(final)} + IVA con Black Friday "
                          f"(antes {usd(lista)}).\nTrabajas a 20 pasos de tu casa, con la puerta cerrada.\nReserva de $600, que se descuenta del total. {CIERRE_BF}\n"
                          "Escríbenos ESTUDIO y te mandamos el precio para tu patio."),
                "revisa": "Foto de IA con «render del modelo». «20 pasos» es una imagen, no una medida: si se prefiere, cambiar por «en tu patio»."}

    def o2_lujo(self) -> dict:
        etq = self.d.catalogo["CONSTRUCCION_LUJO"]
        html = base(f"""
<img class="bg" src="{foto(BYRON / 'propiedad-edificio.webp')}">
<div class="velo"></div>
<div class="t serif">Este edificio<br><i>lo construimos</i><br>nosotros.</div>
<div class="caja">
  <div class="mono k">EDIFICIO LE PAYSAGE · 321 SOLUCIONES INMOBILIARIAS</div>
  <div class="d sans">Tu casa, llave en mano, con el mismo equipo:</div>
  <div class="p sans">construcción de lujo {etq}</div>
  {boton('LUJO', 'y te mandamos el cotizador para tu casa')}
</div>
<div class="pie">{marca()}</div>""", f"""
.bg{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover;object-position:50% 40%}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,16,.8) 0%,rgba(20,18,16,.15) 36%,rgba(20,18,16,0) 50%,rgba(20,18,16,.92) 76%)}}
.t{{position:absolute;left:70px;top:70px;color:{CREMA};font-size:100px;line-height:.95}}.t i{{color:#e9b48f}}
.caja{{position:absolute;left:70px;right:70px;bottom:150px;color:{CREMA}}}.k{{font-size:21px;letter-spacing:.12em;opacity:.85}}
.d{{font-size:32px;margin-top:10px}}.p{{font-size:52px;font-weight:800;line-height:1.1;margin:6px 0 24px}}
.pie{{position:absolute;left:70px;bottom:50px}}""")
        return {"html": html, "formato": "foto 4:5 (foto real)", "palabra": "LUJO", "ref": "lasventanas", "bf": False,
                "angulo": "Prueba: una obra terminada de 321, de pie, en vez de una promesa",
                "en_negocio": f"Construcción de lujo llave en mano, {etq} (Catálogo 321). Lleva a casas a medida en Quito y los valles.",
                "por_que": "LasVentanas vende su línea nueva apoyándose en «una familia conocida por casas de lujo a medida»: la obra previa es el argumento.",
                "por_que_engancha": "Foto real de un edificio terminado y la frase en primera persona: autoridad sin adjetivos.",
                "titulo": "Este edificio lo construimos nosotros",
                "texto": (f"Edificio Le Paysage: lo diseñamos y lo construimos en 321. Con el mismo equipo hacemos tu casa llave en mano: construcción de lujo {etq}.\n"
                          "Escríbenos LUJO y te mandamos el cotizador para que veas el presupuesto de tu casa."),
                "revisa": "Foto real de Le Paysage (registro de obras propias). Confirmar que «lo diseñamos y lo construimos» es exacto (si solo se construyó, quitar «diseñamos»). El cotizador es cotiza.321archlab.com."}

    # ═══ CARRUSELES ════════════════════════════════════════════════════════════════════════════════════════════════
    def _lamina(self, cuerpo: str, css: str, n: int, total: int, claro: bool = True) -> str:
        fondo, tinta = (CREMA, TINTA) if claro else (TINTA, CREMA)
        return base(f"""{cuerpo}<div class="num mono">{n:02d} / {total:02d}</div><div class="pie">{marca(tinta, 'icono' if claro else 'blanco')}</div>""",
                    f"""body{{background:{fondo};color:{tinta}}}.num{{position:absolute;right:70px;top:66px;font-size:22px;opacity:.6}}
.pie{{position:absolute;left:70px;bottom:56px}}{css}""")

    def o2_total(self) -> dict:
        c, r = "CARGO_S60_1D", "costa"
        x = self.d.cargo[c]
        cat = x["precios_region"][r]
        cont = self.d.productos[x["producto"]]["contenedores"]
        flete = self.d.flete * cont
        lista, final, pct = self.pf(c, r), self.pb(c, r), self.d.descuento(c)
        desc = lista - final
        filas = [("Precio de catálogo", "Suite de lujo 60 m², 1 dormitorio amplio, Costa", usd(cat)),
                 ("Flete a tu terreno", f"{cont} contenedores × {usd(self.d.flete)}", "+" + usd(flete)),
                 (f"Black Friday −{pct} %", "sobre el precio con flete", "−" + usd(desc))]
        css = f""".big{{position:absolute;left:70px;right:70px;top:150px;bottom:240px;display:flex;flex-direction:column;justify-content:center}}.e{{font-size:30px;letter-spacing:.14em;color:{MADERA}}}
.v{{font-size:150px;font-weight:800;line-height:1;margin:22px 0}}.n{{font-size:38px;line-height:1.3;max-width:900px}}
.acum{{position:absolute;left:70px;right:70px;bottom:170px;border-top:2px dashed #8d857b;padding-top:24px;font-size:28px;display:flex;justify-content:space-between}}"""
        total = len(filas) + 3
        lams = [self._lamina(f"""<div class="big"><div class="serif" style="font-size:118px;line-height:.95">Lo que te cotizan<br><i style="color:{MADERA}">es lo que pagas.</i></div>
<div class="sans n" style="margin-top:40px">Una suite de lujo de 60 m² en la Costa, línea por línea. Sin «desde», sin letra chica.</div></div>""", css, 1, total, claro=False)]
        acum = cat
        for i, (a, b, v) in enumerate(filas):
            acum = cat + flete if i == 1 else (final if i == 2 else acum)
            lams.append(self._lamina(f"""<div class="big"><div class="mono e">{a.upper()}</div><div class="sans v">{v}</div><div class="sans n">{b}</div></div>
<div class="acum mono"><span>van</span><span>{usd(acum)} + IVA</span></div>""", css, i + 2, total))
        lams.append(self._lamina(f"""<div class="big"><div class="mono e">TOTAL</div><div class="sans v">{usd(final)}</div><div class="sans n">+ IVA. Reservas con $600, que se descuentan completos del total, y tienes 10 días para firmar.</div></div>""", css, total - 1, total, claro=False))
        lams.append(self._lamina(f"""<div class="big"><div class="serif" style="font-size:96px;line-height:1">Te mandamos esta cuenta<br><i style="color:{MADERA}">para tu zona.</i></div>
<div class="sans n" style="margin:40px 0">Costa, Sierra o Amazonía: el flete y el precio cambian. Black Friday hasta el 27·11·2026, 23:59.</div>{boton('TOTAL', 'por WhatsApp', oscuro=False)}</div>""", css, total, total))
        return {"laminas": lams, "formato": f"carrusel 4:5 · {len(lams)} láminas", "palabra": "TOTAL", "ref": "containersolutions", "bf": True,
                "angulo": "Transparencia: el precio desarmado línea por línea, sin «desde»",
                "en_negocio": f"Suite 60 m² Costa: catálogo {usd(cat)} + flete {usd(flete)} = {usd(lista)}; −{pct} % = {usd(final)} + IVA; reserva $600.",
                "por_que": "ContainerSolutions sostiene «The Price You're Quoted Is the Price You Pay»: en casas contenedor el miedo número uno son los costos escondidos.",
                "por_que_engancha": "Cada lámina suma una línea y el contador «van» obliga a deslizar hasta el total.",
                "titulo": f"La cuenta completa: {usd(final)} + IVA",
                "texto": (f"Lo que te cotizan es lo que pagas. Suite de lujo de 60 m² en la Costa: {usd(cat)} de catálogo, {usd(flete)} de flete, "
                          f"−{pct} % de Black Friday: {usd(final)} + IVA.\nReservas con $600, que se descuentan del total. {CIERRE_BF}\n"
                          "Escríbenos TOTAL y te mandamos esta cuenta para tu zona."),
                "revisa": "Verificar que la cuenta del carrusel cuadra con la cotización en PDF (catálogo + flete − descuento). El IVA no se calcula: se dice «+ IVA»."}

    def o2_playa(self) -> dict:
        playas = [("olon", "Olón"), ("montanita", "Montañita"), ("ayampe", "Ayampe")]
        fuente = "Fuente: AirROI, páginas públicas · 12 meses a septiembre de 2026"
        css = f""".big{{position:absolute;left:70px;right:70px;top:150px;bottom:240px;display:flex;flex-direction:column;justify-content:center}}.e{{font-size:28px;letter-spacing:.14em;color:{MADERA}}}
.barra{{display:flex;align-items:center;gap:20px;margin:30px 0}}.barra .l{{width:250px;font-size:28px}}.barra .b{{height:74px;background:{MADERA};border-radius:6px}}
.barra .v{{font-size:40px;font-weight:800}}.f{{position:absolute;left:70px;right:70px;bottom:150px;font-size:19px;opacity:.65}}"""
        total = len(playas) + 3
        lams = [self._lamina(f"""<div class="big"><div class="serif" style="font-size:110px;line-height:.95">¿Cuánto factura<br><i style="color:{MADERA}">de verdad</i> un<br>Airbnb en la playa?</div>
<div class="sans" style="font-size:36px;margin-top:40px;max-width:900px">Sin promesas: lo que publica AirROI de cada playa, por mes.</div></div>""", css, 1, total, claro=False)]
        tope = max(self.air[k]["ingreso_mes"]["p90"] for k, _ in playas)
        veces = []
        for i, (k, nombre) in enumerate(playas):
            m = self.air[k]["ingreso_mes"]
            veces.append(m["p90"] / m["p50"])
            barras = "".join(f'<div class="barra"><span class="l sans">{t}</span><span class="b" style="width:{int(520 * m[p] / tope)}px"></span><span class="v sans">{usd(m[p])}</span></div>'
                             for p, t in [("p50", "Mediana"), ("p75", "El 25 % mejor"), ("p90", "El 10 % mejor")])
            lams.append(self._lamina(f"""<div class="big"><div class="mono e">{nombre.upper()} · INGRESO AL MES</div><div class="serif" style="font-size:84px;margin:10px 0 20px">{nombre}</div>{barras}
<div class="sans" style="font-size:26px;opacity:.75;line-height:1.35">Mediana: la mitad de los alojamientos factura menos que eso.<br>El 25 % y el 10 % mejor: desde cuánto factura ese grupo.</div></div>
<div class="f mono">{fuente} · {self.air[k]['url']}</div>""", css, i + 2, total))
        mx = min(veces)
        lams.append(self._lamina(f"""<div class="big"><div class="serif" style="font-size:96px;line-height:1">Entre la mediana y el 10 % mejor hay <i style="color:{MADERA}">más de {int(mx)} veces</i> de diferencia.</div>
<div class="sans" style="font-size:36px;margin-top:40px;max-width:900px">La playa es la misma. Lo que cambia es dónde está, cómo se ve en las fotos y cómo se atiende.</div></div>""", css, total - 1, total, claro=False))
        lams.append(self._lamina(f"""<div class="big"><div class="serif" style="font-size:96px;line-height:1">Te mandamos los datos<br><i style="color:{MADERA}">de tu playa.</i></div>
<div class="sans" style="font-size:34px;margin:40px 0">Tenemos los de 27 lugares de Ecuador, de la Costa a Galápagos.</div>{boton('PLAYA', 'por WhatsApp, gratis', oscuro=False)}</div>""", css, total, total))
        return {"laminas": lams, "formato": f"carrusel 4:5 · {len(lams)} láminas", "palabra": "PLAYA", "ref": "residencesquito", "bf": False,
                "angulo": "Dato honesto: lo que de verdad factura un alojamiento, con la mediana y no solo el mejor caso",
                "en_negocio": "Regalo: datos públicos de AirROI de su playa (27 lugares en src/data/mercado-percentiles.json). Lleva a la suite o glamping para rentar; no nombra precio.",
                "por_que": "Residences Quito (JW Marriott) corre desde julio «analiza la proyección financiera de cada unidad»: en inversión, el número manda sobre la foto.",
                "por_que_engancha": "Pregunta que todo inversionista se hace y casi nadie contesta con la mediana; guardable y compartible.",
                "titulo": "¿Cuánto factura de verdad un Airbnb en la playa?",
                "texto": ("¿Cuánto factura de verdad un Airbnb en la playa? En Montañita, la mitad de los alojamientos factura menos de "
                          f"{usd(self.air['montanita']['ingreso_mes']['p50'])} al mes; el 10 % mejor, desde {usd(self.air['montanita']['ingreso_mes']['p90'])}. "
                          f"En Olón y Ayampe pasa lo mismo: más de {int(mx)} veces de diferencia. Datos públicos de AirROI, 12 meses a septiembre de 2026.\n"
                          "Escríbenos PLAYA y te mandamos los datos de la tuya."),
                "revisa": f"Cifras de AirROI tal como las publica (src/data/mercado-percentiles.json, actualizado 2026-10-31) con su enlace en cada lámina. «Más de {int(mx)} veces» sale de p90/p50 de las tres playas (la menor)."}

    def o2_lote(self) -> dict:
        etq = self.d.catalogo["FACTIBILIDAD"]
        preguntas = [("¿Entra un camión?", "La casa llega en camión y se coloca con grúa. El camino y la entrada de tu lote tienen que dejarlos pasar."),
                     ("¿Qué permite el municipio?", "Cuánto puedes construir y a qué distancia de los linderos lo dice el informe de regulación de tu lote (en Quito, el IRM)."),
                     ("¿Llegan agua, luz y desagüe?", "Si los servicios están lejos, traerlos cuesta. Mejor saberlo antes que después."),
                     ("¿Qué tan inclinado es?", "La pendiente decide cómo se apoya la casa. Un lote plano y uno en ladera no cuestan lo mismo.")]
        css = f""".big{{position:absolute;left:70px;right:70px;top:150px;bottom:240px;display:flex;flex-direction:column;justify-content:center}}.q{{font-size:104px;line-height:1}}.a{{font-size:40px;line-height:1.3;margin-top:40px;max-width:900px}}"""
        total = len(preguntas) + 2
        lams = [self._lamina(f"""<div class="big"><div class="serif q" style="font-size:112px">Antes de poner una casa en tu terreno, <i style="color:{MADERA}">pregúntale esto.</i></div></div>""", css, 1, total, claro=False)]
        for i, (q, a) in enumerate(preguntas):
            lams.append(self._lamina(f"""<div class="big"><div class="serif q">{q}</div><div class="sans a">{a}</div></div>""", css, i + 2, total))
        lams.append(self._lamina(f"""<div class="big"><div class="serif q" style="font-size:90px">Te decimos qué revisar <i style="color:{MADERA}">en tu lote.</i></div>
<div class="sans a" style="margin-bottom:40px">Si quieres la factibilidad completa, cuesta {etq}.</div>{boton('LOTE', 'por WhatsApp', oscuro=False)}</div>""", css, total, total))
        return {"laminas": lams, "formato": f"carrusel 4:5 · {len(lams)} láminas", "palabra": "LOTE", "ref": "wolf", "bf": False,
                "angulo": "Utilidad pura: lo que hay que preguntarle al terreno antes de comprar una casa modular",
                "en_negocio": f"Abre la conversación con dueños de terreno; la factibilidad cuesta {etq} (Catálogo 321) y lleva a cualquier modelo.",
                "por_que": "Wolf Industries sostiene «Discover Your Property's Potential»: empezar por el terreno del cliente, no por el producto.",
                "por_que_engancha": "Útil sin pedir nada: se guarda y se manda al hermano que también tiene un lote.",
                "titulo": "Antes de poner una casa en tu terreno",
                "texto": ("Antes de poner una casa en tu terreno, pregúntale cuatro cosas: si entra un camión, qué permite el municipio, si llegan agua, luz y desagüe, "
                          f"y qué tan inclinado es.\nEscríbenos LOTE y te decimos qué revisar en el tuyo. Si quieres la factibilidad completa, cuesta {etq}."),
                "revisa": "Sin cifras salvo el precio de factibilidad del catálogo. «IRM» es el nombre del informe en Quito; en otras ciudades cambia."}

    # ═══ REELS (HyperFrames) ═══════════════════════════════════════════════════════════════════════════════════════
    def o2_semanas(self) -> dict:
        c, r = "CARGO_S60_1D", "sierra"
        lista, final, pct = self.pf(c, r), self.pb(c, r), self.d.descuento(c)
        semanas = "".join(f'<div class="sem" id="s{i}"><div class="lab">Semana {i}</div><div class="bar"><i id="b{i}"></i></div><div class="que">{"fábrica" if i < 5 else "instalación"}</div></div>' for i in range(1, 6))
        cuerpo = f"""
<img id="fondo" class="clip" src="medios/valle-exterior.png" data-start="0" data-duration="16">
<div id="velo"></div>
<div id="t1" class="tit clip" data-start="0" data-duration="4.4">{palabras('Tu suite de lujo, en 5 semanas.')}</div>
<div id="cal" class="clip" data-start="0.6" data-duration="9.4">{semanas}</div>
<div id="t2" class="tit clip" data-start="4.6" data-duration="5.4">{palabras('4 en fábrica. 1 de instalación.')}</div>
<div id="n2" class="nota clip" data-start="5.2" data-duration="4.8">Con el terreno listo. Suite de 60 m², Quito y los valles.</div>
<div id="t3" class="tit clip" data-start="10.2" data-duration="5.8">{palabras(f'{usd(final)} + IVA')}</div>
<div id="n3" class="nota clip" data-start="10.6" data-duration="5.4">antes {usd(lista)} · Black Friday −{pct} % hasta el 27·11 · 23:59</div>
<div id="cta" class="clip" data-start="12" data-duration="4"><span class="p">Escribe SEMANAS</span><br><span class="f">y te mandamos el cronograma de tu suite</span></div>
<div id="rot">render del modelo</div>"""
        css = """#fondo{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover}
#velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,11,10,.85) 0%,rgba(12,11,10,.55) 40%,rgba(12,11,10,.2) 60%,rgba(12,11,10,.85) 100%)}
#cal{position:absolute;left:64px;right:64px;top:880px;background:rgba(12,11,10,.78);padding:26px 30px;border-radius:14px}.sem{display:flex;align-items:center;gap:20px;margin:18px 0;font-size:34px}
.sem .lab{width:190px}.sem .bar{flex:1;height:34px;background:rgba(242,236,225,.15);border-radius:6px;overflow:hidden}
.sem .bar i{display:block;height:100%;width:100%;background:var(--laton);transform-origin:0 50%}.sem .que{width:200px;color:var(--laton);font-weight:600}"""
        tl = """tl.fromTo("#fondo",{scale:1},{scale:1.14,duration:16,ease:"none"},0);
fijo("#t1"); sale("#t1",4.1); entra("#t2",4.6); sale("#t2",9.7); entra("#t3",10.2);
for(let i=1;i<=5;i++){ tl.fromTo("#b"+i,{scaleX:0},{scaleX:1,duration:0.8,ease:"power2.inOut"},0.8+i*1.4); }
tl.to("#cal",{opacity:0,duration:0.3,ease:"power3.in"},9.7);
aparece("#n2",5.2,9.7); aparece("#n3",10.6,16.5);
tl.fromTo("#cta",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},12);"""
        return {"reel": (cuerpo, css, tl, 16, ["valle-exterior.png"]), "formato": "reel 9:16 · 16 s · sin voz", "palabra": "SEMANAS", "ref": "containersolutions", "bf": True,
                "angulo": "Tiempo: la obra que no dura un año; cinco barras que se llenan",
                "en_negocio": f"Suite 60 m² en la Sierra: {usd(lista)} + IVA; Black Friday −{pct} % = {usd(final)} + IVA. 4 semanas de fábrica + 1 de instalación con terreno listo.",
                "por_que": "ContainerSolutions mantiene desde julio «Move In Months Sooner»: el plazo corto es su mensaje que más dura.",
                "por_que_engancha": "El cronograma se llena delante del espectador: algo nuevo cada 1,4 s y el precio como remate.",
                "titulo": f"Tu suite en 5 semanas: {usd(final)} + IVA",
                "texto": (f"Tu suite de lujo de 60 m² en Quito o los valles, en 5 semanas: 4 en fábrica y 1 de instalación, con el terreno listo.\n"
                          f"Con Black Friday: {usd(final)} + IVA (antes {usd(lista)}). Reserva de $600, que se descuenta del total. {CIERRE_BF}\n"
                          "Escríbenos SEMANAS y te mandamos el cronograma de tu suite."),
                "revisa": "Reel sin voz ni música (pensado para verse en silencio; Meta puede sumar música en el Administrador). Fondo de IA con «render del modelo»."}

    def o2_valle(self) -> dict:
        c, r = "CARGO_C60_2D", "sierra"
        p = self.pf(c, r)
        cuerpo = f"""
<img id="f1" class="ff clip" src="medios/valle-exterior.png" data-start="0" data-duration="8.6">
<img id="f2" class="ff clip" src="medios/valle-interior.png" data-start="8" data-duration="10">
<div id="velo"></div>
<div id="t1" class="tit clip" data-start="0" data-duration="4.4">{palabras('Despertar con esta vista.')}</div>
<div id="t2" class="tit clip" data-start="4.6" data-duration="4.4">{palabras('Todos los días.')}</div>
<div id="t3" class="tit clip" data-start="9.2" data-duration="4.4">{palabras('2 dormitorios. 2 baños. 60 m².')}</div>
<div id="t4" class="tit clip" data-start="13.8" data-duration="4.2">{palabras(f'{usd(p)} + IVA')}</div>
<div id="n4" class="nota clip" data-start="14.2" data-duration="3.8">Casa de lujo para tu terreno en Quito y los valles.</div>
<div id="cta" class="clip" data-start="14.6" data-duration="3.4"><span class="p">Escribe VALLE</span><br><span class="f">y te mandamos el precio para tu terreno</span></div>
<div id="rot">render del modelo</div>"""
        css = """.ff{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover}
#velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,11,10,.8) 0%,rgba(12,11,10,.3) 30%,rgba(12,11,10,0) 50%,rgba(12,11,10,.8) 100%)}"""
        tl = """tl.fromTo("#f1",{scale:1.0,xPercent:0},{scale:1.16,xPercent:-3,duration:8.6,ease:"none"},0);
tl.fromTo("#f2",{scale:1.12},{scale:1.0,duration:10,ease:"none"},8);
tl.fromTo("#f2",{opacity:0},{opacity:1,duration:0.8,ease:"power2.inOut"},8);
fijo("#t1"); sale("#t1",4.1); entra("#t2",4.6); sale("#t2",8.7); entra("#t3",9.2); sale("#t3",13.3); entra("#t4",13.8);
aparece("#n4",14.2,18.5);
tl.fromTo("#cta",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},14.6);"""
        return {"reel": (cuerpo, css, tl, 18, ["valle-exterior.png", "valle-interior.png"]), "formato": "reel 9:16 · 18 s · sin voz", "palabra": "VALLE", "ref": "ecocasitas", "bf": False,
                "angulo": "Deseo tranquilo: la vista del valle al despertar; el precio llega al final",
                "en_negocio": f"Casa 60 m², 2 dormitorios y 2 baños, en la Sierra: {usd(p)} + IVA (precio normal, sirve después del 28-nov).",
                "por_que": "Eco Casitas Life sostiene video de la casa en su paisaje + WhatsApp desde julio en más de 15 versiones: el entorno vende.",
                "por_que_engancha": "Una sola toma que entra del paisaje a la sala: calma de lujo (regla del sitio: luz y materia, nada de rebotes).",
                "titulo": f"Despertar con esta vista: {usd(p)} + IVA",
                "texto": (f"Despertar con esta vista, todos los días. Casa de lujo de 60 m² con 2 dormitorios y 2 baños, para tu terreno en Quito o los valles: {usd(p)} + IVA.\n"
                          "Escríbenos VALLE y te mandamos el precio para tu terreno."),
                "revisa": "Imágenes de IA con «render del modelo». Sin voz ni música."}

    def o2_llave(self) -> dict:
        etq = self.d.catalogo["CONSTRUCCION_LUJO"]
        fotos = ["obra-losa-montanas.webp", "obra-maestro-planos.webp", "obra-con-el-maestro.webp", "obra-revision.webp", "propiedad-edificio.webp"]
        imgs = "".join(f'<img id="f{i}" class="ff clip" src="medios/{f}" data-start="{i * 3.4}" data-duration="4">' for i, f in enumerate(fotos))
        cuerpo = f"""{imgs}
<div id="velo"></div>
<div id="t1" class="tit clip" data-start="0" data-duration="3.2">{palabras('El CEO, en la obra.')}</div>
<div id="t2" class="tit clip" data-start="3.4" data-duration="3.2">{palabras('Con el maestro y los planos.')}</div>
<div id="t3" class="tit clip" data-start="6.8" data-duration="3.2">{palabras('Revisando cada avance.')}</div>
<div id="t4" class="tit clip" data-start="10.2" data-duration="3.2">{palabras('Así se construyó Le Paysage.')}</div>
<div id="t5" class="tit clip" data-start="13.6" data-duration="4.4">{palabras('Tu casa, llave en mano.')}</div>
<div id="n5" class="nota clip" data-start="14" data-duration="4">Construcción de lujo {etq}</div>
<div id="cta" class="clip" data-start="14.6" data-duration="3.4"><span class="p">Escribe LLAVE</span><br><span class="f">y te mandamos el cotizador de tu casa</span></div>
<div id="quien" class="clip" data-start="0.4" data-duration="9.6">Byron Cujano · CEO de 321</div>"""
        css = """.ff{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover}
#velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,11,10,.85) 0%,rgba(12,11,10,.35) 30%,rgba(12,11,10,0) 50%,rgba(12,11,10,.85) 100%)}
#quien{position:absolute;left:84px;bottom:300px;font-weight:600;font-size:30px;letter-spacing:.2em;text-transform:uppercase;color:var(--laton)}"""
        tl = """for(let i=0;i<5;i++){ tl.fromTo("#f"+i,{scale:1.0},{scale:1.1,duration:4,ease:"none"},i*3.4); if(i) tl.fromTo("#f"+i,{opacity:0},{opacity:1,duration:0.6,ease:"power2.inOut"},i*3.4); }
fijo("#t1"); sale("#t1",3.0); entra("#t2",3.4); sale("#t2",6.4); entra("#t3",6.8); sale("#t3",9.8); entra("#t4",10.2); sale("#t4",13.2); entra("#t5",13.6);
aparece("#quien",0.4,9.8); aparece("#n5",14,18.5);
tl.fromTo("#cta",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},14.6);"""
        return {"reel": (cuerpo, css, tl, 18, [(BYRON / f) for f in fotos]), "formato": "reel 9:16 · 18 s · sin voz (fotos reales)", "palabra": "LLAVE", "ref": "lasventanas", "bf": False,
                "angulo": "Detrás de la obra: el dueño de la empresa con casco, no un render",
                "en_negocio": f"Construcción de lujo llave en mano, {etq}. Prueba con obra propia (Le Paysage).",
                "por_que": "LasVentanas convierte «la familia constructora detrás» en su argumento, y Byron como CEO cercano ya es el gancho de 321 (videollamada con el CEO).",
                "por_que_engancha": "Fotos reales con polvo y varilla: se ve verdad; el cierre muestra el edificio terminado.",
                "titulo": "Tu casa, llave en mano, con quien la construye",
                "texto": (f"El CEO de 321, Byron Cujano, en la obra: con el maestro, con los planos, revisando cada avance. Así se construyó Le Paysage.\n"
                          f"Tu casa llave en mano, con el mismo equipo: construcción de lujo {etq}.\nEscríbenos LLAVE y te mandamos el cotizador de tu casa."),
                "revisa": "Fotos reales de Byron y de Le Paysage (registro de obras propias). Confirmar que las fotos de obra son de Le Paysage; si son de otra obra de 321, cambiar «Así se construyó Le Paysage» por «Así construimos»."}

    # ═══ RECREADOS DE LOS GUARDADOS (mismo gancho, formato y ritmo; tema y obra de 321) ═════════════════════════════
    def o2_horno(self) -> dict:
        """Formato @stupy.doo: plano azul, una casa contenedor dibujada que se arma problema por problema; rótulo en mayúsculas arriba.
        Contenido real: tropicalización de la Costa de scripts/presupuesto/cargotectura.py (techo frío NEC, segunda cubierta ventilada,
        espuma pegada a la chapa, base elevada 0,60 m, ventanas altas para ventilación cruzada)."""
        pasos = [("t0", 0, 3.0, "Ese techo encima del techo NO está de adorno"),
                 ("t1", 3.2, 2.8, "Un contenedor solo, al sol de la Costa: un horno"),
                 ("t2", 6.2, 2.8, "Techo frío: pintura blanca que devuelve el sol"),
                 ("t3", 9.2, 2.8, "Segunda cubierta: le da sombra al techo y el aire corre"),
                 ("t4", 12.2, 2.8, "Espuma pegada a la chapa: sin hueco donde se condense"),
                 ("t5", 15.2, 2.8, "Base elevada 60 cm: lejos de la humedad"),
                 ("t6", 18.2, 2.8, "Ventanas altas: el aire caliente se va solo"),
                 ("t7", 21.2, 5.8, "Si tu casa contenedor es un horno, le falta esto")]
        rot = "".join(f'<div id="{i}" class="rot clip" data-start="{a}" data-duration="{d}">{palabras(t.upper())}</div>' for i, a, d, t in pasos)
        flechas = "".join(f'<path class="aire" d="M{x} 975 h70 m-16 -10 l16 10 l-16 10" />' for x in (230, 420, 610))
        cuerpo = f"""
<div id="plano"></div>
<svg id="dib" viewBox="0 0 1080 1920" width="1080" height="1920">
 <g id="sol"><circle cx="880" cy="700" r="56"/>{''.join(f'<line x1="{880 + 80 * __import__("math").cos(k * 0.785):.0f}" y1="{700 + 80 * __import__("math").sin(k * 0.785):.0f}" x2="{880 + 110 * __import__("math").cos(k * 0.785):.0f}" y2="{700 + 110 * __import__("math").sin(k * 0.785):.0f}"/>' for k in range(8))}</g>
 <line class="suelo" x1="80" y1="1290" x2="1000" y2="1290"/>
 <g id="plintos"><rect x="210" y="1230" width="40" height="60"/><rect x="830" y="1230" width="40" height="60"/><rect x="520" y="1230" width="40" height="60"/></g>
 <g id="caja">
  <rect class="cont" x="190" y="1010" width="700" height="260"/>
  {''.join(f'<line class="corr" x1="{x}" y1="1014" x2="{x}" y2="1266"/>' for x in range(230, 890, 40))}
  <rect id="techo" x="190" y="1000" width="700" height="14"/>
  <rect id="espuma" x="204" y="1024" width="672" height="232"/>
  <g id="vent"><rect x="214" y="1032" width="90" height="34"/><rect x="776" y="1032" width="90" height="34"/>
   <path class="sale" d="M260 1030 v-60 m-12 14 l12 -14 l12 14"/><path class="sale" d="M820 1030 v-60 m-12 14 l12 -14 l12 14"/></g>
 </g>
 <g id="cub"><line x1="150" y1="930" x2="930" y2="930" class="lam"/><line x1="200" y1="930" x2="200" y2="1000"/><line x1="880" y1="930" x2="880" y2="1000"/>{flechas}</g>
 <g id="calor">{''.join(f'<path d="M{x} 990 q10 -20 0 -40 q-10 -20 0 -40"/>' for x in (300, 460, 620, 780))}</g>
</svg>
{rot}
<div id="preg" class="clip" data-start="22.4" data-duration="4.6">¿Has entrado a una que parecía horno?</div>
<div id="cta" class="clip" data-start="23.4" data-duration="3.6"><span class="p">Escribe HORNO</span><br><span class="f">y te mandamos cómo la hacemos en la Costa</span></div>"""
        css = """#plano{position:absolute;inset:0;background:#0d2347;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:40px 40px}
#dib{position:absolute;inset:0}#dib *{fill:none;stroke:#f2ece1;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
#dib .corr{stroke-width:2;opacity:.35}#dib .suelo{stroke-width:4;opacity:.7}#sol circle,#sol line{stroke:#ffcf5a}#sol circle{fill:#ffcf5a}
#dib #techo{fill:#ffffff;stroke:#ffffff}#dib #espuma{stroke:#ffcf5a;stroke-dasharray:14 10;stroke-width:6}#dib #plintos rect{fill:#8fa3c4;stroke:#f2ece1}
#dib .aire{stroke:#7fd4ff;stroke-width:5}#dib #calor path{stroke:#e0572b;stroke-width:5}#dib .sale{stroke:#e0572b}#dib #vent rect{fill:rgba(127,212,255,.25)}
.rot{position:absolute;left:70px;right:70px;top:230px;font-family:"Archivo Black",sans-serif;font-size:78px;line-height:1.05;color:#fff;text-align:center}.rot .w{display:inline-block}
#preg{position:absolute;left:70px;right:70px;top:1320px;text-align:center;font-size:42px;color:#f2ece1}"""
        tl = """fijo("#t0");
const ocultos=["#cub","#espuma","#plintos","#vent"];
tl.fromTo(ocultos,{opacity:1},{opacity:0,duration:0.4,ease:"power3.in"},2.8);
tl.fromTo(["#caja","#cub"],{y:-40},{y:0,duration:0.4,ease:"power3.in"},2.8);
tl.fromTo("#techo",{fill:"#ffffff",stroke:"#ffffff"},{fill:"#e0572b",stroke:"#e0572b",duration:0.6,ease:"power2.inOut",immediateRender:false},3.2);
tl.fromTo("#calor",{opacity:0},{opacity:1,duration:0.4,ease:"power2.out"},3.4);
tl.fromTo(".aire",{x:-40},{x:120,duration:2.6,ease:"none"},0);
tl.fromTo("#calor path",{y:0},{y:-30,duration:2.8,ease:"none"},3.2);
tl.to("#techo",{fill:"#ffffff",stroke:"#ffffff",duration:0.6,ease:"power2.inOut"},6.2);
tl.to("#calor",{opacity:0.35,duration:0.5,ease:"power2.inOut"},6.4);
tl.fromTo("#cub",{opacity:0,y:-40},{opacity:1,y:0,duration:0.6,ease:"power4.out",immediateRender:false},9.2);
tl.to("#calor",{opacity:0,duration:0.5,ease:"power3.in"},9.6);
tl.fromTo(".aire",{x:-40},{x:120,duration:2.6,ease:"none",immediateRender:false},9.6);
tl.fromTo("#espuma",{opacity:0},{opacity:1,duration:0.5,ease:"power2.out",immediateRender:false},12.3);
tl.fromTo("#caja",{y:0},{y:-40,duration:0.8,ease:"power4.out",immediateRender:false},15.3);
tl.fromTo("#cub",{y:0},{y:-40,duration:0.8,ease:"power4.out",immediateRender:false},15.3);
tl.fromTo("#plintos",{opacity:0},{opacity:1,duration:0.4,ease:"power2.out",immediateRender:false},15.4);
tl.fromTo("#vent",{opacity:0},{opacity:1,duration:0.5,ease:"power2.out",immediateRender:false},18.3);
tl.fromTo(".sale",{y:0},{y:-40,duration:2.4,ease:"none"},18.5);
tl.fromTo("#dib",{scale:1},{scale:1.06,duration:27,ease:"none",transformOrigin:"540px 1100px"},0);
const L=[["#t1",3.2,6.0],["#t2",6.2,9.0],["#t3",9.2,12.0],["#t4",12.2,15.0],["#t5",15.2,18.0],["#t6",18.2,21.0]];
sale("#t0",2.85); L.forEach(([s,a,b])=>{entra(s,a);sale(s,b-0.25);}); entra("#t7",21.2);
aparece("#preg",22.4,27.5);
tl.fromTo("#cta",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},23.4);"""
        return {"reel": (cuerpo, css, tl, 27, []), "formato": "reel 9:16 · 27 s · sin voz (esquema animado)", "palabra": "HORNO", "ref": "stupy", "bf": False,
                "angulo": "Detalle de obra que todos ven y nadie entiende: el techo encima del techo, armado problema por problema",
                "en_negocio": "Suites y casas contenedor en la Costa (Airbnb y segunda vivienda): responde la objeción número uno, «¿no es un horno?». Sin precio.",
                "por_que": "@stupy.doo: 7,7 M de vistas (26 × sus seguidores) con «ese tubo… NO está de adorno» y la instalación armada paso a paso; la cuenta lo repite.",
                "por_que_engancha": "Se mantiene lo viral: gancho «NO está de adorno», plano azul con dibujo que se arma, un problema cada 3 s y pregunta al final para comentar.",
                "titulo": "Ese techo encima del techo NO está de adorno",
                "texto": ("Ese techo encima del techo de una casa contenedor en la Costa NO está de adorno.\n"
                          "Así la armamos, problema por problema: techo frío que devuelve el sol, segunda cubierta que le da sombra, espuma pegada a la chapa "
                          "para que no condense, base elevada 60 cm contra la humedad y ventanas altas para que el aire caliente se vaya.\n"
                          "¿Has entrado a una que parecía horno? Escríbenos HORNO y te mandamos cómo la hacemos en la Costa."),
                "revisa": "Contenido técnico de la tropicalización de la Costa (scripts/presupuesto/cargotectura.py, docs/44). En la Sierra no lleva segunda cubierta: el reel dice «Costa». Sin voz: el original usa audio propio; Meta puede sumar música."}

    def o2_valor(self) -> dict:
        """Formato @theainmobiliaria (+ idea de @martilleropro): gancho «precio emocional vs valor de mercado» y el método, sin números de ejemplo."""
        est, av = self.d.catalogo["ESTIMACION_VALOR"], self.d.catalogo["AVALUO"]
        pasos = [("t1", 4.4, "No todos los metros valen igual.", "La sala cubierta no pesa lo mismo que el balcón o la terraza."),
                 ("t2", 8.6, "Se compara con lo vendido.", "Casas parecidas de tu zona que se vendieron, no las que siguen publicadas."),
                 ("t3", 12.8, "Cuánto costaría hacerla hoy.", "Terreno + construirla de nuevo − el desgaste por edad y estado."),
                 ("t4", 17.0, "Y se ajusta al mercado.", "Demanda de la zona, acceso a crédito y tiempo de venta.")]
        bloques = "".join(f'<div id="{i}" class="tit clip" data-start="{a}" data-duration="4">{palabras(t)}</div>'
                          f'<div id="{i}n" class="nota clip" data-start="{a + 0.5}" data-duration="3.5">{n}</div>' for i, a, t, n in pasos)
        cuerpo = f"""
<div id="fondo"></div>
<svg id="casa" viewBox="0 0 1080 1920" width="1080" height="1920"><path d="M290 1500 V1180 L540 990 L790 1180 V1500 Z"/><rect x="490" y="1360" width="100" height="140"/>
 <rect id="balc" x="790" y="1240" width="170" height="60"/><line x1="790" y1="1240" x2="960" y2="1240"/></svg>
<div id="emo" class="tag">PRECIO EMOCIONAL</div><div id="mer" class="tag">VALOR DE MERCADO</div>
<div id="t0" class="tit clip" data-start="0" data-duration="4.2">{palabras('Tu casa tiene un precio emocional y un valor de mercado. Solo uno la vende.')}</div>
{bloques}
<div id="t5" class="tit clip" data-start="21.2" data-duration="5.8">{palabras('Con el precio emocional, la casa pasa meses publicada… y se baja igual.')}</div>
<div id="cta" class="clip" data-start="23" data-duration="4"><span class="p">Escribe VALOR</span><br><span class="f">estimación {est} · avalúo {av}</span></div>"""
        css = """#fondo{position:absolute;inset:0;background:#f4efe7}#root{color:#141210}.tit{color:#141210;font-size:104px}
.nota{background:#141210;color:#f4efe7;top:780px}#casa{position:absolute;inset:0}#casa *{fill:none;stroke:#141210;stroke-width:6;stroke-linejoin:round}
#casa #balc{fill:rgba(180,88,43,.35);stroke:#b4582b}
.tag{position:absolute;top:1560px;font-weight:600;font-size:30px;padding:16px 24px;border-radius:999px;letter-spacing:.06em}
#emo{left:70px;background:#e9b48f;color:#141210}#mer{right:70px;background:#141210;color:#f4efe7}#marca{color:#b4582b}
#cta .p{background:#141210;color:#f4efe7}#cta .f{color:#5d554c;font-size:30px}#cta{bottom:180px}"""
        tl = """fijo("#t0");
tl.fromTo("#emo",{opacity:1,scale:1},{opacity:1,scale:1,duration:0.01},0);tl.fromTo("#mer",{opacity:0,y:20},{opacity:1,y:0,duration:0.4,ease:"power4.out"},1.6);
tl.to("#emo",{opacity:0.25,duration:0.4,ease:"power2.inOut"},3.4);
sale("#t0",4.0);
[["#t1",4.4],["#t2",8.6],["#t3",12.8],["#t4",17.0]].forEach(([s,a])=>{entra(s,a);sale(s,a+3.75);aparece(s+"n",a+0.5,a+3.75);});
tl.fromTo("#balc",{opacity:0.2},{opacity:1,duration:0.4,ease:"power2.out"},5.0);
tl.to("#balc",{opacity:0.2,duration:0.4,ease:"power2.out"},8.2);
tl.fromTo("#casa",{y:0},{y:-20,duration:27,ease:"none"},0);
entra("#t5",21.2);
tl.to(["#emo","#mer"],{opacity:0,duration:0.4,ease:"power3.in"},22.4);
tl.fromTo("#cta",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},23);"""
        return {"reel": (cuerpo, css, tl, 27, []), "formato": "reel 9:16 · 27 s · sin voz (texto y dibujo)", "palabra": "VALOR", "ref": "thea", "bf": False,
                "angulo": "Captación: el dueño que quiere vender a su precio emocional; se le explica cómo se calcula el valor de mercado",
                "en_negocio": f"Captación de propiedades para corretaje: entra por la estimación de valor ({est}) o el avalúo ({av}), del Catálogo 321.",
                "por_que": "@theainmobiliaria: 95 K vistas (47 × sus seguidores) con el mismo gancho y el método explicado; @martilleropro suma «cada metro pesa distinto».",
                "por_que_engancha": "Contradice al dueño con cariño («solo uno la vende») y le da el método completo: se guarda y se manda a quien está por poner el cartel.",
                "titulo": "Precio emocional o valor de mercado: solo uno vende",
                "texto": ("Tu casa tiene un precio emocional y un valor de mercado. Solo uno la vende.\n"
                          "Así se calcula el valor: no todos los metros valen igual (la sala no pesa lo mismo que el balcón), se compara con casas parecidas que se vendieron "
                          "(no con las publicadas), se mira cuánto costaría hacerla hoy menos el desgaste y se ajusta por demanda, crédito y tiempo de venta.\n"
                          f"Escríbenos VALOR: estimación de valor {est}; avalúo completo {av}."),
                "revisa": "Sin cifras de ejemplo (el original las usa «ilustrativas»; aquí está prohibido). Precios de estimación y avalúo del Catálogo 321."}

    def o2_sol(self) -> dict:
        """Formato @arqalejandroguzman: una sola frase de humor sostenida sobre la obra vista de cerca; el remate de marca al final, corto."""
        fotos = ["obra-losa-montanas.webp", "obra-contrapicado.webp", "obra-amanecer.webp", "obra-equipo-planos.webp"]
        imgs = "".join(f'<img id="f{i}" class="ff clip" src="medios/{f}" data-start="{i * 3}" data-duration="3.6">' for i, f in enumerate(fotos))
        cuerpo = f"""{imgs}
<div id="frase" class="clip" data-start="0" data-duration="12">Estudia para que no andes en el sol, decían…</div>
<div id="fin" class="clip" data-start="12" data-duration="4"></div>
<div id="t9" class="tit clip" data-start="12.2" data-duration="3.8">{palabras('Constructor, CEO… y en el sol.')}</div>
<div id="cta" class="clip" data-start="13" data-duration="3"><span class="p">Escribe SOL</span><br><span class="f">y te mandamos el cotizador de tu casa</span></div>"""
        css = """.ff{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover}
#frase{position:absolute;left:120px;right:120px;top:900px;text-align:center;font-weight:600;font-size:46px;line-height:1.3;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.8)}
#fin{position:absolute;inset:0;background:rgba(12,11,10,.72)}"""
        tl = """for(let i=0;i<4;i++){ tl.fromTo("#f"+i,{scale:1.0,y:0},{scale:1.12,y:-30,duration:3.6,ease:"none"},i*3); if(i) tl.fromTo("#f"+i,{opacity:0},{opacity:1,duration:0.3,ease:"power2.inOut"},i*3); }
tl.fromTo("#frase",{opacity:1},{opacity:1,duration:0.01},0);
tl.to("#frase",{opacity:0,duration:0.3,ease:"power3.in"},11.7);
tl.fromTo("#fin",{opacity:0},{opacity:1,duration:0.4,ease:"power2.inOut"},12);
entra("#t9",12.2);
tl.fromTo("#cta",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},13);"""
        return {"reel": (cuerpo, css, tl, 16, [(BYRON / f) for f in fotos]), "formato": "reel 9:16 · 16 s · sin voz (fotos reales de obra)", "palabra": "SOL", "ref": "guzman", "bf": False,
                "angulo": "Humor de obra: la frase que todo el que construye escuchó, sobre fotos reales de Byron en obra",
                "en_negocio": f"Construcción de lujo llave en mano ({self.d.catalogo['CONSTRUCCION_LUJO']}); el remate dice quién construye.",
                "por_que": "@arqalejandroguzman: 34 K vistas (16 × sus seguidores) con una sola frase sobre la obra; la cuenta repite el formato.",
                "por_que_engancha": "Chiste que se comparte entre arquitectos, ingenieros y maestros; 12 s sin vender nada y el remate de 4 s.",
                "titulo": "Estudia para que no andes en el sol, decían…",
                "texto": ("Estudia para que no andes en el sol, decían… 😅\nConstructor, CEO de 321 y en la obra, bajo el sol. Así se construye bien.\n"
                          "Escríbenos SOL y te mandamos el cotizador de tu casa."),
                "revisa": "Fotos reales de Byron en obra. El original lleva música lofi: Meta o Instagram pueden sumar una pista libre; aquí va sin sonido."}


def palabras(t: str) -> str:
    return " ".join(f'<span class="w">{w}</span>' for w in t.split())


REEL_BASE = """<!doctype html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=1080, height=1920">
<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script><style>
@font-face{font-family:"Instrument Serif";src:url("fuentes/instrument-serif-400-latin.woff2") format("woff2")}
@font-face{font-family:"Inter";font-weight:400;src:url("fuentes/inter-400-latin.woff2") format("woff2")}
@font-face{font-family:"Archivo Black";src:url("fuentes/archivo-black-400-latin.woff2") format("woff2")}
@font-face{font-family:"Inter";font-weight:600;src:url("fuentes/inter-600-latin.woff2") format("woff2")}
:root{--negro:#0c0b0a;--crema:#f2ece1;--laton:#c8a875;--suave:#d6cfc2}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;overflow:hidden;background:var(--negro)}
#root{position:absolute;inset:0;overflow:hidden;background:var(--negro);font-family:"Inter",sans-serif;color:var(--crema)}
.tit{position:absolute;left:84px;right:84px;top:250px;font-family:"Instrument Serif",serif;font-size:124px;line-height:.98}.tit .w{display:inline-block}
.nota{position:absolute;left:64px;max-width:952px;top:720px;font-size:38px;line-height:1.3;background:rgba(12,11,10,.72);padding:18px 22px;border-radius:10px}
#marca{position:absolute;left:84px;top:170px;font-weight:600;font-size:28px;letter-spacing:.3em;text-transform:uppercase;color:var(--laton)}
#cta{position:absolute;left:0;right:0;bottom:330px;text-align:center}
#cta .p{display:inline-block;background:var(--crema);color:var(--negro);border-radius:999px;font-weight:600;font-size:50px;padding:30px 56px}
#cta .f{display:inline-block;margin-top:24px;font-size:34px;color:var(--suave)}
#rot{position:absolute;right:40px;bottom:120px;font-size:18px;opacity:.5}
__CSS__</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="__DUR__" data-width="1080" data-height="1920">
__CUERPO__
<div id="marca">321 Soluciones Inmobiliarias</div>
</div><script>
const tl=gsap.timeline({paused:true});
function entra(s,t){tl.fromTo(s+" .w",{opacity:0,filter:"blur(10px)",y:18},{opacity:1,filter:"blur(0px)",y:0,duration:0.16,ease:"power4.out",stagger:0.08},t);}
function sale(s,t){tl.to(s+" .w",{opacity:0,filter:"blur(10px)",duration:0.14,ease:"power3.in",stagger:0.03},t);}
function fijo(s){tl.fromTo(s+" .w",{opacity:1},{opacity:1,duration:0.01},0);}
function aparece(s,t,f){tl.fromTo(s,{opacity:0,filter:"blur(8px)"},{opacity:1,filter:"blur(0px)",duration:0.3,ease:"power4.out"},t);tl.to(s,{opacity:0,filter:"blur(8px)",duration:0.2,ease:"power3.in"},f);}
__TL__
window.__timelines=window.__timelines||{};window.__timelines["main"]=tl;
</script></body></html>"""

FUENTES_HF = Path(r"C:\dev\postpro-321\estudio_base\carrusel\fuentes")
# HyperFrames necesita ruta larga (sin BYROND~1) y FFmpeg en el PATH (doc 32).
TALLER = Path(r"C:\Users\Byron David\hf-ola2-321")


def render_reel(pid: str, reel: tuple) -> Path:
    cuerpo, css, tl, dur, medios = reel
    d = TALLER / pid
    if d.exists():
        shutil.rmtree(d)
    (d / "medios").mkdir(parents=True)
    (d / "fuentes").mkdir()
    for f in ["instrument-serif-400-latin.woff2", "inter-400-latin.woff2", "inter-600-latin.woff2", "archivo-black-400-latin.woff2"]:
        shutil.copy(FUENTES_HF / f, d / "fuentes" / f)
    for m in medios:
        m = Path(m) if isinstance(m, Path) else FOTOS / m
        shutil.copy(m, d / "medios" / m.name)
    html = REEL_BASE.replace("__CSS__", css).replace("__DUR__", str(dur)).replace("__CUERPO__", cuerpo).replace("__TL__", tl)
    (d / "index.html").write_text(html, encoding="utf-8")
    (AQUI / "reels").mkdir(exist_ok=True)
    (AQUI / "reels" / f"{pid}.html").write_text(html, encoding="utf-8")   # fuente en el repo
    npx = shutil.which("npx") or "npx"
    chk = subprocess.run([npx, "hyperframes@0.8.188", "check", "--json"], cwd=d, capture_output=True, text=True, encoding="utf-8", errors="replace")
    print(pid, "check:", (chk.stdout or chk.stderr)[-600:])
    out = SALIDA / f"{pid}.mp4"
    r = subprocess.run([npx, "hyperframes@0.8.188", "render", "--quality", "delivery", "--output", str(out)], cwd=d,
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0 or not out.exists():
        raise SystemExit(f"{pid}: render falló\n{(r.stdout + r.stderr)[-1500:]}")
    return out


def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--solo")
    a.add_argument("--sin-reels", action="store_true")
    x = a.parse_args()
    SALIDA.mkdir(exist_ok=True)
    o = Ola2()
    ids = ["o2_mar", "o2_cerca", "o2_estudio", "o2_lujo", "o2_total", "o2_playa", "o2_lote", "o2_semanas", "o2_valle", "o2_llave", "o2_horno", "o2_valor", "o2_sol"]
    if x.solo:
        ids = [x.solo.replace("-", "_")]
    from playwright.sync_api import sync_playwright
    previo = json.loads((AQUI / "ola2.json").read_text(encoding="utf-8")) if (AQUI / "ola2.json").exists() else []
    salida = {p["id"]: p for p in previo}
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel="chrome")
        pag = nav.new_page(viewport={"width": 1080, "height": 1350})

        def dibuja(html: str, destino: Path) -> None:
            pag.set_content(html, wait_until="networkidle")
            pag.evaluate("document.fonts.ready")
            pag.screenshot(path=str(destino), type="jpeg", quality=92)

        for f in ids:
            p = getattr(o, f)()
            pid = f.replace("_", "-")
            if "html" in p:
                dibuja(p.pop("html"), SALIDA / f"{pid}.jpg")
                archivos = [f"salida/{pid}.jpg"]
            elif "laminas" in p:
                archivos = []
                for i, h in enumerate(p.pop("laminas"), 1):
                    dibuja(h, SALIDA / f"{pid}-{i:02d}.jpg")
                    archivos.append(f"salida/{pid}-{i:02d}.jpg")
            else:
                reel = p.pop("reel")
                if x.sin_reels:
                    continue
                render_reel(pid, reel)
                archivos = [f"salida/{pid}.mp4", f"reels/{pid}.html"]
            ref = REF[p.pop("ref")]
            salida[pid] = {"id": pid, "formato": p["formato"], "archivos": archivos, "black_friday": p["bf"],
                           "angulo": p["angulo"], "referente": ref, "por_que": p["por_que"], "en_negocio": p["en_negocio"],
                           "por_que_engancha": p["por_que_engancha"], "titulo": p["titulo"], "texto": p["texto"], "palabra": p["palabra"],
                           "revisa": p["revisa"]}
            print("ok", pid, archivos[0])
        nav.close()
    orden = [i.replace("_", "-") for i in ["o2_mar", "o2_cerca", "o2_estudio", "o2_lujo", "o2_total", "o2_playa", "o2_lote", "o2_semanas", "o2_valle", "o2_llave", "o2_horno", "o2_valor", "o2_sol"]]
    (AQUI / "ola2.json").write_text(json.dumps([salida[k] for k in orden if k in salida], ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
