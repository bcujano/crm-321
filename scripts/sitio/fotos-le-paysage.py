# Fotos reales de Le Paysage para el sitio (Byron, 2026-10-31: «usa más fotos, veo siempre la misma de Le Paysage»).
# Toma las elegidas de la carpeta «FOTOS FINALES» del proyecto y las deja en public/sitio/fotos/le-paysage/ (WebP, lado largo ≤ 2560).
# Las de «AGOSTO 2025» no se usan: son departamentos habitados, con cosas personales a la vista.
# Uso: python -I scripts/sitio/fotos-le-paysage.py "<carpeta FOTOS FINALES>"
import os, sys
from PIL import Image, ImageOps
ELEGIDAS = {  # índice en la carpeta (orden alfabético) → nombre en el sitio
    6: 'fachada-dia', 29: 'fachada-noche', 20: 'puente-atardecer', 27: 'interior-atardecer', 13: 'cocina',
    9: 'sala-ventanal', 16: 'ventana-valle', 33: 'patio-noche', 36: 'terraza-noche', 34: 'puerta-102', 8: 'jardin-muro',
}
origen = sys.argv[1]
raiz = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
salida = os.path.join(raiz, 'public', 'sitio', 'fotos', 'le-paysage')
os.makedirs(salida, exist_ok=True)
fs = sorted(a for a in os.listdir(origen) if a.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')))
for i, nombre in ELEGIDAS.items():
    im = ImageOps.exif_transpose(Image.open(os.path.join(origen, fs[i]))).convert('RGB')
    lado = max(im.size)
    if lado > 2560: im = im.resize((round(im.width * 2560 / lado), round(im.height * 2560 / lado)), Image.LANCZOS)
    im.save(os.path.join(salida, nombre + '.webp'), quality=86, method=6)
    print(f'{fs[i]} -> le-paysage/{nombre}.webp {im.width}x{im.height}')
