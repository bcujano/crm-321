"""Compara las muestras de voz sin oírlas: transcripción (¿dice bien el guion?), duración, pausas y variación de entonación
(desviación del tono en semitonos: una voz plana, «robótica», varía poco). Uso: python comparar_voces.py [carpeta]"""
import json
import os
import sys
import wave
from pathlib import Path

import numpy as np

POSTPRO = Path("C:/dev/postpro-321")
for linea in (POSTPRO / ".env.local").read_text(encoding="utf-8").splitlines():
    if linea.startswith("OPENAI_API_KEY="):   # solo para transcribir, no para hacer voz
        os.environ["OPENAI_API_KEY"] = linea.split("=", 1)[1].strip().strip('"')
from openai import OpenAI  # noqa: E402


def leer(ruta: Path):
    with wave.open(str(ruta)) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        if w.getnchannels() > 1:
            x = x.reshape(-1, w.getnchannels()).mean(axis=1)
    return x, sr


def analizar(x: np.ndarray, sr: int) -> dict:
    marco = int(0.04 * sr)
    tonos, energias = [], []
    for i in range(0, len(x) - marco, marco // 2):
        f = x[i:i + marco] * np.hanning(marco)
        e = float(np.sqrt((f ** 2).mean()))
        energias.append(e)
        if e < 0.02:
            continue
        ac = np.correlate(f, f, "full")[marco - 1:]
        lo, hi = int(sr / 400), int(sr / 75)
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] > 0.3 * ac[0]:
            tonos.append(sr / k)
    energias = np.array(energias)
    silencio = energias < 0.01
    pausas = int(((~silencio[:-1]) & silencio[1:]).sum())
    st = 12 * np.log2(np.array(tonos) / np.median(tonos)) if tonos else np.array([0])
    return {"segundos": round(len(x) / sr, 2), "tono_medio_hz": round(float(np.median(tonos)), 1) if tonos else None,
            "variacion_semitonos": round(float(st.std()), 2), "pausas": pausas}


if __name__ == "__main__":
    carpeta = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent / "muestras"
    cli = OpenAI(timeout=60, max_retries=1)
    out = {}
    for f in sorted(carpeta.glob("*.wav")):
        x, sr = leer(f)
        with open(f, "rb") as a:
            oido = cli.audio.transcriptions.create(model="gpt-4o-mini-transcribe", file=a, language="es").text
        out[f.stem] = {**analizar(x, sr), "oido": oido}
    (carpeta / "comparacion.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(out, ensure_ascii=False, indent=1))
