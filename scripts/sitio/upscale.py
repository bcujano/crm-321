# Mejora (upscale x4) de las fotos del sitio con Real-ESRGAN en ONNX, gratis y local (Byron, 2026-10-30: «no podemos tener fotos pixeladas»).
# Corre por bloques con borde para no cortar costuras; deja cada foto en public/sitio/fotos/hd/ con su lado largo ≤ 2560 px (WebP 88).
# Uso (con el python del motor, que ya trae onnxruntime):
#   C:/dev/postpro-321/.venv/Scripts/python.exe -I scripts/sitio/upscale.py <modelo.onnx> <foto1> <foto2> ...
import sys, os, time
import numpy as np
import onnxruntime as ort
from PIL import Image

modelo, fotos = sys.argv[1], sys.argv[2:]
raiz = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
salida = os.path.join(raiz, 'public', 'sitio', 'fotos', 'hd')
os.makedirs(salida, exist_ok=True)
ses = ort.InferenceSession(modelo, providers=['CPUExecutionProvider'])
ent = ses.get_inputs()[0]
fijo = [d if isinstance(d, int) else None for d in ent.shape]   # algunos ONNX traen el tamaño de bloque fijo
T = fijo[2] or 256
B = 8 if fijo[2] else 16   # borde para costuras
print('entrada', ent.name, ent.shape, '- bloque', T, '- borde', B)

def bloque(x):
    out = ses.run(None, {ent.name: x})[0]
    return out

for f in fotos:
    t0 = time.time()
    im = Image.open(os.path.join(raiz, f)).convert('RGB')
    a = np.asarray(im).astype(np.float32) / 255.0
    h, w, _ = a.shape
    paso = T - 2 * B
    res = np.zeros((h * 4, w * 4, 3), np.float32)
    for y in range(0, h, paso):
        for x in range(0, w, paso):
            y0, x0 = max(0, y - B), max(0, x - B)
            y1, x1 = min(h, y0 + T), min(w, x0 + T)
            y0, x0 = max(0, y1 - T), max(0, x1 - T)
            t = a[y0:y1, x0:x1]
            ph, pw = T - t.shape[0], T - t.shape[1]
            if ph or pw: t = np.pad(t, ((0, ph), (0, pw), (0, 0)), mode='reflect')
            o = bloque(t.transpose(2, 0, 1)[None].copy())[0].transpose(1, 2, 0)
            o = o[: (y1 - y0) * 4, : (x1 - x0) * 4]
            # pegar solo la parte útil (sin el borde)
            uy0, ux0 = (y - y0) * 4, (x - x0) * 4
            uy1, ux1 = uy0 + min(paso, h - y) * 4, ux0 + min(paso, w - x) * 4
            res[y * 4: y * 4 + (uy1 - uy0), x * 4: x * 4 + (ux1 - ux0)] = o[uy0:uy1, ux0:ux1]
    out = Image.fromarray((np.clip(res, 0, 1) * 255 + .5).astype(np.uint8))
    lado = max(out.size)
    if lado > 2560: out = out.resize((round(out.width * 2560 / lado), round(out.height * 2560 / lado)), Image.LANCZOS)
    nombre = f.replace('public/', '').replace('/', '__').rsplit('.', 1)[0] + '.webp'
    out.save(os.path.join(salida, nombre), quality=88, method=6)
    print(f'{f}  {w}x{h} -> {out.width}x{out.height}  ({time.time() - t0:.0f} s)')
