"""Sube archivos a Cloudflare R2 (bucket de medios del CRM), sin librerías extra: firma S3 v4 a mano y PUT con httpx.
Desde 2026-11-11 los creativos nuevos van a R2, no a Supabase Storage (Byron aprobó R2; sesión SERVIDORES 321).
Llaves: C:\\dev\\crm-321\\.env.local (R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ENDPOINT, R2_BUCKET, R2_PUBLIC_URL); nunca se imprimen.
Uso: python scripts/anuncios/321/r2.py <archivo> <ruta/en/el/bucket>   → imprime la URL pública.
"""
from __future__ import annotations

import datetime as dt
import hashlib
import hmac
import mimetypes
import sys
from pathlib import Path
from urllib.parse import quote, urlparse

import httpx

ENV = Path(r"C:\dev\crm-321\.env.local")


def _env() -> dict[str, str]:
    return {k: v.strip().strip('"') for k, _, v in (l.partition("=") for l in ENV.read_text(encoding="utf-8").splitlines())
            if v and not k.startswith("#")}


def _firma(clave: bytes, texto: str) -> bytes:
    return hmac.new(clave, texto.encode(), hashlib.sha256).digest()


def subir(archivo: Path, ruta: str, tipo: str | None = None) -> str:
    """Sube `archivo` a `ruta` (sin barra inicial) y devuelve la URL pública. Reemplaza si ya existe."""
    e = _env()
    cuerpo = archivo.read_bytes()
    tipo = tipo or mimetypes.guess_type(archivo.name)[0] or "application/octet-stream"
    host = urlparse(e["R2_ENDPOINT"]).netloc
    camino = "/" + quote(f"{e['R2_BUCKET']}/{ruta}", safe="/-_.~")
    ahora = dt.datetime.now(dt.timezone.utc)
    amz, dia = ahora.strftime("%Y%m%dT%H%M%SZ"), ahora.strftime("%Y%m%d")
    h_cuerpo = hashlib.sha256(cuerpo).hexdigest()
    cab = {"content-type": tipo, "host": host, "x-amz-content-sha256": h_cuerpo, "x-amz-date": amz}
    firmadas = ";".join(sorted(cab))
    canon = "\n".join(["PUT", camino, "", "".join(f"{k}:{cab[k]}\n" for k in sorted(cab)), firmadas, h_cuerpo])
    alcance = f"{dia}/auto/s3/aws4_request"
    a_firmar = "\n".join(["AWS4-HMAC-SHA256", amz, alcance, hashlib.sha256(canon.encode()).hexdigest()])
    k = _firma(_firma(_firma(_firma(("AWS4" + e["R2_SECRET_ACCESS_KEY"]).encode(), dia), "auto"), "s3"), "aws4_request")
    firma = hmac.new(k, a_firmar.encode(), hashlib.sha256).hexdigest()
    cab["authorization"] = f"AWS4-HMAC-SHA256 Credential={e['R2_ACCESS_KEY_ID']}/{alcance}, SignedHeaders={firmadas}, Signature={firma}"
    r = httpx.put(f"{e['R2_ENDPOINT'].rstrip('/')}{camino}", content=cuerpo, headers=cab, timeout=120)
    r.raise_for_status()
    return f"{e['R2_PUBLIC_URL'].rstrip('/')}/{ruta}"


if __name__ == "__main__":
    print(subir(Path(sys.argv[1]), sys.argv[2]))
