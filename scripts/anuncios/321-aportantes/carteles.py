"""Aportantes de terreno · tanda v2 (Byron, 2026-11-12, tras rechazar AP-01 a AP-08: «están blandas, tibias, a medias, necesito personalidad,
debe ser woow… el objetivo es que vendan, filtrar desde el creativo»).

Seis carteles 4:5 (1080 × 1350). Vara: titular gigante que ocupa media pieza y se lee en un celular chico; una situación que el dueño
reconoce (plata, familia, miedo), no un tema (docs/handoff/marketing-ganchos-portadas.md, reglas 1–4, 7 y 9); voz de Byron; foto que dice lo
mismo que el texto, sin cortar personas; y en TODAS la franja de filtro «Desde 600 m² · Quito y valles · Escrituras al día».
Cero cifras de lo que recibe el dueño. El reel (PROYECTO) y el carrusel (POTENCIAL) los hacen las fábricas del CRM: `encargar.py`.
Letra gigante: Archivo Black, como la ola 4 de Black Friday que Byron aprobó (`scripts/anuncios/321/ola4`, solo se miró; no se toca).

Uso: C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321-aportantes/carteles.py [--solo ap2-socio]
Salida: salida/<id>.jpg y aportantes-v2.json.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import creativos as v1  # misma carpeta: fotos del banco, firma y fuentes

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI / "salida"
NEGRO, HUESO, AMARILLO, ROJO = "#0d0c0b", "#f4efe7", "#ffd23f", "#e0301e"
WA = "+593 96 397 0078"
FILTRO = "DESDE 600 m² · QUITO Y VALLES · ESCRITURAS AL DÍA"
FUENTES = ("https://fonts.googleapis.com/css2?family=Archivo+Black&family=Bricolage+Grotesque:opsz,wght@12..96,400..800"
           "&family=DM+Mono:wght@400;500&display=block")
SALIDAS3 = "unidades terminadas, un porcentaje de las ventas o las dos cosas"
ORIGEN = {
    "byron": v1.ORIGEN["byron"],
    "fideicomiso": "Byron, 12-nov-2026: «tres salidas para dueños, siempre fideicomiso». La frase «no pasa a nombre de 321: entra a un fideicomiso que administra una fiduciaria» describe cómo funciona un fideicomiso mercantil en Ecuador; Byron la confirma antes de publicar.",
    "gestiona": "Byron, 12-nov-2026: «321 gestiona todo» (diseño, permisos, obra y ventas).",
    "heredado": "Orgánico de 321: «Departamento heredado: dividirlo en suites en vez de pelear» alcanzó 4,3 veces la mediana de la cuenta (docs/handoff/marketing-ganchos-portadas.md, 8-nov).",
}
REF = v1.REF


def base(cuerpo: str, css: str) -> str:
    return f"""<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{FUENTES}">
<style>*{{margin:0;padding:0;box-sizing:border-box}}html,body{{width:1080px;height:1350px;overflow:hidden;position:relative}}
.g{{font-family:'Archivo Black',sans-serif;text-transform:uppercase;letter-spacing:-.02em;line-height:.9;white-space:nowrap}}
.sans{{font-family:'Bricolage Grotesque',sans-serif}}.mono{{font-family:'DM Mono',monospace}}
.filtro{{position:absolute;left:0;right:0;bottom:0;height:92px;display:flex;align-items:center;justify-content:center;
 font-family:'Archivo Black',sans-serif;font-size:31px;letter-spacing:.01em;white-space:nowrap}}
