"""Registra en el CRM (Marketing → Biblioteca, tipo «archivo») todas las piezas de pauta de 321: ola 1, 2 y 3, con su archivo final
(fotos, láminas de carrusel y reels con audio), su texto, palabra y, si ya está en Meta, el id del anuncio. Byron (2026-11-10, vía ADS):
«todo lo que creamos para anuncios quiero que se vea en mi sistema».

- No duplica: cada pieza lleva `contenido.pieza` = «anuncios-321/<id>»; si ya existe, se actualiza (mismo id de fila).
- No toca la cola de publicaciones: `publicaciones_programadas.fecha_programada` es obligatoria y la fecha la confirma Byron. Para la cola,
  ver `cola.py` (se corre recién con la fecha y de acuerdo con la dueña del orgánico de Black Friday).
- Etiquetas: anuncio, anuncios-321, ola-N, black-friday-2026 (si es de Black Friday), en-meta / en-rotacion / reserva según su estado.
Llaves: C:\\dev\\crm-321\\.env.local (nunca se imprimen). Uso: python scripts/anuncios/321/registrar.py
"""
from __future__ import annotations

import json
from pathlib import Path

import httpx

AQUI = Path(__file__).resolve().parent
ENV = Path(r"C:\dev\crm-321\.env.local")
EMPRESA = "00000000-0000-0000-0000-000000000321"
# Los archivos viven en Cloudflare R2 (2026-11-11: Byron aprobó R2 y bajar Supabase Storage a lo gratis). Misma ruta que tenían en Supabase.
_R2 = next(l.partition("=")[2].strip().strip('"') for l in ENV.read_text(encoding="utf-8").splitlines() if l.startswith("R2_PUBLIC_URL="))
ST = f"{_R2}/ai-generated-ads/campanas/anuncios-321"

# Estado en Meta (leído el 2026-11-10): anuncio activo, borrador de rotación o reserva.
EN_META = {"o3-tachado": "120253340402870220", "o3-reloj": "120253340403230220", "o3-esperar": "120253340403400220",
           "o3-modelos": "120253340403530220", "o3-byron": "120253340403630220", "o3-obra": "120253340403720220"}
ROTACION = {"o2-mar": "120253340592800220", "o2-estudio": "120253340593500220", "o2-lujo": "120253340593920220",
            "o2-semanas": "120253340594950220", "o2-valle": "120253340595580220", "o2-horno": "120253340598910220",
            "bf-calculadora": "120253317536610220"}
# Ola 4 aprobadas por Byron (2026-11-16, «aprobadas»): van a pauta o a historias, nunca al feed (plan estratégico 16-nov).
# Valor = id del anuncio en Meta si ya hay borrador.
APROBADAS_O4 = {"o4-obra-byron": "120253446988020220", "o4-obra-sello": None, "o4-obra-barra": None, "o4-obra-cartel": None}
OLA1_META = json.loads((AQUI / "black-friday" / "meta.json").read_text(encoding="utf-8"))["anuncios"]


def piezas() -> list[dict]:
    out = []
    ola1 = json.loads((AQUI / "black-friday" / "salida" / "piezas.json").read_text(encoding="utf-8"))
    for pid, p in ola1.items():
        out.append({"id": pid, "ola": 1, "bf": True, "titulo": p["titulo"], "texto": p["texto"], "palabra": p["palabra"],
                    "formato": "foto 4:5", "urls": [f"{ST}/black-friday/{pid}.jpg"], "audio": None, "concepto": p.get("descripcion")})
    for ola in (2, 3, 4):
        ruta = AQUI / f"ola{ola}" / f"ola{ola}.json"
        if not ruta.exists():
            continue
        for p in json.loads(ruta.read_text(encoding="utf-8")):
            out.append({"id": p["id"], "ola": ola, "bf": p.get("black_friday", False), "titulo": p["titulo"], "texto": p["texto"],
                        "palabra": p["palabra"], "formato": p["formato"], "urls": p.get("urls") or [], "audio": p.get("audio"),
                        "concepto": p.get("concepto") or p.get("familia") or p.get("angulo"), "referente": (p.get("referente") or {}).get("enlace")})
    vr = AQUI / "venta-rapida" / "venta-rapida.json"
    if vr.exists():
        ids = json.loads((AQUI / "venta-rapida" / "meta.json").read_text(encoding="utf-8"))["anuncios"]
        for p in json.loads(vr.read_text(encoding="utf-8")):
            BORRADOR_VR[p["id"]] = ids.get(p["id"])
            out.append({"id": p["id"], "ola": "venta-rapida", "bf": False, "titulo": p["titulo"], "texto": p["texto"], "palabra": p["palabra"],
                        "formato": p["formato"], "urls": p.get("urls") or [], "audio": None, "concepto": p["concepto"],
                        "referente": (p.get("referente") or {}).get("enlace")})
    return out


