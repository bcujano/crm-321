"""Apagado del Black Friday de cargotectura: sábado 28 de noviembre de 2026, 00:00 de Ecuador (Byron: «se borra, y nada de promos ni nada»).

Lo que el sistema hace solo (con --aplicar):
  1. Cancela toda pieza de la campaña que no se publicó (por aprobar, pendiente, por generar): ya no puede salir.
  2. Marca los creativos de Meta de la Biblioteca como vencidos (etiqueta «vencido»).
  3. Pausa en Meta toda campaña activa cuyo nombre diga «Black Friday» (en cualquier cuenta a la que llegue el token).
Lo que no se puede por la API y queda en la lista para Byron: archivar los posts y reels publicados en Instagram (la API no
archiva ni borra), borrar las historias del 27 que siguen vivas hasta 24 h, quitar la destacada y desfijar.

Uso (Python del estudio):
  C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/redes/black-friday-2026/apagar.py            # solo la lista, no cambia nada
  … apagar.py --aplicar                                                                            # el 28 a las 00:00
La lista queda también en Cloudflare R2: ai-generated-ads/campanas/black-friday-2026/apagado.md
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
from pathlib import Path

import httpx

CAMPANA = "black-friday-2026"


def cargar_r2():
    """r2.py vive junto a este archivo; la tarea del 28-nov copia solo apagar.py a una carpeta temporal, así que se lee de GitHub."""
    import importlib.util
    import subprocess
    import sys
    import types
    if importlib.util.find_spec("r2"):
        import r2
        return r2
    fuente = subprocess.run(["git", "-C", r"C:\dev\crm-321", "show", "origin/main:scripts/redes/black-friday-2026/r2.py"],
                            capture_output=True, text=True, encoding="utf-8", check=True).stdout
    modulo = types.ModuleType("r2")
    exec(fuente, modulo.__dict__)  # noqa: S102  (código del propio repo, rama main)
    sys.modules["r2"] = modulo
    return modulo
EC = dt.timezone(dt.timedelta(hours=-5))
FIN = dt.datetime(2026, 11, 28, 0, 0, tzinfo=EC)
GRAPH = "https://graph.facebook.com/v22.0"


def env() -> dict:
    ruta = Path(os.environ.get("CRM_ENV", r"C:\dev\crm-321\.env.local"))
    return {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ruta.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}


def main() -> int:
    a = argparse.ArgumentParser()
    a.add_argument("--aplicar", action="store_true")
    a.add_argument("--forzar", action="store_true", help="aplicar aunque todavía no sea el 28 (solo para probar)")
    x = a.parse_args()
    v = env()
    url, k, token = v["NEXT_PUBLIC_SUPABASE_URL"], v["SUPABASE_SERVICE_ROLE_KEY"], v.get("META_PAGE_ACCESS_TOKEN", "")
    h = {"apikey": k, "Authorization": f"Bearer {k}", "Content-Type": "application/json"}
    c = httpx.Client(timeout=60)
    ahora = dt.datetime.now(EC)
    aplicar = x.aplicar and (ahora >= FIN or x.forzar)
    if x.aplicar and not aplicar:
        print(f"Todavía no es el 28 a las 00:00 (son las {ahora:%d/%m %H:%M}): no se cambia nada. Usa --forzar solo para probar.")

    filas = c.get(f"{url}/rest/v1/publicaciones_programadas?select=id,tipo,estado,fecha_programada,propiedad_nombre,resultado"
                  f"&parametros->>campana=eq.{CAMPANA}&order=fecha_programada", headers=h).json()
    publicadas = [f for f in filas if f["estado"] == "publicado"]
    vivas = [f for f in filas if f["estado"] in ("por_aprobar", "pendiente", "por_generar", "propuesta", "generando", "publicando", "error")]

    lineas = [f"# Apagado del Black Friday de cargotectura · {ahora:%Y-%m-%d %H:%M} (Ecuador)", ""]
    # 1. Piezas que no salieron: se cancelan.
    if aplicar and vivas:
        ids = ",".join(f["id"] for f in vivas)
        c.patch(f"{url}/rest/v1/publicaciones_programadas?id=in.({ids})", headers=h,
                json={"estado": "cancelado", "updated_at": ahora.isoformat()}).raise_for_status()
    lineas.append(f"## Hecho por el sistema\n- Piezas sin publicar {'canceladas' if aplicar else 'que se cancelarán'}: {len(vivas)}.")

    # 2. Creativos de la Biblioteca.
    bib = c.get(f"{url}/rest/v1/estudio_biblioteca?select=id,nombre,tags,contenido&tags=cs.{{{CAMPANA}}}", headers=h).json()
    if aplicar:
        for b in bib:
            tags = [t for t in b["tags"] if t != "por-aprobar"] + ["vencido"]
            c.patch(f"{url}/rest/v1/estudio_biblioteca?id=eq.{b['id']}", headers=h,
                    json={"tags": sorted(set(tags)), "contenido": {**b["contenido"], "estado": "vencido"}}).raise_for_status()
    lineas.append(f"- Creativos de Meta en la Biblioteca {'marcados vencidos' if aplicar else 'que se marcarán vencidos'}: {len(bib)}.")

    # 3. Campañas de Meta con «Black Friday» en el nombre: se pausan (pausar no borra nada y se puede deshacer).
    pausadas, activas = [], []
    if token:
        cuentas = c.get(f"{GRAPH}/me/adaccounts", params={"fields": "name,account_id", "limit": 100, "access_token": token}).json().get("data", [])
        for cu in cuentas:
            camps = c.get(f"{GRAPH}/{cu['id']}/campaigns", params={"fields": "name,effective_status", "limit": 200, "access_token": token}).json().get("data", [])
            for cp in camps:
                if re.search(r"black\s*friday", cp.get("name", ""), re.I) and cp.get("effective_status") == "ACTIVE":
                    activas.append(f"{cp['name']} ({cu['name']})")
                    if aplicar:
                        r = c.post(f"{GRAPH}/{cp['id']}", data={"status": "PAUSED", "access_token": token}).json()
                        if r.get("success"):
                            pausadas.append(f"{cp['name']} ({cu['name']})")
    if aplicar:
        lineas.append(f"- Campañas de Meta pausadas: {', '.join(pausadas) or 'ninguna activa con «Black Friday» en el nombre'}.")
        falla = [n for n in activas if n not in pausadas]
        if falla:
            lineas.append(f"- **No se pudieron pausar (hazlo a mano):** {', '.join(falla)}.")
    else:
        lineas.append(f"- Campañas de Meta activas con «Black Friday» en el nombre (se pausarán): {', '.join(activas) or 'ninguna'}.")

    # 4. Lo publicado: la API de Instagram no archiva ni borra; va a la lista de Byron con su enlace.
    lineas += ["", "## Para Byron, a mano (Instagram no deja hacerlo por la API)"]
    posts, historias = [], []
    for f in publicadas:
        for r in f.get("resultado") or []:
            if r.get("platform") != "instagram" or not r.get("media_id"):
                continue
            enlace = ""
            if token:
                enlace = c.get(f"{GRAPH}/{r['media_id']}", params={"fields": "permalink", "access_token": token}).json().get("permalink", "")
            dia = dt.datetime.fromisoformat(f["fecha_programada"]).astimezone(EC)
            (historias if f["tipo"] == "story" else posts).append((dia, f["tipo"], f["propiedad_nombre"], enlace))
    lineas.append(f"1. **Archivar en Instagram** (… → Archivar) estos {len(posts)} posts y reels:")
    lineas += [f"   - {d:%d/%m} · {t} · {n}{' · ' + e if e else ''}" for d, t, n, e in posts] or ["   - (ninguno publicado)"]
    del27 = [x for x in historias if x[0] >= FIN - dt.timedelta(hours=24)]
    lineas.append(f"2. **Borrar las historias que siguen vivas** (duran 24 h): {len(del27)} publicadas desde el 27 a las 00:00.")
    lineas += [f"   - {d:%d/%m %H:%M} · {n}" for d, _, n, _ in del27]
    lineas += ["3. **Quitar la historia destacada** de Black Friday, si se creó (perfil → mantener presionada → Eliminar destacada).",
               "4. **Desfijar** los posts o reels de Black Friday fijados en el perfil (… → Dejar de fijar).",
               "5. **Meta:** revisar en el Administrador de anuncios que no quede nada de Black Friday activo (el sistema pausa por nombre).",
               "", f"Historias publicadas en total: {len(historias)} (las anteriores al 27 ya vencieron solas)."]
    texto = "\n".join(lineas) + "\n"
    print(texto)
    try:   # la lista también queda en R2; si falla, el apagado ya se hizo y la lista está arriba
        cargar_r2().subir(v, f"campanas/{CAMPANA}/apagado.md", texto.encode("utf-8"), "text/markdown; charset=utf-8")
        print(f"Lista guardada en R2: campanas/{CAMPANA}/apagado.md")
    except Exception as err:  # noqa: BLE001
        print(f"No se pudo guardar la lista en R2 ({err}); queda en este informe.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
