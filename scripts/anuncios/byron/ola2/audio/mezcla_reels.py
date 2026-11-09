# Mezcla voz de Byron + música + efectos sobre los MP4 de la ola 2 sin tocar la imagen. Si la voz no cabe, se sostiene el último
# cuadro (el cierre con la palabra) los segundos que falten; la voz nunca se acelera.
# Uso: python mezcla_reels.py [id ...]
import sys, subprocess, shutil, wave
from pathlib import Path
import numpy as np
sys.path.insert(0, r"C:\dev\postpro-321")
from motor import estudio_audio as ea
from motor.reel_factory import SR

TMP = Path(r"C:\Users\BYROND~1\AppData\Local\Temp\claude\80334fc764c67bfc\fe311d67-dada-46e2-b5ce-1df1b21f9dfc\scratchpad")
REELS = Path(r"C:\dev\crm-321\.claude\worktrees\anuncios-byron\scripts\anuncios\byron\ola2\reels")
FF = shutil.which("ffmpeg") or "ffmpeg"
INICIO_VOZ = 0.25

# estilo de música (o cues por actos) y efectos (segundo, nombre, volumen) sobre lo que pasa en pantalla
PLAN = {
    "r1-croquis": dict(cues=[(0, "suspenso"), (8.6, "epico")], fx=[(1.6, "whoosh", .5), (3.5, "whoosh", .5), (5.3, "whoosh", .5), (6.7, "whoosh", .5), (8.9, "impacto", .5), (11.7, "ding", .5)]),
    "r2-objecion": dict(cues=[(0, "chill")], fx=[(0.05, "notificacion", .45), (2.0, "pop", .5), (4.6, "notificacion", .4), (5.6, "pop", .5), (8.0, "notificacion", .4), (8.9, "pop", .5), (11.9, "whoosh", .45), (12.9, "ding", .5)]),
    "r3-ideas": dict(cues=[(0, "alegre")], fx=[(t, "whoosh", .35) for t in (0.9, 2.8, 4.7, 6.6, 8.5)] + [(t + 0.9, "tick", .6) for t in (0.9, 2.8, 4.7, 6.6, 8.5)] + [(10.5, "riser", .4), (11.6, "ding", .5)]),
    "v1-truco": dict(cues=[(0, "suspenso")], fx=[(2.4, "pop", .5), (4.6, "whoosh", .4), (5.0, "thud", .6)] + [(6.6 + i * 0.07, "tick", .35) for i in range(12)] + [(8.7 + i * 0.25, "ding", .3) for i in range(4)] + [(11.0 + i * 0.15, "coin", .35) for i in range(5)] + [(12.8, "impacto", .45)]),
    "v2-minutos": dict(cues=[(0, "chill")], fx=[(0.05, "notificacion", .4)] + [(3.4 + i * 0.165, "tick", .25) for i in range(0, 30, 2)] + [(8.8, "magic", .45), (13.6, "pop", .5)]),
}


def leer_wav(p: Path) -> np.ndarray:
    with wave.open(str(p)) as f:
        sr, n, ch = f.getframerate(), f.getnframes(), f.getnchannels()
        a = np.frombuffer(f.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    if ch > 1:
        a = a.reshape(-1, ch).mean(axis=1)
    if sr != SR:   # remuestreo lineal (la voz ya viene saneada a 48 kHz)
        x = np.linspace(0, len(a) - 1, int(len(a) * SR / sr))
        a = np.interp(x, np.arange(len(a)), a).astype(np.float32)
    return a


def duracion(mp4: Path) -> float:
    r = subprocess.run([shutil.which("ffprobe") or "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp4)], capture_output=True, text=True)
    return float(r.stdout.strip())


for k in (sys.argv[1:] or PLAN):
    voz = TMP / "voz" / f"{k}.wav"
    mudo = REELS / "mudos" / f"{k}.mp4"   # el video sin audio (original intacto)
    mudo.parent.mkdir(exist_ok=True)
    if not mudo.exists():
        shutil.copy(REELS / f"{k}.mp4", mudo)
    v = leer_wav(voz)
    dv = duracion(mudo)
    total = max(dv, INICIO_VOZ + len(v) / SR + 1.4)
    extra = round(total - dv, 2)
    p = PLAN[k]
    y = ea.mezclar(total, [(INICIO_VOZ, v)], p["fx"], "chill", cues_musica=p["cues"])
    pista = TMP / "voz" / f"{k}-mezcla.wav"
    with wave.open(str(pista), "w") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((y * 32767).astype(np.int16).tobytes())
    vf = ["-vf", f"tpad=stop_mode=clone:stop_duration={extra}"] if extra > 0.01 else []
    cv = ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p"] if vf else ["-c:v", "copy"]
    salida = REELS / f"{k}.mp4"
    r = subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(mudo), "-i", str(pista), *vf, *cv, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-map", "0:v", "-map", "1:a", "-t", f"{total:.3f}", "-movflags", "+faststart", str(salida)], capture_output=True, text=True)
    print(k, "voz", round(len(v) / SR, 2), "s · video", dv, "→", round(duracion(salida), 2), "s", "(sostiene el cierre +%.2f s)" % extra if extra > 0.01 else "", r.stderr[-200:], flush=True)
