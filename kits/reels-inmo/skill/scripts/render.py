"""Renderiza el reel con HyperFrames (cuadro por cuadro), le pone el sonido a −14 LUFS y saca la hoja de cuadros.

Uso:  python render.py [proyecto] --salida reel.mp4 [--audio assets/audio.wav] [--calidad draft|looks|delivery]
El proyecto es la carpeta con index.html (y assets/). Antes corre `python revisar.py proyecto` y arregla los errores.
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

HYPERFRAMES = "hyperframes@0.10.39"


def npx(*args: str, cwd: Path) -> subprocess.CompletedProcess:
    exe = shutil.which("npx") or shutil.which("npx.cmd")
    if not exe:
        raise SystemExit("Falta Node.js (npx). Instálalo (versión 22 o más nueva) y vuelve a correr.")
    return subprocess.run([exe, "-y", HYPERFRAMES, *args], cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("proyecto", nargs="?", default=".")
    ap.add_argument("--salida", default="reel.mp4")
    ap.add_argument("--audio", default="assets/audio.wav")
    ap.add_argument("--calidad", default="looks", choices=["draft", "looks", "delivery"])
    a = ap.parse_args()
    proy = Path(a.proyecto).resolve()
    audio = proy / a.audio
    if not audio.exists():
        raise SystemExit(f"No encuentro el sonido ({audio}). Un reel mudo no se entrega: corre sonido.py primero.")
    for f, c in (("hyperframes.json", {"paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}, "media": {"autoProxy": True}}), ("meta.json", {"id": "reel", "name": "reel"})):
        if not (proy / f).exists():
            (proy / f).write_text(json.dumps(c), encoding="utf-8")
    mudo = proy / "mudo.mp4"
    print(f"Renderizando ({a.calidad})… el primer render descarga HyperFrames y su Chrome.")
    r = npx("render", "--quality", a.calidad, "--output", str(mudo), cwd=proy)
    if r.returncode or not mudo.exists():
        raise SystemExit("HyperFrames no pudo renderizar:\n" + (r.stdout + r.stderr)[-1500:])
    salida = (proy / a.salida).resolve()
    ff = shutil.which("ffmpeg") or "ffmpeg"
    subprocess.run([ff, "-y", "-loglevel", "error", "-i", str(mudo), "-i", str(audio), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-af", "loudnorm=I=-14:TP=-1:LRA=11", "-shortest", "-movflags", "+faststart", str(salida)], check=True)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(salida)], capture_output=True, text=True).stdout.strip() or 0)
    mudo.unlink(missing_ok=True)
    print(f"Listo: {salida} ({dur:.1f} s, 1080x1920). Revisa con: python revisar.py {proy} --video {a.salida}  (saca planos.jpg)")


if __name__ == "__main__":
    main()
