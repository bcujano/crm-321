"""Pone voz, música y sonidos a los 6 reels de AiUDA (ola 2 y ola 3) sin tocar la imagen.

Usa el motor de sonido del Estudio (C:/dev/postpro-321/motor/estudio_audio.py): voz OpenAI (`_openai_wav`, voz «coral», AiUDA no es
la voz de Byron), `pronunciar()`, `sanear()`, `musica()`, `sfx()` y `mezclar()` (la música baja cuando habla).
La llave OpenAI se lee del .env.local de postpro y nunca se imprime. Si la voz no cabe, se alarga el reel congelando el último
fotograma (no se acelera la voz).

Uso: python poner_audio.py [id …]      (sin id: los 6)
"""
import io
import json
import os
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

POSTPRO = Path("C:/dev/postpro-321")
for linea in (POSTPRO / ".env.local").read_text(encoding="utf-8").splitlines():
    if linea.startswith("OPENAI_API_KEY="):
        os.environ["OPENAI_API_KEY"] = linea.split("=", 1)[1].strip().strip('"')
sys.path.insert(0, str(POSTPRO))
from motor import estudio_audio as ea  # noqa: E402
from motor.reel_factory import SR  # noqa: E402

AQUI = Path(__file__).resolve().parent
BASE = AQUI.parent
FF = shutil.which("ffmpeg") or "ffmpeg"
VOZ = "coral"
TONO = ("Mujer joven latinoamericana, cercana y clara, como quien le cuenta algo útil a un amigo que recién empieza con la IA. "
        "Ritmo natural, sin prisa, sin sonar a locutora ni a anuncio.")

# Guion hablado de cada reel: lo que dice el reel, simple, sin cifras nuevas. inicio = segundo en que empieza a hablar.
REELS = {
    "r1-visto": dict(mp4=BASE / "ola2/reels/mp4/r1-visto.mp4", inicio=0.3, estilo="chill",
                     texto="¿Te dejaron en visto? No insistas, y tampoco lo sueltes: mándale un mensaje que le ayude a decidir. "
                           "Te regalamos doce, uno para cada momento. Escríbenos mensajes.",
                     efectos=[(0.0, "pop", 0.5), (5.6, "pop", 0.6), (10.4, "whoosh", 0.35), (11.3, "ding", 0.45)]),
    "r2-kit": dict(mp4=BASE / "ola2/reels/mp4/r2-kit.mp4", inicio=0.3, estilo="chill",
                   texto="Byron no encontró un sistema a la altura de su operación inmobiliaria, así que lo construyó. "
                         "Hoy te regala siete herramientas de IA. Escríbenos la palabra kit.",
                   efectos=[(6.0, "pop", 0.45), (6.9, "pop", 0.45), (7.8, "pop", 0.45), (8.7, "pop", 0.45), (11.1, "ding", 0.45)]),
    "r3-noche": dict(mp4=BASE / "ola2/reels/mp4/r3-noche.mp4", inicio=0.3, estilo="suspenso",
                     texto="Mientras duermes, alguien atiende tu WhatsApp: responde, escucha audios, lee fotos, califica al cliente "
                           "y agenda la cita. Se llama i agente. Escríbenos: i agente.",
                     efectos=[(2.5, "click", 0.5), (4.1, "click", 0.5), (5.7, "click", 0.5), (7.3, "click", 0.5), (8.9, "whoosh", 0.35), (10.7, "ding", 0.45)]),
    "o3-r1-cronometro": dict(mp4=BASE / "ola3/reels/mp4/o3-r1-cronometro.mp4", inicio=0.4, estilo="energico", reloj=True, golpe=11.6,
                             texto="Un minuto, cuarenta y tres segundos. Eso tardó una IA en dibujar este departamento: "
                                   "planta, corte, sombras y el plano para AutoCAD. Escríbenos dibujos y te lo mandamos.",
                             efectos=[(2.7, "whoosh", 0.3), (5.4, "whoosh", 0.3), (7.9, "whoosh", 0.3), (10.3, "whoosh", 0.3)]),
    "o3-r2-dxf": dict(mp4=BASE / "ola3/reels/mp4/o3-r2-dxf.mp4", inicio=0.4, estilo="suspenso", golpe=11.8,
                      texto="Le pedí a una IA un plano para AutoCAD y no dibujé ni una línea. "
                            "Tú lo abres, lo revisas y lo corriges. Te regalamos el archivo. Escríbenos la palabra dibujos.",
                      efectos=[(0.4 + k * 0.17, "click", 0.18) for k in range(27)] + [(3.2, "whoosh", 0.3), (5.7, "whoosh", 0.3), (8.8, "whoosh", 0.3)]),
    "o3-r3-excel": dict(mp4=BASE / "ola3/reels/mp4/o3-r3-excel.mp4", inicio=0.4, estilo="energico", reloj=True, golpe=11.5,
                        texto="Treinta y nueve segundos. Eso tardó una IA en armarme un cotizador en Excel: saca el IVA, "
                              "te dice a quién escribirle hoy y te arma el mensaje. Gratis: escríbenos cotizador.",
                        efectos=[(5.3, "whoosh", 0.3), (7.7, "whoosh", 0.3), (10.1, "whoosh", 0.3)]),
}


