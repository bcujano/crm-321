"""Foto base realista para el creativo v4 (OpenAI gpt-image-2). La llave se lee del .env.local de postpro y nunca se imprime.
Uso: python generar.py   → base/v4.jpg (+ v4.prompt.txt)"""
import base64
import io
import os
from pathlib import Path

from PIL import Image

for l in Path("C:/dev/postpro-321/.env.local").read_text(encoding="utf-8").splitlines():
    if l.startswith("OPENAI_API_KEY="):
        os.environ["OPENAI_API_KEY"] = l.split("=", 1)[1].strip().strip('"')
from openai import OpenAI  # noqa: E402

AQUI = Path(__file__).resolve().parent
PROMPT = ("Foto realista, documental, sin posar: una mujer latinoamericana de unos 40 años, dueña de una pequeña panadería de barrio en "
          "Ecuador, de pie detrás del mostrador con delantal y algo de harina en las manos, sostiene el celular en alto intentando grabarse "
          "a sí misma y mira la pantalla con cara de cansancio y duda. Atrás, estantes con pan y una pizarra con precios borrosos e ilegibles. "
          "Luz de tarde por la ventana, colores cálidos y naturales, lente 35 mm, poca profundidad de campo. El tercio superior de la imagen "
          "es pared lisa y despejada (para poner texto). Sin texto, sin logotipos, sin marcas de agua.")

if __name__ == "__main__":
    (AQUI / "base").mkdir(exist_ok=True)
    r = OpenAI(timeout=180).images.generate(model="gpt-image-2", prompt=PROMPT, size="1024x1536", n=1)
    im = Image.open(io.BytesIO(base64.b64decode(r.data[0].b64_json))).convert("RGB")
    im.save(AQUI / "base" / "v4.jpg", quality=88)
    (AQUI / "base" / "v4.prompt.txt").write_text(PROMPT, encoding="utf-8")
    print("ok", im.size)