.cta{{position:absolute;left:48px;right:48px;bottom:116px;display:flex;justify-content:space-between;align-items:center;gap:20px}}
.bot{{display:inline-flex;flex-direction:column;gap:2px;border-radius:18px;padding:18px 28px;font-family:'Bricolage Grotesque',sans-serif}}
.bot b{{font-family:'Archivo Black',sans-serif;font-weight:400;font-size:40px;line-height:1.05}}.bot span{{font-size:23px;font-weight:600}}
.rot{{position:absolute;font-family:'DM Mono',monospace;font-size:15px}}
{css}</style></head><body>{cuerpo}</body></html>"""


def filtro(fondo: str = AMARILLO, letra: str = NEGRO) -> str:
    return f'<div class="filtro" style="background:{fondo};color:{letra}">{FILTRO}</div>'


def boton(palabra: str, fondo: str = AMARILLO, letra: str = NEGRO) -> str:
    return f'<div class="bot" style="background:{fondo};color:{letra}"><b>ESCRIBE {palabra}</b><span>por WhatsApp · {WA}</span></div>'


def cta(palabra: str, firma: str, fondo: str = AMARILLO, letra: str = NEGRO) -> str:
    return f'<div class="cta">{boton(palabra, fondo, letra)}{firma}</div>'


# ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
def ap2_socio() -> dict:
    # Byron entero y sin nada encima: columna derecha de 500 × 700 px. Recorte medido en la foto (1152 × 2048): cabeza y≈545, pies y≈1385.
    esc = 700 / 880                     # se muestran 880 px de alto de la foto (y 520–1400)
    cuerpo = f"""<div class="t g">No compro<br>tu terreno.<br><em>Te hago<br>socio.</em></div>
<div class="f"><img src="{v1.foto("byron")}" style="position:absolute;width:{1152 * esc:.0f}px;left:{-175 * esc:.0f}px;top:{-520 * esc:.0f}px"></div>
<div class="rot" style="right:22px;top:1128px;color:#fff;opacity:.85">Byron Cujano, CEO de 321 · foto real</div>
<div class="p sans">Tú pones el terreno.<br><b>321 pone diseño, permisos, obra y ventas.</b><br>Todo dentro de un fideicomiso.</div>
<div class="b">{boton("SOCIO")}</div><div class="fm">{v1.marca(HUESO)}</div>{filtro()}"""
    css = f"""body{{background:{NEGRO};color:{HUESO}}}.t{{position:absolute;left:44px;top:34px;font-size:136px}}.t em{{font-style:normal;color:{AMARILLO}}}
.f{{position:absolute;right:0;top:458px;width:520px;height:700px;overflow:hidden}}
.p{{position:absolute;left:48px;top:596px;width:480px;font-size:35px;line-height:1.22}}.p b{{color:{AMARILLO};font-weight:700}}
.b{{position:absolute;left:48px;top:900px}}.fm{{position:absolute;left:48px;top:1070px}}.fm .firma{{transform:scale(.92);transform-origin:left top}}"""
    return {"html": base(cuerpo, css), "concepto": "No compro tu terreno. Te hago socio.", "foto": "byron", "ref": "moncap", "palabra": "SOCIO",
            "origen": ["byron", "gestiona", "fideicomiso"], "titulo": "No compro tu terreno. Te hago socio.",
            "texto": ("No compro tu terreno. Te hago socio.\n\nSoy Byron Cujano, de 321. Tú pones el terreno; nosotros ponemos diseño, permisos, obra y ventas. "
                      f"Tú recibes {SALIDAS3}. Todo dentro de un fideicomiso.\n\nSolo terrenos desde 600 m², en Quito o los valles, con escrituras al día. "
                      "Si el tuyo cumple, escríbeme SOCIO por WhatsApp y dime dónde está."),
            "promete": "Ser socio del proyecto en vez de vender: 321 pone diseño, permisos, obra y ventas, dentro de un fideicomiso. Sin cifras. Habla Byron en primera persona."}


def ap2_parado() -> dict:
    cuerpo = f"""<div class="f"></div><div class="v"></div>
