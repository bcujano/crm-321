# Mezcla voz (Gemini, Charon) + efectos y ambientes REALES del banco (~/estudio-sonidos: Sonniss GDC, royalty-free sin atribución;
# Kenney, CC0) sobre los MP4 mudos de la ola 2. SIN música: Byron prohibió la generada por código y aún no hay pistas con licencia
# en la Biblioteca (si las aprueba, se agregan encima con `--musica <archivo>`). La imagen no se toca; si la voz no cabe, se sostiene
# el último cuadro (la palabra) los segundos que falten. La voz nunca se acelera.
# Uso: python mezcla_reels.py [id ...]   (VOZ_DIR = carpeta de las voces saneadas)
import os, sys, subprocess, shutil, wave, tempfile
from pathlib import Path
import numpy as np

SR = 48000
REELS = Path(__file__).resolve().parent.parent / "reels"
VOZ = Path(os.getenv("VOZ_DIR", str(Path(__file__).resolve().parent / "voz-gemini")))
BANCO = Path(os.getenv("ESTUDIO_SONIDOS", str(Path.home() / "estudio-sonidos")))
FF = shutil.which("ffmpeg") or "ffmpeg"
INICIO_VOZ = 0.25

S, K = "sonniss-gdc2026/", "kenney/"
FX = {   # nombre → archivo del banco
    "whoosh": S + "Cinematic Sound Design - Ultra Transitions & Impacts/Woosh Sweep Slide Infographics Basic.wav",
    "impacto": S + "Cinematic Sound Design - Ultra Transitions & Impacts/Impact Hit Rapid Chord Reverb.wav",
    "braam": S + "Cinematic Sound Design - Ultra Transitions & Impacts/Transition Braam Slow Dark Creepy.wav",
    "ding": S + "Cinematic Sound Design - Interface & Infographics/Interface Accept Glassy Snap.wav",
    "snap": S + "Cinematic Sound Design - Interface & Infographics/Interface Percussion Snap.wav",
    "pop": S + "Cinematic Sound Design - Interface & Infographics/Interface Pop High Short.wav",
    "tick": K + "interface-sounds/tick_002.wav",
    "entrada": S + "Cinematic Sound Design - Hybrid Game & UI Elements/Game Entry Happy Short.wav",
    "monedas": S + "Cinematic Sound Design - UI Interaction Elements/Ting Coins.wav",
    "brillo": S + "Cinematic Sound Design - User Interface/Button Arp Twinkle.wav",
}
AMB = {   # ambiente de fondo por reel (archivo, volumen)
    "obra": ("*Baltimore Construction Streetside*", 0.10),
    "patio": ("*City Courtyard Calm Street*", 0.14),
    "madrid": ("*Madrid, Spain, Soft Traffic*", 0.14),
    "oscuro": ("*Dark Industrial Ambience*", 0.22),
}
PLAN = {
    "r1-croquis": dict(amb="obra", fx=[(1.6, "whoosh", .5), (3.5, "whoosh", .5), (5.3, "whoosh", .5), (6.7, "whoosh", .5), (8.9, "impacto", .55), (11.7, "ding", .6)]),
    "r2-objecion": dict(amb="patio", fx=[(0.05, "snap", .5), (2.0, "pop", .6), (4.6, "snap", .45), (5.6, "pop", .6), (8.0, "snap", .45), (8.9, "pop", .6), (11.9, "whoosh", .45), (12.9, "ding", .6)]),
    "r3-ideas": dict(amb="madrid", fx=[(t, "whoosh", .35) for t in (0.9, 2.8, 4.7, 6.6, 8.5)] + [(t + 0.9, "tick", .7) for t in (0.9, 2.8, 4.7, 6.6, 8.5)] + [(10.5, "entrada", .5), (11.6, "ding", .6)]),
    "v1-truco": dict(amb="oscuro", fx=[(2.4, "pop", .55), (4.6, "whoosh", .4), (5.0, "braam", .45)] + [(6.6 + i * 0.07, "tick", .4) for i in range(12)] + [(8.7 + i * 0.25, "snap", .3) for i in range(4)] + [(11.0, "monedas", .55), (12.8, "impacto", .5)]),
    "v2-minutos": dict(amb="patio", fx=[(0.05, "snap", .45)] + [(3.4 + i * 0.165, "tick", .3) for i in range(0, 30, 2)] + [(8.8, "brillo", .5), (13.6, "pop", .6)]),
}


