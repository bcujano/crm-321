"""Mezcla el sonido del reel: la voz de cada plano en su sitio, música original baja con ducking y efectos con causa.

Uso:  python sonido.py sonido.json [--voz voz.json] [--salida assets/audio.wav]
sonido.json:
    {"total": 32.5, "musica": "chill|alegre|suspenso|epico|energico", "volumen_musica": 0.34,
     "cortes": [4.5, 10.3],                       # cada cambio de mundo: lleva un whoosh 0,16 s antes
     "efectos": [{"t": 1.48, "n": "thud", "g": 0.85}, {"t": 4.6, "n": "tick", "g": 0.7}]}
Efectos: pop ding tick click thud whoosh sizzle coin magic buzz puerta pasos celular notificacion corazon riser impacto.
riser dura 1,8 s y empieza en t: ponlo en (segundo del pago − 1,8). impacto va en el segundo del pago.
Regla: cada efecto tiene una causa en pantalla en ese mismo instante (sello, cifra que cae, corte, cifra que aparece).
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import sintetizador as A  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("sonido")
    ap.add_argument("--voz", default="")
    ap.add_argument("--salida", default="")
    a = ap.parse_args()
    s = json.loads(Path(a.sonido).read_text(encoding="utf-8"))
    base = Path(a.sonido).resolve().parent                # el proyecto es la carpeta de sonido.json
    a.voz = a.voz or str(base / "voz.json")
    a.salida = a.salida or str(base / "assets" / "audio.wav")
    v = json.loads(Path(a.voz).read_text(encoding="utf-8"))
    voces = []
    for e in v["escenas"]:
        w = base / "assets" / "voz" / f"{e['id']}.wav"
        if e.get("texto") and w.exists():
            voces.append((float(e["ini"]), A.leer_wav(w.read_bytes())))
    if not voces:
        raise SystemExit("No hay voces en voz.json: un reel sin voz no se entrega. Corre voz.py primero.")
    fx = [(float(t) - 0.16, "whoosh", 0.55) for t in s.get("cortes", [])]
    for x in s.get("efectos", []):
        fx.append((float(x["t"]), str(x["n"]), float(x.get("g", 0.8))))
    A.MUSICA_VOL = float(s.get("volumen_musica", 0.34))
    audio = A.mezclar(float(s["total"]), voces, fx, s.get("musica", "chill"))
    Path(a.salida).parent.mkdir(parents=True, exist_ok=True)
    A.guardar_wav(audio, Path(a.salida))
    print(f"Listo: {a.salida} ({s['total']} s, {len(voces)} voces, {len(fx)} efectos, música {s.get('musica', 'chill')}).")


if __name__ == "__main__":
    main()
