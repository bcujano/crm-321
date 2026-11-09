"""Pone voz y sonidos a los 6 reels de AiUDA (ola 2 y ola 3) sin tocar la imagen.

Versión 2 (2026-11-09, Byron: «la voz está horrible, robótica»):
- VOZ: Gemini TTS (gemini-2.5-flash-preview-tts), voz femenina «Leda», una sola toma por reel, sin acelerar, y `sanear()`.
  Leda se eligió entre Kore, Aoede y Leda (muestra_voces.py + comparar_voces.py): dice el guion exacto y cabe en el reel.
  PROHIBIDO caer a OpenAI o a la voz local: si Gemini no da voz, el script se detiene y lo dice.
- SONIDOS: grabaciones reales con licencia del banco ~/estudio-sonidos (Sonniss GDC: royalty-free; Kenney: CC0). Nada generado por código.
  El tic de los cronómetros es un reloj antiguo real (Sonniss · 344 Audio · Antique Clocks).
- MÚSICA: solo de la Biblioteca (sonido · musica-licencia). Hoy no hay ninguna pista ahí, así que los reels van sin música
  (la música por código está prohibida). Cuando haya pistas, se pone con MUSICA = {id: ruta} y se vuelve a correr.
Las llaves se leen del .env.local de postpro y nunca se imprimen. Si la voz no cabe, se alarga el reel congelando el último
fotograma (no se acelera la voz).

Uso: python poner_audio.py [id …]      (sin id: los 6)
"""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np

POSTPRO = Path("C:/dev/postpro-321")
for linea in (POSTPRO / ".env.local").read_text(encoding="utf-8").splitlines():
    if linea.startswith(("GOOGLE_AI_API_KEY=", "GOOGLE_AI_API_KEY_2=")):
        k, v = linea.split("=", 1)
        os.environ[k] = v.strip().strip('"')
os.environ["MOTOR_MODELO_VOZ_GEMINI"] = "gemini-2.5-flash-preview-tts"
os.environ.pop("MOTOR_VOZ_RESPALDO", None)
os.environ.pop("OPENAI_API_KEY", None)   # que no haya forma de caer a OpenAI
sys.path.insert(0, str(POSTPRO))
from motor import estudio_audio as ea  # noqa: E402

AQUI = Path(__file__).resolve().parent
BASE = AQUI.parent
FF = shutil.which("ffmpeg") or "ffmpeg"
SR = 48000
VOZ = "Leda"
TONO = ("Mujer joven latinoamericana, cercana y sencilla, como quien le cuenta algo útil a una amiga que recién empieza con la IA. "
        "Ritmo natural, sin prisa, sin sonar a locutora ni a anuncio.")

BANCO = Path.home() / "estudio-sonidos"
SNS = BANCO / "sonniss-gdc2026"
KEN = BANCO / "kenney" / "interface-sounds"
SONIDOS = {   # nombre → grabación real con licencia
    "pop": SNS / "Cinematic Sound Design - Interface & Infographics" / "Interface Pop High Short.wav",
    "whoosh": SNS / "Cinematic Sound Design - Ultra Transitions & Impacts" / "Woosh Sweep Slide Infographics Basic.wav",
    "ding": KEN / "confirmation_001.wav",
    "click": KEN / "click_001.wav",
    "trazo": KEN / "tick_001.wav",
    "golpe": SNS / "Cinematic Sound Design - Ultra Transitions & Impacts" / "Impact Hit Rapid Chord Reverb.wav",
    "reloj": SNS / "344 Audio - Antique Clocks" / "CLOCKTick_You're Running Late _344 Audio_Antique Clocks.wav",
}
MUSICA: dict[str, Path] = {}   # id → pista de la Biblioteca (musica-licencia). Vacío: hoy no hay ninguna.

