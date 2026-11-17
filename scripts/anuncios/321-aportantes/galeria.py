"""Arma la galería para Byron (salida/galeria.html, se publica como artefacto, siempre en la misma dirección): arriba la tanda v2 (seis
carteles + los cinco reels y el carrusel que hacen las fábricas del CRM), después dónde verlas en el CRM, la tabla palabra → promesa y el plan de
pauta; al final, plegadas, las ocho de la v1 que Byron rechazó (archivadas). Las imágenes van dentro del archivo (la página no puede cargar
imágenes de fuera). Uso: python scripts/anuncios/321-aportantes/galeria.py"""
from __future__ import annotations

import base64
import html
import io
import json
from pathlib import Path

from PIL import Image

AQUI = Path(__file__).resolve().parent
V2 = json.loads((AQUI / "aportantes-v2.json").read_text(encoding="utf-8"))
V1 = json.loads((AQUI / "aportantes.json").read_text(encoding="utf-8"))
M = json.loads((AQUI / "meta.json").read_text(encoding="utf-8"))
FAB = json.loads((AQUI / "fabricas.json").read_text(encoding="utf-8")) if (AQUI / "fabricas.json").exists() else {}
e = html.escape
PROMESAS = [
    ("SOCIO", "No se le compra el terreno: entra como socio del proyecto. 321 pone diseño, permisos, obra y ventas, dentro de un fideicomiso. Habla Byron."),
    ("PARADO", "Lleva años pagando predial por un terreno vacío: puede entrar a un proyecto sin venderlo."),
    ("PROYECTO", "Tres hermanos y un terreno heredado: no se parte en tres, se convierte en un edificio y cada uno queda con su parte (sin contar unidades)."),
    ("APORTE", "Miedo a no cobrar: el terreno no pasa a nombre de 321, entra a un fideicomiso que administra una fiduciaria."),
    ("OPCIONES", "Le ofrecieron poco y está por firmar: tres salidas (unidades terminadas, porcentaje de las ventas o mixto), siempre con fideicomiso."),
    ("CALIFICA", "Filtro puro: terrenos de más de 600 m² en Quito y los valles (Cumbayá, Tumbaco, Puembo, Los Chillos), con escrituras al día."),
    ("OBRA", "El terreno lleva años esperando la máquina: el dueño pone el terreno y 321 pone la obra completa."),
    ("POTENCIAL", "Antes de venderlo barato: 321 revisa sin costo qué permite la normativa en ese terreno y le muestra las tres salidas."),
]


def img(ruta: Path, ancho: int = 720, q: int = 80) -> str:
    im = Image.open(ruta).convert("RGB")
    im.thumbnail((ancho, ancho * 2))
    b = io.BytesIO()
    im.save(b, "JPEG", quality=q)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


def tarjeta(p: dict) -> str:
    refs = "".join(f'<li><a href="{e(r["enlace"])}">{e(r["anunciante"])}</a>. {e(r["dato"])}</li>' for r in p["referentes"])
    orig = "".join(f"<li>{e(o)}</li>" for o in p["origen"])
    foto = (f'Real, del banco de material propio: {e(p["foto"]["muestra"])}. <span class="mono">{p["foto"]["huella"]}</span>' if p.get("foto")
            else "Sin foto: cartel de solo letra.")
    ad = M["anuncios_v2"].get(p["id"])
    return f"""<article class="pieza" id="{p["codigo"].lower()}">
<div class="img"><img src="{img(AQUI / p["archivo"])}" alt="{e(p["titulo"])}" width="720" height="900"></div>
<div class="info"><div class="cab"><span class="cod">{p["codigo"]}</span><span class="pal">Escribe {p["palabra"]}</span></div>
<h3>{e(p["concepto"])}</h3>
<dl><dt>Texto del anuncio</dt><dd class="txt">{e(p["texto"]).replace(chr(10), "<br>")}</dd>
<dt>Qué promete</dt><dd>{e(p["promete"])}</dd>
<dt>De dónde sale</dt><dd><ul>{orig}</ul></dd>
<dt>Foto</dt><dd>{foto}</dd>
<dt>Responde a</dt><dd><ul>{refs}</ul></dd>
<dt>En Meta</dt><dd>Anuncio en borrador <span class="mono">{ad}</span>, sin publicar.</dd></dl></div></article>"""


