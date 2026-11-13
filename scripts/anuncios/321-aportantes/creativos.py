"""Pauta de 321 para APORTANTES DE TERRENO (Byron, 2026-11-12: «abre una subsesión de anuncios para aportantes de terreno»).

Ocho creativos 4:5 (1080 × 1350), cada uno con otro ángulo, otro diseño y otra foto real del banco de material propio
(`G:\\My Drive\\Material 321\\_procesado`, copiadas a `fotos/`, que no va al repo).

Reglas: ninguna cifra de lo que recibe el dueño. Cada promesa repite un texto que ya está en el sistema (sitio 321, /cargotectura y
plantillas `crm321_aporte_*`) o lo que Byron definió el 2026-11-12 (ORIGEN["byron"]): Quito y valles, desde 600 m², tres salidas (unidades
terminadas, porcentaje de las ventas o mixto), siempre con fideicomiso, 321 gestiona todo y el dueño dice el precio que espera. Lo que recibe
se define con el avalúo y ese precio: nunca un porcentaje ni un plazo en la pieza. Byron sale entero y sin nada encima.

Uso: C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321-aportantes/creativos.py [--solo ap-socio]
Salida: salida/<id>.jpg y aportantes.json.
"""
from __future__ import annotations

import argparse
import base64
import json
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[2]
SALIDA = AQUI / "salida"
FOTOS = AQUI / "fotos"
FUENTES = ("https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Bricolage+Grotesque:opsz,wght@12..96,300..800"
           "&family=DM+Mono:wght@300;400;500&display=block")
TINTA, CREMA, MADERA = "#141210", "#f4efe7", "#b4582b"
WA = "+593 96 397 0078"

# Foto del banco (huella) → lo que muestra, mirada una por una el 2026-11-12.
FOTO = {
    "valle": ("8a88c4b8057f-img_1199.jpg", "terreno con pasto y eucaliptos, el valle al fondo; dos personas lejos, de visita"),
    "via": ("82f4cb7886fd-img_1746.jpg", "terreno con maleza y valla junto a la vía, edificio al fondo"),
    "pasto": ("49efc539a7d9-img_0693.jpg", "terreno amplio con pasto, cielo nublado"),
    "byron": ("49f7cba1fa1d-img_1997.jpg", "Byron de pie en un terreno recién limpiado; atrás, el equipo con la estación de medición"),
    "limpio": ("109fea52aee8-img_1853.jpg", "terreno despejado, con huellas de maquinaria"),
    "estructura": ("13f80c953f21-img_1722.jpg", "maleza en primer plano, retroexcavadora y estructura de hormigón al fondo"),
    "retro": ("1592ca70cdd3-img_1803.jpg", "retroexcavadora y operario en el terreno, al iniciar la obra"),
    "huellas": ("43076ae50359-img_1860.jpg", "terreno con huellas de llantas, cielo azul y sol"),
}

