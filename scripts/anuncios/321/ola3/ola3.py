"""Ola 3 de pauta de 321 · Black Friday que persuade (Byron, 2026-11-10, vía la madre ADS): «Me gustan pero no me matan… ninguna persuade
ni toca ese ángulo: de ahorro, de más barato, de es ahora o nunca, en 2027 sube el precio… usa el algoritmo de Meta, Andromeda… creativos
probados para lo que quiero».

Un solo mensaje en todas, dicho en el primer segundo y en la primera línea: es más barato AHORA, cuánto te ahorras en dólares, se acaba el
27-nov 23:59 y en 2027 sube. El ahorro es una resta de dos precios del Catálogo 321 con los dos a la vista (tachado → Black Friday → «te
ahorras $X»). El catálogo no tiene precio 2027: se dice «sube», sin cifra.

Andromeda agrupa anuncios parecidos y solo empuja conceptos de verdad distintos: 8 conceptos, no variaciones (concepto a–h, campo `concepto`).
Material propio primero (Biblioteca → «Material propio» de Byron, fotos reales de obra). Palabras de WhatsApp: solo las que el agente ya
conoce (src/data/black-friday-palabras.json: PRECIO, TERRENO, CEO). Nada se sube a Meta: Byron las ve antes.

Uso: C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321/ola3/ola3.py [--solo o3-reloj] [--sin-reels]
Salida: scripts/anuncios/321/ola3/salida/<id>.jpg | <id>-NN.jpg | <id>.mp4 y ola3.json. Audio: ola3/audio.py.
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
FOTOS = AQUI / "fotos"                       # material propio de la Biblioteca (se baja, no va al repo)
FOTOS2 = RAIZ / "scripts/anuncios/321/ola2/fotos"
_s = importlib.util.spec_from_file_location("ola2", RAIZ / "scripts/anuncios/321/ola2/ola2.py")
o2 = importlib.util.module_from_spec(_s)
_s.loader.exec_module(o2)  # type: ignore[union-attr]
cr, usd, b64, base, marca, boton, palabras = o2.cr, o2.usd, o2.b64, o2.base, o2.marca, o2.boton, o2.palabras
TINTA, CREMA, MADERA = o2.TINTA, o2.CREMA, o2.MADERA
CIERRE = "Hasta el viernes 27 de noviembre, 23:59. En 2027 el precio sube."
TALLER = Path(r"C:\Users\Byron David\hf-ola3-321")

# Material propio (Biblioteca, etiqueta material-propio): nombre del archivo → lo que muestra.
CASCO = "0d3f00279ca7-img_2145.jpg"        # selfie de Byron con casco y chaleco, cuadrilla trabajando detrás
LOSA = "4087e03e9229-img_5479.jpg"         # Byron caminando sobre la losa con varilla
INICIO = "e4b05752e2a0-img_1938.jpg"       # Byron junto a la retroexcavadora, inicio de obra
PLANOS = "18cbbebd4588-img_5268.jpg"       # Byron revisando planos en obra
VARILLA = "e1a5f06860d3-img_2753.jpg"      # Byron entre varillas, casco blanco

# Referentes de Black Friday en la Biblioteca de anuncios de Meta (ads_library_search, ad_active_status ALL, 2026-11-10).
# Sector: casas prefabricadas, modulares e inmobiliarias. En EC, MX, CO y USA no apareció ninguno del rubro con Black Friday.
REF = {
    "maestro": {"anunciante": "Maestro Casas (casas prefabricadas, España)", "enlace": "https://www.facebook.com/ads/library/?id=1144372514793904",
                "dato": "Black Friday 2025 «Hasta un -50 %» (desde el 30-oct-2025) y lo repite en 2026: desde el 31-oct-2026 más de 25 versiones "
                        "(«Black Friday: hasta un 50 %», «Liquidación de stock», «MILK y más ofertas»), cada casa con su precio rebajado."},
    "pineca": {"anunciante": "Pineca.es (casas de madera prefabricadas)", "enlace": "https://www.facebook.com/ads/library/?id=2612123889210082",
               "dato": "Black Friday 2025 con el precio de cada modelo en el anuncio (más de 10 versiones del 27-nov al 2-dic-2025) y lo repite el "
                       "6-nov-2026 con 6 versiones de «Asegúra hoy los precios del Black Friday»."},
    "movilix": {"anunciante": "Movilix (casas modulares)", "enlace": "https://www.facebook.com/ads/library/?id=1814944275830904",
                "dato": "«BLACK FRIDAY en casas modulares» con el WhatsApp en el título: 11 versiones lanzadas el 11-nov-2025."},
    "balticas": {"anunciante": "Casas de Madera Bálticas", "enlace": "https://www.facebook.com/ads/library/?id=1233738788585037",
                 "dato": "Cuatro anuncios de Black Friday del 13 al 20-nov-2025, uno de ellos con 14 versiones de «¡Ofertas Black Friday!»."},
    "puerto": {"anunciante": "PuertoInmobiliaria (inmobiliaria)", "enlace": "https://www.facebook.com/ads/library/?id=2221132332080284",
               "dato": "2026: «Black Friday: DEL 3 % AL 1,5 %» (5-nov-2026) y «Black Friday: 50 % menos en honorarios» en 4 versiones (desde el "
                       "28-oct-2026): el antes y el después, uno al lado del otro."},
    "eurocasa": {"anunciante": "Grupo Eurocasa (inmobiliaria)", "enlace": "https://www.facebook.com/ads/library/?id=1166190075621082",
                 "dato": "«⚡ Black Friday 2025 ⚡» en 4 versiones (26-nov-2025): la fecha como gancho."},
}


class Ola3:
    def __init__(self) -> None:
        self.d = cr._bf.Datos()

    def precios(self, c: str, r: str) -> tuple[int, int, int]:
        """(antes, Black Friday, te ahorras): los dos precios del catálogo como se publican y su resta exacta."""
        antes, bf = round(self.d.precio_final(c, r)), int(self.d.precio_bf(c, r))
        return antes, bf, antes - bf

    def casa60(self) -> tuple[int, int, int]:
        return self.precios("CARGO_C60_2D", "sierra")

    def tope(self) -> tuple[int, str]:
        """El mayor ahorro del catálogo (para «hasta $X») y en qué modelo y región sale."""
        nom = {"costa": "Costa", "sierra": "Quito y los valles", "oriente": "Amazonía"}
        m = max(((self.precios(c, r)[2], c, r) for c in self.d.cargo for r in self.d.cargo[c]["precios_region"]))
        return m[0], f"{self.d.cargo[m[1]]['nombre'].split('· ', 1)[1]} en {nom[m[2]]}"

    # ═══ FOTOS ═════════════════════════════════════════════════════════════════════════════════════════════════════
    def o3_tachado(self) -> dict:
        """(a) Precio tachado puro."""
        antes, bf, ah = self.casa60()
        html = base(f"""
