"""Subida a Cloudflare R2 (2026-11-11: Byron bajó Supabase Storage a lo gratis; los archivos viven en R2 con la misma ruta).
Firma S3 v4 con la librería estándar, para no instalar boto3 en el Python compartido del estudio.
La llave es `ai-generated-ads/<ruta>` y la dirección pública `${R2_PUBLIC_URL}/ai-generated-ads/<ruta>`."""
from __future__ import annotations

import datetime as dt
import hashlib
import hmac
from urllib.parse import quote, urlparse

import httpx


def _firma(llave: bytes, texto: str) -> bytes:
    return hmac.new(llave, texto.encode(), hashlib.sha256).digest()


def subir(v: dict, ruta: str, datos: bytes, tipo: str, cliente: httpx.Client | None = None) -> str:
    """Sube `datos` a `ai-generated-ads/<ruta>` y devuelve la dirección pública (comprobada con 200)."""
    endpoint, cubo = v["R2_ENDPOINT"].rstrip("/"), v["R2_BUCKET"]
    llave = "ai-generated-ads/" + ruta.lstrip("/")
    camino = f"/{cubo}/" + quote(llave, safe="/")
    host = urlparse(endpoint).netloc
    ahora = dt.datetime.now(dt.timezone.utc)
    fecha, momento = ahora.strftime("%Y%m%d"), ahora.strftime("%Y%m%dT%H%M%SZ")
    carga = hashlib.sha256(datos).hexdigest()
    cab = {"content-type": tipo, "host": host, "x-amz-content-sha256": carga, "x-amz-date": momento}
    firmadas = ";".join(sorted(cab))
    canonica = "\n".join(["PUT", camino, "", "".join(f"{k}:{cab[k]}\n" for k in sorted(cab)), firmadas, carga])
    alcance = f"{fecha}/auto/s3/aws4_request"
    texto = "\n".join(["AWS4-HMAC-SHA256", momento, alcance, hashlib.sha256(canonica.encode()).hexdigest()])
    k = _firma(_firma(_firma(_firma(("AWS4" + v["R2_SECRET_ACCESS_KEY"]).encode(), fecha), "auto"), "s3"), "aws4_request")
    autorizacion = (f"AWS4-HMAC-SHA256 Credential={v['R2_ACCESS_KEY_ID']}/{alcance}, SignedHeaders={firmadas}, "
                    f"Signature={hmac.new(k, texto.encode(), hashlib.sha256).hexdigest()}")
    c = cliente or httpx.Client(timeout=120)
    r = c.put(endpoint + camino, content=datos, headers={**{k: x for k, x in cab.items() if k != "host"}, "Authorization": autorizacion})
    r.raise_for_status()
    publica = v["R2_PUBLIC_URL"].rstrip("/") + "/" + quote(llave, safe="/")
    if c.head(publica, follow_redirects=True).status_code != 200:
        raise RuntimeError(f"R2 no sirve {publica} después de subirlo")
    return publica
