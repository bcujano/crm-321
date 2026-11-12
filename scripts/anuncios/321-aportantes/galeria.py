"""Arma la galería para Byron (salida/galeria.html, se publica como artefacto): las 8 piezas con su código, qué promete cada una,
de dónde sale cada frase, su referente y la campaña en borrador. Las imágenes van dentro del archivo (la página no puede cargar
imágenes de fuera). Uso: python scripts/anuncios/321-aportantes/galeria.py"""
from __future__ import annotations

import base64
import html
import io
import json
from pathlib import Path

from PIL import Image

AQUI = Path(__file__).resolve().parent
P = json.loads((AQUI / "aportantes.json").read_text(encoding="utf-8"))
M = json.loads((AQUI / "meta.json").read_text(encoding="utf-8"))
e = html.escape


def img(p: dict) -> str:
    im = Image.open(AQUI / p["archivo"]).convert("RGB")
    im.thumbnail((720, 900))
    b = io.BytesIO()
    im.save(b, "JPEG", quality=78)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


def tarjeta(p: dict) -> str:
    refs = "".join(f'<li><a href="{e(r["enlace"])}">{e(r["anunciante"])}</a>. {e(r["dato"])}</li>' for r in p["referentes"])
    orig = "".join(f"<li>{e(o)}</li>" for o in p["origen"])
    texto = e(p["texto"]).replace("\n", "<br>")
    cod = p["codigo"]
    return f"""<article class="pieza" id="{cod.lower()}">
<div class="img"><img src="{img(p)}" alt="{e(p["titulo"])}" width="720" height="900"></div>
<div class="info">
<div class="cab"><span class="cod">{cod}</span><span class="pal">Escribe {p["palabra"]}</span></div>
<h3>{e(p["angulo"])}</h3>
<p class="dis">{e(p["diseno"])}</p>
<dl>
<dt>Título</dt><dd>{e(p["titulo"])}</dd>
<dt>Texto del anuncio</dt><dd class="txt">{texto}</dd>
<dt>Qué promete</dt><dd>{e(p["promete"])}</dd>
<dt>De dónde sale</dt><dd><ul>{orig}</ul></dd>
<dt>Foto</dt><dd>Real, del banco de material propio: {e(p["foto"]["muestra"])}. <span class="mono">{p["foto"]["huella"]}</span></dd>
<dt>Responde a</dt><dd><ul>{refs}</ul></dd>
</dl></div></article>"""


CSS = (AQUI / "galeria.css").read_text(encoding="utf-8")
c, j = M["campana"], M["conjunto"]
filas = "".join(f'<tr><td class="n"><a href="#{p["codigo"].lower()}">{p["codigo"]}</a></td><td>{e(p["angulo"])}</td>'
                f'<td class="n">{p["palabra"]}</td><td>{e(p["referente"]["anunciante"])}</td></tr>' for p in P)