# Guion hablado de cada reel: lo que dice el reel, simple, sin cifras nuevas. inicio = segundo en que empieza a hablar.
REELS = {
    "r1-visto": dict(mp4=BASE / "ola2/reels/mp4/r1-visto.mp4", inicio=0.3,
                     texto="¿Te dejaron en visto? No insistas, y tampoco lo sueltes: mándale un mensaje que le ayude a decidir. "
                           "Te regalamos doce, uno para cada momento. Escríbenos mensajes.",
                     efectos=[(0.0, "pop", 0.5), (5.6, "pop", 0.6), (10.4, "whoosh", 0.4), (11.3, "ding", 0.45)]),
    "r2-kit": dict(mp4=BASE / "ola2/reels/mp4/r2-kit.mp4", inicio=0.3,
                   texto="Byron no encontró un sistema a la altura de su operación inmobiliaria, así que lo construyó. "
                         "Hoy te regala siete herramientas de IA. Escríbenos la palabra kit.",
                   efectos=[(6.0, "pop", 0.45), (6.9, "pop", 0.45), (7.8, "pop", 0.45), (8.7, "pop", 0.45), (11.1, "ding", 0.45)]),
    "r3-noche": dict(mp4=BASE / "ola2/reels/mp4/r3-noche.mp4", inicio=0.3,
                     texto="Mientras duermes, alguien atiende tu WhatsApp: responde, escucha audios, lee fotos, califica al cliente "
                           "y agenda la cita. Se llama i agente. Escríbenos: i agente.",
                     efectos=[(2.5, "click", 0.5), (4.1, "click", 0.5), (5.7, "click", 0.5), (7.3, "click", 0.5), (8.9, "whoosh", 0.4), (10.7, "ding", 0.45)]),
    "o3-r1-cronometro": dict(mp4=BASE / "ola3/reels/mp4/o3-r1-cronometro.mp4", inicio=0.4, reloj=True, golpe=11.6,
                             texto="Un minuto, cuarenta y tres segundos. Eso tardó una IA en dibujar este departamento: "
                                   "planta, corte, sombras y el plano para AutoCAD. Escríbenos dibujos y te lo mandamos.",
                             efectos=[(2.7, "whoosh", 0.35), (5.4, "whoosh", 0.35), (7.9, "whoosh", 0.35), (10.3, "whoosh", 0.35)]),
    "o3-r2-dxf": dict(mp4=BASE / "ola3/reels/mp4/o3-r2-dxf.mp4", inicio=0.4, golpe=11.8,
                      texto="Le pedí a una IA un plano para AutoCAD y no dibujé ni una línea. "
                            "Tú lo abres, lo revisas y lo corriges. Te regalamos el archivo. Escríbenos la palabra dibujos.",
                      efectos=[(0.4 + k * 0.17, "trazo", 0.25) for k in range(27)] + [(3.2, "whoosh", 0.35), (5.7, "whoosh", 0.35), (8.8, "whoosh", 0.35)]),
    "o3-r3-excel": dict(mp4=BASE / "ola3/reels/mp4/o3-r3-excel.mp4", inicio=0.4, reloj=True, golpe=11.5,
                        texto="Treinta y nueve segundos. Eso tardó una IA en armarme un cotizador en Excel: saca el IVA, "
                              "te dice a quién escribirle hoy y te arma el mensaje. Gratis: escríbenos cotizador.",
                        efectos=[(5.3, "whoosh", 0.35), (7.7, "whoosh", 0.35), (10.1, "whoosh", 0.35)]),
}


