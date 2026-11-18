"""Sube los JPG finales de salida/ a Cloudflare R2 (nada a Supabase Storage) y escribe la URL pública en aportantes.json.

Ruta: <R2_BUCKET>/ai-generated-ads/campanas/anuncios-321/aportantes/<id>.jpg (misma convención que las olas de anuncios-321).
Firma S3 (SigV4) hecha a mano con httpx: el repo no tiene cliente de S3 instalado y no se agregan dependencias por esto.
Llaves: C:/dev/crm-321/.env.local (nunca se imprimen). Uso: python scripts/anuncios/321-aportantes/subir.py
"""
from __future__ import annotations

import datetime as dt
import hashlib
import hmac
import json
import time
from pathlib import Path
from urllib.parse import quote, urlparse

import httpx

AQUI = Path(__file__).resolve().parent
ENV = Path(r"C:\dev\crm-321\.env.local")
CARPETA = "ai-generated-ads/campanas/anuncios-321/aportantes"


def _h(k: bytes, m: str) -> bytes:
    return hmac.new(k, m.encode(), hashlib.sha256).digest()


def subir(env: dict, clave: str, datos: bytes, tipo: str) -> None:
    host = urlparse(env["R2_ENDPOINT"]).netloc
    ruta = "/" + quote(f"{env['R2_BUCKET']}/{clave}")
    ahora = dt.datetime.now(dt.timezone.utc)
    fecha, dia = ahora.strftime("%Y%m%dT%H%M%SZ"), ahora.strftime("%Y%m%d")
    sha = hashlib.sha256(datos).hexdigest()
    cab = {"cache-control": "public, max-age=300", "content-type": tipo, "host": host, "x-amz-content-sha256": sha, "x-amz-date": fecha}
    firmadas = ";".join(cab)
    canon = "\n".join(["PUT", ruta, "", "".join(f"{k}:{v}\n" for k, v in cab.items()), firmadas, sha])
    ambito = f"{dia}/auto/s3/aws4_request"
    a_firmar = "\n".join(["AWS4-HMAC-SHA256", fecha, ambito, hashlib.sha256(canon.encode()).hexdigest()])
    k = _h(_h(_h(_h(("AWS4" + env["R2_SECRET_ACCESS_KEY"]).encode(), dia), "auto"), "s3"), "aws4_request")
    firma = hmac.new(k, a_firmar.encode(), hashlib.sha256).hexdigest()
    cab["authorization"] = f"AWS4-HMAC-SHA256 Credential={env['R2_ACCESS_KEY_ID']}/{ambito}, SignedHeaders={firmadas}, Signature={firma}"
    r = httpx.put(f"https://{host}{ruta}", content=datos, headers=cab, timeout=120)
    if r.status_code >= 300:
        raise SystemExit(f"R2 rechazó {clave}: {r.status_code} {r.text[:200]}")


def main() -> None:
    env = {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines()) if v and not k.startswith("#")}
    import sys
    v2 = "--v2" in sys.argv          # tanda v2 (carteles.py): aportantes-v2.json, ids ap2-*
    ruta = AQUI / ("aportantes-v2.json" if v2 else "aportantes.json")
    piezas = json.loads(ruta.read_text(encoding="utf-8"))
    for p in piezas:
        clave = f"{CARPETA}/{p['id']}.jpg" if v2 else f"{CARPETA}/{p['id']}-v2.jpg"   # las v1 se resubieron con -v2 el 12-nov (textos nuevos)
        subir(env, clave, (AQUI / p["archivo"]).read_bytes(), "image/jpeg")
        p["urls"] = [f"{env['R2_PUBLIC_URL']}/{clave}"]
        r = httpx.get(p["urls"][0], params={"v": int(time.time())}, timeout=60)
        print(p["codigo"], p["id"], r.status_code, len(r.content))
        r.raise_for_status()
    ruta.write_text(json.dumps(piezas, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
