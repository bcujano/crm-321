"""Black Friday de cargotectura (321, 2026-11-03 → 27): arma las láminas, las historias y los creativos de anuncio, y los deja POR APROBAR
en el CRM (Marketing → Carruseles y Contenido → Por aprobar). Nada se publica solo: cada pieza sale con el clic de Byron.

Las cifras no se escriben a mano: salen de los datos del sistema en el momento de generar (regla C):
  precios y $/m²        src/data/cargotectura-productos.json (lujo, sin IVA, sin flete: Quito y valles)
  construcción de lujo  src/data/cargotectura-costos.json → topes.<región>.lujo
  renta por ciudad      src/data/mercado-percentiles.json (AirROI)
  cupos que quedan      GET https://crm.321archlab.com/api/publico/reserva → promo.cupos_quedan (si aún no lo publica: el total, 4)

Uso (con el Python del estudio, que trae Playwright y Pillow):
  C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/redes/black-friday-2026/generar.py              # solo dibuja (carpeta BF_SALIDA)
  … generar.py --subir                     # dibuja, sube a Storage y crea o actualiza las filas por aprobar
  … generar.py --subir --dia 2026-11-21    # solo un día (p. ej. para volver a dibujar con los cupos del día)
  … generar.py --subir --anuncios          # solo los creativos de Meta (Biblioteca, etiqueta «anuncio»)
Una fila ya aprobada o publicada nunca se toca.
"""
from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import os
import random
import re
import sys
import uuid
from pathlib import Path
from urllib.parse import quote

import httpx
from PIL import Image

RAIZ = Path(__file__).resolve().parents[3]
AQUI = Path(__file__).resolve().parent
POSTPRO = Path(os.environ.get("POSTPRO_DIR", r"C:\dev\postpro-321"))
sys.path.insert(0, str(POSTPRO))
from motor import marca_agua  # noqa: E402  (la misma marca de agua de reels y carruseles)

SALIDA = Path(os.environ.get("BF_SALIDA", Path(os.environ.get("TEMP", "/tmp")) / "bf-2026"))
FUENTES = POSTPRO / "estudio_base" / "carrusel" / "fuentes" / "fuentes.css"
EC = dt.timezone(dt.timedelta(hours=-5))
EMPRESA = "00000000-0000-0000-0000-000000000321"
CAMPANA = "black-friday-2026"

FOTOS = {
    "chim": ("public/proyectos/cabina-chimborazo", "Stellar Suite, cabina en contenedor frente al Chimborazo"),
    "ayangue": ("public/proyectos/cabina-ayangue", "Cabina Ayangue, casa en contenedor frente al mar en Santa Elena"),
    "aldea": ("public/proyectos/la-aldea-olon", "La Aldea, cabañas en contenedor en Olón"),
    "byron": ("public/pagina/byroncujano", "CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias"),
    "gasol": ("public/proyectos/oficina-gasolinera-riobamba", "oficina en contenedor en voladizo sobre una gasolinera en Riobamba"),
    "gasplaza": ("public/proyectos/gas-plaza-riobamba", "Gas Plaza, plaza gastronómica de contenedores en Riobamba"),
    "hambur": ("public/proyectos/hamburguseria-riobamba", "restaurante en contenedor en Riobamba"),
}
# Hora de Ecuador de cada cosa (el panel deja cambiarla al aprobar).
HORA_PIEZA, HORAS_HISTORIAS = "19:00", ["08:30", "13:00", "20:30"]


# ───────────────────────── datos ─────────────────────────
def env() -> dict:
    ruta = Path(os.environ.get("CRM_ENV", r"C:\dev\crm-321\.env.local"))
    return {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ruta.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}


def usd(n: float) -> str:
    return "$" + f"{round(n):,}".replace(",", ".")


