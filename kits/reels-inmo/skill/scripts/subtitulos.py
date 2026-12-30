"""Subtítulos sincronizados con la voz: grupos de 2–3 palabras, palabra activa en el acento, sin pisarse entre grupos.

Uso:  python subtitulos.py voz.json [--acento "#FFD23F"] [--y 1190] [--salida subtitulos.html]
Escribe un fragmento con tres partes que pegas en tu index.html: el CSS, el `<div id="caps">` (dentro de la raíz) y el código de tiempos
(dentro de tu <script>, después de crear `tl` y antes de registrar el timeline).
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("voz")
    ap.add_argument("--acento", default="#FFD23F")
    ap.add_argument("--y", type=int, default=1190)
    ap.add_argument("--max-palabras", type=int, default=3)
    ap.add_argument("--sin", default="", help="ids de planos sin subtítulos, separados por coma")
    ap.add_argument("--salida", default="subtitulos.html")
    a = ap.parse_args()
    v = json.loads(Path(a.voz).read_text(encoding="utf-8"))
    omitir = {x.strip() for x in a.sin.split(",") if x.strip()}
    grupos: list[list[dict]] = []
    for e in v["escenas"]:
        if e["id"] in omitir:
            continue
        g: list[dict] = []
        for w in e["palabras"]:
            if g and len(g) >= a.max_palabras:
                grupos.append(g); g = []
            g.append(w)
            if w["p"].endswith((".", "?", "!")):
                grupos.append(g); g = []
        if g:
            grupos.append(g)
    html, js = [], []
    for gi, g in enumerate(grupos):
        ini = max(0.12, g[0]["ini"] - 0.05)
        fin = g[-1]["fin"] + 0.28
        if gi + 1 < len(grupos):
            fin = min(fin, max(grupos[gi + 1][0]["ini"] - 0.08, g[-1]["fin"] + 0.05), max(0.12, grupos[gi + 1][0]["ini"] - 0.05))
        sp = "".join(f'<span class="cw" id="sub{gi}w{k}">{w["p"].upper()}</span> ' for k, w in enumerate(g))
        html.append(f'<div class="cg" id="sub{gi}">{sp}</div>')
        js.append(f'tl.set("#sub{gi}",{{opacity:1}},{ini:.3f});')
        js.append(f'tl.fromTo("#sub{gi}",{{y:14,filter:"blur(6px)"}},{{y:0,filter:"blur(0px)",duration:0.14,ease:"power4.out"}},{ini:.3f});')
        for k, w in enumerate(g):
            js.append(f'tl.set("#sub{gi}w{k}",{{color:"{a.acento}"}},{w["ini"]:.3f});')
            js.append(f'tl.set("#sub{gi}w{k}",{{color:"#FFFFFF"}},{w["fin"]:.3f});')
        js.append(f'tl.to("#sub{gi}",{{opacity:0,duration:0.1,ease:"power2.in"}},{fin - 0.1:.3f});')
        js.append(f'tl.set("#sub{gi}",{{opacity:0,visibility:"hidden"}},{fin:.3f});')
    css = (f"#caps{{position:absolute;left:0;top:{a.y}px;width:1080px;height:140px;z-index:50}}\n"
           ".cg{position:absolute;left:0;top:20px;width:1080px;text-align:center;opacity:0}\n"
           ".cw{display:inline-block;font-family:'Oswald';font-weight:700;font-size:80px;text-transform:uppercase;color:#fff;background:rgba(0,0,0,.84);padding:6px 20px 2px;margin:0 3px;border-radius:14px}")
    Path(a.salida).write_text("<!-- 1 · CSS (dentro de <style>) -->\n" + css + "\n\n<!-- 2 · HTML (dentro de la raíz, al final) -->\n<div id=\"caps\">\n" + "\n".join(html) + "\n</div>\n\n/* 3 · JS (dentro de <script>, antes de window.__timelines) */\n" + "\n".join(js) + "\n", encoding="utf-8")
    print(f"Listo: {a.salida} ({len(grupos)} grupos).")


if __name__ == "__main__":
    main()