def cargar(p: Path, maximo: float | None = None) -> np.ndarray:
    """Cualquier audio → mono float32 a 48 kHz, sin silencio al inicio."""
    with tempfile.TemporaryDirectory() as t:
        o = Path(t) / "a.wav"
        af = "silenceremove=start_periods=1:start_threshold=-55dB" + (f",atrim=0:{maximo},afade=t=out:st={max(0, maximo - 1.5)}:d=1.5" if maximo else "")
        subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(p), "-af", af, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(o)], check=True)
        with wave.open(str(o)) as f:
            return np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def pegar(dst: np.ndarray, a: np.ndarray, ini: float, g: float):
    i = int(ini * SR)
    n = min(len(a), len(dst) - i)
    if n > 0:
        dst[i:i + n] += a[:n] * g


def duracion(p: Path) -> float:
    r = subprocess.run([shutil.which("ffprobe") or "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True)
    return float(r.stdout.strip())


cache = {}
for k in (sys.argv[1:] or PLAN):
    mudo = REELS / "mudos" / f"{k}.mp4"
    v = cargar(VOZ / f"{k}.wav")
    dv = duracion(mudo)
    total = max(dv, INICIO_VOZ + len(v) / SR + 1.4)
    extra = round(total - dv, 2)
    n = int(total * SR)
    voz = np.zeros(n, np.float32); pegar(voz, v, INICIO_VOZ, 1.0)
    fx = np.zeros(n, np.float32)
    for t, nombre, g in PLAN[k]["fx"]:
        if nombre not in cache:
            cache[nombre] = cargar(BANCO / FX[nombre], 4.0)
        pegar(fx, cache[nombre], t, g)
    patron, vol = AMB[PLAN[k]["amb"]]
    amb_arch = next(BANCO.rglob(patron))
    amb = cargar(amb_arch, total + 0.5)
    amb = np.concatenate([amb, np.zeros(max(0, n - len(amb)), np.float32)])[:n]
    amb *= np.minimum(1, np.linspace(0, total, n) / 0.6)   # entra con fundido
    env = np.convolve(np.abs(voz), np.ones(int(0.12 * SR)) / int(0.12 * SR), mode="same")
    duck = 1 - 0.55 * np.clip(env * 16, 0, 1)
    y = voz + fx * (0.75 + 0.25 * duck) + amb * vol * duck
    y *= np.minimum(1, (total - np.linspace(0, total, n)) / 0.8)   # sale con fundido: sin corte al final
    y = np.clip(y / max(1.0, np.abs(y).max() / 0.92), -1, 1)
    with tempfile.TemporaryDirectory() as t:
        pista = Path(t) / "m.wav"
        with wave.open(str(pista), "w") as f:
            f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((y * 32767).astype(np.int16).tobytes())
        vf = ["-vf", f"tpad=stop_mode=clone:stop_duration={extra}"] if extra > 0.01 else []
        cv = ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p"] if vf else ["-c:v", "copy"]
        salida = REELS / f"{k}.mp4"
        r = subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(mudo), "-i", str(pista), *vf, *cv, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-map", "0:v", "-map", "1:a", "-t", f"{total:.3f}", "-movflags", "+faststart", str(salida)],
                           capture_output=True, text=True)
    print(k, "voz", round(len(v) / SR, 2), "s · video", dv, "→", round(duracion(salida), 2), "s", f"(+{extra} s de cierre)" if extra > 0.01 else "",
          "· ambiente", amb_arch.name[:40], r.stderr[-200:], flush=True)