<div class="t g"><span>¿Cuántos años<br>pagando</span><em>predial</em><span>por un terreno<br>vacío?</span></div>
<div class="p sans">Ese terreno puede entrar a un proyecto<br><b>sin que lo vendas.</b></div>
<div class="rot" style="right:22px;top:960px;color:#fff;opacity:.8">foto real</div>
{cta("PARADO", v1.marca(HUESO))}{filtro()}"""
    css = f"""body{{background:{NEGRO};color:#fff}}.f{{position:absolute;left:0;top:0;width:1080px;height:1258px;background:url({v1.foto("via")}) 70% 100%/cover}}
.v{{position:absolute;left:0;top:0;width:1080px;height:1258px;background:linear-gradient(180deg,rgba(13,12,11,.96) 0,rgba(13,12,11,.93) 44%,rgba(13,12,11,.1) 58%,rgba(13,12,11,0) 72%,rgba(13,12,11,.92) 90%)}}
.t{{position:absolute;left:44px;top:36px;font-size:92px}}.t span{{display:block}}.t em{{display:inline-block;font-style:normal;font-size:196px;line-height:.86;background:{AMARILLO};color:{NEGRO};padding:14px 18px 8px;margin:12px 0 14px -6px}}
.p{{position:absolute;left:48px;top:1010px;font-size:40px;line-height:1.15;font-weight:600;text-shadow:0 2px 14px rgba(0,0,0,.8)}}.p b{{color:{AMARILLO}}}"""
    return {"html": base(cuerpo, css), "concepto": "¿Cuántos años llevas pagando predial por un terreno vacío?", "foto": "via", "ref": "step_herencia", "palabra": "PARADO",
            "origen": ["byron", "heredado"], "titulo": "¿Cuántos años pagando predial por un terreno vacío?",
            "texto": ("¿Cuántos años llevas pagando predial por un terreno vacío? Cada año pagas por tenerlo y el terreno no te devuelve nada.\n\n"
                      f"Puede entrar a un proyecto de 321 sin que lo vendas: nosotros ponemos diseño, permisos, obra y ventas, y tú recibes {SALIDAS3}. "
                      "Siempre con fideicomiso.\n\nDesde 600 m², en Quito o los valles, con escrituras al día. Si tiene una construcción vieja, también lo "
                      "analizamos.\n\nEscríbenos PARADO por WhatsApp y cuéntanos dónde está."),
            "promete": "Que un terreno parado puede entrar a un proyecto sin venderlo. No dice cuánto paga de predial ni cuánto recibirá."}


def ap2_aporte() -> dict:
    cuerpo = f"""<div class="k mono">LA PREGUNTA QUE TODOS HACEN</div>
<div class="t g"><span>¿Y si aporto<br>mi terreno</span><em>y no me<br>pagan?</em></div>
<div class="r"><div class="r1 g">Buena pregunta.</div>
<div class="r2 sans">Por eso tu terreno <b>no pasa a nombre de 321:</b> entra a un <b>fideicomiso</b> que administra una fiduciaria.</div></div>
{cta("APORTE", v1.marca(HUESO), HUESO, NEGRO)}{filtro()}"""
    css = f"""body{{background:{HUESO};color:{NEGRO}}}.k{{position:absolute;left:50px;top:44px;font-size:22px;letter-spacing:.14em;color:{ROJO}}}
.t{{position:absolute;left:44px;top:84px;font-size:96px}}.t span{{display:block}}.t em{{display:block;font-style:normal;color:{ROJO};font-size:176px;line-height:.86;margin-top:10px}}
.r{{position:absolute;left:0;right:0;top:590px;bottom:0;background:{NEGRO};color:{HUESO};padding:44px 50px 0}}
.r1{{font-size:88px;color:{AMARILLO}}}.r2{{font-size:55px;line-height:1.14;margin-top:20px;font-weight:500}}.r2 b{{color:{AMARILLO};font-weight:800}}"""
    return {"html": base(cuerpo, css), "concepto": "¿Y si aporto mi terreno y no me pagan?", "foto": None, "ref": "quillay", "palabra": "APORTE",
            "origen": ["fideicomiso", "byron"], "titulo": "¿Y si aporto mi terreno y no me pagan?",
            "texto": ("«¿Y si aporto mi terreno y no me pagan?» Buena pregunta. Es la primera que hay que hacer.\n\nPor eso tu terreno no pasa a nombre de 321: "
                      "entra a un fideicomiso que administra una fiduciaria. Ahí se queda mientras se diseña, se vende y se construye el proyecto. "
                      f"Tú recibes {SALIDAS3}.\n\nDesde 600 m², en Quito o los valles, con escrituras al día.\n\nEscríbenos APORTE por WhatsApp y "
                      "pregunta todo lo que quieras antes de decidir."),
            "promete": "Que el terreno no pasa a nombre de 321 sino a un fideicomiso administrado por una fiduciaria. Redacción legal: Byron la confirma antes de publicar."}


def ap2_opciones() -> dict:
    ops = "".join(f'<div class="o"><span class="n mono">{n}</span><span class="a g">{a}</span></div>'
                  for n, a in [("01", "Unidades terminadas"), ("02", "Porcentaje de las ventas"), ("03", "Mixto")])
    cuerpo = f"""<div class="t g"><em>Te ofrecieron<br>menos de lo<br>que vale.</em><br>No firmes<br>todavía.</div>
<div class="os"><div class="s sans">Si lo aportas a un proyecto, tienes tres salidas:</div>{ops}<div class="fid sans">Siempre con fideicomiso.</div></div>
{cta("OPCIONES", v1.marca(HUESO))}{filtro()}"""
    css = f"""body{{background:{NEGRO};color:#fff}}.t{{position:absolute;left:44px;top:34px;font-size:106px}}.t em{{font-style:normal;color:{AMARILLO}}}
.s{{font-size:36px;font-weight:600;padding-bottom:16px}}
.os{{position:absolute;left:48px;right:48px;top:548px;display:flex;flex-direction:column}}
.o{{display:flex;align-items:baseline;gap:20px;border-top:3px solid #3a352f;padding:24px 0 18px}}.n{{font-size:24px;color:{AMARILLO}}}.a{{font-size:56px;line-height:1}}
.fid{{border-top:3px solid #3a352f;padding-top:22px;font-size:50px;font-weight:800;color:{AMARILLO}}}"""
    return {"html": base(cuerpo, css), "concepto": "Te ofrecieron menos de lo que vale. No firmes todavía.", "foto": None, "ref": "brocksa", "ref2": "korn", "palabra": "OPCIONES",
            "origen": ["byron", "fideicomiso"], "titulo": "Te ofrecieron menos de lo que vale. No firmes todavía.",
            "texto": ("Te ofrecieron menos de lo que vale. No firmes todavía.\n\nVender no es la única salida. Si aportas tu terreno a un proyecto de 321 tienes tres:\n"
                      "· Unidades terminadas.\n· Un porcentaje de las ventas.\n· Mixto.\n\nCuál y cuánto se define con el avalúo y con el precio que tú esperas. "
                      "Siempre con fideicomiso.\n\nDesde 600 m², en Quito o los valles, con escrituras al día.\n\nEscríbenos OPCIONES por WhatsApp antes de firmar."),
            "promete": "Tres salidas distintas a vender (unidades, porcentaje de las ventas o mixto), siempre con fideicomiso. No dice cuánto: se define con el avalúo y el precio que el dueño espera."}


def ap2_califica() -> dict:
    zonas = "".join(f"<span>{z}</span>" for z in ["Cumbayá", "Tumbaco", "Puembo", "Los Chillos", "Quito"])
    cuerpo = f"""<div class="t g">Buscamos terrenos<br>en Quito y los valles</div>
<div class="n g">+600<small>m²</small></div>
<div class="z g">{zonas}</div>
<div class="e sans">Con escrituras al día y a tu nombre.<b>Si mide menos, este<br>anuncio no es para ti.</b></div>
{cta("CALIFICA", v1.marca(NEGRO, "icono"), NEGRO, AMARILLO)}{filtro(NEGRO, AMARILLO)}"""
    css = f"""body{{background:{AMARILLO};color:{NEGRO}}}.t{{position:absolute;left:44px;top:40px;font-size:71px;line-height:.96}}
.n{{position:absolute;left:34px;top:190px;font-size:330px;letter-spacing:-.05em;line-height:.86}}.n small{{font-size:120px;letter-spacing:-.02em;margin-left:10px;text-transform:none}}
.z{{position:absolute;left:48px;right:40px;top:540px;display:flex;flex-wrap:wrap;gap:12px}}.z span{{background:{NEGRO};color:{AMARILLO};font-size:44px;padding:12px 20px 10px;line-height:1}}
.e{{position:absolute;left:50px;right:50px;top:800px;font-size:40px;line-height:1.2;font-weight:600}}.e b{{display:block;font-family:'Archivo Black';font-weight:400;font-size:66px;line-height:1;margin-top:18px;text-transform:uppercase;letter-spacing:-.02em}}"""
    return {"html": base(cuerpo, css), "concepto": "Buscamos terrenos en Quito y los valles: +600 m²", "foto": None, "ref": "puntodestino", "ref2": "korn", "palabra": "CALIFICA",
            "origen": ["byron"], "titulo": "Buscamos terrenos de más de 600 m² en Quito y los valles",
            "texto": ("Buscamos terrenos en Quito y los valles: Cumbayá, Tumbaco, Puembo, Los Chillos.\n\nRequisitos:\n· Más de 600 m².\n· Escrituras al día y a tu nombre.\n"
                      "· Que nos digas cuánto esperas por él.\n\nSi mide menos, este anuncio no es para ti. Si tiene una construcción, también lo analizamos.\n\n"
                      f"No lo compramos: entra como aporte a un proyecto de 321 y tú recibes {SALIDAS3}. Siempre con fideicomiso.\n\n"
                      "Escríbenos CALIFICA por WhatsApp con la ubicación y el tamaño."),
            "promete": "Nada más que el filtro: zona, tamaño mínimo y escrituras. Las zonas nombradas están dentro del radio de 35 km del conjunto (medido)."}


def ap2_obra() -> dict:
    cuerpo = f"""<div class="t g">Tu terreno<br>lleva años<br>esperando<br><em>esta máquina.</em></div>
<div class="f"></div><div class="rot" style="right:22px;top:1100px;color:#fff;opacity:.85">foto real · inicio de obra</div>
<div class="cta2">{boton("OBRA")}<div class="p sans">Tú pones el terreno.<br><b>La obra la pone 321.</b></div></div>{filtro()}"""
    css = f"""body{{background:{NEGRO};color:{HUESO}}}.t{{position:absolute;left:44px;top:34px;font-size:118px}}.t em{{font-style:normal;color:{AMARILLO}}}
.f{{position:absolute;left:0;top:478px;width:1080px;height:650px;background:url({v1.foto("retro")}) center 38%/cover}}
.cta2{{position:absolute;left:48px;right:48px;top:1140px;height:118px;display:flex;justify-content:space-between;align-items:center}}
.cta2 .bot{{padding:10px 24px}}.cta2 .bot b{{font-size:34px}}.cta2 .bot span{{font-size:20px}}
.p{{font-size:30px;line-height:1.15;text-align:right}}.p b{{color:{AMARILLO};font-weight:800}}"""
    return {"html": base(cuerpo, css), "concepto": "Tu terreno lleva años esperando esta máquina.", "foto": "retro", "ref": "step_aporta", "palabra": "OBRA",
            "origen": ["gestiona", "byron"], "titulo": "Tu terreno lleva años esperando esta máquina",
            "texto": ("Tu terreno lleva años esperando esta máquina.\n\nTú pones el terreno. La obra la pone 321: diseño, permisos, construcción y ventas. "
                      f"Entra como aporte a un proyecto, siempre con fideicomiso, y tú recibes {SALIDAS3}.\n\nDesde 600 m², en Quito o los valles, con "
                      "escrituras al día.\n\nEscríbenos OBRA por WhatsApp y cuéntanos dónde está."),
            "promete": "Que 321 pone la obra completa (diseño, permisos, construcción y ventas). La máquina es de un inicio de obra real."}


PIEZAS = [("AP2-01", "ap2-socio", ap2_socio), ("AP2-02", "ap2-parado", ap2_parado), ("AP2-04", "ap2-aporte", ap2_aporte),
          ("AP2-05", "ap2-opciones", ap2_opciones), ("AP2-06", "ap2-califica", ap2_califica), ("AP2-07", "ap2-obra", ap2_obra)]


def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--solo")
    x = a.parse_args()
    SALIDA.mkdir(exist_ok=True)
    v1.limpiar_retro()
    from playwright.sync_api import sync_playwright
    ruta = AQUI / "aportantes-v2.json"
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
            previo[pid] = {**previo.get(pid, {}), "codigo": codigo, "id": pid, "formato": "cartel 4:5", "archivo": f"salida/{pid}.jpg", **p,
                           "angulo": p["concepto"], "diseno": "Cartel de letra gigante con franja de filtro",
                           "origen": [ORIGEN[o] for o in p["origen"]], "referente": refs[0], "referentes": refs,
                           "foto": ({"archivo": v1.FOTO[k][0], "huella": v1.FOTO[k][0][:12], "muestra": v1.FOTO[k][1]} if k else None)}
            print("ok", codigo, pid)
        nav.close()
    orden = [pid for _, pid, _ in PIEZAS]
    ruta.write_text(json.dumps([previo[i] for i in orden if i in previo], ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