def fabrica(k: str) -> str:
    f, d = M["fabricas"][k], FAB.get(k, {})
    donde = "CRM → Marketing → Carruseles." if f["tipo"] == "carrusel" else "CRM → Marketing → Animaciones y reels."
    estado = {"por_generar": "en la cola de la PC", "generando": "la PC lo está produciendo", "por_aprobar": "listo, por aprobar", "error": "la fábrica falló; se vuelve a encargar"}.get(d.get("estado", ""), d.get("estado") or "en la cola de la PC")
    vista = "".join(f'<img src="{img(Path(x), 300, 72)}" alt="" width="300">' for x in d.get("vistas", []))
    dur = f' · {d["duracion_s"]:.0f} s' if d.get("duracion_s") else ""
    return f"""<article class="pieza" id="{f["codigo"].lower()}"><div class="img fab">{vista or '<div class="espera">Todavía no hay imagen: ' + e(estado) + ".</div>"}</div>
<div class="info"><div class="cab"><span class="cod">{f["codigo"]}</span><span class="pal">Escribe {f["palabra"]}</span><span class="rec">{f["tipo"]}{dur}</span></div>
<h3>{e(f["titulo"])}</h3><dl><dt>Estado</dt><dd>{e(estado.capitalize())}.</dd><dt>Dónde se aprueba</dt><dd>{donde}</dd>
<dt>Texto</dt><dd class="txt">{e(d.get("caption") or "Lo escribe la fábrica con el encargo; se ve al terminar.").replace(chr(10), "<br>")}</dd></dl></div></article>"""


CSS = (AQUI / "galeria.css").read_text(encoding="utf-8")
piezas = "".join(tarjeta(p) for p in V2)
fabs = "".join(fabrica(k) for k in M["fabricas"])
tabla = "".join(f'<tr><td class="n">{w}</td><td>{e(t)}</td></tr>' for w, t in PROMESAS)
pend = "".join(f"<li>{e(x)}</li>" for x in M["antes_de_publicar"])
viejas = "".join(f'<figure><img src="{img(AQUI / p["archivo"], 300, 70)}" alt="{e(p["titulo"])}" width="300" height="375"><figcaption>{p["codigo"]} · {e(p["titulo"])}</figcaption></figure>' for p in V1)
PAGINA = f"""<title>Aportantes de terreno 321</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Bricolage+Grotesque:opsz,wght@12..96,400..700&family=DM+Mono:wght@400;500&display=swap">
<style>{CSS}</style>
<div class="w">
<header><div class="k">Pauta 321 · tanda v2 · para aprobar · 12 de noviembre de 2026</div>
<h1>Aportantes de terreno</h1>
<p>Tanda nueva después de tu rechazo a la primera. Titular gigante, una situación que el dueño reconoce como suya, tu voz, y en todas la franja de filtro: desde 600 m², Quito y valles, escrituras al día. Ninguna lleva cifras de lo que recibe el dueño.</p>
<div class="estado">Todo en borrador · nada activo en Meta · nada publicado · nada gasta sin tu «dale»</div></header>

<section><h2>Dónde verlas en el CRM</h2><ul>
<li><strong>Los seis carteles:</strong> Marketing → Animaciones y reels → pestaña Biblioteca, y en el buscador escribe <span class="mono">aportantes v2</span>. Salen juntas, con las mismas etiquetas que el resto de anuncios (<span class="mono">anuncio</span>, <span class="mono">anuncios-321</span>).</li>
<li><strong>El carrusel:</strong> Marketing → Carruseles, por aprobar.</li>
<li><strong>Los cinco reels:</strong> Marketing → Animaciones y reels, por aprobar.</li>
<li>Las ocho de la primera tanda quedaron archivadas: ya no salen al buscar <span class="mono">anuncios-321</span>.</li></ul></section>

<section><h2>Los seis carteles</h2></section>
<section class="piezas">{piezas}</section>

<section><h2>Los cinco reels y el carrusel, hechos por las fábricas</h2>
<p>Los produce el estudio de tu PC con el encargo que escribí. Quedan por aprobar en su pantalla, igual que cualquier otro reel o carrusel. De cada reel se ven aquí cinco fotogramas; el video completo está en el CRM.</p></section>
<section class="piezas">{fabs}</section>

<section><h2>Qué promete cada palabra</h2>
<div class="tabla"><table><thead><tr><th>Palabra</th><th>Situación y promesa</th></tr></thead><tbody>{tabla}</tbody></table></div></section>

<section><h2>Plan de pauta</h2><p>{e(M["plan_de_pauta"])}</p>
<p>{e(M["presupuesto"])}</p></section>

<section><h2>Antes de activar</h2><ul>{pend}</ul></section>

<section><h2>Archivadas</h2><details><summary>Primera tanda, AP-01 a AP-08 (rechazada el 12 de noviembre)</summary><div class="viejas">{viejas}</div></details></section>
</div>"""
(AQUI / "salida" / "galeria.html").write_text(PAGINA, encoding="utf-8")
print(len(PAGINA) // 1024, "KB")