def duracion(ruta: Path) -> float:
    r = subprocess.run([shutil.which("ffprobe") or "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ruta)],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def leer(ruta: Path) -> np.ndarray:
    """Cualquier audio (wav, ogg, mp3) a float32 mono 48 kHz, decodificado con ffmpeg."""
    r = subprocess.run([FF, "-v", "error", "-i", str(ruta), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True)
    if r.returncode:
        raise RuntimeError(f"no se pudo leer {ruta.name}")
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def pegar(dst: np.ndarray, src: np.ndarray, ini: float, g: float) -> None:
    a = int(ini * SR)
    if a >= len(dst):
        return
    n = min(len(src), len(dst) - a)
    dst[a:a + n] += src[:n] * g


def normalizar(x: np.ndarray, pico: float = 0.9) -> np.ndarray:
    m = float(np.abs(x).max())
    return x * (pico / m) if m > 0 else x


def mezclar(total: float, cfg: dict, voz: np.ndarray, musica: np.ndarray | None) -> np.ndarray:
    n = int(total * SR)
    v = np.zeros(n, np.float32)
    pegar(v, voz, cfg["inicio"], 1.0)
    env = np.convolve(np.abs(v), np.ones(int(0.12 * SR)) / int(0.12 * SR), mode="same")
    duck = 1 - 0.6 * np.clip(env * 16, 0, 1)          # lo demás baja cuando habla
    fx = np.zeros(n, np.float32)
    cache: dict[str, np.ndarray] = {}
    for ini, nombre, g in cfg["efectos"]:
        s = cache.setdefault(nombre, normalizar(leer(SONIDOS[nombre])))
        pegar(fx, s, ini, g)
    if cfg.get("reloj"):                                 # el reloj real corre hasta el golpe y se corta con un fundido corto
        fin = min(total, cfg.get("golpe", total))
        r = normalizar(leer(SONIDOS["reloj"]))[: int(fin * SR)]
        r[-int(0.08 * SR):] *= np.linspace(1, 0, int(0.08 * SR))
        pegar(fx, r, 0.0, 0.45)
    if cfg.get("golpe"):
        pegar(fx, normalizar(leer(SONIDOS["golpe"])), cfg["golpe"], 0.8)
    y = v + fx * (0.55 + 0.45 * duck)
    if musica is not None:
        m = np.resize(musica, n) if len(musica) < n else musica[:n].copy()
        m[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))
        y += m * 0.3 * duck
    return normalizar(y, 0.92).astype(np.float32)


def a_wav(x: np.ndarray, ruta: Path) -> None:
    subprocess.run([FF, "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s16le", str(ruta)],
                   input=x.astype(np.float32).tobytes(), check=True)


def voz_gemini(trabajo: Path, texto: str) -> Path | None:
    """Una toma de Gemini (Leda), saneada. Si ya está hecha, no se vuelve a pedir (las llaves las comparten 3 sesiones)."""
    crudo, limpio = trabajo / f"voz-{VOZ.lower()}-cruda.wav", trabajo / f"voz-{VOZ.lower()}.wav"
    if limpio.exists():
        return limpio
    if not crudo.exists():
        audio = ea._gemini_wav(texto, VOZ, TONO)   # solo Gemini: nada de voz_wav(), que cae a la voz local
        if not audio:
            return None
        crudo.write_bytes(audio)
    return limpio if ea.sanear(str(crudo), str(limpio)) else None


def hacer(rid: str, cfg: dict) -> dict:
    trabajo = AQUI / rid
    trabajo.mkdir(exist_ok=True)
    original = trabajo / "sin-audio.mp4"
    if not original.exists():   # la primera vez se guarda el video mudo; siempre se trabaja sobre él (la imagen no se toca)
        shutil.copy2(cfg["mp4"], original)
    texto = ea.pronunciar(cfg["texto"])
    limpio = voz_gemini(trabajo, texto)
    if not limpio:
        return {"id": rid, "error": "Gemini no dio voz (cuota): se detiene sin caer a otra voz"}
    voz = leer(limpio)
    dur_video = duracion(original)
    dur_voz = len(voz) / SR
    total = max(dur_video, cfg["inicio"] + dur_voz + 0.8)   # si no cabe, se alarga
    musica = leer(MUSICA[rid]) if rid in MUSICA else None
    pista = trabajo / "mezcla.wav"
    a_wav(mezclar(total, cfg, voz, musica), pista)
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
    return {"id": rid, "voz": f"Gemini {VOZ}", "musica": str(MUSICA.get(rid, "sin música: la Biblioteca no tiene pistas con licencia")),
            "video_s": round(dur_video, 2), "voz_s": round(dur_voz, 2), "final_s": round(duracion(cfg["mp4"]), 2),
            "alargado_s": round(max(0, extra), 2), "texto_hablado": texto}


if __name__ == "__main__":
    ids = sys.argv[1:] or list(REELS)
    res = []
    for i in ids:
        r = hacer(i, REELS[i])
        res.append(r)
        print(json.dumps(r, ensure_ascii=False), flush=True)
        if "error" in r and "Gemini" in r["error"]:
            break   # sin cuota: se para y se avisa a la sesión madre
    viejo = {x["id"]: x for x in json.loads((AQUI / "resultado.json").read_text(encoding="utf-8"))} if (AQUI / "resultado.json").exists() else {}
    viejo.update({x["id"]: x for x in res})
    (AQUI / "resultado.json").write_text(json.dumps(list(viejo.values()), ensure_ascii=False, indent=1), encoding="utf-8")