# Biblioteca de anuncios de Meta, activos, leídos el 2026-11-12. Dice qué está activo y desde cuándo, no qué vende.
REF = {
    "moncap": {"anunciante": "Moncap (México)", "enlace": "https://www.facebook.com/ads/library/?id=1128122716474938",
               "dato": "Activo desde el 29-oct-2026, 2 versiones: «Aporta tu terreno. Nosotros el desarrollo… De dueño de tierra a socio de un proyecto», foto aérea y lista de tres ventajas."},
    "u360": {"anunciante": "Urbanizadora 360 (Paraguay)", "enlace": "https://www.facebook.com/ads/library/?id=2110424846239402",
             "dato": "Activo desde el 28-oct-2026: «Antes de vender tu terreno, conocé su verdadero potencial», cartel «BUSCAMOS TIERRA» sobre foto aérea, botón a WhatsApp."},
    "step_herencia": {"anunciante": "Step DG (México)", "enlace": "https://www.facebook.com/ads/library/?id=4385994241664194",
                      "dato": "Activo desde el 9-sep-2026: «No importa si tu terreno es una herencia familiar, una inversión o un predio que llevas tiempo conservando»."},
    "step_aporta": {"anunciante": "Step DG (México)", "enlace": "https://www.facebook.com/ads/library/?id=1406145380847455",
                    "dato": "Activo desde el 9-sep-2026, 2 versiones: «lo evaluamos sin costo… Tú solo aportas el terreno». Step DG tiene al menos 6 anuncios activos para dueños de terreno desde agosto."},
    "puntodestino": {"anunciante": "Punto Destino (México)", "enlace": "https://www.facebook.com/ads/library/?id=1336111781898329",
                     "dato": "Activo desde el 22-abr-2026 (casi 7 meses), varias versiones: lista de colonias y de requisitos; pide ficha, precio y «posibilidad de aportación»."},
    "korn": {"anunciante": "Korn Desarrolla (Argentina)", "enlace": "https://www.facebook.com/ads/library/?id=912166828520520",
             "dato": "Activo desde el 27-abr-2026, varias versiones: ofrece departamentos y locales «como parte de pago» del terreno (permuta), a WhatsApp."},
    "brocksa": {"anunciante": "Grupo Brocksa (Perú)", "enlace": "https://www.facebook.com/ads/library/?id=1137949912063548",
                "dato": "Activo desde el 2-nov-2026, 2 versiones: «No vendas sin conocer todas tus opciones. Asóciate…», render del edificio y la cifra grande."},
    "step_dibujo": {"anunciante": "Step DG (México)", "enlace": "https://www.facebook.com/ads/library/?id=4656288027980148",
                    "dato": "Activo desde el 20-oct-2026: «Donde hoy ves un terreno, nosotros vemos un desarrollo», manos sobre el pasto y el edificio dibujado en línea."},
    "quillay": {"anunciante": "Quillay inmobiliario (Chile)", "enlace": "https://www.facebook.com/ads/library/?id=1128114806338117",
                "dato": "Activo desde el 22-oct-2026: «Tú conoces el valor de tu tierra. Nosotros sabemos cómo transformarla en un proyecto… sin que tengas que hacer nada», a WhatsApp."},
}

# De dónde sale cada promesa (texto que ya existe en el sistema).
ORIGEN = {
    "aporte": "Sitio 321 y /cargotectura: «Tu terreno entra como aporte al proyecto. Nosotros lo desarrollamos; tú participas de lo que produce» · «321 diseña, construye y opera. La forma de participar se define con los números de tu lote».",
    "revision": "Plantilla crm321_aporte_d3_viabilidad: «qué se puede construir… usos, alturas y edificabilidad según la normativa de Quito. Con la ubicación o la clave catastral te lo reviso sin costo».",
    "datos": "Respuesta del agente a «Te cuento ahora» (scripts/sembrar-recursos-texto.mts): «¿Dónde está el terreno, de qué tamaño es y está a tu nombre con las escrituras al día? Con eso te digo con honestidad si encaja para un desarrollo».",
    "esquemas": "Plantilla crm321_aporte_d14_esquemas: «aporte con participación, permuta por unidades o venta. Cada una conviene según el caso».",
    "metodo": "Ficha de marca 321 y sitio: «primero se vende, después se construye»; método de Byron (src/lib/pagina/base.ts): la obra arranca con el proyecto validado en planos.",
    "byron": "Byron, 12-nov-2026 (vía la sesión madre): «porcentaje, unidades o ambos. hay que negociar» · «para desarrollo inmobiliario: quito y valles» · «tamaño mínimo: 600 m2» · «lo del terreno con construcción entra a análisis de demolición» · «aportante calificado además debe decir el precio deseado por su terreno» · «321 gestiona todo» · «tres salidas para dueños, siempre fideicomiso».",
    "depende": "Plantilla crm321_aporte_d1_tu_terreno: «Aportarlo a un desarrollo puede darte más que venderlo, pero depende de la zona, el tamaño y el tipo de proyecto».",
}


def b64(p: Path) -> str:
    tipo = "image/png" if p.suffix == ".png" else "image/webp" if p.suffix == ".webp" else "image/jpeg"
    return f"data:{tipo};base64," + base64.b64encode(p.read_bytes()).decode()


def foto(k: str) -> str:
    return b64(FOTOS / FOTO[k][0])


def base(cuerpo: str, css: str) -> str:
    return f"""<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{FUENTES}">
<style>*{{margin:0;padding:0;box-sizing:border-box}}html,body{{width:1080px;height:1350px;overflow:hidden;position:relative}}
.serif{{font-family:'Instrument Serif',serif}}.sans{{font-family:'Bricolage Grotesque',sans-serif}}.mono{{font-family:'DM Mono',monospace}}
.rot{{position:absolute;font-family:'DM Mono',monospace;font-size:15px;letter-spacing:.04em}}
{css}</style></head><body>{cuerpo}</body></html>"""


