"""Venta rápida de 321 (Byron, 2026-11-10, vía la madre ADS): «ahora quiero lanzar algo que sea de venta rápida para no perder flujo de
caja». Algo que se cobra HOY con enlace de pago, sin esperar una obra.

Producto elegido: INFORME_LOTE · «Informe del predio» · $65 + IVA (Catálogo, marca AiUDA con 321 en `marcas_extra`: TAMBIEN_321 en
src/lib/precios/lista.ts). Un PDF que se arma solo con los datos abiertos del Municipio de Quito y del SRI (src/lib/pagina/informe-lote.ts):
propietario, catastro, normativa (zonificación, COS, pisos, retiros), capacidad edificatoria, valor (suelo municipal AIVA, avalúo
municipal), riesgos publicados. Solo Quito (Distrito Metropolitano). No reemplaza el IRM oficial ni un avalúo firmado: los textos no lo
prometen.

4 conceptos distintos (Andromeda), estilo cartel vectorial de la ola 1 (el que le gusta a Byron), precio a la vista, WhatsApp de 321 con la
palabra INFORME. Ninguna cifra inventada: el plano del concepto 1 muestra los nombres de los datos, no valores.
Uso: C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321/venta-rapida/venta.py
"""
from __future__ import annotations

import importlib.util
import json
from pathlib import Path

import httpx

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[3]
SALIDA = AQUI / "salida"
_s = importlib.util.spec_from_file_location("ola2", RAIZ / "scripts/anuncios/321/ola2/ola2.py")
o2 = importlib.util.module_from_spec(_s)
_s.loader.exec_module(o2)  # type: ignore[union-attr]
base, marca, boton = o2.base, o2.marca, o2.boton
TINTA, CREMA, MADERA = o2.TINTA, o2.CREMA, o2.MADERA
AZUL = "#1f3fa0"
PALABRA = "INFORME"


def precio() -> str:
    """Etiqueta tal cual del catálogo (un solo lugar). Sin catálogo no se dibuja nada."""
    filas = httpx.get("https://crm.321archlab.com/api/publico/precios", timeout=30).json()["filas"]
    return next(f["etiqueta"] for f in filas if f["codigo"] == "INFORME_LOTE")


REF = {
    "corey": {"anunciante": "Corey's Construction (casas modulares, EE. UU.)", "enlace": "https://www.facebook.com/ads/library/?id=2235885566983010",
              "dato": "«Have Land? Let's Build on It.» activo desde el 4-sep-2026 y «What Can You Build Here?» (https://www.facebook.com/ads/library/?id=1054147597218568) desde el 5-sep-2026: empieza por lo que permite el terreno."},
    "carolina": {"anunciante": "Carolina Country Homes (EE. UU.)", "enlace": "https://www.facebook.com/ads/library/?id=1936051350434304",
                 "dato": "5 anuncios activos desde el 23-jun-2026 (más de 4 meses), cada uno en 3 versiones: «Got Land? Move In by Summer.», «Own Land? We Make Building Easy.»: le habla al dueño del lote."},
    "wolf": {"anunciante": "Wolf Industries (ADU y casas modulares, EE. UU.)", "enlace": "https://www.facebook.com/ads/library/?id=1070623841968875",
             "dato": "«Discover Your Property's Potential» activo desde agosto de 2026: el potencial del predio como producto."},
    "movilix": {"anunciante": "Movilix (casas modulares, España)", "enlace": "https://www.facebook.com/ads/library/?id=1814944275830904",
                "dato": "11 versiones con el WhatsApp en el título (nov-2025): la compra pasa por el chat, sin formulario."},
}

PIE = f'<div class="pie">{{m}}</div>'


