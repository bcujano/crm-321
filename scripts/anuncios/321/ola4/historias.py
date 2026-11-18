"""Versión historia (9:16) de las piezas aprobadas de la ola 4, para publicarlas como historias orgánicas de 321.
Byron (2026-11-16, vía la madre ADS): «ahorita no vamos a mandar anuncios, los creativos los vamos a usar como orgánico primero y de
ahí lanzamos pauta a los ganadores»; los carteles fijos van a historias. La pieza 4:5 va entera al centro (fuera de las zonas que tapa
Instagram arriba y abajo) sobre un fondo de la misma pieza desenfocada y oscurecida. No se recorta nada de la pieza.
Uso: python scripts/anuncios/321/ola4/historias.py   → salida/historia-<id>.jpg
"""
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter

AQUI = Path(__file__).resolve().parent
PIEZAS = ["o4-obra-byron", "o4-obra-sello", "o4-obra-barra", "o4-obra-cartel"]


def historia(pid: str) -> Path:
    p = Image.open(AQUI / "salida" / f"{pid}.jpg").convert("RGB")           # 1080×1350
    fondo = p.resize((1536, 1920)).crop((228, 0, 1308, 1920))                 # cubre 1080×1920
    fondo = ImageEnhance.Brightness(fondo.filter(ImageFilter.GaussianBlur(40))).enhance(0.45)
    fondo.paste(p, (0, (1920 - p.height) // 2))                                # pieza entera, y 285–1635
    sal = AQUI / "salida" / f"historia-{pid}.jpg"
    fondo.save(sal, quality=85)
    return sal


if __name__ == "__main__":
    for pid in PIEZAS:
        print(historia(pid))