def marca(color: str = CREMA, emblema: str = "blanco") -> str:
    img = RAIZ / ("public/brand/emblema-321-blanco.png" if emblema == "blanco" else "public/brand/icono-321.png")
    return (f'<div class="firma" style="display:flex;align-items:center;gap:14px;color:{color}">'
            f'<img src="{b64(img)}" style="width:46px;height:46px;border-radius:10px">'
            f'<div class="sans" style="font-size:20px;line-height:1.1;font-weight:600">321 Soluciones Inmobiliarias'
            f'<div class="mono" style="font-size:15px;font-weight:400;opacity:.75">@tresdosuno.inmo</div></div></div>')


def boton(palabra: str, fondo: str = CREMA, letra: str = TINTA) -> str:
    return (f'<div class="sans" style="display:inline-flex;flex-direction:column;gap:4px;background:{fondo};color:{letra};'
            f'border-radius:18px;padding:20px 30px"><span style="font-size:34px;font-weight:800">Escribe {palabra}</span>'
            f'<span style="font-size:21px;opacity:.8">por WhatsApp · {WA}</span></div>')


def limpiar_retro() -> None:
    """La cabina de la retroexcavadora trae pintado el teléfono de su dueño: se difumina (no es de 321)."""
    from PIL import Image, ImageFilter
    p = FOTOS / FOTO["retro"][0]
    marca_hecha = FOTOS / ".retro-limpia"
    if marca_hecha.exists():
        return
    im = Image.open(p).convert("RGB")
    w, h = im.size
    caja = (int(w * 375 / 1152), int(h * 603 / 2048), int(w * 518 / 1152), int(h * 652 / 2048))
    im.paste(im.crop(caja).filter(ImageFilter.GaussianBlur(14)), caja)
    im.save(p, quality=92)
    marca_hecha.write_text("ok")


# ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
def ap_socio() -> dict:
    cuerpo = f"""<div class="f"></div><div class="v"></div><div class="top">{marca()}</div>
<div class="b"><div class="k mono">PARA DUEÑOS DE TERRENO · QUITO Y VALLES</div>
<div class="t serif">Aporta tu terreno.<br><i>Nosotros, el proyecto.</i></div>
<div class="p sans">321 lo diseña, lo construye y lo vende.<br>Terrenos desde 600 m². Siempre con fideicomiso.</div>{boton("APORTE")}</div>
<div class="rot" style="right:24px;bottom:18px;color:#fff;opacity:.6">foto real · visita a un terreno</div>"""
    css = f""".f{{position:absolute;inset:0;background:url({foto("valle")}) center 34%/cover}}
.v{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,16,.35) 0,rgba(20,18,16,0) 22%,rgba(20,18,16,0) 42%,rgba(20,18,16,.93) 78%)}}
.top{{position:absolute;left:64px;top:56px}}.b{{position:absolute;left:64px;right:64px;bottom:70px;color:{CREMA}}}
.k{{font-size:20px;letter-spacing:.14em;color:#e9b48f}}.t{{font-size:112px;line-height:.98;margin-top:12px}}.t i{{color:#e9b48f}}
.p{{font-size:32px;line-height:1.3;margin:22px 0 30px;opacity:.95}}"""
    return {"html": base(cuerpo, css), "angulo": "Asociación: tú el terreno, nosotros el desarrollo", "diseno": "Foto a sangre con titular serif abajo",
            "foto": "valle", "ref": "moncap", "palabra": "APORTE", "origen": ["aporte", "byron"],
            "titulo": "Aporta tu terreno a un proyecto de 321",
            "texto": ("¿Tienes un terreno en Quito o en los valles y no quieres simplemente venderlo? Puede entrar como aporte a un proyecto de 321: "
                      "nosotros lo diseñamos, lo construimos y lo vendemos, y gestionamos todo, permisos incluidos.\n\nTú puedes recibir unidades terminadas, un porcentaje de las ventas o las dos cosas. "
                      "Se define con el avalúo y con el precio que esperas por tu terreno, y siempre se hace con fideicomiso.\n\nBuscamos terrenos "
                      "desde 600 m², con escrituras al día. Escríbenos APORTE por WhatsApp y cuéntanos dónde está y de qué tamaño es."),
            "promete": "Que su terreno puede entrar como aporte, que 321 diseña, construye, vende y gestiona todo, y que se hace con fideicomiso. No promete porcentaje, plazo ni que su terreno será aceptado."}


