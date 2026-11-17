"""Aportantes · orgánico primero (Byron, 2026-11-16: «los creativos los vamos a usar como orgánico primero y de ahí lanzamos pauta a los
ganadores» · «reels carruseles historias»).

Deja el calendario en la cola del CRM en estado `por_aprobar` (nunca `pendiente`: nada sale sin que Byron apruebe cada pieza):
  · Feed de 321, máximo UNA pieza de aportantes al día, 16:30 (hueco libre de la cola de 321: 08:00, 11:00, 12:00, 14:30, 19:00 y 20:00
    ya están tomados): el reel APORTE, el carrusel POTENCIAL y el reel OBRA corregido.
  · Historias, una al día, 10:00 (entre las de Black Friday de 08:30 y 11:30): los seis carteles, pasados a 9:16 (el cartel 4:5 entero,
    sin recortar, sobre su mismo color de fondo). Los archivos van a Cloudflare R2.
Cada pieza lleva `parametros.fuente = anuncios-321-aportantes`, su palabra y `codigo_pieza`.

No duplica: reconoce cada pieza por `parametros.pieza_anuncio`. Solo toca piezas en `por_aprobar` o `por_generar`.
Uso: C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321-aportantes/programar.py [--ver]
"""
from __future__ import annotations

import datetime as dt
import io
import json
import sys
import time
from pathlib import Path

import httpx
from PIL import Image

import subir as r2

AQUI = Path(__file__).resolve().parent
ENV = Path(r"C:\dev\crm-321\.env.local")
TABLA = "publicaciones_programadas"
EC = dt.timezone(dt.timedelta(hours=-5))
FUENTE = "anuncios-321-aportantes"
MARCA = "321 Soluciones Inmobiliarias"
WA = "593963970078"
# Feed: pieza_anuncio → (día de noviembre, hora de Ecuador)
FEED = {
    "anuncios-321-aportantes-v2/reel-aporte": (18, "16:30"),
    "anuncios-321-aportantes-v2/ap2-potencial": (19, "16:30"),
    "anuncios-321-aportantes-v2/reel-obra-b": (20, "16:30"),
}
# Historias: cartel → día de noviembre (10:00). Primero los cuatro del plan de pauta.
HISTORIAS = {"ap2-califica": 17, "ap2-aporte": 18, "ap2-socio": 19, "ap2-parado": 20, "ap2-opciones": 21, "ap2-obra": 22}
HORA_HISTORIA = "10:00"


def utc(dia: int, hora: str) -> str:
    h, m = map(int, hora.split(":"))
    return dt.datetime(2026, 11, dia, h, m, tzinfo=EC).astimezone(dt.timezone.utc).isoformat()


def a_historia(cartel: Path) -> bytes:
    """El cartel 4:5 entero y centrado en 1080 × 1920; arriba y abajo sigue el color del borde del propio cartel."""
    im = Image.open(cartel).convert("RGB")
    assert im.size == (1080, 1350), im.size
    lienzo = Image.new("RGB", (1080, 1920))
    y = (1920 - 1350) // 2
    for banda, fila in (((0, 0, 1080, y), 2), ((0, y + 1350, 1080, 1920), 1347)):
        tira = im.crop((0, fila, 1080, fila + 1)).resize((1080, banda[3] - banda[1]))
        lienzo.paste(tira, banda[:2])
    lienzo.paste(im, (0, y))
    b = io.BytesIO()
    lienzo.save(b, "JPEG", quality=92)
    return b.getvalue()