def duracion(ruta: Path) -> float:
    r = subprocess.run([shutil.which("ffprobe") or "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ruta)],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def wav_a_np(ruta: Path) -> np.ndarray:
    with wave.open(str(ruta)) as w:
        sr, n, canales = w.getframerate(), w.getnframes(), w.getnchannels()
        x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    if canales > 1:
        x = x.reshape(-1, canales).mean(axis=1)
    if sr != SR:   # remuestreo lineal al SR del motor
        x = np.interp(np.linspace(0, len(x) - 1, int(len(x) * SR / sr)), np.arange(len(x)), x).astype(np.float32)
    return x


def np_a_wav(x: np.ndarray, ruta: Path) -> None:
    with wave.open(str(ruta), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def hacer(rid: str, cfg: dict) -> dict:
    trabajo = AQUI / rid
    trabajo.mkdir(exist_ok=True)
    original = trabajo / "sin-audio.mp4"
    if not original.exists():   # la primera vez se guarda el video mudo; siempre se trabaja sobre él (la imagen no se toca)
        shutil.copy2(cfg["mp4"], original)
    texto = ea.pronunciar(cfg["texto"])
    crudo, limpio = trabajo / "voz-cruda.wav", trabajo / "voz.wav"
    if not limpio.exists():
        audio = ea._openai_wav(texto, VOZ, TONO)
        if not audio:
            return {"id": rid, "error": "sin voz"}
        crudo.write_bytes(audio)
        if not ea.sanear(str(crudo), str(limpio)):
            return {"id": rid, "error": "sanear falló"}
    voz = wav_a_np(limpio)
    dur_video = duracion(original)
    dur_voz = len(voz) / SR
    total = max(dur_video, cfg["inicio"] + dur_voz + 0.8)   # si no cabe, se alarga
    efectos = list(cfg["efectos"])
    if cfg.get("reloj"):   # el tic del reloj del original, cada segundo mientras corre la toma
        efectos += [(float(s), "tick", 0.55) for s in range(0, int(min(total, cfg.get("golpe", total))))]
    if cfg.get("golpe"):
        efectos.append((cfg["golpe"], "thud", 0.9))
    mezcla = ea.mezclar(total, [(cfg["inicio"], voz)], efectos, cfg["estilo"])
    pista = trabajo / "mezcla.wav"
    np_a_wav(mezcla, pista)
    extra = total - dur_video
    vf = ["-vf", f"tpad=stop_mode=clone:stop_duration={extra:.2f}"] if extra > 0.05 else []
    salida = trabajo / "con-audio.mp4"
    cmd = [FF, "-y", "-loglevel", "error", "-i", str(original), "-i", str(pista)] + vf + \
          (["-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p"] if vf else ["-c:v", "copy"]) + \
          ["-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-shortest", "-movflags", "+faststart", str(salida)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        return {"id": rid, "error": r.stderr[-300:]}
    shutil.copy2(salida, cfg["mp4"])   # encima del mismo nombre (lo pidió la sesión madre)
    return {"id": rid, "video_s": round(dur_video, 2), "voz_s": round(dur_voz, 2), "final_s": round(duracion(cfg["mp4"]), 2),
            "alargado_s": round(max(0, extra), 2), "texto_hablado": texto}


if __name__ == "__main__":
    ids = sys.argv[1:] or list(REELS)
    res = [hacer(i, REELS[i]) for i in ids]
    (AQUI / "resultado.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(res, ensure_ascii=False, indent=1))