pend = "".join(f"<li>{e(x)}</li>" for x in M["antes_de_publicar"])
piezas = "".join(tarjeta(p) for p in P)
PAGINA = f"""<title>Aportantes de terreno 321</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Bricolage+Grotesque:opsz,wght@12..96,400..700&family=DM+Mono:wght@400;500&display=swap">
<style>{CSS}</style>
<div class="w">
<header><div class="k">Pauta 321 · para aprobar · 12 de noviembre de 2026</div>
<h1>Aportantes de terreno</h1>
<p>Ocho anuncios para dueños de terreno que quieran aportarlo a un proyecto de 321. Cada uno tiene otro ángulo, otro diseño y otra foto real. Ninguno lleva cifras, porque la oferta todavía no las tiene.</p>
<div class="estado">Todo en borrador · nada activo en Meta · nada gasta sin tu «dale»</div></header>

<section><h2>Lo que hoy dice el sistema de esta oferta</h2>
<div class="dos"><div><h3>Definido</h3><ul>
<li>El terreno entra como aporte; 321 diseña, construye y vende; el dueño participa de lo que produce (sitio y /cargotectura).</li>
<li>Tres esquemas nombrados: aporte con participación, permuta por unidades o venta.</li>
<li>Regalo de entrada: revisar sin costo qué se puede construir, con la ubicación o la clave catastral. Solo predios de Quito.</li>
<li>Datos que se piden: dónde está, de qué tamaño es y escrituras al día a nombre del dueño.</li>
<li>Seguimiento propio ya activo para este público: días 1, 3, 7 y 14.</li></ul></div>
<div><h3>Falta</h3><ul>
<li>Qué recibe el dueño en cifras: porcentaje o unidades.</li>
<li>En qué zonas y desde qué tamaño. La pieza AP-05 está hecha para llevarlo escrito.</li>
<li>Página o formulario para ellos: no existe; todo va a WhatsApp.</li>
<li>Leads de aportantes en el CRM: 0 de 249. No hay historial propio de este público.</li>
<li>El agente de WhatsApp no tiene trato para aportantes ni conoce estas palabras.</li></ul></div></div></section>

<section><h2>Las ocho piezas</h2>
<div class="tabla"><table><thead><tr><th>Código</th><th>Ángulo</th><th>Palabra</th><th>Referente</th></tr></thead><tbody>{filas}</tbody></table></div></section>

<section class="piezas">{piezas}</section>

<section><h2>La campaña en borrador</h2>
<div class="dos"><div><h3>Qué hay en Meta</h3><ul>
<li>Cuenta Le Paysage Properties, página e Instagram de 321, destino WhatsApp +593 96 397 0078.</li>
<li>Campaña <span class="mono">{c["id"]}</span> y conjunto <span class="mono">{j["id"]}</span>, con los 8 anuncios dentro. Sin errores de validación.</li>
<li>Público: {e(j["publico"])}.</li>
<li>Optimiza a conversaciones de WhatsApp. Mejoras automáticas de Meta apagadas.</li></ul></div>
<div><h3>Presupuesto propuesto: $2 al día</h3><ul>
<li>Black Friday 321 lleva 23 conversaciones por $8,42: $0,37 cada una (lectura de Meta del 12 de noviembre).</li>
<li>$2 ÷ $0,37 = 5,4 conversaciones al día si este público costara lo mismo. No hay dato propio de dueños de terreno: el costo real se sabe al correr.</li>
<li>Con $2 Meta no prueba ocho anuncios. Conviene encender tres o cuatro.</li>
<li>El techo es $6 al día entre las tres marcas y Black Friday usa $3 hasta el 27 de noviembre. Tú decides si entra ya o el 28.</li></ul></div></div></section>

<section><h2>Lo que muestra la biblioteca de anuncios</h2>
<p>Leída el 12 de noviembre, solo anuncios activos. La biblioteca dice qué está activo y desde cuándo; no dice qué vende.</p>
<ul>
<li><strong>Ecuador:</strong> «aporta tu terreno» y «compramos terrenos» dan cero anuncios activos. Lo que hay es compra de contado (un anunciante para Tungurahua y Pastaza, desde el 8 de octubre) y Tiendas TuTi buscando locales, con 8 anuncios y lista de requisitos.</li>
<li><strong>Asociación, «tú el terreno, nosotros el desarrollo»:</strong> Moncap y Step DG en México, Quillay en Chile. Step DG mantiene al menos seis anuncios desde agosto.</li>
<li><strong>«Antes de vender, conoce su potencial»:</strong> Urbanizadora 360 en Paraguay, Akamai y Grupo Brocksa en Perú, NVR Land en Estados Unidos.</li>
<li><strong>Lista de zonas y requisitos:</strong> Punto Destino en México, activo desde abril, y Korn Desarrolla en Argentina, que ofrece unidades como parte de pago. Es el formato que más tiempo lleva activo.</li>
<li><strong>Diseño:</strong> cartel tipográfico sobre foto aérea del terreno, render del edificio con una cifra grande, lista de zonas sobre fondo oscuro y edificio dibujado en línea sobre el lote. Casi todos van a WhatsApp o a formulario.</li></ul></section>

<section><h2>Antes de activar</h2><ul>{pend}</ul></section>
</div>"""
(AQUI / "salida" / "galeria.html").write_text(PAGINA, encoding="utf-8")
print(len(PAGINA) // 1024, "KB")
