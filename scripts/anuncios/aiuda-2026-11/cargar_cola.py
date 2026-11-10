"""Carga en el CRM (Marketing IA → Por aprobar, cuenta @aiuda.ia) todas las piezas de anuncios de AiUDA: ola 1, ola 2, ola 3 y venta
rápida, con el audio y los rótulos corregidos. Byron (2026-11-10): «todo lo que creamos para anuncios quiero que se vea en mi sistema y se
programe para publicar… además de lo que ya esté programado».

- Solo INSERTA filas nuevas en publicaciones_programadas con estado «por_aprobar» y requiere_aprobacion=true: nunca toca lo que ya está
  programado, y el publicador solo toma filas «pendiente», así que nada sale solo.
- SIN FECHA todavía (la confirma Byron, «máximo hasta el 11 de noviembre»). La columna no admite vacío: se pone 2099-01-01 como marca de
  «sin fecha» (parametros.sin_fecha = true). Queda fuera del horizonte de la producción continua, así que no le quita turnos a la agenda.
  Al publicar desde el panel se le pone la fecha real.
- Sin duplicar: cada pieza lleva parametros.codigo_pieza = su id de anuncio; si ya existe una fila con ese código, se salta.
- Los archivos se suben al Storage público (ai-generated-ads/anuncios/aiuda/…), sin pisar.
Uso: python cargar_cola.py            (simulacro: dice qué cargaría)
     python cargar_cola.py --cargar   (sube archivos e inserta)"""
import json
import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent))
from subir_storage import H, URL, subir  # noqa: E402

AQUI = Path(__file__).resolve().parent
IG = "17841412271290888"
EMPRESA = "00000000-0000-0000-0000-000000000321"
SIN_FECHA = "2099-01-01T17:00:00+00:00"


def piezas() -> list[dict]:
    out = []
    camp = json.loads((AQUI / "campana.json").read_text(encoding="utf-8"))
    for c in camp["campanas"]:
        for a in c["anuncios"]:
            img = "png/a2-chat-nocturno-corregido.png" if a["id"] == "aiu-a2-chat" else a["imagen"]   # rótulo corregido (2026-11-09)
            out.append(dict(codigo=a["id"], ola="ola 1", tipo="post", archivos=[AQUI / img], palabra=a["palabra"],
                            caption=f"{a['texto']}\n\nEscríbenos {a['palabra']} por WhatsApp.", carpeta="ola1"))
    for ola, f, base in (("ola 2", "ola2/ola2.json", AQUI / "ola2"), ("ola 3", "ola3/ola3.json", AQUI / "ola3"),
                         ("venta rápida", "venta-rapida/venta-rapida.json", AQUI / "venta-rapida")):
        d = json.loads((AQUI / f).read_text(encoding="utf-8"))
        for c in d["creativos"]:
            arch = c.get("archivos") or c["archivo"]
            arch = [arch] if isinstance(arch, str) else arch
            tipo = "reel" if arch[0].endswith(".mp4") else "carrusel" if len(arch) > 1 else "post"
            texto = c["texto"].strip()
            if c["palabra"] not in texto:
                texto += f"\n\nEscríbenos {c['palabra']} por WhatsApp."
            out.append(dict(codigo=c["id"], ola=ola, tipo=tipo, archivos=[base / a for a in arch], palabra=c["palabra"], caption=texto,
                            carpeta=f.split("/")[0], meta_ad_id=c.get("meta_ad_id")))
    return out


def ya_cargadas() -> set[str]:
    r = httpx.get(f"{URL}/rest/v1/publicaciones_programadas", headers=H, timeout=60,
                  params={"select": "codigo:parametros->>codigo_pieza", "parametros->>fuente": "eq.anuncios-aiuda"})
    return {x["codigo"] for x in r.json() if x.get("codigo")}


def fila(p: dict, urls: list[str]) -> dict:
    return {
        "origen": "manual", "estado": "por_aprobar", "linea": "marca_personal", "tipo": p["tipo"], "fecha_programada": SIN_FECHA,
        "plataformas": ["instagram"] if p["tipo"] == "carrusel" else ["instagram", "facebook"],
        "propiedad_source": "marca_personal", "propiedad_id": "marca_personal", "propiedad_nombre": "AiUDA Academy",
        "caption": p["caption"], "media_urls": urls, "requiere_aprobacion": True, "empresa_id": EMPRESA,
        "parametros": {"cuenta_ig": IG, "codigo_pieza": p["codigo"], "palabra_clave": p["palabra"], "fuente": "anuncios-aiuda",
                       "ola": p["ola"], "sin_fecha": True, "etiquetas": ["ads", "aiuda", "anuncio"],
                       "nota": "Pieza de anuncios de AiUDA; la fecha la confirma Byron (máx. 11-nov).",
                       **({"meta_ad_id": p["meta_ad_id"]} if p.get("meta_ad_id") else {})},
    }


if __name__ == "__main__":
    cargar = "--cargar" in sys.argv
    hechas = ya_cargadas()
    todas = piezas()
    faltan = [p for p in todas if p["codigo"] not in hechas]
    print(f"piezas: {len(todas)} · ya en el CRM: {len(todas) - len(faltan)} · por cargar: {len(faltan)}")
    for p in faltan:
        falt = [str(a) for a in p["archivos"] if not a.exists()]
        print(f"  {p['ola']:13} {p['tipo']:8} {p['codigo']:24} {p['palabra']:11} {len(p['archivos'])} archivo(s)" + (f"  FALTA {falt}" if falt else ""))
    if not cargar:
        sys.exit(0)
    filas = []
    for p in faltan:
        urls = [subir("ai-generated-ads", f"anuncios/aiuda/{p['carpeta']}/{p['codigo']}", a) for a in p["archivos"]]
        filas.append(fila(p, urls))
    if filas:
        r = httpx.post(f"{URL}/rest/v1/publicaciones_programadas", json=filas, timeout=120,
                       headers={**H, "Content-Type": "application/json", "Prefer": "return=representation"})
        print(r.status_code, r.text[:300] if r.status_code >= 300 else f"{len(r.json())} filas insertadas")
