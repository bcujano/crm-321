"""Trae el estado de las piezas que hacen las fábricas del CRM (los reels y el carrusel de la tanda v2) y deja `fabricas.json` (no se sube)
para que la galería las muestre: de cada reel terminado saca fotogramas con ffmpeg (inicio, tercios y cierre) y de cada carrusel baja las
láminas. Solo lee: no cambia nada en la base. Uso: python scripts/anuncios/321-aportantes/fabricas.py"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

import httpx

AQUI = Path(__file__).resolve().parent
ENV = Path(r"C:\dev\crm-321\.env.local")
FAB = AQUI / "salida" / "fab"
M = json.loads((AQUI / "meta.json").read_text(encoding="utf-8"))
MOMENTOS = [0.02, 0.2, 0.45, 0.7, 0.97]  # parte del reel en la que se saca cada fotograma


def duracion(mp4: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp4)], capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


def main() -> None:
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}
    url, key = env["NEXT_PUBLIC_SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"]
    c = httpx.Client(timeout=120, headers={"apikey": key, "Authorization": f"Bearer {key}"}, follow_redirects=True)
    FAB.mkdir(parents=True, exist_ok=True)
    sal = {}
    for k, f in M["fabricas"].items():
        fila = c.get(f"{url}/rest/v1/publicaciones_programadas", params={"select": "estado,caption,media_urls,error_mensaje,updated_at", "id": f"eq.{f['pieza_id']}"}).json()[0]
        d = {"estado": fila["estado"], "caption": fila["caption"], "media_urls": fila["media_urls"] or [], "error": fila["error_mensaje"], "vistas": []}
        if fila["estado"] in ("por_aprobar", "pendiente", "publicado") and d["media_urls"]:
            marca = (fila.get("updated_at") or "")[:19].replace(":", "")
            if f["tipo"] == "reel":
                mp4 = FAB / f"{k}-{marca}.mp4"
                if not mp4.exists():
                    mp4.write_bytes(c.get(d["media_urls"][0]).content)
                dur = duracion(mp4)
                d["duracion_s"] = round(dur, 1)
                for i, m in enumerate(MOMENTOS):
                    jpg = FAB / f"{k}-{marca}-f{i}.jpg"
                    if not jpg.exists():
                        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{dur * m:.2f}", "-i", str(mp4), "-frames:v", "1", "-q:v", "3", str(jpg)], check=True)
                    d["vistas"].append(str(jpg))
            else:
                for i, u in enumerate(d["media_urls"]):
                    jpg = FAB / f"{k}-{marca}-l{i + 1:02d}.jpg"
                    if not jpg.exists():
                        jpg.write_bytes(c.get(u).content)
                    d["vistas"].append(str(jpg))
        sal[k] = d
        print(f["codigo"], f["tipo"], fila["estado"], len(d["vistas"]), "vistas", d.get("duracion_s", ""), fila["error_mensaje"] or "")
    (AQUI / "fabricas.json").write_text(json.dumps(sal, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
