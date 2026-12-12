"""Prepara las fotos del cliente: las convierte a JPG de hasta 1800 px y saca una hoja de contactos para elegir.

Uso:  python fotos.py carpeta_con_fotos reel-<nombre>
Deja assets/foto0.jpg, foto1.jpg… en el orden alfabético de la carpeta y escribe hoja_fotos.jpg (cada foto con su número). Míralas y decide
el orden y cuáles usar; si cambias el orden, renombra los assets/fotoN.jpg a mano.
"""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path


def main() -> None:
    if len(sys.argv) < 3:
        raise SystemExit("Uso: python fotos.py carpeta_con_fotos reel-<nombre>")
    origen, proy = Path(sys.argv[1]), Path(sys.argv[2])
    ff = shutil.which("ffmpeg") or "ffmpeg"
    (proy / "assets").mkdir(parents=True, exist_ok=True)
    fotos = sorted(p for p in origen.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"))
    if not fotos:
        raise SystemExit("No encontré fotos (jpg, png o webp) en esa carpeta.")
    for i, p in enumerate(fotos[:30]):
        subprocess.run([ff, "-y", "-loglevel", "error", "-i", str(p), "-vf", "scale='min(1800,iw)':-2", "-q:v", "2", str(proy / "assets" / f"foto{i}.jpg")], check=True)
    try:
        from PIL import Image, ImageDraw  # noqa: PLC0415
        ims = []
        for i in range(min(len(fotos), 30)):
            im = Image.open(proy / "assets" / f"foto{i}.jpg").convert("RGB")
            im.thumbnail((240, 320))
            d = ImageDraw.Draw(im); d.rectangle((0, 0, 38, 26), fill="black"); d.text((8, 6), str(i), fill="white")
            ims.append(im)
        cols = min(6, len(ims)); filas = (len(ims) + cols - 1) // cols
        hoja = Image.new("RGB", (240 * cols, 320 * filas), "white")
        for k, im in enumerate(ims):
            hoja.paste(im, ((k % cols) * 240, (k // cols) * 320))
        hoja.save(proy / "hoja_fotos.jpg")
        print(f"Listo: {len(ims)} fotos en {proy / 'assets'} y hoja_fotos.jpg para elegir.")
    except ImportError:
        print(f"Listo: {len(fotos)} fotos en {proy / 'assets'} (instala pillow para la hoja de contactos).")


if __name__ == "__main__":
    main()