def main() -> None:
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}
    url, key = env["NEXT_PUBLIC_SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"]
    c = httpx.Client(timeout=60, headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json", "Prefer": "return=representation"})
    T = f"{url}/rest/v1/{TABLA}"
    filas = c.get(T, params={"select": "*", "parametros->>pieza_anuncio": "like.anuncios-321-aportantes-v2/*", "estado": "neq.cancelado"}).json()
    ya = {f["parametros"]["pieza_anuncio"]: f for f in filas}
    if "--ver" in sys.argv:
        for f in sorted(filas, key=lambda f: f["fecha_programada"]):
            p = f["parametros"]
            print(dt.datetime.fromisoformat(f["fecha_programada"]).astimezone(EC).strftime("%a %d-%b %H:%M"), "|", f["tipo"].ljust(8), "|", f["estado"].ljust(11), "|",
                  (p.get("codigo_pieza") or p.get("codigo_anuncio") or "").ljust(8), "|", (p.get("palabra_clave") or "").ljust(9), "|", p["pieza_anuncio"].split("/")[-1])
        return
    # 1) Feed: solo fecha, fuente y código; el contenido lo hizo la fábrica.
    for pieza, (dia, hora) in FEED.items():
        f = ya.get(pieza)
        if not f or f["estado"] not in ("por_aprobar", "por_generar", "generando"):
            print("feed, no se toca:", pieza, f and f["estado"]); continue
        p = f["parametros"]
        # Se leen los parámetros frescos y se cambia solo lo propio (la fábrica puede estar escribiendo los suyos).
        nuevo = {"fuente": FUENTE, "codigo_pieza": p.get("codigo_pieza") or p["codigo_anuncio"]}
        if not p.get("palabra_clave") and pieza.endswith("ap2-potencial"):
            nuevo["palabra_clave"] = "POTENCIAL"
        r = c.patch(T, params={"id": f"eq.{f['id']}", "estado": f"eq.{f['estado']}"}, json={"fecha_programada": utc(dia, hora), "parametros": {**p, **nuevo}})
        r.raise_for_status()
        print("feed:", pieza.split("/")[-1], f["estado"], dia, hora, "ok" if r.json() else "cambió de estado mientras tanto: volver a correr")
    # 2) Historias: los seis carteles.
    carteles = {p["id"]: p for p in json.loads((AQUI / "aportantes-v2.json").read_text(encoding="utf-8"))}
    modelo = ya["anuncios-321-aportantes-v2/ap2-potencial"]
    mp = modelo["parametros"]
    nuevas = []
    for cid, dia in HISTORIAS.items():
        ca = carteles[cid]
        pieza = f"anuncios-321-aportantes-v2/historia-{cid}"
        if pieza in ya and ya[pieza]["estado"] != "por_aprobar":
            print("historia, no se toca:", cid, ya[pieza]["estado"]); continue
        datos = a_historia(AQUI / ca["archivo"])
        (AQUI / "salida" / f"historia-{cid}.jpg").write_bytes(datos)
        clave = f"{r2.CARPETA}/historia-{cid}.jpg"
        r2.subir(env, clave, datos, "image/jpeg")
        img = f"{env['R2_PUBLIC_URL']}/{clave}"
        httpx.get(img, params={"v": int(time.time())}, timeout=60).raise_for_status()
        pal, cod = ca["palabra"], f"{ca['codigo']}-H"
        alt = f"Cartel: {ca['titulo']} Desde 600 m² · Quito y valles · Escrituras al día. Escribe {pal} por WhatsApp al +593 96 397 0078."
        par = {
            "linea": "inmobiliaria", "motor": "manual", "origen": "tema", "formato": "9:16", "fuente": FUENTE, "codigo_pieza": cod, "codigo_anuncio": ca["codigo"],
            "pieza_anuncio": pieza, "etiquetas": ["organico"], "etiquetas_anuncio": ["anuncio", "anuncios-321", "aportantes", "v2", "historia"],
            "marca_id": mp["marca_id"], "cuenta_ig": mp["cuenta_ig"], "pagina_id": mp["pagina_id"], "cuenta_nombre": MARCA,
            "marca_agua": {**mp["marca_agua"], "marca": MARCA}, "alt_textos": [alt], "palabra_clave": pal,
            "entregable": {"id": "whatsapp", "url": f"https://wa.me/{WA}", "tipo": "whatsapp", "nombre": f"Conversación con {MARCA} por WhatsApp"},
            # Mismo privado del carrusel POTENCIAL (sin «sin costo»: Byron no lo ha dicho). Lo aprueba Byron con la pieza.
            "mensaje_dm": (f"Hola, gracias por escribir {pal}. Mándanos la ubicación (o la clave catastral) y cuánto mide tu terreno. Revisamos qué permite la "
                           f"normativa en ese terreno y te contamos cómo sería aportarlo a un proyecto de 321.\n\nTambién puedes escribirnos por WhatsApp: https://wa.me/{WA}?text={pal}"),
            "respuesta_comentario": f"Escríbenos {pal} por WhatsApp al +593 96 397 0078 con la ubicación y el tamaño de tu terreno, y lo revisamos contigo.",
        }
        fila = {"propiedad_source": "auto", "propiedad_id": "auto", "propiedad_nombre": f"Aportantes · historia · {pal}", "tipo": "story", "caption": f"Historia: {alt}",
                "media_urls": [img], "plataformas": ["instagram"], "fecha_programada": utc(dia, HORA_HISTORIA), "estado": "por_aprobar", "origen": "ia",
                "linea": "inmobiliario", "requiere_aprobacion": True, "empresa_id": modelo["empresa_id"], "parametros": par}
        if pieza in ya:
            r = c.patch(T, params={"id": f"eq.{ya[pieza]['id']}", "estado": "eq.por_aprobar"}, json=fila)
            r.raise_for_status()
            print("historia actualizada:", cod, dia)
        else:
            nuevas.append(fila)
    if nuevas:
        r = c.post(T, json=nuevas)
        r.raise_for_status()
        for f in r.json():
            print("historia en cola:", f["parametros"]["codigo_pieza"], f["id"], f["estado"], f["fecha_programada"])


if __name__ == "__main__":
    main()