def ap_potencial() -> dict:
    cuerpo = f"""<div class="f"></div><div class="rot" style="right:24px;top:660px;color:#fff;opacity:.7">foto real</div>
<div class="b"><div class="chip mono">REVISIÓN SIN COSTO · QUITO Y VALLES</div>
<div class="t sans">Antes de vender tu terreno, mira qué se puede construir en él.</div><div class="s sans">Terrenos desde 600 m².</div>
<div class="fila">{boton("POTENCIAL", TINTA, CREMA)}{marca(TINTA, "icono")}</div></div>"""
    css = f"""body{{background:{CREMA}}}.f{{position:absolute;left:0;top:0;width:1080px;height:700px;background:url({foto("via")}) center 62%/cover}}
.b{{position:absolute;left:64px;right:64px;top:744px;color:{TINTA}}}.chip{{display:inline-block;background:{MADERA};color:#fff;font-size:20px;letter-spacing:.08em;padding:10px 16px;border-radius:8px}}
.t{{font-size:74px;font-weight:800;line-height:1.02;letter-spacing:-.02em;margin-top:22px}}
.s{{font-size:30px;margin-top:20px;opacity:.85}}
.fila{{position:absolute;left:0;right:0;top:470px;display:flex;justify-content:space-between;align-items:center}}"""
    return {"html": base(cuerpo, css), "angulo": "Antes de vender, conoce el potencial", "diseno": "Foto arriba y bloque claro con titular grueso",
            "foto": "via", "ref": "u360", "palabra": "POTENCIAL", "origen": ["revision", "depende", "byron"],
            "titulo": "Antes de vender, mira qué se puede construir",
            "texto": ("Lo que vale un terreno depende de lo que se puede construir en él: usos, alturas y edificabilidad según la normativa.\n\n"
                      "Si está en Quito o en los valles y tiene desde 600 m², lo revisamos sin costo con la ubicación o la clave catastral. Con eso se "
                      "ve si te conviene venderlo o aportarlo a un proyecto de 321, siempre con fideicomiso.\n\nEscríbenos POTENCIAL por WhatsApp y "
                      "envíanos la ubicación."),
            "promete": "Una revisión sin costo de qué se puede construir (Quito y valles; la consulta de normativa que existe es la de Quito). No promete un avalúo ni un precio."}


def ap_parado() -> dict:
    cuerpo = f"""<div class="f"></div><div class="top">{marca(TINTA, "icono")}</div>
<div class="t serif">¿Lo heredaste o lo tienes <i>guardado hace años?</i></div>
<div class="c"><div class="p sans">Ese terreno puede entrar a un proyecto inmobiliario sin que lo vendas. En Quito y valles, desde 600 m², siempre con fideicomiso.</div>{boton("PARADO", TINTA, CREMA)}</div>
<div class="rot" style="right:24px;bottom:16px;color:#fff;opacity:.75">foto real</div>"""
    css = f""".f{{position:absolute;inset:0;background:url({foto("pasto")}) left top/118% auto}}
.top{{position:absolute;left:64px;top:56px}}.t{{position:absolute;left:64px;right:80px;top:150px;font-size:108px;line-height:.98;color:{TINTA}}}.t i{{color:{MADERA}}}
.c{{position:absolute;left:44px;right:44px;bottom:60px;background:{CREMA};border-radius:28px;padding:36px 40px 40px;color:{TINTA}}}
.p{{font-size:31px;line-height:1.3;margin-bottom:26px}}"""
    return {"html": base(cuerpo, css), "angulo": "Terreno heredado o guardado", "diseno": "Titular sobre el cielo y tarjeta clara abajo",
            "foto": "pasto", "ref": "step_herencia", "palabra": "PARADO", "origen": ["aporte", "datos", "byron"],
            "titulo": "¿Tienes un terreno guardado hace años?",
            "texto": ("Una herencia, una inversión de hace tiempo o un lote que nunca se usó. Si no quieres venderlo, hay otra salida: que entre "
                      "como aporte a un proyecto inmobiliario de 321. Recibes unidades terminadas, un porcentaje de las ventas o las dos cosas, siempre con fideicomiso.\n\nNo todos los terrenos encajan: "
                      "buscamos en Quito y los valles, desde 600 m² y con escrituras al día. Si tiene una construcción, también lo analizamos.\n\n"
                      "Escríbenos PARADO por WhatsApp y te decimos con honestidad si el tuyo encaja."),
            "promete": "Una respuesta honesta sobre si el terreno encaja. Dice de frente que no todos encajan."}