class Datos:
    def __init__(self) -> None:
        j = lambda p: json.loads((RAIZ / p).read_text(encoding="utf-8"))  # noqa: E731
        self.campana = j("scripts/redes/black-friday-2026/campana.json")
        self.of = self.campana["oferta"]
        self.productos = {p["id"]: p for p in j("src/data/cargotectura-productos.json")["productos"]}
        self.topes = j("src/data/cargotectura-costos.json")["topes"]
        self.airroi = j("src/data/mercado-percentiles.json")["ciudades"]
        self.cupos_quedan: int | None = None
        try:
            promo = httpx.get("https://crm.321archlab.com/api/publico/reserva", timeout=20).json().get("promo") or {}
            if isinstance(promo.get("cupos_quedan"), int):
                self.cupos_quedan = promo["cupos_quedan"]
        except Exception as e:  # noqa: BLE001
            print(f"aviso: no se leyeron los cupos ({str(e)[:80]}); se usa el total", flush=True)
        # Precios de los bonos: la etiqueta tal cual del Catálogo 321 (un solo lugar). Sin catálogo no se dibuja nada.
        filas = httpx.get("https://crm.321archlab.com/api/publico/precios", timeout=30).json()["filas"]
        self.catalogo = {f["codigo"]: f["etiqueta"] for f in filas}
        precios = httpx.get("https://crm.321archlab.com/api/publico/precios", timeout=30).json()["cargotectura"]
        self.cargo = {x["codigo"]: x for x in precios["productos"]}
        self.flete = precios["flete_contenedor"]
        self.palabras = {x["palabra"]: x for x in j("src/data/black-friday-palabras.json")["palabras"]}

    def descuento(self, codigo: str) -> int:
        """Black Friday (Byron, 2026-11-03): 10 % en módulos de 60 m² o más, 5 % en los de 30 m² (campana.json → oferta.descuento_pct)."""
        t = self.of["descuento_pct"]
        return t["60"] if self.cargo[codigo]["m2"] >= 60 else t["30"]

    def precio_bf(self, codigo: str, region: str) -> float:
        """Precio final de la pieza: catálogo + flete, menos el descuento, redondeado al dólar como se publica."""
        base = self.precio_final(codigo, region)
        return round(base - round(base * self.descuento(codigo) / 100))

    def precio_final(self, codigo: str, region: str) -> float:
        """Precio que se publica: el del catálogo con el flete ya dentro (Byron: «precio + IVA. Punto»). Quito y los valles no pagan
        flete; Costa y Amazonía pagan uno por contenedor (contenedores del módulo en cargotectura-productos.json)."""
        x = self.cargo[codigo]
        cont = self.productos[x["producto"]]["contenedores"] if region != "sierra" else 0
        return x["precios_region"][region] + self.flete * cont

    def precio(self, pid: str, region: str) -> float:
        return self.productos[pid]["precios"]["lujo"][region]["precio"]

    def faltan(self, fecha: dt.date) -> int:
        return (dt.date(2026, 11, 27) - fecha).days

    def llenar(self, texto: str, fecha: dt.date, palabra: str = "PRECIO") -> str:
        texto = texto.replace("{palabra}", palabra).replace("{promesa}", self.palabras[palabra]["promesa"])
        # Las tandas son internas (Byron, 2026-11-03, 3.ª vuelta): ninguna pieza dice «tanda» ni cuántos cupos quedan; solo
        # «cupos limitados». Si el sistema dice que se llenaron, «cupos agotados» (sin número).
        if self.cupos_quedan == 0:
            titulo, frase = "Cupos agotados", "Cupos agotados: la oferta terminó"
        else:
            titulo = frase = "Cupos limitados"
        carnaval = dt.date.fromisoformat(self.of["carnaval"])

        def rep(m: re.Match) -> str:
            k = m.group(1).split(":")
            if k[0] == "precio":
                return usd(self.precio(k[1], k[2]))
            if k[0] == "m2":
                return usd(self.precio(k[1], k[2]) / self.productos[k[1]]["m2"])
            if k[0] == "trad":
                return usd(self.topes[k[1]]["lujo"])
            if k[0] == "airroi":
                c = self.airroi[k[1]]
                return str(c["ocupacion"][k[2][5:]]) if k[2].startswith("ocup_") else usd(c["ingreso_mes"][k[2]])
            if k[0] == "calculadora":   # la llena el agente al mandar el privado (enlace con pieza y persona)
                return m.group(0)
            if k[0] == "cprecio":   # precio final de Black Friday: con flete y con el descuento ya aplicado
                return usd(self.precio_bf(k[1], k[2]))
            if k[0] == "cahorro":
                pct = self.descuento(k[1])
                # El ahorro es sin IVA, dicho igual que la web y el agente: «ahorras $4.968 + IVA» (bf-web, 2026-11-03).
                return f"−{pct} % · ahorras {usd(self.precio_final(k[1], k[2]) - self.precio_bf(k[1], k[2]))} + IVA"
            if k[0] == "cm2":
                return usd(self.precio_bf(k[1], k[2]) / self.cargo[k[1]]["m2"])
            if k[0] == "catbasico":   # «$1.500 básico · $3.500 medio · …» → «$1.500 + IVA» (el bono es el básico)
                return re.search(r"\$[\d.]+(?= básico)", self.catalogo[k[1]]).group(0) + " + IVA"
            if k[0] == "flete":
                return usd(self.flete)
            if k[0] == "cat":
                return self.catalogo[k[1]]
            if k[0] == "cupos_titulo":
                return titulo
            if k[0] == "cupos_frase":
                return frase
            if k[0] == "faltan":
                return str(self.faltan(fecha))
            if k[0] == "semanas_carnaval":
                return str((carnaval - fecha).days // 7)
            raise KeyError(m.group(0))

        return re.sub(r"\{([A-Za-z_0-9:\-]+)\}", rep, texto)


# ───────────────────────── dibujo ─────────────────────────
# Todas las fotos que se pueden usar, con su encuadre (fotos.json): Byron decide cuáles van («usar») y ninguna corta cabezas («foco»).
CATALOGO_FOTOS = {f["id"]: f for f in json.loads((AQUI / "fotos.json").read_text(encoding="utf-8"))["fotos"]}
# Referentes (Byron, 2026-11-07: «que se etiquete a los proyectos referentes como tal, para que cumpla»). De quién es cada obra: un solo
# lugar, src/data/obras-fotos.json (lo lee también el control del publicador, lib/marketing/referentes.ts). Una foto es propia solo si el
# registro lo dice; si no, es REFERENTE: la imagen lleva «Referente · <obra>», el texto su línea y parametros.referentes la obra.
REGISTRO = json.loads((RAIZ / "src/data/obras-fotos.json").read_text(encoding="utf-8"))
REFERENTES_PIEZA: list[dict] = []   # obras referentes de la pieza que se está dibujando (en orden, sin repetir)
ULTIMA_FOTO = [""]


def referente_de(codigo: str) -> dict | None:
    """{obra, cuenta} si la foto es de otra empresa; None si es de 321. Sin dato en el registro o en fotos.json: referente."""
    f = CATALOGO_FOTOS[codigo]
    reg = next((o for o in REGISTRO["obras"] if o["obra"] == f["obra"] or f["obra"] in o.get("alias", [])), None)
    if reg is None:
        reg = next((o for o in REGISTRO["obras"] if any(f["archivo"].startswith(c) for c in o.get("carpetas", []))), None)
    if f.get("propia") is not None and reg is not None and bool(f["propia"]) != bool(reg["propia"]):
        raise ValueError(f"fotos.json dice que {codigo} es {'propia' if f['propia'] else 'referente'} y src/data/obras-fotos.json dice lo contrario")
    if (reg or {}).get("propia") or f.get("propia") is True:
        return None
    return {"obra": f["obra"], "cuenta": f.get("cuenta") or (reg or {}).get("cuenta")}


# Byron, 2026-11-07 (2.ª vuelta): «en la foto abajo, lo más abajo y pequeño, lo más pequeño, la etiqueta "referencia local"; que sea casi
# imperceptible». La obra y su cuenta van en la última línea del texto de la publicación, no en la imagen.
ETIQUETA_TEXTO = "referencia local"
CALCULADORA = "https://crm.321archlab.com/cargotectura#arma"   # la calculadora de /cargotectura (sección «arma»)
CALCULADORA_CORTA = "crm.321archlab.com/cargotectura"


def etiqueta_referente(codigo: str, abajo: int = 6) -> str:
    """«referencia local» pegada al borde inferior de la foto: la letra más pequeña que se lee con zoom y casi transparente. Vacía si la foto es de 321."""
    if not referente_de(codigo):
        return ""
    return (f'<p class="referente" style="position:absolute;right:14px;bottom:6px;margin:0;font:400 13px/1 Inter;letter-spacing:.06em;'
            f'color:#f2ece1;opacity:.38">{ETIQUETA_TEXTO}</p>')


def referentes_de_pieza() -> list[dict]:
    """Lo que va en parametros.referentes: cada obra una vez, con etiqueta_visible (dibujar() ya comprobó que se ve)."""
    return [{**r, "etiqueta_visible": True} for r in REFERENTES_PIEZA]


def linea_referentes(refs: list[dict]) -> str:
    """«Referente: La Aldea, Olón (la.aldea.olon). No es una obra de 321.», cuenta sin «@» (misma regla que lib/marketing/referentes.ts → lineaReferentes)."""
    if not refs:
        return ""
    obras = "; ".join(r["obra"] + (f" ({r['cuenta'].lstrip('@')})" if r.get("cuenta") else "") for r in refs)
    cierre = REGISTRO["caption"]["cierre"]
    return f"{REGISTRO['caption']['prefijo']}: {obras}. " + (cierre.replace("No es una obra", "No son obras") if len(refs) > 1 else cierre)


def con_referentes(caption: str, refs: list[dict]) -> str:
    """Al final de todo (después de los hashtags), una sola línea: «Referente: obra (cuenta). No es una obra de 321.»"""
    return caption.rstrip() + ("\n\n" + linea_referentes(refs) if refs else "")


def con_calculadora(caption: str) -> str:
    """Línea con la calculadora (Byron: «incluir enlace a /cargotectura calculadora»). En carruseles y reels Instagram no la hace tocable."""
    return caption.rstrip() + f"\n\nArma tu proyecto en la calculadora: {CALCULADORA}"


USOS: dict[str, int] = {}
DONDE: dict[str, list[str]] = {}   # foto → piezas donde va (para el control de fotos de Byron)
PIEZA_ACTUAL = [""]
SOLO_FOTOS = [False]               # --fotos: no dibuja, solo calcula qué foto va dónde
CORREGIR = [False]                 # --corregir-programadas: también actualiza las ya aprobadas (pendientes), sin tocar su hora ni su aprobación


def foto(codigo: str) -> tuple[str, str]:
    """Estilo CSS del fondo (imagen + encuadre) y el nombre de la obra. Cuenta cada uso para repartir las fotos."""
    f = CATALOGO_FOTOS[codigo]
    if not f["usar"]:
        raise ValueError(f"La foto {codigo} está marcada para no usarse ({f.get('motivo_no', 'fotos.json')})")
    ruta = RAIZ / f["archivo"]
    if not ruta.exists():
        raise FileNotFoundError(ruta)
    USOS[codigo] = USOS.get(codigo, 0) + 1
    DONDE.setdefault(codigo, []).append(PIEZA_ACTUAL[0])
    ULTIMA_FOTO[0] = codigo
    r = referente_de(codigo)
    if r and r["obra"] not in [x["obra"] for x in REFERENTES_PIEZA]:
        REFERENTES_PIEZA.append(r)
    return f"background-image:url('{ruta.as_uri()}');background-position:{f['foco']}", f["obra"]


def elegir(segmento: str, excluir: set[str]) -> str:
    """La foto menos usada del segmento (sin las de la pieza del día): así no se repiten las mismas en cierres e historias."""
    seg = segmento if segmento != "general" else "general"
    candidatas = [k for k, f in CATALOGO_FOTOS.items() if f["usar"] and seg in f["segmentos"] and k not in excluir]
    if not candidatas:
        candidatas = [k for k, f in CATALOGO_FOTOS.items() if f["usar"] and not f["personas"] and k not in excluir]
    return min(candidatas, key=lambda k: (USOS.get(k, 0), k))


CSS = """
@import url('%s');
:root{--negro:#0c0b0a;--crema:#f2ece1;--laton:#c8a875;--suave:#cfc8bb}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:%dpx;height:%dpx;background:var(--negro);color:var(--crema);font-family:'Inter',sans-serif;overflow:hidden}
.foto{position:absolute;inset:0;background-size:cover;background-position:center}
.velo{position:absolute;inset:0}
.marca{font:600 30px/1 'Inter';letter-spacing:.28em;text-transform:uppercase;color:var(--laton)}
.serif{font-family:'Instrument Serif',serif;font-weight:400;letter-spacing:-.01em}
.sub{font:400 36px/1.32 'Inter';color:var(--suave)}
.pie{font:500 30px/1 'Inter';color:#9a948a;letter-spacing:.04em}
.pildora{display:inline-block;background:var(--crema);color:var(--negro);border-radius:999px;font:600 46px/1 'Inter';padding:34px 54px}
.linea{border-top:1px solid rgba(200,168,117,.45)}
"""


def pagina(cuerpo: str, w: int, h: int) -> str:
    return f"<!doctype html><html lang='es'><head><meta charset='utf-8'><style>{CSS % (FUENTES.as_uri(), w, h)}</style></head><body>{cuerpo}</body></html>"


def e(t: str) -> str:
    return html.escape(t)


def cuenta_regresiva(f: int) -> str:
    return "Último día" if f == 0 else "Termina mañana" if f == 1 else f"Faltan {f} días"


def titulo_con_ahorro(t: str) -> str:
    """«Casa …: $36.728 + IVA (−10 % · ahorras $4.081)» → etiqueta latón con el ahorro arriba y el título limpio debajo."""
    m = re.search(r" \((−\d+ % · ahorras \$[\d.]+(?: \+ IVA)?)\)", t)
    if not m:
        return e(t)
    return (f'<span style="display:inline-block;font:600 34px/1 Inter;letter-spacing:.02em;background:var(--laton);color:var(--negro);'
            f'border-radius:999px;padding:12px 22px;margin-bottom:22px">{e(m.group(1))}</span><br>{e(t[:m.start()] + t[m.end():])}')


def lamina_portada(l: dict, f: int) -> str:
    url, _ = foto(l["foto"])
    return pagina(f"""<div class="foto" style="{url}"></div>
<div class="velo" style="background:linear-gradient(to top,rgba(12,11,10,.94) 0%,rgba(12,11,10,.72) 38%,rgba(12,11,10,0) 66%),linear-gradient(to bottom,rgba(12,11,10,.55),rgba(12,11,10,0) 22%)"></div>
<div style="position:absolute;left:72px;right:72px;top:72px;display:flex;justify-content:space-between"><span class="marca">Black Friday · 321</span><span class="marca" style="color:var(--crema)">{cuenta_regresiva(f)}</span></div>
<div style="position:absolute;left:72px;right:72px;bottom:96px">
<h1 class="serif" style="font-size:118px;line-height:.98">{titulo_con_ahorro(l['t'])}</h1>
<p class="sub" style="margin-top:34px;max-width:900px">{e(l['s'])}</p></div>{etiqueta_referente(l["foto"], 22)}""", 1080, 1350)


def lamina_foto(l: dict, n: int) -> str:
    url, _ = foto(l["foto"])
    return pagina(f"""<div class="foto" style="{url};bottom:auto;height:760px"></div>
<div class="velo" style="top:560px;height:200px;background:linear-gradient(to bottom,rgba(12,11,10,0),var(--negro))"></div>
<div style="position:absolute;left:72px;right:72px;top:790px">
<h2 class="serif" style="font-size:84px;line-height:1.02">{titulo_con_ahorro(l['t'])}</h2>
<p class="sub" style="margin-top:28px">{e(l['s'])}</p></div>
<div class="pie" style="position:absolute;left:72px;bottom:72px">Black Friday de cargotectura · {n}</div>
<div style="position:absolute;left:0;right:0;top:0;height:760px">{etiqueta_referente(l["foto"], 24)}</div>""", 1080, 1350)


# Lo que lleva la reserva de Black Friday (COMERCIAL 321, 2026-11-03). Los precios de cada bono van en el texto, no aquí.
BONOS_LAMINA = ["10 días para firmar · 100 % de vuelta si desistes", "20 minutos gratis con Byron Cujano, CEO de 321",
                "Estudio de mercado y factibilidad del proyecto", "Inspección preentrega con informe firmado",
                "3 meses de administración de Airbnb sin comisión", "Tu suite publicada en las cuentas de 321",
                "Precio 2026 asegurado"]


def lamina_oferta(d: Datos, fecha: dt.date) -> str:
    filas = BONOS_LAMINA[:1] + [d.llenar("{cupos_frase}", fecha)] + BONOS_LAMINA[1:]
    lis = "".join(f'<p class="linea" style="font:400 32px/1.25 Inter;padding:15px 0">{e(x)}</p>' for x in filas)
    return pagina(f"""<div style="position:absolute;left:72px;right:72px;top:96px">
<p class="marca">Hasta el viernes 27 de noviembre, 23:59</p>
<p class="serif" style="font-size:150px;line-height:.92;margin-top:48px">Hasta 10 %</p>
<p class="serif" style="font-size:70px;line-height:1;color:var(--laton);margin-top:8px">de descuento en Black Friday</p>
<p class="sub" style="font-size:32px;margin-top:20px;color:var(--crema)">10 % en módulos de 60 m² o más y 5 % en los de 30 m². Aseguras el precio con una reserva de $600 que se descuenta completa del total.</p>
<div style="margin-top:44px">{lis}</div></div>""", 1080, 1350)


def lamina_cierre(foto_cod: str, f: int, palabra: str, promesa: str) -> str:
    url, _ = foto(foto_cod)
    return pagina(f"""<div class="foto" style="{url}"></div>
<div class="velo" style="background:rgba(12,11,10,.8)"></div>
<div style="position:absolute;left:72px;right:72px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center">
<p class="marca">{cuenta_regresiva(f)}</p>
<p class="serif" style="font-size:110px;line-height:1;margin-top:40px">Comenta</p>
<p class="serif" style="font-size:{170 if len(palabra) <= 7 else 140}px;line-height:.95;color:var(--laton)">{palabra}</p>
<p class="serif" style="font-size:64px;line-height:1.08;margin-top:30px">y {e(promesa)}.</p>
<p class="pie" style="margin-top:80px">Hasta el viernes 27 de noviembre, 23:59 (hora de Ecuador)</p></div>{etiqueta_referente(foto_cod)}""", 1080, 1350)


def historia(tipo: str, d: Datos, fecha: dt.date, dia: dict | None) -> tuple[str, str]:
    f = d.faltan(fecha)
    palabra = (dia or {}).get("palabra", "PRECIO")
    promesa = d.palabras[palabra]["promesa"]
    cta = (f'<div style="position:absolute;left:80px;right:80px;bottom:300px;text-align:center"><span class="pildora">Responde {palabra}</span>'
           f'<p class="sub" style="font-size:38px;margin-top:26px;color:var(--crema)">y {e(promesa)}.</p></div>')
    accion = f"Responde {palabra} a la historia y {promesa}."
    if tipo == "cuenta":
        url, nombre = foto(((dia or {}).get("_fotos") or {}).get("cuenta") or "chim/10")
        grande = "Hoy" if f == 0 else "Mañana" if f == 1 else str(f)
        bajo = "último día" if f == 0 else "termina" if f == 1 else "días"
        cuerpo = f"""<div class="foto" style="{url}"></div>
<div class="velo" style="background:linear-gradient(to bottom,rgba(12,11,10,.5),rgba(12,11,10,.78) 45%,rgba(12,11,10,.92))"></div>
<div style="position:absolute;left:80px;right:80px;top:270px;text-align:center"><p class="marca">Black Friday · Cargotectura 321</p>
<p class="serif" style="font-size:{300 if len(grande) > 2 else 420}px;line-height:.9;margin-top:90px">{grande}</p>
<p class="serif" style="font-size:110px;line-height:1;color:var(--laton)">{bajo}</p>
<p class="sub" style="font-size:44px;margin-top:60px">para asegurar hasta 10 % de descuento</p></div>{cta}"""
        alt = f"Fondo: {nombre}. Cuenta regresiva: {grande} {bajo} para asegurar hasta 10 % de descuento. {accion}"
    elif tipo == "angulo":
        l = dia["laminas"][0]
        url, nombre = foto(((dia or {}).get("_fotos") or {}).get("angulo") or l["foto"])
        t, s = d.llenar(l["t"], fecha, palabra), d.llenar(l["s"], fecha, palabra)
        cuerpo = f"""<div class="foto" style="{url}"></div>
<div class="velo" style="background:linear-gradient(to top,rgba(12,11,10,.95) 0%,rgba(12,11,10,.8) 45%,rgba(12,11,10,.1) 75%),linear-gradient(to bottom,rgba(12,11,10,.6),rgba(12,11,10,0) 22%)"></div>
<div style="position:absolute;left:80px;right:80px;top:260px;display:flex;justify-content:space-between"><span class="marca">Black Friday · 321</span><span class="marca" style="color:var(--crema)">{cuenta_regresiva(f)}</span></div>
<div style="position:absolute;left:80px;right:80px;bottom:620px"><h1 class="serif" style="font-size:110px;line-height:.98">{titulo_con_ahorro(t)}</h1>
<p class="sub" style="font-size:42px;margin-top:36px">{e(s)}</p></div>{cta}"""
        alt = f"Fondo: {nombre}. {cuenta_regresiva(f)}. Texto: «{t}». {s} {accion}"
    else:  # oferta
        url, nombre = foto(((dia or {}).get("_fotos") or {}).get("oferta") or "ayangue/09")
        cupos = d.llenar("{cupos_frase}", fecha)
        cuerpo = f"""<div class="foto" style="{url};bottom:auto;height:900px"></div>
<div class="velo" style="top:600px;height:300px;background:linear-gradient(to bottom,rgba(12,11,10,0),var(--negro))"></div>
<div style="position:absolute;left:80px;right:80px;top:260px"><span class="marca" style="background:rgba(12,11,10,.82);padding:14px 20px;border-radius:8px">{cuenta_regresiva(f)}</span></div>
<div style="position:absolute;left:80px;right:80px;top:760px">
<p class="serif" style="font-size:170px;line-height:.92">Hasta 10 %</p>
<p class="serif" style="font-size:78px;line-height:1;color:var(--laton)">de descuento</p>
<p class="sub" style="font-size:40px;margin-top:24px;color:var(--crema)">10 % en 60 m² o más y 5 % en 30 m². Aseguras el precio con una reserva de $600 que se descuenta completa del total.</p>
<p class="sub" style="font-size:40px;margin-top:18px">{e(cupos)}. 20 minutos gratis con el CEO de 321.</p></div>{cta}"""
        alt = f"Foto: {nombre}. Oferta: hasta 10 % de descuento (10 % en 60 m² o más, 5 % en 30 m²), el precio se asegura con una reserva de $600 que se descuenta completa del total; 10 días para firmar y 100 % de vuelta si desistes; {cupos}; 20 minutos gratis con el CEO de 321. {cuenta_regresiva(f)}. {accion}"
    # Etiqueta de referente sobre la barra de respuesta de Instagram y bajo la llamada (no tapa texto ni la pastilla)
    # Dirección de la calculadora, legible (la API no pone el sticker de enlace: si se quiere tocable, Byron lo agrega a mano)
    url_txt = (f'<div style="position:absolute;left:80px;right:80px;bottom:195px;text-align:center"><span class="url" style="display:inline-block;'
               f'font:500 32px/1 Inter;letter-spacing:.02em;color:var(--crema);background:rgba(12,11,10,.72);border:1px solid rgba(200,168,117,.55);'
               f'border-radius:999px;padding:14px 26px">Calculadora: {CALCULADORA_CORTA}</span></div>')
    alt += f" Calculadora: {CALCULADORA_CORTA}."
    return pagina(cuerpo + url_txt + etiqueta_referente(ULTIMA_FOTO[0]), 1080, 1920), alt


def anuncio_imagen(a: dict, d: Datos, fecha: dt.date) -> str:
    url, _ = foto(a["fuente"])
    t, s = d.llenar(a["imagen"]["t"], fecha, a["palabra"]), d.llenar(a["imagen"]["s"], fecha, a["palabra"])
    return pagina(f"""<div class="foto" style="{url}"></div>
<div class="velo" style="background:linear-gradient(to top,rgba(12,11,10,.95) 0%,rgba(12,11,10,.7) 40%,rgba(12,11,10,0) 68%),linear-gradient(to bottom,rgba(12,11,10,.7),rgba(12,11,10,0) 20%)"></div>
<div style="position:absolute;left:72px;right:72px;top:72px"><span class="marca">Black Friday · Cargotectura 321</span></div>
<div style="position:absolute;left:72px;right:72px;bottom:96px"><h1 class="serif" style="font-size:120px;line-height:.98">{titulo_con_ahorro(t)}</h1>
<p class="sub" style="margin-top:30px">{e(s)}</p>
<p class="pie" style="margin-top:36px">Black Friday hasta el viernes 27 de noviembre, 23:59 · Escríbenos {a["palabra"]}</p></div>{etiqueta_referente(a["fuente"])}""", 1080, 1350)


def dibujar(navegador, html_txt: str, w: int, h: int, destino: Path, semilla: str, indice: int) -> Path:
    if SOLO_FOTOS[0]:
        return destino
    pag = navegador.new_page(viewport={"width": w, "height": h})
    # Desde un archivo (no set_content): así la página puede leer las fotos y las fuentes locales.
    fuente = destino.with_suffix(".html")
    fuente.write_text(html_txt, encoding="utf-8")
    pag.goto(fuente.as_uri(), wait_until="networkidle")
    pag.evaluate("document.fonts.ready")
    if 'class="referente"' in html_txt:
        # Control fijo (2026-11-07): «referencia local» tiene que estar en la imagen, entera, encima de todo y con letra que se lea con zoom
        # (≥ 11 px, opacidad ≥ 0,2); a simple vista casi no se ve, a propósito (Byron). Si no está, no hay pieza.
        etiquetas = pag.evaluate("""() => [...document.querySelectorAll('.referente')].map(n => {
          const r = n.getBoundingClientRect(), cs = getComputedStyle(n), arriba = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)
          return {texto: n.textContent.trim(), dentro: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width > 0,
                  visible: cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity >= 0.2, arriba: !!arriba && (arriba === n || n.contains(arriba)),
                  px: parseFloat(cs.fontSize)} })""")
        malas = [x for x in etiquetas if not (x["texto"] == ETIQUETA_TEXTO and x["dentro"] and x["visible"] and x["arriba"] and x["px"] >= 11)]
        if not etiquetas or malas:
            pag.close()
            raise RuntimeError(f"La etiqueta de referente no se ve en {destino.name}: {malas or 'no está'}")
    # Cajas del texto dibujado: la marca de agua va por el borde, encima de la foto, pero sin tapar letras.
    textos = pag.evaluate("""() => [...document.querySelectorAll('h1,h2,p,span')].filter(n => n.textContent.trim()).map(n => {
      const r = n.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] })""")
    png = destino.with_suffix(".png")
    pag.screenshot(path=str(png))
    pag.close()
    img = Image.open(png).convert("RGBA")
    # Marca de agua encima del contenido, por el borde (Byron, 2026-10-27): cada imagen en otro lado del borde.
    m = marca_agua.dibujar({"modo": "texto", "texto": "@tresdosuno.inmo", "opacidad": 0.6}, w)
    lados = list(marca_agua.BORDES)
    rnd = random.Random(f"{semilla}-{indice}")
    puestos = []
    for k in range(len(lados)):   # empieza por otro lado en cada imagen; dentro del lado, al azar
        zonas = list(marca_agua.BORDES[lados[(indice + k) % len(lados)]])
        rnd.shuffle(zonas)
        for zx, zy in zonas:
            x = int(zx * w) if zx < 0.4 else int(zx * w) - m.width if zx > 0.6 else int(zx * w) - m.width // 2
            puestos.append((max(0, x), int(zy * h)))
    libre = lambda x, y: all(x + m.width + 12 < a or x - 12 > c or y + m.height + 12 < b or y - 12 > d for a, b, c, d in textos)  # noqa: E731
    img.alpha_composite(m, next((p for p in puestos if libre(*p)), puestos[0]))
    img.convert("RGB").save(destino, "JPEG", quality=90)
    png.unlink()
    fuente.unlink()
    return destino


# ───────────────────────── sistema ─────────────────────────
class CRM:
    def __init__(self) -> None:
        v = env()
        self.url, k = v["NEXT_PUBLIC_SUPABASE_URL"], v["SUPABASE_SERVICE_ROLE_KEY"]
        self.h = {"apikey": k, "Authorization": f"Bearer {k}"}
        self.c = httpx.Client(timeout=60)
        m = self.get("estudio_biblioteca?select=id,contenido&tipo=eq.marca")  # ficha de marca: cuenta de Instagram y página de 321
        self.marca = next(x for x in m if x["contenido"].get("cuenta") == "@tresdosuno.inmo")

    def get(self, path: str):
        r = self.c.get(f"{self.url}/rest/v1/{path}", headers=self.h)
        r.raise_for_status()
        return r.json()

    def subir(self, ruta: str, archivo: Path, tipo: str) -> str:
        r = self.c.post(f"{self.url}/storage/v1/object/ai-generated-ads/{ruta}", headers={**self.h, "Content-Type": tipo, "x-upsert": "true"},
                        content=archivo.read_bytes())
        r.raise_for_status()
        return f"{self.url}/storage/v1/object/public/ai-generated-ads/{ruta}"

    def existente(self, clave: str) -> dict | None:
        r = self.get(f"publicaciones_programadas?select=id,estado,parametros&parametros->>campana=eq.{CAMPANA}&parametros->>bf_clave=eq.{quote(clave)}")
        return r[0] if r else None

    def guardar(self, fila: dict, previa: dict | None) -> str:
        h = {**self.h, "Content-Type": "application/json", "Prefer": "return=representation"}
        if previa and previa["estado"] == "pendiente":
            # Ya aprobada y programada: cambia el contenido, se conservan estado, hora y aprobación.
            cambio = {k: v for k, v in fila.items() if k not in ("id", "estado", "fecha_programada", "requiere_aprobacion")}
            r = self.c.patch(f"{self.url}/rest/v1/publicaciones_programadas?id=eq.{previa['id']}&estado=eq.pendiente", headers=h, json=cambio)
        elif previa:
            r = self.c.patch(f"{self.url}/rest/v1/publicaciones_programadas?id=eq.{previa['id']}&estado=eq.por_aprobar", headers=h, json=fila)
        else:
            r = self.c.post(f"{self.url}/rest/v1/publicaciones_programadas", headers=h, json=fila)
        r.raise_for_status()
        return fila.get("id") or previa["id"]


def utc(fecha: dt.date, hora: str) -> str:
    hh, mm = map(int, hora.split(":"))
    return dt.datetime(fecha.year, fecha.month, fecha.day, hh, mm, tzinfo=EC).astimezone(dt.timezone.utc).isoformat()


def codigo(tipo: str) -> str:
    return f"{tipo}-" + "".join(random.choice("23456789ABCDEFGHJKMNPQRSTUVWXYZ") for _ in range(4))


def parametros_base(crm: CRM, d: Datos, extra: dict, palabra: str = "PRECIO") -> dict:
    mc = crm.marca["contenido"]
    wa = d.of["whatsapp"]
    cod = extra.get("codigo_pieza")
    pal = d.palabras[palabra]
    # Sin «(Ref:…)»: el agente le agrega la pieza y la persona al mandar el privado (acuerdo con bf-agente, 2026-11-03).
    enlace = f"https://wa.me/{wa}?text={quote(palabra)}"
    base = {
        "campana": CAMPANA, "origen": extra.pop("origen", "tema"), "motor": "manual", "linea": "inmobiliaria",
        "marca_id": crm.marca["id"], "cuenta_ig": mc["redes"]["ig_id"], "pagina_id": mc["redes"]["pagina_id"],
        "cuenta_nombre": "321 Negocios Inmobiliario", "etiquetas": ["organico"],
        "marca_agua": {"modo": "texto", "texto": "@tresdosuno.inmo", "marca": "321 Negocios Inmobiliario", "cada": 5, "opacidad": 0.55, "logo_url": ""},
        # Palabra, promesa y entrega documentadas en src/data/black-friday-palabras.json; el agente lee estos parametros de la pieza.
        "palabra_clave": palabra, "segmento": pal["segmento"], "promesa": pal["promesa"], "servicio": "cargotectura",
        "entregable": {"id": "whatsapp", "url": f"https://wa.me/{wa}", "tipo": "whatsapp", "nombre": "Conversación con 321 Negocios Inmobiliario por WhatsApp"},
        # El privado cumple la promesa (precios o datos, llenados desde el catálogo) y la cita se propone ahí mismo: el agente agenda.
        # WhatsApp queda como alternativa. {calculadora} lo cambia el agente por /cargotectura con pieza y persona.
        "mensaje_dm": f"Hola, gracias por comentar {palabra}. " + d.llenar(pal["dm"], dt.date.today(), palabra)
        + ("" if "{calculadora}" in pal["dm"] else f"\n\nArma tu proyecto en la calculadora: {CALCULADORA}")
        + f"\n\nTambién puedes escribirnos por WhatsApp: {enlace}",
        "respuesta_comentario": pal["respuesta_comentario"],
    }
    base.update(extra)
    return base


def fila(tipo: str, nombre: str, caption: str, urls: list[str], cuando: str, params: dict, fid: str) -> dict:
    return {"id": fid, "propiedad_source": "auto", "propiedad_id": "auto", "propiedad_nombre": nombre, "tipo": tipo, "caption": caption,
            "media_urls": urls, "plataformas": ["instagram"], "fecha_programada": cuando, "estado": "por_aprobar", "origen": "ia",
            "linea": "inmobiliario", "requiere_aprobacion": True, "empresa_id": EMPRESA, "parametros": params}


def hacer_dia(nav, d: Datos, crm: CRM | None, dia: dict) -> None:
    fecha = dt.date.fromisoformat(dia["fecha"])
    f = d.faltan(fecha)
    carpeta = SALIDA / dia["fecha"]
    carpeta.mkdir(parents=True, exist_ok=True)
    clave = f"{dia['fecha']}-carrusel"
    semilla = f"{CAMPANA}-{clave}"
    palabra = dia["palabra"]
    promesa = d.palabras[palabra]["promesa"]
    PIEZA_ACTUAL[0] = f"{fecha.day} nov · {palabra}"
    laminas = [{**l, "t": d.llenar(l["t"], fecha, palabra), "s": d.llenar(l["s"], fecha, palabra)} for l in dia["laminas"]]
    # Cierre e historias: las fotos menos usadas del segmento, distintas a las del carrusel del día (Byron: «hay muchas repetidas»).
    propias = {l["foto"] for l in laminas}
    elegidas = []
    for _ in range(3):
        elegidas.append(elegir(dia.get("segmento", "general"), propias))
        propias.add(elegidas[-1])
    f_cierre = elegidas[0]
    # La historia del ángulo repite el título de la portada: va con otra foto de la MISMA obra, para que imagen y texto digan lo mismo.
    obra = laminas[0]["foto"].split("/")[0]
    misma = [k for k, x in CATALOGO_FOTOS.items() if x["usar"] and k.startswith(obra + "/") and k not in propias]
    angulo = min(misma, key=lambda k: (USOS.get(k, 0), k)) if misma else laminas[0]["foto"]
    dia = {**dia, "_fotos": {"cuenta": elegidas[1], "angulo": angulo, "oferta": elegidas[2]}}
    REFERENTES_PIEZA.clear()
    htmls = [lamina_portada(laminas[0], f), lamina_foto(laminas[1], 2), lamina_foto(laminas[2], 3), lamina_oferta(d, fecha),
             lamina_cierre(f_cierre, f, palabra, promesa)]
    jpgs = [dibujar(nav, h, 1080, 1350, carpeta / f"lamina-{i + 1:02d}.jpg", semilla, i) for i, h in enumerate(htmls)]
    alts = [f"Foto de {CATALOGO_FOTOS[l['foto']]['obra']}. Texto: «{l['t']}». {l['s']}" for l in laminas] + [
        "Fondo negro. «Hasta 10 % de descuento en Black Friday»: 10 % en módulos de 60 m² o más y 5 % en los de 30 m², precio asegurado con una reserva de $600 que se descuenta completa del total, hasta el viernes 27 de noviembre a las 23:59; 10 días para firmar con 100 % de vuelta si desistes, "
        + d.llenar("{cupos_frase}", fecha).lower() + ", 20 minutos gratis con Byron Cujano, CEO de 321, estudio de mercado y "
        "factibilidad del proyecto, inspección preentrega con informe firmado, 3 meses de administración de Airbnb sin comisión, tu suite publicada en las cuentas "
        "de 321 y precio 2026 asegurado.",
        f"Fondo oscuro sobre {CATALOGO_FOTOS[f_cierre]['obra']}. «Comenta {palabra} y {promesa}». Hasta el viernes 27 de noviembre, 23:59."]
    refs = referentes_de_pieza()   # dibujar() ya comprobó que cada lámina con foto ajena muestra su etiqueta
    caption = con_referentes(con_calculadora(d.llenar(dia["caption"] + "\n\n" + d.campana["caption_cola"], fecha, palabra)), refs)
    (carpeta / "texto.txt").write_text(caption + "\n\n--- alt ---\n" + "\n".join(alts), encoding="utf-8")
    historias = historias_con_referentes(d, fecha, dia)
    hj = [dibujar(nav, h, 1080, 1920, carpeta / f"historia-{i + 1}.jpg", f"{CAMPANA}-{dia['fecha']}-h", i + 1) for i, (h, _, _) in enumerate(historias)]
    print(f"{dia['fecha']} · {dia['angulo']} · dibujado en {carpeta}", flush=True)
    if not crm:
        return
    previa = crm.existente(clave)
    if previa and previa["estado"] not in (("por_aprobar", "pendiente") if CORREGIR[0] else ("por_aprobar",)):
        print(f"  {clave} ya está {previa['estado']}: no se toca", flush=True)
    else:
        fid = previa["id"] if previa else str(uuid.uuid4())
        cod = (previa or {}).get("parametros", {}).get("codigo_pieza") or codigo("C")
        urls = [crm.subir(f"contenido-ia/{fid}/lamina-{i + 1:02d}.jpg", j, "image/jpeg") for i, j in enumerate(jpgs)]
        p = parametros_base(crm, d, {"bf_clave": clave, "angulo": dia["angulo"], "codigo_pieza": cod, "alt_textos": alts, "formato": "4:5",
                                     "motor_imagen": "carrusel", "portada_url": urls[0], "solo_local": True, "referentes": refs}, palabra)
        crm.guardar(fila("carrusel", f"Black Friday cargotectura · {dia['fecha'][8:]} nov · {palabra} · {dia['angulo']}", caption, urls, utc(fecha, HORA_PIEZA), p, fid), previa)
        print(f"  carrusel por aprobar: {fid} ({cod})", flush=True)
    subir_historias(crm, d, fecha, hj, [a for _, a, _ in historias], palabra=palabra, refs=[r for _, _, r in historias])


def historias_con_referentes(d: Datos, fecha: dt.date, dia: dict) -> list[tuple[str, str, list[dict]]]:
    """Las 3 historias del día, cada una con sus referentes (cada historia es su propia pieza)."""
    salida = []
    for t in ("cuenta", "angulo", "oferta"):
        REFERENTES_PIEZA.clear()
        h, alt = historia(t, d, fecha, dia)
        salida.append((h, alt, referentes_de_pieza()))
    return salida


def subir_historias(crm: CRM, d: Datos, fecha: dt.date, jpgs: list[Path], alts: list[str], horas: list[str] = HORAS_HISTORIAS, palabra: str = "PRECIO",
                    refs: list[list[dict]] | None = None) -> None:
    nombres = ["cuenta regresiva", "ángulo del día", "la oferta"]
    for i, (j, alt) in enumerate(zip(jpgs, alts)):
        clave = f"{fecha.isoformat()}-historia-{i + 1}"
        previa = crm.existente(clave)
        if previa and previa["estado"] not in (("por_aprobar", "pendiente") if CORREGIR[0] else ("por_aprobar",)):
            continue
        fid = previa["id"] if previa else str(uuid.uuid4())
        url = crm.subir(f"contenido-ia/{fid}/historia.jpg", j, "image/jpeg")
        r = (refs or [[]] * len(jpgs))[i]
        p = parametros_base(crm, d, {"bf_clave": clave, "origen": "campana", "alt_textos": [alt], "formato": "9:16", "referentes": r}, palabra)
        crm.guardar(fila("story", f"Black Friday · historia {fecha.day} nov · {nombres[i]}", con_referentes(f"Historia: {alt}", r), [url], utc(fecha, horas[i]), p, fid), previa)
    print(f"  3 historias por aprobar del {fecha.isoformat()}", flush=True)


def hacer_hoy(nav, d: Datos, crm: CRM | None, reel: Path | None) -> None:
    """3 de noviembre: el reel principal (hecho aparte con HyperFrames) + sus 3 historias."""
    fecha = dt.date(2026, 11, 3)
    carpeta = SALIDA / "2026-11-03"
    carpeta.mkdir(parents=True, exist_ok=True)
    dia = {"palabra": "PRECIO", "laminas": [{"foto": "chim/10", "t": "Lujo a menos de $700 por m²", "s": "Suites y casas de 60 m² o más, en Quito y los valles. + IVA."}],
           "_fotos": {"cuenta": "chim/10", "angulo": "chim/09", "oferta": "ayangue/09"}}
    historias = historias_con_referentes(d, fecha, dia)
    hj = [dibujar(nav, h, 1080, 1920, carpeta / f"historia-{i + 1}.jpg", f"{CAMPANA}-hoy-h", i + 1) for i, (h, _, _) in enumerate(historias)]
    caption = con_calculadora(d.llenar(d.campana["hoy"]["caption"] + "\n\n" + d.campana["caption_cola"], fecha))
    (carpeta / "texto.txt").write_text(caption, encoding="utf-8")
    print(f"hoy · dibujado en {carpeta}", flush=True)
    if not crm:
        return
    if reel:
        clave = "2026-11-03-reel"
        previa = crm.existente(clave)
        if not previa or previa["estado"] in (("por_aprobar", "pendiente") if CORREGIR[0] else ("por_aprobar",)):
            fid = previa["id"] if previa else str(uuid.uuid4())
            cod = (previa or {}).get("parametros", {}).get("codigo_pieza") or codigo("R")
            url = crm.subir(f"contenido-ia/{fid}/reel.mp4", reel, "video/mp4")
            portada = carpeta / "portada.jpg"
            portada_url = crm.subir(f"contenido-ia/{fid}/portada.jpg", portada, "image/jpeg") if portada.exists() else None
            p = parametros_base(crm, d, {"bf_clave": clave, "angulo": "obra", "codigo_pieza": cod, "formato": "9:16", "portada_url": portada_url}, "PRECIO")
            crm.guardar(fila("reel", "Black Friday cargotectura · 3 nov · reel principal", caption, [url], utc(fecha, "20:00"), p, fid), previa)
            print(f"  reel por aprobar: {fid} ({cod})", flush=True)
    subir_historias(crm, d, fecha, hj, [a for _, a, _ in historias], ["19:30", "20:30", "21:30"], refs=[r for _, _, r in historias])


def hacer_anuncios(nav, d: Datos, crm: CRM | None, reel_url: str | None) -> None:
    """Creativos para Meta (cuenta Le Paysage, botón a WhatsApp). Van a la Biblioteca con la etiqueta «anuncio»: NO se crea nada en Meta."""
    fecha = dt.date.today()
    carpeta = SALIDA / "anuncios"
    carpeta.mkdir(parents=True, exist_ok=True)
    for a in d.campana["anuncios"]:
        textos = {k: d.llenar(a[k], fecha, a["palabra"]) for k in ("titulo", "texto", "descripcion")}
        url = reel_url
        REFERENTES_PIEZA.clear()
        if "imagen" in a:
            j = dibujar(nav, anuncio_imagen(a, d, fecha), 1080, 1350, carpeta / f"{a['id']}.jpg", f"{CAMPANA}-{a['id']}", 2)
            url = crm.subir(f"campanas/{CAMPANA}/{a['id']}.jpg", j, "image/jpeg") if crm else str(j)
        (carpeta / f"{a['id']}.txt").write_text(json.dumps({**textos, "formato": a["formato"], "url": url}, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"anuncio {a['id']}: {textos['titulo']}", flush=True)
        if not crm or not url:
            continue
        refs = referentes_de_pieza() if "imagen" in a else []
        if refs:   # el texto del anuncio también lo dice (misma línea que las publicaciones)
            textos["texto"] = con_referentes(textos["texto"], refs)
        cont = {"url": url, "urls": [url], "campana": CAMPANA, "formato": a["formato"], **textos, "referentes": refs, "boton": "WHATSAPP_MESSAGE", "mensaje_whatsapp": a["palabra"], "segmento": a["segmento"],
                "cuenta_publicidad": "Le Paysage Properties", "pagina": "321 Negocios Inmobiliario", "instagram": "@tresdosuno.inmo",
                "estado": "por_aprobar", "nota": "Creativo listo para Meta. No se creó nada en Meta: el presupuesto y la publicación los decide Byron."}
        h = {**crm.h, "Content-Type": "application/json", "Prefer": "return=representation"}
        ya = crm.get(f"estudio_biblioteca?select=id&tipo=eq.archivo&contenido->>bf_id=eq.{a['id']}")
        cuerpo = {"tipo": "archivo", "motor": "ambos", "nombre": f"Anuncio Black Friday · {textos['titulo']}", "descripcion": textos["texto"][:300],
                  "preview_url": url if url.endswith(".jpg") else None, "tags": ["anuncio", CAMPANA, "le-paysage", "por-aprobar"], "origen": "propio",
                  "empresa_id": EMPRESA, "contenido": {**cont, "bf_id": a["id"]}}
        if ya:
            crm.c.patch(f"{crm.url}/rest/v1/estudio_biblioteca?id=eq.{ya[0]['id']}", headers=h, json=cuerpo).raise_for_status()
        else:
            crm.c.post(f"{crm.url}/rest/v1/estudio_biblioteca", headers=h, json=cuerpo).raise_for_status()


def main() -> int:
    a = argparse.ArgumentParser()
    a.add_argument("--subir", action="store_true")
    a.add_argument("--dia", default="")
    a.add_argument("--hoy", action="store_true", help="solo el 3 de noviembre (reel + historias)")
    a.add_argument("--reel", default="", help="MP4 del reel del 3 de noviembre")
    a.add_argument("--anuncios", action="store_true")
    a.add_argument("--corregir-programadas", action="store_true", help="actualiza también las piezas ya programadas (nunca las publicadas)")
    a.add_argument("--fotos", action="store_true", help="no dibuja: escribe en BF_SALIDA/fotos-usadas.json qué foto va en qué pieza")
    x = a.parse_args()
    from playwright.sync_api import sync_playwright
    d = Datos()
    CORREGIR[0] = x.corregir_programadas
    crm = CRM() if x.subir else None
    print(f"cupos que quedan según el sistema: {d.cupos_quedan if d.cupos_quedan is not None else 'sin dato (se usa el total)'}", flush=True)
    with sync_playwright() as p:
        nav = p.chromium.launch(channel="chrome")
        if x.anuncios:
            reel_url = None
            if crm:
                r = crm.existente("2026-11-03-reel")
                reel_url = (crm.get(f"publicaciones_programadas?select=media_urls&id=eq.{r['id']}")[0]["media_urls"][0]) if r else None
            hacer_anuncios(nav, d, crm, reel_url)
        elif x.hoy:
            hacer_hoy(nav, d, crm, Path(x.reel) if x.reel else None)
        else:
            SOLO_FOTOS[0] = x.fotos
            for dia in d.campana["dias"]:
                if not x.dia or dia["fecha"] == x.dia:
                    hacer_dia(nav, d, crm, dia)
            if not x.dia:
                for a_ in d.campana["anuncios"]:
                    if a_["fuente"] != "reel":
                        PIEZA_ACTUAL[0] = f"anuncio {a_['palabra']}"
                        foto(a_["fuente"])
                (SALIDA / "fotos-usadas.json").write_text(json.dumps(DONDE, ensure_ascii=False, indent=1), encoding="utf-8")
        nav.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
