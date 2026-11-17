"""Audio de los 3 reels de la ola 3 (Black Friday). Mismas reglas que ola2/audio.py (de ahí salen las funciones):
- Voz: Google Gemini `gemini-3.8-flash-tts` (cuota aparte del 2.5), voz «Charon», solo el texto (los 3.x leen en voz alta la dirección de
  tono), una toma por reel, saneada y con `pronunciar` (321 = «tres dos uno»). Nunca OpenAI ni voz local: si Gemini no da voz, para.
- Imagen intacta, sin cámara lenta: si la voz se pasa, se sostiene el último cuadro como mucho 1,5 s; si no, para.
- Sin música (no hay pista con licencia en la Biblioteca; Byron decide de dónde sale). Efectos Kenney (CC0) y ambiente Sonniss.
El guion de cada reel vive en ola3.json → guion_voz (lo escribe ola3.py). Uso:
  C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321/ola3/audio.py [--solo o3-reloj] [--musica pista.mp3]
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import subprocess
from pathlib import Path

import numpy as np

AQUI = Path(__file__).resolve().parent
_s = importlib.util.spec_from_file_location("audio2", AQUI.parent / "ola2" / "audio.py")
a2 = importlib.util.module_from_spec(_s)
_s.loader.exec_module(a2)  # type: ignore[union-attr]
ea, SR = a2.ea, a2.SR
ea.MODELOS_VOZ_GEMINI = ["gemini-3.8-flash-tts"]
SALIDA = AQUI / "salida"
TMP = Path(r"C:\Users\Byron David\hf-ola3-321\audio")
a2.TMP = TMP   # voz() y a_np() guardan aquí

# id → (inicio de la voz, ambiente, ganancia, efectos [(s, nombre, vol)]); la duración sale del video.
REELS = {
    "o3-reloj": (0.1, None, 0.0, [(3.9 + i * 0.2, "tick", 0.35) for i in range(17)] + [(7.4, "ding", 0.5), (11.8, "pop", 0.4)]),
    "o3-esperar": (0.1, None, 0.0, [(3.6, "pop", 0.45), (5.0, "pop", 0.45), (6.4, "pop", 0.45), (7.6, "ding", 0.45)]),
    "o3-obra": (0.1, "obra", 0.16, [(12.0, "ding", 0.4)]),
}
MAX_SOSTENER = 1.5


def hacer(pid: str, guion: str, musica: Path | None) -> float:
    ini, amb, g_amb, fx = REELS[pid]
    TMP.mkdir(parents=True, exist_ok=True)
    video, muda = SALIDA / f"{pid}.mp4", TMP / f"{pid}-muda.mp4"
    if not muda.exists():
        muda.write_bytes(video.read_bytes())
    vdur = a2.dur(muda)
    v = a2.voz(pid, guion)
    total = max(vdur, ini + len(v) / SR + 0.6)
    if total - vdur > MAX_SOSTENER:
        raise SystemExit(f"{pid}: la voz dura {len(v) / SR:.1f} s y no cabe en {vdur:.0f} s: acortar el guion.")
    n = int(total * SR)
    pista = np.zeros(n, dtype=np.float32)
    a2.pegar(pista, v, ini, 1.0)
    env = np.convolve(np.abs(pista), np.ones(int(0.12 * SR)) / int(0.12 * SR), mode="same")
    duck = 1 - 0.62 * np.clip(env * 16, 0, 1)
    y = pista.copy()
    for t, nombre, g in fx:
        a2.pegar(y, a2.a_np(a2.FX[nombre]), t, g)
    fade = np.minimum(1, np.arange(n) / (0.6 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.8 * SR))
    if amb:
        cortado = TMP / f"{pid}-amb.wav"
        a2.banco_sonidos.preparar(str(a2.AMB[amb]), str(cortado), total)
        a = np.pad(a2.a_np(cortado), (0, n))[:n]
        y += a / (np.abs(a).max() + 1e-6) * g_amb * fade * (0.6 + 0.4 * duck)
    if musica:
        m = np.pad(a2.a_np(musica), (0, n))[:n]
        y += m / (np.abs(m).max() + 1e-6) * 0.30 * duck * fade
    y = y / max(1.0, np.abs(y).max() / 0.92)
    mezcla = TMP / f"{pid}-mezcla.wav"
    a2.a_wav(y, mezcla)
    extra = total - vdur
    vf = ["-vf", f"tpad=stop_mode=clone:stop_duration={extra:.2f}"] if extra > 0.05 else []
    tmp = video.with_suffix(".tmp.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(muda), "-i", str(mezcla), *vf, "-map", "0:v", "-map", "1:a",
                    "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", "-t", f"{total:.2f}", str(tmp)], check=True)
    tmp.replace(video)
    print(f"ok {pid}: voz {len(v) / SR:.1f} s · video {vdur:.0f} s -> {total:.1f} s", flush=True)
    return total


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--solo")
    p.add_argument("--musica", type=Path)
    x = p.parse_args()
    ruta = AQUI / "ola3.json"
    piezas = json.loads(ruta.read_text(encoding="utf-8"))
    for pz in piezas:
        if pz["id"] not in REELS or (x.solo and pz["id"] != x.solo):
            continue
        s = hacer(pz["id"], pz["guion_voz"], x.musica)
        pz["formato"] = f"reel 9:16 · {round(s)} s · con voz (sirve en Reels e Historias)"
        amb = REELS[pz["id"]][1]
        pz["audio"] = ("Voz Google Gemini 3.8 «Charon» (una toma, saneada; 321 = «tres dos uno»)"
                       + (f", música con licencia «{x.musica.name}»" if x.musica else ", sin música (no hay pista con licencia)")
                       + (f", ambiente real «{amb}» (Sonniss GDC)" if amb else "") + ", efectos Kenney (CC0)" + f". Dice: {pz['guion_voz']}")
        ruta.write_text(json.dumps(piezas, ensure_ascii=False, indent=2), encoding="utf-8")