def ap_byron() -> dict:
    # Recorte medido sobre la foto (1152 × 2048): x 180–1152, y 510–1419 → Byron entero (cabeza en y≈545, pies en y≈1385) y fuera el letrero
    # del barrio que está a la izquierda (nombra el lugar y no es de 321).
    esc = 1080 / 972
    cuerpo = f"""<div class="f"><img src="{foto("byron")}" style="position:absolute;width:{1152 * esc:.0f}px;left:{-180 * esc:.0f}px;top:{-510 * esc:.0f}px"></div>
<div class="b"><div class="t serif">Primero vendemos.<br><i>Después construimos.</i></div>
<div class="fila">{boton("SOCIO")}<div class="p sans">Tu terreno entra como aporte,<br>siempre con fideicomiso.</div></div></div>
<div class="rot" style="right:24px;top:980px;color:#fff;opacity:.8">Byron Cujano, CEO de 321 · foto real</div>"""
    css = f"""body{{background:{TINTA}}}.f{{position:absolute;left:0;top:0;width:1080px;height:1010px;overflow:hidden}}
.b{{position:absolute;left:64px;right:64px;top:1030px;color:{CREMA}}}.t{{font-size:72px;line-height:.98}}.t i{{color:#e9b48f}}
.p{{font-size:24px;line-height:1.3;text-align:right;opacity:.9}}.fila{{display:flex;justify-content:space-between;align-items:center;margin-top:22px}}"""
    return {"html": base(cuerpo, css), "angulo": "Byron de frente: el método", "diseno": "Foto de Byron entero arriba, texto en bloque oscuro abajo",
            "foto": "byron", "ref": "quillay", "palabra": "SOCIO", "origen": ["metodo", "aporte", "byron"],
            "titulo": "Primero vendemos, después construimos",
            "texto": ("Soy Byron Cujano, de 321 Soluciones Inmobiliarias. Desarrollamos proyectos con un método: primero vendemos en planos, "
                      "después construimos.\n\nSi tienes un terreno en Quito o en los valles, desde 600 m², puede entrar como aporte: nosotros "
                      "diseñamos, construimos, vendemos y gestionamos todo. Tú recibes unidades terminadas, un porcentaje de las ventas o las dos cosas, siempre con fideicomiso.\n\nEscríbenos SOCIO por "
                      "WhatsApp y cuéntanos dónde está tu terreno."),
            "promete": "El método de 321 (vender en planos antes de construir). El texto está en primera persona: Byron debe aprobarlo como suyo."}