def v1_plano(p: str) -> str:
    etiquetas = [("ZONIFICACIÓN", 120, 120), ("PISOS MÁXIMOS", 600, 120), ("COS PLANTA BAJA", 120, 560), ("RETIROS", 600, 560)]
    eti = "".join(f'<div class="et mono" style="left:{x}px;top:{y}px">{t}<b>?</b></div>' for t, x, y in etiquetas)
    return base(f"""
<div class="t serif">¿Qué puedes construir<br>en <i>tu terreno?</i></div>
<div class="plano"><svg viewBox="0 0 940 700" width="940" height="700">
 <rect x="20" y="20" width="900" height="660" class="lote"/>
 <rect x="140" y="120" width="660" height="420" class="huella"/>
 <line x1="20" y1="70" x2="140" y2="70" class="cota"/><line x1="800" y1="330" x2="920" y2="330" class="cota"/><line x1="470" y1="540" x2="470" y2="680" class="cota"/>
 <text x="40" y="60" class="tx">retiro frontal</text><text x="808" y="320" class="tx">lateral</text><text x="480" y="620" class="tx">posterior</text>
 <text x="380" y="340" class="tx grande">huella construible</text>
</svg>{eti}</div>
<div class="caja">
  <div><div class="mono k">INFORME DEL PREDIO · QUITO · DATOS DEL MUNICIPIO Y DEL SRI</div>
  <div class="p sans">{p.replace(' + IVA', '')} <small>+ IVA</small></div>
  <div class="mono s">PDF · LO PIDES HOY, TE LLEGA HOY</div></div>
  {boton(PALABRA, 'con la dirección o la clave catastral', oscuro=False)}
</div>
<div class="pie">{marca(CREMA)}</div>""", f"""
body{{background:{AZUL};color:{CREMA}}}
.t{{position:absolute;left:70px;top:60px;font-size:92px;line-height:.98}}.t i{{color:#ffd9a8}}
.plano{{position:absolute;left:70px;top:290px;width:940px;height:700px}}
.plano svg *{{fill:none;stroke:{CREMA};stroke-width:3}}.plano .lote{{stroke-dasharray:14 10}}.plano .huella{{fill:rgba(244,239,231,.12)}}
.plano .cota{{stroke-width:2}}.plano .tx{{fill:{CREMA};stroke:none;font-family:'DM Mono',monospace;font-size:20px}}.plano .grande{{font-size:26px}}
.et{{position:absolute;background:{CREMA};color:{AZUL};font-size:18px;letter-spacing:.08em;padding:10px 14px;border-radius:6px}}.et b{{margin-left:12px;font-size:22px}}
.caja{{position:absolute;left:70px;right:70px;bottom:120px;display:flex;justify-content:space-between;align-items:flex-end;border-top:2px solid rgba(244,239,231,.5);padding-top:24px}}
.k{{font-size:18px;letter-spacing:.1em;opacity:.85}}.p{{font-size:88px;font-weight:800;line-height:1.05}}.p small{{font-size:32px;font-weight:400}}.s{{font-size:18px;letter-spacing:.1em}}
.pie{{position:absolute;left:70px;bottom:44px}}""")


def v2_documento(p: str) -> str:
    filas = [("Propietario", "titular y, si es empresa, su ficha del SRI"), ("Catastro", "área del lote, frente, construcción"),
             ("Normativa", "zonificación, uso, COS, pisos y retiros"), ("Capacidad", "cuántos m² puedes construir"),
             ("Valor", "valor del suelo municipal y avalúo"), ("Riesgos", "las amenazas que publica el Municipio")]
    lis = "".join(f'<div class="f"><span class="n mono">{i:02d}</span><span class="a sans">{a}</span><span class="b sans">{b}</span></div>' for i, (a, b) in enumerate(filas, 1))
    return base(f"""
<div class="t sans">Todo lo que el Municipio<br>sabe de <span>tu terreno.</span></div>
<div class="doc">
  <div class="mono cab">INFORME DEL PREDIO · QUITO</div>
  {lis}
  <div class="tot"><span class="mono">TOTAL</span><span class="sans">{p.replace(' + IVA', '')} <small>+ IVA</small></span></div>
  <div class="mono nota">Datos abiertos del Municipio de Quito y del SRI, consultados al momento. No reemplaza el IRM oficial.</div>
</div>
<div class="cta">{boton(PALABRA, 'y te lo mandamos en PDF hoy')}</div>
<div class="pie">{marca(CREMA)}</div>""", f"""
body{{background:{TINTA};color:{CREMA}}}
.t{{position:absolute;left:70px;top:60px;font-size:76px;font-weight:800;line-height:1;letter-spacing:-.01em}}.t span{{color:#e9b48f}}
.doc{{position:absolute;left:110px;right:110px;top:300px;background:{CREMA};color:{TINTA};padding:40px 46px;border-radius:6px;transform:rotate(-1.2deg);box-shadow:0 30px 60px rgba(0,0,0,.45)}}
.cab{{font-size:20px;letter-spacing:.14em;color:{MADERA};margin-bottom:18px}}
.f{{display:grid;grid-template-columns:56px 210px 1fr;align-items:baseline;border-bottom:1px dashed #b9b1a6;padding:16px 0}}
.n{{font-size:18px;color:#8d857b}}.a{{font-size:34px;font-weight:800}}.b{{font-size:24px;color:#4a443d}}
.tot{{display:flex;justify-content:space-between;align-items:baseline;margin-top:22px}}.tot .mono{{font-size:22px;letter-spacing:.14em}}
.tot .sans{{font-size:76px;font-weight:800}}.tot small{{font-size:28px;font-weight:400}}.nota{{font-size:15px;color:#6b645b;margin-top:10px}}
.cta{{position:absolute;left:70px;bottom:120px}}.pie{{position:absolute;left:70px;bottom:44px}}""")


