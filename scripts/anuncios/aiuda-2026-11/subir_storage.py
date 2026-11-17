"""Sube archivos al Storage público de Supabase y devuelve sus URL públicas (para Meta y la cola de publicaciones).
La llave de servicio se lee del .env.local de postpro y nunca se imprime. No pisa: si el archivo ya existe, devuelve su URL.
Uso: python subir_storage.py <bucket> <carpeta-destino> archivo [archivo …]"""
import json
import mimetypes
import sys
from pathlib import Path

import httpx

env = {}
for l in Path("C:/dev/postpro-321/.env.local").read_text(encoding="utf-8").splitlines():
    if "=" in l and not l.startswith("#"):
        k, v = l.split("=", 1)
        env[k.strip()] = v.strip().strip('"')
URL, KEY = env["SUPABASE_URL"], env["SUPABASE_SERVICE_KEY"]
H = {"apikey": KEY, "Authorization": f"Bearer {KEY}"}


def subir(bucket: str, destino: str, archivo: Path) -> str:
    ruta = f"{destino.strip('/')}/{archivo.name}"
    tipo = mimetypes.guess_type(archivo.name)[0] or "application/octet-stream"
    r = httpx.post(f"{URL}/storage/v1/object/{bucket}/{ruta}", content=archivo.read_bytes(),
                   headers={**H, "Content-Type": tipo, "x-upsert": "false"}, timeout=300)
    if r.status_code not in (200, 201) and "exists" not in r.text.lower() and r.status_code != 409:
        raise SystemExit(f"{archivo.name}: {r.status_code} {r.text[:200]}")
    return f"{URL}/storage/v1/object/public/{bucket}/{ruta}"


if __name__ == "__main__":
    bucket, destino, *archivos = sys.argv[1:]
    print(json.dumps({Path(a).name: subir(bucket, destino, Path(a)) for a in archivos}, ensure_ascii=False, indent=1))