def ap_califica() -> dict:
    filas = "".join(f'<div class="fl"><span class="n mono">{n}</span><span class="q sans">{q}</span><span class="cj"></span></div>'
                    for n, q in [("01", "En Quito o los valles"), ("02", "Desde 600 m²"), ("03", "Escrituras al día y a tu nombre"), ("04", "El precio que esperas por él")])
    cuerpo = f"""<div class="top">{marca(TINTA, "icono")}<div class="mono fx">FICHA · TERRENO PARA DESARROLLO</div></div>
<div class="t serif">¿Tu terreno<br><i>califica?</i></div><div class="f"></div><div class="rot" style="right:64px;top:548px;color:{TINTA};opacity:.6">foto real</div>
<div class="l">{filas}</div>
<div class="p sans">Con esos cuatro datos te decimos con honestidad si encaja. Si tiene una construcción, también lo analizamos.</div>
<div class="bt">{boton("CALIFICA", TINTA, CREMA)}</div>"""
    css = f"""body{{background:{CREMA};color:{TINTA}}}.top{{position:absolute;left:64px;right:64px;top:56px;display:flex;justify-content:space-between;align-items:center}}
.fx{{font-size:17px;letter-spacing:.12em;opacity:.7}}.t{{position:absolute;left:64px;top:170px;font-size:138px;line-height:.92}}.t i{{color:{MADERA}}}
.f{{position:absolute;right:64px;top:170px;width:330px;height:370px;border-radius:18px;background:url({foto("limpio")}) center 70%/cover}}
.l{{position:absolute;left:64px;right:64px;top:590px;border-top:3px solid {TINTA}}}
.fl{{display:flex;align-items:center;gap:26px;padding:20px 0;border-bottom:2px solid rgba(20,18,16,.25)}}.n{{font-size:24px;color:{MADERA}}}
.q{{font-size:42px;font-weight:700;flex:1;letter-spacing:-.01em}}.cj{{width:44px;height:44px;border:3px solid {TINTA};border-radius:8px}}
.p{{position:absolute;left:64px;right:64px;top:1024px;font-size:30px;line-height:1.3}}.bt{{position:absolute;left:64px;bottom:64px}}"""
    return {"html": base(cuerpo, css), "angulo": "Requisitos claros: cuatro datos", "diseno": "Ficha técnica en papel claro, con casillas",
            "foto": "limpio", "ref": "puntodestino", "palabra": "CALIFICA", "origen": ["datos", "byron"],
            "titulo": "¿Tu terreno califica para un desarrollo?",
            "texto": ("Para saber si un terreno sirve para un proyecto de 321 hacen falta cuatro datos:\n\n1. Dónde está: buscamos en Quito y los "
                      "valles.\n2. De qué tamaño es: desde 600 m².\n3. Si está a tu nombre, con las escrituras al día.\n4. Cuánto esperas por "
                      "él.\n\nSi tiene una construcción, también lo analizamos. Con eso te decimos con honestidad si encaja y cómo podrías "
                      "participar: unidades terminadas, un porcentaje de las ventas o las dos cosas, siempre con fideicomiso.\n\nEscríbenos CALIFICA por WhatsApp con esos cuatro datos."),
            "promete": "Una respuesta honesta con cuatro datos. Lleva escritos los requisitos que dio Byron: Quito y valles, desde 600 m², escrituras al día y el precio que espera."}


def ap_opciones() -> dict:
    ops = "".join(f'<div class="o"><div class="n mono">{n}</div><div class="a sans">{a}</div><div class="s sans">{s}</div></div>'
                  for n, a, s in [("01", "Unidades", "terminadas"), ("02", "Porcentaje", "de las ventas"), ("03", "Mixto", "unidades y porcentaje")])
    cuerpo = f"""<div class="f"></div><div class="rot" style="right:24px;top:392px;color:#fff;opacity:.7">foto real</div>
<div class="t sans">Vender no es la única salida.</div><div class="os">{ops}</div>
<div class="p sans">Siempre con fideicomiso. Cuál y cuánto se define con el avalúo y el precio que esperas.</div>
<div class="fila">{boton("OPCIONES")}{marca()}</div>"""
    css = f"""body{{background:{TINTA};color:{CREMA}}}.f{{position:absolute;left:0;top:0;width:1080px;height:430px;background:url({foto("estructura")}) center 42%/cover}}
.t{{position:absolute;left:64px;right:64px;top:476px;font-size:96px;font-weight:800;line-height:.98;letter-spacing:-.025em}}
.os{{position:absolute;left:64px;right:64px;top:720px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px}}
.o{{border-top:4px solid {MADERA};padding-top:16px}}.n{{font-size:20px;color:#e9b48f}}.a{{font-size:48px;font-weight:700;margin-top:6px}}.s{{font-size:25px;opacity:.8}}
.p{{position:absolute;left:64px;right:64px;top:960px;font-size:31px;line-height:1.3;opacity:.92}}
.fila{{position:absolute;left:64px;right:64px;bottom:64px;display:flex;justify-content:space-between;align-items:center}}"""
    return {"html": base(cuerpo, css), "angulo": "Tres salidas, siempre con fideicomiso", "diseno": "Cartel oscuro tipográfico con franja de foto",
            "foto": "estructura", "ref": "brocksa", "ref2": "korn", "palabra": "OPCIONES", "origen": ["byron"],
            "titulo": "Tres salidas para el dueño de un terreno",
            "texto": ("Si tienes un terreno, venderlo no es la única salida. Al aportarlo a un proyecto de 321 hay tres:\n\n· Unidades terminadas "
                      "del proyecto.\n· Un porcentaje de las ventas.\n· Mixto: unidades y porcentaje.\n\nCuál y cuánto se define con el avalúo y "
                      "con el precio que esperas por tu terreno. Siempre se hace con fideicomiso.\n\nBuscamos terrenos en Quito y los valles, "
                      "desde 600 m². Escríbenos OPCIONES por WhatsApp y cuéntanos dónde está el tuyo."),
            "promete": "Que hay tres salidas (unidades, porcentaje de las ventas o mixto) y que siempre se hace con fideicomiso. No dice cuánto: se define con el avalúo y el precio que el dueño espera."}


