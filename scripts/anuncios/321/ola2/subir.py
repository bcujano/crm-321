"""Sube la ola 2 a Storage (bucket público ai-generated-ads/campanas/anuncios-321/ola2/) para que la madre la muestre a Byron y, con su «dale»,
Meta la descargue por URL. Los reels se comprimen antes (H.264, CRF 20, sin audio). Escribe la URL de cada archivo en ola2.json → `urls`.
Llaves: C:\\dev\\crm-321\\.env.local (nunca se copian ni se imprimen). Nada de esto toca Meta.
Uso: python scripts/anuncios/321/ola2/subir.py
"""
from __future__ import annotations

import json
import subprocess
import time
from pathlib import Path

import httpx

AQUI = Path(__file__).resolve().parent
ENV = Path(r"C:\dev\crm-321\.env.local")
DESTINO = "ai-generated-ads/campanas/anuncios-321/ola2"


def comprimir(mp4: Path) -> None:
    tmp = mp4.with_suffix(".tmp.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-c:v", "libx264", "-crf", "20", "-preset", "slow",
                    "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "copy", str(tmp)], check=True)
    if tmp.stat().st_size < mp4.stat().st_size:
        tmp.replace(mp4)
    else:
        tmp.unlink()


def main(aqui: Path = AQUI, destino: str = DESTINO, nombre: str = "ola2.json") -> None:
    """Por defecto la ola 2; ola3/subir.py la llama con su carpeta, su destino y su json."""
    AQUI, DESTINO = aqui, destino  # noqa: N806
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}
    url, key = env["NEXT_PUBLIC_SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"]
    piezas = json.loads((AQUI / nombre).read_text(encoding="utf-8"))
    for p in piezas:
        p["urls"] = []
        for a in p["archivos"]:
            f = AQUI / a
            if f.suffix == ".html":
                continue
            if f.suffix == ".mp4" and f.stat().st_size > 12_000_000:
                comprimir(f)
            tipo = "video/mp4" if f.suffix == ".mp4" else "image/jpeg"
            ruta = f"{DESTINO}/{f.name}"
            for intento in range(4):   # la conexión a Supabase se corta a veces (WinError 10054): se reintenta
                try:
                    r = httpx.post(f"{url}/storage/v1/object/{ruta}", content=f.read_bytes(), timeout=300,
                                   headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": tipo, "x-upsert": "true", "Cache-Control": "no-cache"})
                    break
                except httpx.TransportError as e:
                    if intento == 3:
                        raise
                    print(f"reintento {f.name}: {type(e).__name__}", flush=True)
                    time.sleep(5 * (intento + 1))
            if r.status_code >= 300:
                raise SystemExit(f"{f.name}: {r.status_code} {r.text[:200]}")
            p["urls"].append(f"{url}/storage/v1/object/public/{ruta}")
            print("ok", f.name, f.stat().st_size)
    (AQUI / nombre).write_text(json.dumps(piezas, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
