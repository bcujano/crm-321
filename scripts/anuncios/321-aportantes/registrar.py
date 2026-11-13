"""Registra en el CRM (Marketing → Biblioteca, tipo «archivo») los creativos de pauta para aportantes de terreno, como «por aprobar».

- No duplica: cada pieza lleva `contenido.pieza` = «anuncios-321-aportantes/<id>»; si ya existe, se actualiza la misma fila.
- Etiquetas: anuncio, anuncios-321, aportantes, por-aprobar (y borrador-meta cuando `meta.json` trae el id del anuncio).
- Anota el uso de cada foto en su ficha del banco de material propio (`contenido.usado_en`), como pide `docs/49`.
- Una sola escritura en lote para las filas nuevas (regla H: disco limitado). No toca la cola de publicaciones.
Llaves: C:\\dev\\crm-321\\.env.local (nunca se imprimen). Uso: python scripts/anuncios/321-aportantes/registrar.py
"""
from __future__ import annotations

import datetime as dt
import json
from pathlib import Path

import httpx

AQUI = Path(__file__).resolve().parent
ENV = Path(r"C:\dev\crm-321\.env.local")
EMPRESA = "00000000-0000-0000-0000-000000000321"


def main() -> None:
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}
    url, key = env["NEXT_PUBLIC_SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"]
    c = httpx.Client(timeout=60, headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json", "Prefer": "return=representation"})
    import sys
    v2 = "--v2" in sys.argv          # tanda v2 (carteles.py). Sin --v2: las 8 de la v1, que Byron rechazó el 12-nov y quedan ARCHIVADAS
    piezas = json.loads((AQUI / ("aportantes-v2.json" if v2 else "aportantes.json")).read_text(encoding="utf-8"))
    todo = json.loads((AQUI / "meta.json").read_text(encoding="utf-8")) if (AQUI / "meta.json").exists() else {}
    meta = todo.get("anuncios_v2" if v2 else "anuncios_v1", {})
    carpeta = "anuncios-321-aportantes-v2" if v2 else "anuncios-321-aportantes"
    previas = {x["contenido"].get("pieza"): x["id"] for x in
               c.get(f"{url}/rest/v1/estudio_biblioteca", params={"select": "id,contenido", "contenido->>pieza": f"like.{carpeta}/*"}).json()}
    nuevas, cambiadas, ids = [], 0, {}
    for p in piezas:
        if not p.get("urls"):
            print("sin archivo en R2:", p["id"]); continue
        clave = f"{carpeta}/{p['id']}"
        f = {"tipo": "archivo", "motor": "ambos", "origen": "propio", "empresa_id": EMPRESA,
             "nombre": (f"Anuncio 321 · {p['codigo']} · {p['titulo']}" if v2 else f"ARCHIVADO · Anuncio 321 · {p['codigo']} · {p['titulo']}")[:140], "descripcion": p["texto"][:2000],
             "contenido": {"pieza": clave, "codigo": p["codigo"], "url": p["urls"][0], "urls": p["urls"], "clase": "imagen", "formato": p["formato"],
                           "palabra": p["palabra"], "concepto": p["angulo"], "diseno": p["diseno"], "linea": "aportantes de terreno",
                           "referente": p["referente"]["enlace"], "promete": p["promete"], "origen_datos": p["origen"], "foto": p.get("foto"),
                           "estado_meta": ("borrador-meta" if meta.get(p["id"]) else "por-aprobar") if v2 else "archivado", "meta_ad_id": meta.get(p["id"]), "tanda": "v2" if v2 else "v1",
                           "cuenta": "@tresdosuno.inmo"},
             "preview_url": p["urls"][0],
             "tags": (["anuncio", "anuncios-321", "aportantes", "v2", "por-aprobar"] + (["borrador-meta"] if meta.get(p["id"]) else [])) if v2
                     else ["anuncio-archivado", "aportantes-v1", "archivado"]}
        if clave in previas:
            c.patch(f"{url}/rest/v1/estudio_biblioteca", params={"id": f"eq.{previas[clave]}"}, json=f).raise_for_status()
            cambiadas += 1; ids[p["id"]] = previas[clave]
        else:
            nuevas.append((p["id"], f))
    if nuevas:
        r = c.post(f"{url}/rest/v1/estudio_biblioteca", json=[f for _, f in nuevas]); r.raise_for_status()
        for (pid, _), fila in zip(nuevas, r.json()):
            ids[pid] = fila["id"]
    print(f"biblioteca: {len(nuevas)} nuevas, {cambiadas} actualizadas")

    # Uso de cada foto en el banco de material propio (una fila por foto; no se repite si ya está anotado).
    hoy = dt.datetime.now(dt.timezone.utc).isoformat()
    for p in piezas:
        if p["id"] not in ids or not p.get("foto"):
            continue
        fichas = c.get(f"{url}/rest/v1/estudio_biblioteca", params={"select": "id,contenido", "tags": "cs.{material-propio}",
                                                                    "contenido->>huella": f"like.{p['foto']['huella']}*"}).json()
        for fi in fichas:
            usado = fi["contenido"].get("usado_en") or []
            if any(u.get("pieza_id") == ids[p["id"]] for u in usado):
                continue
            cont = {**fi["contenido"], "usado_en": usado + [{"pieza_id": ids[p["id"]], "marca": "321", "fecha": hoy, "motor": "anuncio"}]}
            c.patch(f"{url}/rest/v1/estudio_biblioteca", params={"id": f"eq.{fi['id']}"}, json={"contenido": cont}).raise_for_status()
            print("uso anotado:", p["foto"]["huella"], "->", p["codigo"])


if __name__ == "__main__":
    main()