def ap_equipo() -> dict:
    cuerpo = f"""<div class="f"></div><div class="v"></div><div class="top">{marca()}</div>
<div class="rot" style="right:24px;top:960px;color:#fff;opacity:.75">foto real · inicio de obra</div>
<div class="b"><div class="t sans">Tú pones el terreno.<br>La obra la pone nuestro equipo.</div>
<div class="fila">{boton("OBRA")}<div class="s sans">Diseño, permisos,<br>construcción y venta: 321.</div></div></div>"""
    css = f""".f{{position:absolute;left:0;top:0;width:1080px;height:1000px;background:url({foto("retro")}) center 55%/cover}}
.v{{position:absolute;left:0;top:0;width:1080px;height:260px;background:linear-gradient(180deg,rgba(20,18,16,.6),rgba(20,18,16,0))}}
.top{{position:absolute;left:64px;top:56px}}.b{{position:absolute;left:0;right:0;top:1000px;bottom:0;background:{MADERA};color:#fff;padding:38px 64px 0}}
.t{{font-size:62px;font-weight:800;line-height:1.04;letter-spacing:-.02em}}.fila{{display:flex;justify-content:space-between;align-items:center;margin-top:26px}}
.s{{font-size:25px;line-height:1.25;text-align:right;opacity:.95}}"""
    return {"html": base(cuerpo, css), "angulo": "La obra la hace el equipo de 321", "diseno": "Foto de obra con barra inferior de color",
            "foto": "retro", "ref": "step_aporta", "palabra": "OBRA", "origen": ["aporte", "byron"],
            "titulo": "Tú pones el terreno, nosotros la obra",
            "texto": ("Desarrollar un terreno pide diseño, permisos, construcción y venta. Si tú tienes el terreno, todo eso lo gestiona 321.\n\n"
                      "Tu terreno entra al proyecto como aporte, siempre con fideicomiso, y recibes unidades terminadas, un porcentaje de las ventas o las dos cosas.\n\nBuscamos en Quito y los valles, "
                      "desde 600 m². Escríbenos OBRA por WhatsApp y cuéntanos dónde está y de qué tamaño es."),
            "promete": "Que 321 gestiona todo: diseño, permisos, construcción y venta (confirmado por Byron el 12-nov: «321 gestiona todo»)."}