BORRADOR_VR: dict[str, str | None] = {}


def fila(p: dict) -> dict:
    video = any(u.endswith(".mp4") for u in p["urls"])
    portada = f"{ST}/ola{p['ola']}/{p['id']}-portada.jpg" if video else p["urls"][0]
    if p["id"] in EN_META:
        estado, meta = "en-meta", EN_META[p["id"]]
    elif p["id"] in ROTACION:
        estado, meta = "en-rotacion", ROTACION[p["id"]]
    elif p["ola"] == 1:
        estado, meta = "borrador-meta", OLA1_META.get(p["id"])
    elif p["id"] in BORRADOR_VR:
        estado, meta = "borrador-meta", BORRADOR_VR[p["id"]]
    elif p["id"] in APROBADAS_O4:
        estado, meta = "aprobado", APROBADAS_O4[p["id"]]   # aprobada: a pauta o historias, nunca al feed
    elif p["ola"] == 4:
        estado, meta = "por-aprobar", None     # ola 4: Byron la ve en la galería; nada en Meta ni en la cola
    else:
        estado, meta = "reserva", None
    tags = ["anuncio", "anuncios-321", f"ola-{p['ola']}", estado] + (["black-friday-2026"] if p["bf"] else [])
    return {"tipo": "archivo", "motor": "ambos", "origen": "propio", "empresa_id": EMPRESA,
            "nombre": f"Anuncio 321 · {p['id']} · {p['titulo']}"[:140],
            "descripcion": p["texto"][:2000],
            "contenido": {"pieza": f"anuncios-321/{p['id']}", "url": p["urls"][0], "urls": p["urls"], "clase": "video" if video else "imagen",
                          "formato": p["formato"], "palabra": p["palabra"], "concepto": p.get("concepto"), "ola": p["ola"],
                          "black_friday": p["bf"], "audio": p.get("audio"), "referente": p.get("referente"), "estado_meta": estado,
                          "meta_ad_id": meta, "cuenta": "@tresdosuno.inmo"},
            "preview_url": portada, "tags": tags}


def main() -> None:
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}
    url, key = env["NEXT_PUBLIC_SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"]
    h = {"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json", "Prefer": "return=representation"}
    c = httpx.Client(timeout=60, headers=h)
    previas = {x["contenido"].get("pieza"): x["id"] for x in
               c.get(f"{url}/rest/v1/estudio_biblioteca", params={"select": "id,contenido", "tags": "cs.{anuncios-321}"}).json()}
    nuevas, cambiadas = [], 0
    for p in piezas():
        f = fila(p)
        if not p["urls"]:
            print("sin archivo en Storage:", p["id"]); continue
        fid = previas.get(f["contenido"]["pieza"])
        if fid:
            c.patch(f"{url}/rest/v1/estudio_biblioteca", params={"id": f"eq.{fid}"}, json=f).raise_for_status(); cambiadas += 1
        else:
            nuevas.append(f)
    if nuevas:   # una sola escritura en lote (regla H: disco limitado)
        c.post(f"{url}/rest/v1/estudio_biblioteca", json=nuevas).raise_for_status()
    print(f"biblioteca: {len(nuevas)} nuevas, {cambiadas} actualizadas")


if __name__ == "__main__":
    main()
