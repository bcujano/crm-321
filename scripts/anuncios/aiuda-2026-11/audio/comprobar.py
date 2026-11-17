"""Comprueba el audio de los 6 reels: transcribe la voz (con OpenAI, solo para transcribir) para ver que dice lo que debe, y mide volumen y pista de audio del MP4."""
import json
import os
import shutil
import subprocess
from pathlib import Path

POSTPRO = Path("C:/dev/postpro-321")
for linea in (POSTPRO / ".env.local").read_text(encoding="utf-8").splitlines():
    if linea.startswith("OPENAI_API_KEY="):
        os.environ["OPENAI_API_KEY"] = linea.split("=", 1)[1].strip().strip('"')
from openai import OpenAI  # noqa: E402

AQUI = Path(__file__).resolve().parent
res = json.loads((AQUI / "resultado.json").read_text(encoding="utf-8"))
cli = OpenAI(timeout=60, max_retries=1)
out = []
for r in res:
    voz = AQUI / r["id"] / "voz-leda.wav"   # voz Gemini Leda (la de OpenAI «coral» quedó descartada: sonaba robótica)
    with open(voz, "rb") as f:
        oido = cli.audio.transcriptions.create(model="gpt-4o-mini-transcribe", file=f, language="es").text
    mp4 = AQUI / r["id"] / "con-audio.mp4"
    vol = subprocess.run([shutil.which("ffmpeg") or "ffmpeg", "-i", str(mp4), "-af", "volumedetect", "-vn", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    media = next((l.split(":")[1].strip() for l in vol.splitlines() if "mean_volume" in l), "?")
    pico = next((l.split(":")[1].strip() for l in vol.splitlines() if "max_volume" in l), "?")
    out.append({"id": r["id"], "oido": oido, "volumen_medio": media, "pico": pico})
(AQUI / "comprobacion.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(json.dumps(out, ensure_ascii=False, indent=1))