def ap_dibujo() -> dict:
    # Edificio dibujado en línea sobre el cielo (cinco plantas): es un dibujo, no un proyecto. Base en la línea del terreno (y≈800).
    pisos = "".join(f'<line x1="250" y1="{y}" x2="690" y2="{y}"/>' for y in (420, 515, 610, 705))
    vent = "".join(f'<rect x="{x}" y="{y}" width="52" height="46"/>' for y in (350, 445, 540, 635) for x in (290, 380, 470, 560, 610))
    svg = (f'<svg class="d" viewBox="0 0 1080 1350" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round">'
           f'<rect x="250" y="325" width="440" height="475"/><path d="M690 325l110 46v429H690"/>{pisos}'
           f'<g stroke-width="2.5" opacity=".9">{vent}</g><path d="M800 466h-110M800 561h-110M800 656h-110M800 751h-110" stroke-width="2.5"/>'
           f'<path d="M250 325v-34h170v34" stroke-dasharray="10 9"/><rect x="430" y="728" width="80" height="72"/>'
           f'<path d="M150 800h780" stroke-dasharray="14 10" stroke-width="2.5"/></svg>')
    cuerpo = f"""<div class="f"></div><div class="v"></div>{svg}<div class="top">{marca()}</div>
<div class="t serif">Donde hoy hay un terreno,<br><i>puede haber un proyecto.</i></div>
<div class="b"><div class="p sans">Revisamos qué se puede construir en el tuyo. Si encaja, entra como aporte, con fideicomiso, y 321 lo desarrolla.</div>{boton("PROYECTO")}</div>
<div class="rot" style="right:24px;bottom:18px;color:#fff;opacity:.7">dibujo sobre foto real · no es un proyecto aprobado</div>"""
    css = f""".f{{position:absolute;inset:0;background:url({foto("huellas")}) center top/cover}}
.v{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,16,.55) 0,rgba(20,18,16,.05) 30%,rgba(20,18,16,0) 58%,rgba(20,18,16,.92) 82%)}}
.d{{position:absolute;inset:0;width:1080px;height:1350px}}.top{{position:absolute;left:64px;top:52px}}
.t{{position:absolute;left:64px;right:40px;top:132px;font-size:78px;line-height:1;color:#fff}}.t i{{color:#f3c9a8}}
.b{{position:absolute;left:64px;right:64px;bottom:64px;color:{CREMA}}}.p{{font-size:31px;line-height:1.3;margin-bottom:26px}}"""
    return {"html": base(cuerpo, css), "angulo": "Ver el proyecto donde hoy hay tierra", "diseno": "Foto real con un edificio dibujado en línea encima",
            "foto": "huellas", "ref": "step_dibujo", "palabra": "PROYECTO", "origen": ["revision", "aporte", "byron"],
            "titulo": "Donde hoy hay un terreno puede haber un proyecto",
            "texto": ("Un terreno vacío también es un proyecto que todavía no se ha dibujado.\n\nSi está en Quito o en los valles y tiene desde "
                      "600 m², revisamos qué se puede construir según la normativa. Si encaja, entra como aporte con fideicomiso: 321 lo diseña, lo "
                      "construye y lo vende, y tú recibes unidades terminadas, un porcentaje de las ventas o las dos cosas.\n\nEscríbenos PROYECTO por WhatsApp y envíanos la ubicación."),
            "promete": "Revisar qué se puede construir. El edificio es un dibujo y la pieza lo dice; no representa una obra de 321 ni lo que se haría en su lote."}


PIEZAS = [("AP-01", "ap-socio", ap_socio), ("AP-02", "ap-potencial", ap_potencial), ("AP-03", "ap-parado", ap_parado),
          ("AP-04", "ap-byron", ap_byron), ("AP-05", "ap-califica", ap_califica), ("AP-06", "ap-opciones", ap_opciones),
          ("AP-07", "ap-equipo", ap_equipo), ("AP-08", "ap-dibujo", ap_dibujo)]


def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--solo")
    x = a.parse_args()
    SALIDA.mkdir(exist_ok=True)
    limpiar_retro()
    from playwright.sync_api import sync_playwright
    ruta = AQUI / "aportantes.json"
    previo = {p["id"]: p for p in json.loads(ruta.read_text(encoding="utf-8"))} if ruta.exists() else {}
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel="chrome")
        pag = nav.new_page(viewport={"width": 1080, "height": 1350})
        for codigo, pid, f in PIEZAS:
            if x.solo and x.solo != pid:
                continue
            p = f()
            pag.set_content(p.pop("html"), wait_until="networkidle")
            pag.evaluate("document.fonts.ready")
            pag.screenshot(path=str(SALIDA / f"{pid}.jpg"), type="jpeg", quality=90)
            k = p.pop("foto")
            refs = [REF[p.pop("ref")]] + ([REF[p.pop("ref2")]] if "ref2" in p else [])
            previo[pid] = {**previo.get(pid, {}), "codigo": codigo, "id": pid, "formato": "foto 4:5", "archivo": f"salida/{pid}.jpg", **p,
                           "origen": [ORIGEN[o] for o in p["origen"]], "referente": refs[0], "referentes": refs,
                           "foto": {"archivo": FOTO[k][0], "huella": FOTO[k][0][:12], "muestra": FOTO[k][1]}}
            print("ok", codigo, pid)
        nav.close()
    orden = [pid for _, pid, _ in PIEZAS]
    ruta.write_text(json.dumps([previo[i] for i in orden if i in previo], ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