def v3_comprador(p: str) -> str:
    return base(f"""
<div class="t sans">Antes de pagar<br>un terreno, <span>mira<br>su informe.</span></div>
<div class="cols">
  <div class="col"><div class="mono h">LO QUE TE DICE EL VENDEDOR</div>
    <div class="q serif">«Se puede construir lo que quieras.»</div><div class="q serif">«Vale lo que pido.»</div><div class="q serif">«No tiene ningún problema.»</div></div>
  <div class="col der"><div class="mono h">LO QUE DICE EL MUNICIPIO</div>
    <div class="a sans">Zonificación, pisos y COS</div><div class="a sans">Valor del suelo y avalúo municipal</div><div class="a sans">Riesgos publicados</div></div>
</div>
<div class="caja">
  <div><div class="mono k">INFORME DEL PREDIO · QUITO · PDF HOY</div><div class="p sans">{p.replace(' + IVA', '')} <small>+ IVA</small></div></div>
  {boton(PALABRA, 'con la dirección o la clave catastral', oscuro=False)}
</div>
<div class="pie">{marca(TINTA, 'icono')}</div>""", f"""
body{{background:{CREMA};color:{TINTA}}}
.t{{position:absolute;left:70px;top:60px;font-size:96px;font-weight:800;line-height:.95;letter-spacing:-.02em}}.t span{{color:{MADERA}}}
.cols{{position:absolute;left:70px;right:70px;top:430px;display:grid;grid-template-columns:1fr 1fr;gap:0}}
.col{{padding:30px 30px 30px 0}}.der{{border-left:3px solid {TINTA};padding-left:36px}}
.h{{font-size:18px;letter-spacing:.12em;color:#8d857b;margin-bottom:20px}}.der .h{{color:{MADERA}}}
.q{{font-size:40px;line-height:1.1;margin:18px 0;color:#7a7268;text-decoration:line-through;text-decoration-color:{MADERA};text-decoration-thickness:3px}}
.a{{font-size:34px;font-weight:700;line-height:1.15;margin:22px 0}}
.caja{{position:absolute;left:70px;right:70px;bottom:120px;display:flex;justify-content:space-between;align-items:flex-end;border-top:2px solid {TINTA};padding-top:22px}}
.k{{font-size:18px;letter-spacing:.1em;color:#5d554c}}.p{{font-size:84px;font-weight:800;line-height:1.05}}.p small{{font-size:30px;font-weight:400}}
.pie{{position:absolute;left:70px;bottom:44px}}""")