<img class="bg" src="{b64(FOTOS2 / 'valle-exterior.png')}">
<div class="velo"></div>
<div class="h sans">Te ahorras<br>{usd(ah)}.</div>
<div class="banda">
  <div class="mono k">BLACK FRIDAY · HASTA EL 27·11 · 23:59</div>
  <div class="fila"><span class="tachado sans">{usd(antes)}</span><span class="bf sans">{usd(bf)} <small>+ IVA</small></span></div>
  <div class="sans d">Casa de lujo de 60 m², 2 dormitorios y 2 baños, para tu terreno en Quito o los valles. En 2027 el precio sube.</div>
  <div class="abajo">{boton('TERRENO', 'y te mandamos el precio para tu terreno', oscuro=False)}{marca(TINTA, 'icono')}</div>
</div><div class="rot mono">render del modelo</div>""", f"""
.bg{{position:absolute;left:0;top:0;width:1080px;height:700px;object-fit:cover}}
.velo{{position:absolute;left:0;top:0;width:1080px;height:700px;background:linear-gradient(180deg,rgba(20,18,16,.82) 0%,rgba(20,18,16,.25) 60%,rgba(20,18,16,.1) 100%)}}
.h{{position:absolute;left:70px;top:60px;color:{CREMA};font-size:128px;font-weight:800;line-height:.95;letter-spacing:-.02em}}
.banda{{position:absolute;left:0;right:0;top:700px;bottom:0;background:{CREMA};padding:40px 70px;color:{TINTA}}}
.k{{font-size:22px;letter-spacing:.14em;color:{MADERA}}}.fila{{display:flex;align-items:baseline;gap:34px;margin:14px 0 8px}}
.tachado{{font-size:64px;color:#8d857b;text-decoration:line-through;text-decoration-color:{MADERA};text-decoration-thickness:6px}}
.bf{{font-size:104px;font-weight:800;line-height:1}}.bf small{{font-size:34px;font-weight:400}}.d{{font-size:28px;line-height:1.3;max-width:900px;color:#3b352f}}
.abajo{{position:absolute;left:70px;right:70px;bottom:44px;display:flex;justify-content:space-between;align-items:flex-end}}
.rot{{position:absolute;right:24px;top:668px;color:{CREMA};opacity:.6;font-size:15px}}""")
        return {"html": html, "formato": "foto 4:5", "concepto": "a · precio tachado", "palabra": "TERRENO", "ref": "maestro",
                "angulo": "El precio tachado y el ahorro en dólares, sin nada más que distraiga",
                "en_negocio": f"Casa 60 m² 2 dormitorios, Sierra: {usd(antes)} → {usd(bf)} + IVA (−10 %), te ahorras {usd(ah)}.",
                "por_que": "Maestro Casas repite su Black Friday de 2025 en 2026 con más de 25 versiones del mismo formato: cada casa con su precio rebajado a la vista.",
                "por_que_engancha": "El número del ahorro es lo primero que se lee; el precio tachado lo prueba en la misma mirada.",
                "titulo": f"Te ahorras {usd(ah)} hasta el 27",
                "texto": (f"Te ahorras {usd(ah)} si reservas antes del viernes 27 de noviembre, 23:59.\n"
                          f"Casa de lujo de 60 m², 2 dormitorios y 2 baños, para tu terreno en Quito o los valles: antes {usd(antes)}, con Black Friday {usd(bf)} + IVA.\n"
                          "Reservas con $600, que se descuentan completos del total. En 2027 el precio sube.\n"
                          "Escríbenos TERRENO y te mandamos el precio para tu terreno."),
                "revisa": "Foto de IA (gpt-image-2, de la ola 2) con «render del modelo»: el modelo es el mismo de la oferta."}

    def o3_byron(self) -> dict:
        """(e) Byron, foto real en obra, diciendo la oferta de frente."""
        antes, bf, ah = self.casa60()
        html = base(f"""
<img class="bg" src="{b64(FOTOS / CASCO)}">
<div class="velo"></div>
<div class="q serif">«Te ahorras {usd(ah)} si reservas antes del 27.<br><i>En 2027, el precio sube.»</i></div>
<div class="caja">
  <div class="sans quien">Byron Cujano<br><span>CEO de 321, en obra</span></div>
  <div class="tachado sans">{usd(antes)}</div>
  <div class="bf sans">{usd(bf)} <small>+ IVA</small></div>
  <div class="mono s">CASA DE LUJO 60 m² · 2 DORMITORIOS<br>QUITO Y VALLES · HASTA EL 27·11 · 23:59</div>
  {boton('CEO', 'y hablas 20 minutos conmigo, gratis')}
</div>
<div class="pie">{marca()}</div>""", f"""
.bg{{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover;object-position:0% 85%}}
.velo{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,16,.9) 0%,rgba(20,18,16,.5) 20%,rgba(20,18,16,0) 34%),
linear-gradient(90deg,rgba(20,18,16,0) 38%,rgba(20,18,16,.55) 52%,rgba(20,18,16,.9) 70%)}}
.q{{position:absolute;left:70px;right:70px;top:56px;color:{CREMA};font-size:80px;line-height:1}}.q i{{color:#e9b48f}}
.caja{{position:absolute;left:560px;right:56px;bottom:120px;color:{CREMA}}}.quien{{font-size:32px;font-weight:700;line-height:1.15}}.quien span{{font-weight:400;font-size:24px;opacity:.85}}
.tachado{{font-size:50px;opacity:.75;margin-top:22px;text-decoration:line-through;text-decoration-color:#e9b48f;text-decoration-thickness:5px}}
.bf{{font-size:84px;font-weight:800;line-height:1}}.bf small{{font-size:28px;font-weight:400}}.s{{font-size:17px;letter-spacing:.06em;opacity:.85;margin:16px 0 22px;line-height:1.5}}
.pie{{position:absolute;right:56px;bottom:40px}}""")
        return {"html": html, "formato": "foto 4:5 (foto real de Byron en obra)", "concepto": "e · Byron de frente", "palabra": "CEO", "ref": "pineca",
                "angulo": "El dueño de la empresa, en su obra y con casco, dice la oferta en primera persona",
                "en_negocio": f"Casa 60 m² Sierra {usd(antes)} → {usd(bf)} + IVA; la palabra CEO agenda 20 minutos gratis con Byron.",
                "por_que": "Pineca.es vuelve en 2026 con «Asegúra hoy los precios del Black Friday» en 6 versiones: la oferta dicha como orden directa.",
                "por_que_engancha": "Cara real mirando a cámara en obra: en el feed se lee como un mensaje de una persona, no como un anuncio.",
                "titulo": f"«Te ahorras {usd(ah)} si reservas antes del 27»",
                "texto": (f"Te ahorras {usd(ah)} si reservas antes del viernes 27 de noviembre, 23:59. En 2027, el precio sube.\n"
                          f"Casa de lujo de 60 m², 2 dormitorios, para tu terreno en Quito o los valles: {usd(antes)} → {usd(bf)} + IVA. Reserva de $600, que se descuenta del total.\n"
                          "Escríbenos CEO y hablas 20 minutos por videollamada con Byron Cujano, CEO de 321. Gratis."),
                "revisa": "Foto real de Byron (Biblioteca, material propio: «Selfie de Byron con casco y chaleco»). La frase entre comillas va en su boca: confirmar que la firma."}

    def o3_600(self) -> dict:
        """(h) «$600 hoy congelan tu precio»."""
        ah, donde = self.tope()
        of = self.d.of
        html = base(f"""
<img class="ft" src="{b64(FOTOS / PLANOS)}">
<div class="lado">
  <div class="sans h">Te ahorras<br>hasta {usd(ah)}.</div>
  <div class="serif g">Con <i>$600</i> hoy,<br>tu precio no se mueve.</div>
  <ol class="sans l">
    <li><b>Reservas con ${of['reserva']}.</b> Se descuentan completos del total.</li>
    <li><b>Tienes {of['dias_firma']} días para firmar.</b> Si desistes, te devolvemos el 100 %.</li>
    <li><b>Tu precio 2026 con hasta 10 % menos queda fijo.</b> En 2027 el precio sube; el tuyo no.</li>
  </ol>
  <div class="mono k">HASTA EL VIERNES 27·11 · 23:59</div>
  {boton('PRECIO', 'y te mandamos el link de reserva', oscuro=False)}
  <div class="pie">{marca(TINTA, 'icono')}</div>
</div>""", f"""
body{{background:{CREMA}}}.ft{{position:absolute;right:0;top:0;width:360px;height:1350px;object-fit:cover;object-position:40% 50%}}
.lado{{position:absolute;left:70px;top:64px;width:600px;bottom:44px;color:{TINTA}}}
.h{{font-size:96px;font-weight:800;line-height:.95;letter-spacing:-.02em;color:{MADERA}}}.g{{font-size:62px;line-height:1;margin:26px 0 24px}}.g i{{color:{MADERA}}}
.l{{font-size:27px;line-height:1.3;padding-left:34px;margin-bottom:26px}}.l li{{margin:12px 0}}.k{{font-size:21px;letter-spacing:.12em;margin-bottom:20px}}
.pie{{position:absolute;left:0;bottom:0}}""")
        return {"html": html, "formato": "foto 4:5 (foto real de Byron con planos)", "concepto": "h · $600 congelan tu precio", "palabra": "PRECIO", "ref": "pineca",
                "angulo": "La reserva como seguro: $600 hoy y el precio queda fijo aunque en 2027 suba",
                "en_negocio": f"Reserva ${of['reserva']} descontable, {of['dias_firma']} días para firmar con 100 % de vuelta; mayor ahorro del catálogo: {usd(ah)} ({donde}).",
                "por_que": "Pineca.es: «Asegúra hoy los precios del Black Friday» (6 versiones, 2026). Asegurar el precio con poco dinero es lo que empuja a decidir antes de la fecha.",
                "por_que_engancha": "Quita el miedo a decidir: $600 que vuelven si se arrepiente. Lo que se arriesga es casi nada; lo que se pierde por esperar, miles.",
                "titulo": "$600 hoy y tu precio no se mueve",
                "texto": (f"Te ahorras hasta {usd(ah)} con Black Friday ({donde}).\n"
                          f"Con $600 hoy, tu precio no se mueve: se descuentan completos del total, tienes {of['dias_firma']} días para firmar y, si desistes, te devolvemos el 100 %. "
                          "Tu precio 2026 con hasta 10 % menos queda fijo; en 2027 el precio sube.\nHasta el viernes 27 de noviembre, 23:59.\n"
                          "Escríbenos PRECIO y te mandamos el link de reserva."),
                "revisa": f"«Hasta {usd(ah)}» es el mayor ahorro del catálogo ({donde}). Foto real de Byron con planos (material propio). «100 % de vuelta» sale de las condiciones del Black Friday ya publicadas."}

    # ═══ CARRUSELES ════════════════════════════════════════════════════════════════════════════════════════════════
    def _lam(self, cuerpo: str, n: int, total: int, claro: bool = True) -> str:
        css = f""".big{{position:absolute;left:70px;right:70px;top:150px;bottom:240px;display:flex;flex-direction:column;justify-content:center}}
.e{{font-size:28px;letter-spacing:.14em;color:{MADERA}}}.tachado{{font-size:70px;color:#8d857b;text-decoration:line-through;text-decoration-color:{MADERA};text-decoration-thickness:6px}}
.v{{font-size:140px;font-weight:800;line-height:1;margin:10px 0}}.v small{{font-size:44px;font-weight:400}}.n{{font-size:36px;line-height:1.3;max-width:900px}}
.ah{{display:inline-block;background:{MADERA};color:{CREMA};font-size:52px;font-weight:800;padding:14px 28px;border-radius:14px;margin-top:22px}}
.f{{position:absolute;left:70px;right:70px;bottom:150px;font-size:20px;opacity:.65}}"""
        return o2.Ola2._lamina(None, cuerpo, css, n, total, claro)  # type: ignore[arg-type]

    def o3_modelos(self) -> dict:
        """(d) La cuenta del ahorro, modelo por modelo."""
        mods = [("CARGO_M30_SUITE", "Suite de lujo 30 m²", "1 suite con baño"), ("CARGO_C60_2D", "Casa de lujo 60 m²", "2 dormitorios y 2 baños"),
                ("CARGO_C90_3D", "Casa de lujo 90 m²", "3 dormitorios"), ("CARGO_C120_3D", "Casa de lujo 120 m²", "3 dormitorios y estudio")]
        filas = [(n, s, *self.precios(c, "sierra"), self.d.descuento(c)) for c, n, s in mods]
        total = len(filas) + 2
        hasta = max(f[4] for f in filas)
        lams = [self._lam(f"""<div class="big"><div class="sans" style="font-size:150px;font-weight:800;line-height:.92;letter-spacing:-.02em">Te ahorras<br><span style="color:{MADERA}">hasta {usd(hasta)}.</span></div>
<div class="serif" style="font-size:64px;line-height:1.05;margin-top:36px">Modelo por modelo, en Quito y los valles.<br><i style="color:{MADERA}">Desliza.</i></div></div>""", 1, total, claro=False)]
        for i, (n, s, antes, bf, ah, pct) in enumerate(filas):
            lams.append(self._lam(f"""<div class="big"><div class="mono e">{n.upper()} · {s.upper()}</div><div class="sans tachado" style="margin-top:20px">{usd(antes)}</div>
<div class="sans v">{usd(bf)} <small>+ IVA</small></div><div><span class="sans ah">Te ahorras {usd(ah)}</span></div>
<div class="sans n" style="margin-top:28px">Black Friday −{pct} %. Precio de catálogo 2026, Quito y los valles (sin flete).</div></div>""", i + 2, total))
        lams.append(self._lam(f"""<div class="big"><div class="serif" style="font-size:104px;line-height:.98">Hasta el viernes 27,<br><i style="color:{MADERA}">23:59.</i></div>
<div class="sans n" style="margin:34px 0">Después vuelve el precio normal, y en 2027 sube. Reservas con $600, que se descuentan del total.</div>{boton('PRECIO', 'y te mandamos el de tu modelo y tu región', oscuro=False)}</div>""", total, total))
        return {"laminas": lams, "formato": f"carrusel 4:5 · {len(lams)} láminas", "concepto": "d · la cuenta del ahorro, modelo por modelo", "palabra": "PRECIO", "ref": "pineca",
                "angulo": "Cuánto se ahorra en cada tamaño: cada quien busca el suyo y ve su número",
                "en_negocio": " · ".join(f"{n}: {usd(a)} → {usd(b)} (−{usd(x)})" for n, _, a, b, x, _ in filas) + " · Sierra + IVA.",
                "por_que": "Pineca.es corrió su Black Friday 2025 con el precio de cada modelo en el mismo anuncio (más de 10 versiones) y lo repite en 2026.",
                "por_que_engancha": "La portada dice el ahorro máximo; deslizar es buscar el de su tamaño, y cada lámina es una resta que se entiende sola.",
                "titulo": f"Te ahorras hasta {usd(hasta)}: modelo por modelo",
                "texto": ("Te ahorras hasta " + usd(hasta) + " con Black Friday, en Quito y los valles:\n"
                          + "\n".join(f"· {n}: {usd(a)} → {usd(b)} + IVA. Te ahorras {usd(x)}." for n, _, a, b, x, _ in filas)
                          + f"\nReservas con $600, que se descuentan del total. {CIERRE}\nEscríbenos PRECIO y te mandamos el de tu modelo y tu región."),
                "revisa": "Precios de la Sierra (sin flete); en la Costa y la Amazonía el precio y el ahorro cambian (el agente los da por región)."}

    def o3_tradicional(self) -> dict:
        """(g) Comparación contra construir tradicional."""
        antes, bf, ah = self.casa60()
        etq = self.d.catalogo["CONSTRUCCION_LUJO"]          # «desde $1.100 por m² + IVA»
        m2 = 1100 if "$1.100" in etq else None
        if m2 is None:
            raise SystemExit(f"el catálogo cambió la construcción de lujo ({etq}): revisar la comparación")
        trad = m2 * 60
        total = 6
        lams = [self._lam(f"""<div class="big"><div class="sans" style="font-size:132px;font-weight:800;line-height:.92;letter-spacing:-.02em">Te ahorras<br><span style="color:{MADERA}">{usd(ah)}.</span></div>
<div class="serif" style="font-size:62px;line-height:1.05;margin-top:36px">Y frente a construir tradicional,<br><i style="color:{MADERA}">al menos {usd(trad - bf)}.</i></div></div>""", 1, total, claro=False),
                self._lam(f"""<div class="big"><div class="mono e">CONSTRUIR TRADICIONAL · LUJO</div><div class="sans v" style="font-size:120px">desde {usd(trad)}</div>
<div class="sans n">+ IVA. 60 m² × construcción de lujo {etq} (Catálogo 321, la misma que hacemos llave en mano).</div></div>""", 2, total),
                self._lam(f"""<div class="big"><div class="mono e">CASA DE LUJO EN CONTENEDOR · 60 m² · 2 DORMITORIOS</div><div class="sans tachado" style="margin-top:20px">{usd(antes)}</div>
<div class="sans v">{usd(bf)} <small>+ IVA</small></div><div><span class="sans ah">Te ahorras {usd(ah)}</span></div>
<div class="sans n" style="margin-top:24px">Black Friday −10 %. Quito y los valles.</div></div>""", 3, total),
                self._lam(f"""<div class="big"><div class="mono e">EL PLAZO</div><div class="serif" style="font-size:120px;line-height:.95">5 semanas.</div>
<div class="sans n" style="margin-top:30px">4 en fábrica y 1 de instalación, con tu terreno listo.</div></div>""", 4, total),
                self._lam(f"""<div class="big"><div class="mono e">LA DIFERENCIA</div><div class="sans v">{usd(trad - bf)}</div>
<div class="sans n">como mínimo: desde {usd(trad)} contra {usd(bf)}, los dos + IVA y sin terreno.</div></div>""", 5, total, claro=False),
                self._lam(f"""<div class="big"><div class="serif" style="font-size:100px;line-height:.98">Hasta el viernes 27,<br><i style="color:{MADERA}">23:59.</i></div>
<div class="sans n" style="margin:34px 0">Después vuelve a {usd(antes)}, y en 2027 sube.</div>{boton('TERRENO', 'y te mandamos el precio para tu terreno', oscuro=False)}</div>""", 6, total)]
        return {"laminas": lams, "formato": f"carrusel 4:5 · {len(lams)} láminas", "concepto": "g · contra construir tradicional", "palabra": "TERRENO", "ref": "puerto",
                "angulo": "La comparación que hace todo el que piensa construir: lo tradicional contra el contenedor de lujo, con el Black Friday encima",
                "en_negocio": f"Tradicional de lujo desde {usd(trad)} (60 m² × {etq}) vs. casa 60 m² Sierra {usd(bf)} + IVA: al menos {usd(trad - bf)} de diferencia.",
                "por_que": "PuertoInmobiliaria corre en 2026 «Black Friday: DEL 3 % AL 1,5 %»: el antes y el después en la misma línea es su formato que repite.",
                "por_que_engancha": "El número de la portada es grande y verificable: el lector ya sabe cuánto cuesta construir y lo compara solo.",
                "titulo": f"Te ahorras {usd(ah)}, y frente a lo tradicional, al menos {usd(trad - bf)}",
                "texto": (f"Te ahorras {usd(ah)} con Black Friday. Y frente a construir tradicional, al menos {usd(trad - bf)}.\n"
                          f"60 m² de construcción de lujo tradicional: desde {usd(trad)} + IVA ({etq}). Casa de lujo en contenedor de 60 m², 2 dormitorios, "
                          f"Quito y los valles: {usd(antes)} → {usd(bf)} + IVA, en 5 semanas con tu terreno listo.\n{CIERRE}\n"
                          "Escríbenos TERRENO y te mandamos el precio para tu terreno."),
                "revisa": "Lo tradicional sale de la etiqueta del Catálogo 321 «construcción de lujo desde $1.100 por m² + IVA» × 60 m²: es un piso, por eso «al menos»."}

    # ═══ REELS (9:16; todo lo importante entre y=250 y y=1380 para que sirva igual en Reels y en Historias) ═════════
    def o3_reloj(self) -> dict:
        """(b) Cuenta regresiva al 27-nov."""
        antes, bf, ah = self.casa60()
        dias = "".join(f'<div class="dia">{n}</div>' for n in range(10, 28))
        cuerpo = f"""
<img id="fondo" class="clip" src="medios/valle-exterior.png" data-start="0" data-duration="16">
<div id="velo"></div>
<div id="t1" class="tit clip" data-start="0" data-duration="3.8"><span class="w big">Te</span> <span class="w big">ahorras</span> <span class="w big lat">{usd(ah)}</span></div>
<div id="n1" class="nota clip" data-start="0" data-duration="3.8">si reservas antes del 27 de noviembre</div>
<div id="cal" class="clip" data-start="3.6" data-duration="5"><div class="mes">NOVIEMBRE</div><div class="ventana"><div id="rueda">{dias}</div></div><div id="hora">23:59</div></div>
<div id="t3" class="tit clip" data-start="8.6" data-duration="3.2">{palabras('Después del 27: vuelve a')} <span class="w lat">{usd(antes)}.</span></div>
<div id="n3" class="nota clip" data-start="9.4" data-duration="2.4">Y en 2027, el precio sube.</div>
<div id="fin" class="clip" data-start="11.8" data-duration="4.2"><div class="tach">{usd(antes)}</div><div class="bf">{usd(bf)} <small>+ IVA</small></div>
<div class="que">Casa de lujo 60 m² · 2 dormitorios · Quito y los valles</div></div>
<div id="cta" class="clip" data-start="12.6" data-duration="3.4"><span class="p">Escribe PRECIO</span></div>
<div id="rot">render del modelo</div>"""
        css = """#fondo{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover;opacity:.35}
#velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,11,10,.9),rgba(12,11,10,.6) 50%,rgba(12,11,10,.92))}
.big{font-family:"Archivo Black",sans-serif;font-size:150px;line-height:1}.lat{color:var(--laton)}
#cal{position:absolute;left:0;right:0;top:470px;text-align:center}.mes{font-weight:600;font-size:40px;letter-spacing:.3em;color:var(--laton)}
.ventana{height:420px;overflow:hidden;margin:20px auto;width:620px}.dia{height:420px;line-height:420px;font-family:"Archivo Black",sans-serif;font-size:380px}
#hora{font-family:"Archivo Black",sans-serif;font-size:110px;color:#e0572b;opacity:0}
#fin{position:absolute;left:84px;right:84px;top:520px}.tach{font-size:90px;color:var(--suave);text-decoration:line-through;text-decoration-color:#e0572b;text-decoration-thickness:8px}
.bf{font-family:"Archivo Black",sans-serif;font-size:150px;line-height:1.05}.bf small{font-family:"Inter";font-size:50px}.que{font-size:38px;margin-top:20px;color:var(--suave)}
#cta{bottom:560px}"""
        tl = """fijo("#t1"); tl.fromTo("#n1",{opacity:1},{opacity:1,duration:0.01},0); sale("#t1",3.5); tl.to("#n1",{opacity:0,duration:0.2},3.5);
tl.fromTo("#cal",{opacity:0},{opacity:1,duration:0.3,ease:"power2.out"},3.6);
tl.fromTo("#rueda",{y:0},{y:-17*420,duration:3.4,ease:"power3.inOut"},3.9);
tl.fromTo("#hora",{opacity:0,scale:1.4},{opacity:1,scale:1,duration:0.4,ease:"power4.out"},7.4);
tl.to("#cal",{opacity:0,duration:0.3,ease:"power3.in"},8.3);
entra("#t3",8.6); aparece("#n3",9.4,11.6); sale("#t3",11.5);
tl.fromTo("#fin",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},11.8);
tl.fromTo("#cta",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},12.6);
tl.fromTo("#fondo",{scale:1},{scale:1.1,duration:16,ease:"none"},0);"""
        return {"reel": (cuerpo, css, tl, 16, [FOTOS2 / "valle-exterior.png"]), "formato": "reel 9:16 · 16 s (sirve en Reels e Historias)", "concepto": "b · cuenta regresiva al 27-nov",
                "palabra": "PRECIO", "ref": "eurocasa",
                "voz": "Te ahorras cuatro mil ochenta y un dólares si reservas antes del 27 de noviembre. El 27, a las 23:59, se acaba. Después vuelve el precio normal, y en 2027 sube. Escríbenos la palabra precio.",
                "angulo": "La fecha como protagonista: el calendario corre hasta el 27 y se cierra a las 23:59",
                "en_negocio": f"Casa 60 m² Sierra {usd(antes)} → {usd(bf)} + IVA; te ahorras {usd(ah)}.",
                "por_que": "Grupo Eurocasa y Movilix ponen la fecha del Black Friday en el título en varias versiones: la urgencia es el mensaje.",
                "por_que_engancha": "Segundo 0: el ahorro en dólares. Luego el calendario que corre: se ve el tiempo acabarse.",
                "titulo": f"Te ahorras {usd(ah)}. Hasta el 27, 23:59.",
                "texto": (f"Te ahorras {usd(ah)} si reservas antes del viernes 27 de noviembre, 23:59. Después vuelve a {usd(antes)}, y en 2027 el precio sube.\n"
                          f"Casa de lujo de 60 m², 2 dormitorios, Quito y los valles: {usd(bf)} + IVA. Reserva de $600, que se descuenta del total.\n"
                          "Escríbenos PRECIO y te mandamos el de tu casa."),
                "revisa": "Fondo de IA (render del modelo) al 35 %. Sin cifra de 2027: dice «sube»."}

    def o3_esperar(self) -> dict:
        """(c) Lo que cuesta esperar a 2027."""
        antes, bf, ah = self.casa60()
        h_bf, h_an = 520, int(520 * antes / bf)
        cuerpo = f"""
<div id="t1" class="tit clip" data-start="0" data-duration="3.6"><span class="w">Esperar</span> <span class="w">te</span> <span class="w">cuesta</span> <span class="w">al</span> <span class="w">menos</span> <span class="w big lat">{usd(ah)}</span></div>
<div id="graf" class="clip" data-start="3.4" data-duration="9">
 <div class="col"><div class="val">{usd(bf)}</div><div class="bar" id="b1" style="height:{h_bf}px"></div><div class="lab">Hoy<br><b>Black Friday</b></div></div>
 <div class="col"><div class="val">{usd(antes)}</div><div class="bar gris" id="b2" style="height:{h_an}px"></div><div class="lab">Desde el<br><b>28 de noviembre</b></div></div>
 <div class="col"><div class="val rojo">sube</div><div class="bar roja" id="b3" style="height:{h_an + 120}px"><div class="flecha">↑</div></div><div class="lab"><b>2027</b><br>&nbsp;</div></div>
</div>
<div id="dif" class="clip" data-start="7.6" data-duration="4.8"><span>+{usd(ah)}</span></div>
<div id="fin" class="clip" data-start="12.4" data-duration="3.6"><div class="que">Casa de lujo 60 m² · 2 dormitorios · Quito y los valles</div><div class="bf">{usd(bf)} <small>+ IVA</small></div>
<div class="que">hasta el viernes 27 · 23:59</div></div>
<div id="cta" class="clip" data-start="12.8" data-duration="3.2"><span class="p">Escribe PRECIO</span></div>"""
        css = """#root{background:#0c0b0a}.big{display:block;font-family:"Archivo Black",sans-serif;font-size:170px;line-height:1.1}.lat{color:var(--laton)}
#graf{position:absolute;left:90px;right:90px;top:560px;height:860px;display:flex;align-items:flex-end;justify-content:space-between}
.col{width:270px;text-align:center}.val{font-family:"Archivo Black",sans-serif;font-size:50px;margin-bottom:14px}.val.rojo{color:#e0572b}
.bar{background:var(--laton);border-radius:10px 10px 0 0;transform-origin:50% 100%}.bar.gris{background:#8d857b}
.bar.roja{background:repeating-linear-gradient(45deg,rgba(224,87,43,.35) 0 14px,rgba(224,87,43,.15) 14px 28px);border:4px dashed #e0572b;border-bottom:0;position:relative}
.flecha{position:absolute;top:10px;left:0;right:0;font-size:90px;color:#e0572b}.lab{font-size:34px;margin-top:18px;line-height:1.2;color:var(--suave)}.lab b{color:var(--crema)}
#dif{position:absolute;left:0;right:0;top:470px;text-align:center}#dif span{display:inline-block;background:#e0572b;color:#fff;font-family:"Archivo Black",sans-serif;font-size:64px;padding:12px 30px;border-radius:12px}
#fin{position:absolute;left:84px;right:84px;top:560px}.bf{font-family:"Archivo Black",sans-serif;font-size:150px;line-height:1.1}.bf small{font-family:"Inter";font-size:50px}.que{font-size:38px;color:var(--suave);margin:14px 0}
#cta{bottom:560px}"""
        tl = """fijo("#t1"); tl.to("#t1",{y:-60,duration:0.4,ease:"power3.inOut"},3.2); tl.to("#t1 .w",{opacity:0.0,duration:0.3},12.0);
tl.fromTo("#graf",{opacity:0},{opacity:1,duration:0.3},3.4);
tl.fromTo("#b1",{scaleY:0},{scaleY:1,duration:0.7,ease:"power3.out"},3.6);
tl.fromTo("#b2",{scaleY:0},{scaleY:1,duration:0.7,ease:"power3.out"},5.0);
tl.fromTo("#b3",{scaleY:0},{scaleY:1,duration:0.9,ease:"power3.out"},6.4);
tl.fromTo("#dif",{opacity:0,scale:1.3},{opacity:1,scale:1,duration:0.4,ease:"power4.out"},7.6);
tl.to(["#graf","#dif"],{opacity:0,duration:0.3,ease:"power3.in"},12.1);
tl.fromTo("#fin",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},12.4);
tl.fromTo("#cta",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},12.8);"""
        return {"reel": (cuerpo, css, tl, 16, []), "formato": "reel 9:16 · 16 s (sirve en Reels e Historias)", "concepto": "c · lo que cuesta esperar a 2027",
                "palabra": "PRECIO", "ref": "puerto",
                "voz": "Esperar te cuesta al menos cuatro mil ochenta y un dólares. Hoy pagas el precio de Black Friday. Desde el 28 de noviembre, vuelve el precio normal. Y en 2027, sube. Escríbenos la palabra precio.",
                "angulo": "La pérdida, no la ganancia: lo que pagas de más por esperar",
                "en_negocio": f"Casa 60 m² Sierra: hoy {usd(bf)}, desde el 28-nov {usd(antes)}, 2027 sube (sin cifra en el catálogo).",
                "por_que": "PuertoInmobiliaria repite en 2026 el antes y el después lado a lado («DEL 3 % AL 1,5 %»): el salto entre dos números se entiende sin leer.",
                "por_que_engancha": "Perder pesa más que ganar: el gancho dice cuánto cuesta esperar y las barras lo muestran subiendo.",
                "titulo": f"Esperar te cuesta al menos {usd(ah)}",
                "texto": (f"Esperar te cuesta al menos {usd(ah)}.\nCasa de lujo de 60 m², 2 dormitorios, Quito y los valles: hoy {usd(bf)} + IVA con Black Friday; "
                          f"desde el 28 de noviembre, {usd(antes)}; en 2027, el precio sube.\nReserva de $600, que se descuenta del total. Hasta el viernes 27 de noviembre, 23:59.\n"
                          "Escríbenos PRECIO y te mandamos el de tu casa."),
                "revisa": "La barra de 2027 no tiene cifra (el catálogo no la tiene): es más alta que la normal solo para mostrar «sube». Si Byron no quiere sugerir cuánto, dejarla igual de alta que la normal con la flecha."}

    def o3_obra(self) -> dict:
        """(f) Prueba de obra real con el precio Black Friday."""
        antes, bf, ah = self.casa60()
        fotos = [CASCO, LOSA, INICIO, PLANOS, VARILLA]
        imgs = "".join(f'<img id="f{i}" class="ff clip" src="medios/{f}" data-start="{i * 2.4}" data-duration="3">' for i, f in enumerate(fotos))
        cuerpo = f"""{imgs}
<div id="velo"></div>
<div id="t1" class="tit clip" data-start="0" data-duration="3.4"><span class="w gr">Te</span> <span class="w gr">ahorras</span> <span class="w big lat">{usd(ah)}.</span></div>
<div id="t2" class="tit clip" data-start="3.6" data-duration="2.6">{palabras('Y esto no es un render.')}</div>
<div id="t3" class="tit clip" data-start="6.4" data-duration="2.8">{palabras('Es nuestra obra.')}</div>
<div id="n3" class="nota clip" data-start="6.8" data-duration="5">Byron Cujano, CEO de 321, en cada avance.</div>
<div id="fin" class="clip" data-start="12" data-duration="6"><div class="tach">{usd(antes)}</div><div class="bf">{usd(bf)} <small>+ IVA</small></div>
<div class="que">Casa de lujo 60 m² · 2 dormitorios · Quito y los valles · hasta el viernes 27 · 23:59</div></div>
<div id="cta" class="clip" data-start="12.8" data-duration="5.2"><span class="p">Escribe TERRENO</span></div>"""
        css = """.ff{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover}
#velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,11,10,.94) 0%,rgba(12,11,10,.75) 26%,rgba(12,11,10,.1) 46%,rgba(12,11,10,.85) 100%)}
.big{display:block;font-family:"Archivo Black",sans-serif;font-size:170px;line-height:1.1}.lat{color:var(--laton)}.gr{font-family:"Archivo Black",sans-serif;font-size:110px}
#fin{position:absolute;left:0;right:0;top:0;bottom:0;background:rgba(12,11,10,.82);padding:560px 84px 0}.tach{font-size:90px;color:var(--suave);text-decoration:line-through;text-decoration-color:#e0572b;text-decoration-thickness:8px}
.bf{font-family:"Archivo Black",sans-serif;font-size:150px;line-height:1.05}.bf small{font-family:"Inter";font-size:50px}.que{font-size:36px;margin-top:20px;color:var(--suave);line-height:1.3}
#cta{bottom:560px}"""
        tl = """for(let i=0;i<5;i++){ tl.fromTo("#f"+i,{scale:1.0},{scale:1.1,duration:3,ease:"none"},i*2.4); if(i) tl.fromTo("#f"+i,{opacity:0},{opacity:1,duration:0.4,ease:"power2.inOut"},i*2.4); }
fijo("#t1"); sale("#t1",3.2); entra("#t2",3.6); sale("#t2",6.0); entra("#t3",6.4); sale("#t3",9.0); aparece("#n3",6.8,11.6);
tl.fromTo("#fin",{opacity:0},{opacity:1,duration:0.5,ease:"power2.out"},12);
tl.fromTo("#cta",{opacity:0,y:30},{opacity:1,y:0,duration:0.5,ease:"power4.out"},12.8);"""
        return {"reel": (cuerpo, css, tl, 18, [FOTOS / f for f in fotos]), "formato": "reel 9:16 · 18 s (fotos reales de obra; sirve en Reels e Historias)",
                "concepto": "f · prueba de obra real con el precio Black Friday", "palabra": "TERRENO", "ref": "balticas",
                "voz": "Te ahorras cuatro mil ochenta y un dólares en tu casa de sesenta metros. Y esto no es un render: es nuestra obra, con Byron Cujano, el CEO de 321, en cada avance. Black Friday, hasta el 27 de noviembre. Escríbenos la palabra terreno.",
                "angulo": "Confianza: quien vende el descuento es una constructora de verdad, con su CEO en obra",
                "en_negocio": f"Casa 60 m² Sierra {usd(antes)} → {usd(bf)} + IVA; te ahorras {usd(ah)}. Fotos reales de obra de 321.",
                "por_que": "Casas de Madera Bálticas sostuvo cuatro anuncios de Black Friday en 2025 (uno con 14 versiones) mostrando casas reales, no renders.",
                "por_que_engancha": "El ahorro en el segundo 0 y, enseguida, la objeción respondida: «¿y esto existe?» con polvo, varilla y casco.",
                "titulo": f"Te ahorras {usd(ah)}. Y no es un render.",
                "texto": (f"Te ahorras {usd(ah)} en tu casa de lujo de 60 m². Y esto no es un render: es nuestra obra, con Byron Cujano, CEO de 321, en cada avance.\n"
                          f"Casa de 60 m², 2 dormitorios, Quito y los valles: {usd(antes)} → {usd(bf)} + IVA con Black Friday. {CIERRE}\n"
                          "Escríbenos TERRENO y te mandamos el precio para tu terreno."),
                "revisa": "Fotos reales de Byron en obra (Biblioteca, material propio). Son obras de construcción de 321, no de una casa contenedor: el texto dice «nuestra obra», no «esta casa»."}


def render_reel(pid: str, reel: tuple) -> None:
    cuerpo, css, tl, dur, medios = reel
    d = TALLER / pid
    shutil.rmtree(d, ignore_errors=True)   # en Windows la carpeta vacía puede quedar tomada un momento: se reutiliza
    (d / "medios").mkdir(parents=True, exist_ok=True)
    (d / "fuentes").mkdir(exist_ok=True)
    for f in ["instrument-serif-400-latin.woff2", "inter-400-latin.woff2", "inter-600-latin.woff2", "archivo-black-400-latin.woff2"]:
        shutil.copy(o2.FUENTES_HF / f, d / "fuentes" / f)
    for m in medios:
        shutil.copy(m, d / "medios" / Path(m).name)
    html = o2.REEL_BASE.replace("__CSS__", css).replace("__DUR__", str(dur)).replace("__CUERPO__", cuerpo).replace("__TL__", tl)
    (d / "index.html").write_text(html, encoding="utf-8")
    (AQUI / "reels").mkdir(exist_ok=True)
    (AQUI / "reels" / f"{pid}.html").write_text(html, encoding="utf-8")
    npx = shutil.which("npx") or "npx"
    chk = subprocess.run([npx, "hyperframes@0.8.188", "check", "--json"], cwd=d, capture_output=True, text=True, encoding="utf-8", errors="replace")
    print(pid, "check:", (chk.stdout or chk.stderr)[-400:], flush=True)
    out = SALIDA / f"{pid}.mp4"
    r = subprocess.run([npx, "hyperframes@0.8.188", "render", "--quality", "delivery", "--output", str(out)], cwd=d,
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0 or not out.exists():
        raise SystemExit(f"{pid}: render falló\n{(r.stdout + r.stderr)[-1500:]}")


ORDEN = ["o3_tachado", "o3_reloj", "o3_esperar", "o3_modelos", "o3_byron", "o3_obra", "o3_tradicional", "o3_600"]


def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--solo")
    a.add_argument("--sin-reels", action="store_true")
    x = a.parse_args()
    SALIDA.mkdir(exist_ok=True)
    o = Ola3()
    ids = [x.solo.replace("-", "_")] if x.solo else ORDEN
    ruta = AQUI / "ola3.json"
    salida = {p["id"]: p for p in (json.loads(ruta.read_text(encoding="utf-8")) if ruta.exists() else [])}
    from playwright.sync_api import sync_playwright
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
                archivos = [f"salida/{pid}.mp4", f"reels/{pid}.html"]
                if not x.sin_reels:
                    render_reel(pid, reel)
            previo = salida.get(pid, {})
            salida[pid] = {"id": pid, "concepto": p["concepto"], "formato": previo.get("formato") if "voz" in p and previo.get("audio") else p["formato"],
                           "archivos": archivos, "black_friday": True, "angulo": p["angulo"], "referente": REF[p["ref"]], "por_que": p["por_que"],
                           "en_negocio": p["en_negocio"], "por_que_engancha": p["por_que_engancha"], "titulo": p["titulo"], "texto": p["texto"],
                           "palabra": p["palabra"], "revisa": p["revisa"]}
            if "voz" in p:
                salida[pid]["guion_voz"] = p["voz"]
                for k in ("audio", "urls"):
                    if k in previo:
                        salida[pid][k] = previo[k]
            print("ok", pid, archivos[0], flush=True)
        nav.close()
    orden = [i.replace("_", "-") for i in ORDEN]
    ruta.write_text(json.dumps([salida[k] for k in orden if k in salida], ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