def v4_chat(p: str) -> str:
    burbujas = [("yo", PALABRA), ("321", "Hola. Mándame la dirección o la clave catastral de tu terreno en Quito."), ("yo", "📍 Ubicación"),
                ("321", f"Listo. El informe cuesta {p}. Aquí tienes el enlace de pago."), ("321", "📄 Informe del predio · PDF")]
    chat = "".join(f'<div class="b {"yo" if q == "yo" else "el"} sans">{t}</div>' for q, t in burbujas)
    return base(f"""
<div class="t serif">Lo pides por WhatsApp.<br><i>Te llega hoy.</i></div>
<div class="tel"><div class="barra sans">321 Soluciones Inmobiliarias</div><div class="chat">{chat}</div></div>
<div class="lado">
  <div class="mono k">INFORME DEL PREDIO<br>QUITO</div>
  <div class="p sans">{p.replace(' + IVA', '')}<small> + IVA</small></div>
  <div class="sans l">Normativa, capacidad, avalúo municipal y riesgos de tu terreno, con datos del Municipio.</div>
  {boton(PALABRA, 'al +593 96 397 0078')}
</div>
<div class="pie">{marca(CREMA)}</div>""", f"""
body{{background:#2a2420;color:{CREMA}}}
.t{{position:absolute;left:70px;top:60px;font-size:82px;line-height:1}}.t i{{color:#e9b48f}}
.tel{{position:absolute;left:70px;top:290px;width:520px;height:900px;background:#efe7dc;border-radius:46px;border:12px solid #111;overflow:hidden}}
.barra{{background:#0b5e4b;color:#fff;font-size:24px;font-weight:700;padding:26px 24px}}
.chat{{padding:22px 18px;display:flex;flex-direction:column;gap:16px}}
.b{{max-width:80%;font-size:24px;line-height:1.3;padding:14px 18px;border-radius:16px;color:#1b1b1b}}.yo{{align-self:flex-end;background:#d4f3c4}}.el{{align-self:flex-start;background:#fff}}
.lado{{position:absolute;left:640px;right:60px;top:430px}}.k{{font-size:18px;letter-spacing:.12em;color:#e9b48f}}
.p{{font-size:78px;font-weight:800;line-height:1.05;margin:10px 0}}.p small{{font-size:26px;font-weight:400}}.l{{font-size:24px;line-height:1.35;margin-bottom:26px;color:#e6ddd0}}
.pie{{position:absolute;left:70px;bottom:44px}}""")


PIEZAS = [
    ("vr-plano", v1_plano, "a · qué puedes construir (plano)", "corey",
     "¿Qué puedes construir en tu terreno?", "Empieza por lo que permite el terreno: el plano con los datos que trae el informe, sin inventar valores."),
    ("vr-documento", v2_documento, "b · todo lo que trae el informe", "wolf",
     "Todo lo que el Municipio sabe de tu terreno", "El entregable a la vista, sección por sección: se ve qué compra antes de escribir."),
    ("vr-comprador", v3_comprador, "c · antes de pagar un terreno", "carolina",
     "Antes de pagar un terreno, mira su informe", "Protección al comprador: lo que dice el vendedor contra lo que dice el Municipio."),
    ("vr-chat", v4_chat, "d · se compra por WhatsApp", "movilix",
     "Lo pides por WhatsApp. Te llega hoy.", "Cómo se compra, de punta a punta: la fricción desaparece; el precio está en la conversación."),
]


def texto(p: str, gancho: str) -> str:
    return (f"{gancho}\nEl informe de tu predio en Quito, en PDF: propietario, catastro, normativa (zonificación, COS, pisos, retiros), "
            f"cuántos m² puedes construir, valor del suelo, avalúo municipal y riesgos que publica el Municipio. {p}.\n"
            f"Lo pides hoy y te llega hoy. Datos abiertos del Municipio de Quito y del SRI; no reemplaza el IRM oficial.\n"
            f"Escríbenos {PALABRA} con la dirección o la clave catastral de tu terreno.")


def main() -> None:
    SALIDA.mkdir(exist_ok=True)
    p = precio()
    from playwright.sync_api import sync_playwright
    salida = []
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel="chrome")
        pag = nav.new_page(viewport={"width": 1080, "height": 1350})
        for pid, fn, concepto, ref, titulo, porque in PIEZAS:
            pag.set_content(fn(p), wait_until="networkidle")
            pag.evaluate("document.fonts.ready")
            pag.screenshot(path=str(SALIDA / f"{pid}.jpg"), type="jpeg", quality=92)
            salida.append({"id": pid, "concepto": concepto, "formato": "foto 4:5", "archivos": [f"salida/{pid}.jpg"], "producto": "INFORME_LOTE",
                           "precio": p, "palabra": PALABRA, "titulo": titulo, "texto": texto(p, titulo), "referente": REF[ref],
                           "por_que_engancha": porque, "revisa": "Solo predios de Quito (Distrito Metropolitano). El cobro es con el enlace de PayPhone del botón «Cobrar» del lead; la entrega, el PDF del informe."})
            print("ok", pid)
        nav.close()
    (AQUI / "venta-rapida.json").write_text(json.dumps(salida, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
