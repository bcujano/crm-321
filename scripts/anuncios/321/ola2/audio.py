"""Audio de los 6 reels de la ola 2 (Byron, 2026-11-09, vía la madre ADS). Segunda versión: «la voz está horrible, robótica».

- Voz: Google Gemini (`estudio_audio.voz_wav`, rota GOOGLE_AI_API_KEY y _2), voz masculina «Charon», una sola toma por reel, con dirección
  de tono natural, saneada (`sanear`) y con `pronunciar` (321 = «tres dos uno»). PROHIBIDO caer a OpenAI o a la voz local: si Gemini no da
  voz, el script para (no se marca nada ni se usa respaldo). Las 3 subsesiones comparten las 2 llaves: la voz se guarda y no se vuelve a pedir.
- Imagen intacta y SIN cámara lenta: la voz cabe en la duración original del reel (guiones cortos). Si se pasa por poco, se sostiene el último
  cuadro (el cartel final) como mucho 1,5 s; si se pasa más, el script para y hay que acortar el guion.
- Música: solo de banco con licencia (Biblioteca → sonido, etiqueta musica-licencia, o ~/estudio-sonidos). Hoy no hay ninguna pista: el reel
  sale con voz, ambiente real (Sonniss GDC, royalty-free) y efectos reales (Kenney, CC0). Nunca `musica()` hecha por código.
  Cuando haya pista: `--musica ruta.mp3` la mezcla debajo de la voz (baja cuando habla) sin pedir otra voz.
Llave: C:\\dev\\postpro-321\\.env.local (se carga al entorno, nunca se imprime).

Uso: C:\\dev\\postpro-321\\.venv\\Scripts\\python.exe scripts/anuncios/321/ola2/audio.py [--solo o2-horno] [--musica pista.mp3]
"""
from __future__ import annotations

import argparse
import os
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

POSTPRO = Path(r"C:\dev\postpro-321")
for k, _, v in (l.partition("=") for l in (POSTPRO / ".env.local").read_text(encoding="utf-8").splitlines()):
    if k and v and not k.startswith("#") and k not in os.environ:
        os.environ[k.strip()] = v.strip().strip('"')
os.environ["MOTOR_MODELO_VOZ_GEMINI"] = "gemini-2.5-flash-preview-tts"   # el Pro está agotado: no se gastan pedidos en él
os.environ["MOTOR_VOZ_RESPALDO"] = ""                                    # nunca OpenAI
os.environ["ESTUDIO_VOZ_LOCAL"] = str(Path(__file__).resolve().parent / "_sin_voz_local")   # nunca la voz local
sys.path.insert(0, str(POSTPRO))
from motor import banco_sonidos, estudio_audio as ea  # noqa: E402
from motor.reel_factory import SR, _leer_wav  # noqa: E402

ea.VOZ_LOCAL = Path(os.environ["ESTUDIO_VOZ_LOCAL"])
ea._marcar_voz_agotada = lambda: None   # si Gemini falla aquí no se bloquea la voz del estudio de las otras sesiones

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI / "salida"
TMP = Path(r"C:\Users\Byron David\hf-ola2-321\audio")
SON = Path(r"C:\Users\Byron David\estudio-sonidos")
BANCO = SON / "sonniss-gdc2026"
UI = SON / "kenney" / "interface-sounds"
AMB = {
    "bosque": BANCO / "344 Audio - East Coast America Vol. 1" / "AMBSubn_Ambience, Forest Crickets, Birds, Connecticut 02_344 Audio_East Coast America.wav",
    "obra": BANCO / "Epic Stock Media - Public Spaces - Urban Life Exteriors" / "AMBCnst_Baltimore Construction Streetside Heavy Machinery And Jakchammers 01_ESM_CPS.wav",
    "olas": BANCO / "Just Sound Effects - Rocky Coast of Norway" / "WATRWave_Medium Waves at Pebble Beach_JSE_RCoN_Stereo.wav",
}
FX = {"tick": UI / "tick_002.wav", "click": UI / "click_002.wav", "ding": UI / "confirmation_001.wav", "pop": UI / "drop_002.wav"}
VOZ = "Charon"
TONO = ("Voz masculina cálida, de un constructor ecuatoriano que sabe de lo que habla y se lo cuenta a un amigo. Conversación real, ritmo ágil, "
        "sin pausas largas, nada de locutor ni de anuncio.")

# id → (duración del video, inicio de la voz, guion hablado, ambiente, ganancia del ambiente, efectos [(s, nombre, vol)])
# Cada frase cae sobre su cartel; las cifras son las del reel (las que se ven en pantalla no se repiten con la voz).
REELS = {
    "o2-semanas": (16, 0.3, "¿Tu suite de lujo en cinco semanas? Cuatro en fábrica y una de instalación, con tu terreno listo. "
                   "Y con Black Friday, este es el precio. Escríbenos la palabra semanas y te mandamos el cronograma.",
                   "bosque", 0.22, [(0.8 + i * 1.4, "tick", 0.5) for i in range(1, 6)] + [(10.2, "ding", 0.4)]),
    "o2-valle": (18, 0.4, "Imagínate despertar con esta vista. Todos los días. Sesenta metros, dos dormitorios y dos baños, "
                 "para tu terreno en Quito o los valles. Escríbenos la palabra valle y te mandamos el precio para tu terreno.",
                 "bosque", 0.28, []),
    "o2-llave": (18, 0.3, "Este es Byron Cujano, el CEO de 321, en la obra. Con el maestro y los planos, revisando cada avance. "
                 "Así se construyó Le Paysage. Tu casa, llave en mano, con el mismo equipo. Escríbenos la palabra llave por WhatsApp.",
                 "obra", 0.16, []),
    "o2-horno": (27, 0.2, "Ese techo encima del techo no está de adorno. Un contenedor solo, al sol de la Costa, es un horno. "
                 "Techo frío, que devuelve el sol. Una segunda cubierta le da sombra, y el aire corre. Espuma pegada a la chapa: nada se condensa. "
                 "Base elevada sesenta centímetros. Y ventanas altas, para que el calor se vaya. ¿Has entrado a una así? "
                 "Escríbenos la palabra horno por WhatsApp.",
                 "olas", 0.18, [(t, "pop", 0.45) for t in (3.2, 6.2, 9.2, 12.2, 15.2, 18.2)] + [(21.2, "ding", 0.4)]),
    "o2-valor": (27, 0.2, "Tu casa tiene un precio emocional y un valor de mercado. Solo uno la vende. No todos los metros valen igual. "
                 "Se compara con lo vendido, no con lo publicado. Se mira cuánto costaría hacerla hoy, menos el desgaste. Y se ajusta al mercado. "
                 "Con el precio emocional, pasa meses publicada y se baja igual. Escríbenos la palabra valor por WhatsApp.",
                 None, 0.0, [(t, "click", 0.45) for t in (4.4, 8.6, 12.8, 17.0)]),
    "o2-sol": (16, 10.9,"Constructor, CEO… y en el sol. Escríbenos la palabra sol.", "obra", 0.45, []),
}
MAX_SOSTENER = 1.5


def a_np(ruta: Path) -> np.ndarray:
    """Cualquier archivo de audio a mono SR float32 (ffmpeg convierte el formato del banco)."""
    tmp = TMP / f"_conv_{ruta.stem[:40]}.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(ruta), "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(tmp)], check=True)
    return _leer_wav(tmp.read_bytes())


def a_wav(y: np.ndarray, ruta: Path) -> None:
    pcm = (np.clip(y, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(ruta), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def dur(ruta: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ruta)], capture_output=True, text=True)
    return float(r.stdout.strip())


def pegar(dst: np.ndarray, src: np.ndarray, ini: float, g: float) -> None:
    i = int(ini * SR)
    if i >= len(dst):
        return
    n = min(len(src), len(dst) - i)
    dst[i:i + n] += src[:n] * g


def voz(pid: str, guion: str) -> np.ndarray:
    cruda, limpia = TMP / f"{pid}-gemini-cruda.wav", TMP / f"{pid}-gemini.wav"
    if not limpia.exists():
        audio = ea.voz_wav(guion, VOZ, TONO)   # una toma; pronunciar() va adentro
        if not audio:
            raise SystemExit(f"{pid}: Gemini no dio voz (¿PerDay?). Se para aquí: sin respaldo.")
        cruda.write_bytes(audio)
        if not ea.sanear(str(cruda), str(limpia)):
            raise SystemExit(f"{pid}: sanear falló")
    return a_np(limpia)


def hacer(pid: str, musica: Path | None) -> None:
    vdur, ini, guion, amb, g_amb, fx = REELS[pid]
    TMP.mkdir(parents=True, exist_ok=True)
    v = voz(pid, guion)
    total = max(float(vdur), ini + len(v) / SR + 0.6)
    if total - vdur > MAX_SOSTENER:
        raise SystemExit(f"{pid}: la voz dura {len(v) / SR:.1f} s y no cabe en {vdur} s: acortar el guion (no se estira la imagen).")
    n = int(total * SR)
    pista_voz = np.zeros(n, dtype=np.float32)
    pegar(pista_voz, v, ini, 1.0)
    env = np.convolve(np.abs(pista_voz), np.ones(int(0.12 * SR)) / int(0.12 * SR), mode="same")
    duck = 1 - 0.62 * np.clip(env * 16, 0, 1)
    y = pista_voz.copy()
    for t, nombre, g in fx:
        pegar(y, a_np(FX[nombre]), t, g)
    fade = np.minimum(1, np.arange(n) / (0.6 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.8 * SR))
    if amb:
        cortado = TMP / f"{pid}-amb.wav"
        banco_sonidos.preparar(str(AMB[amb]), str(cortado), total)
        a = np.pad(a_np(cortado), (0, n))[:n]
        y += a / (np.abs(a).max() + 1e-6) * g_amb * fade * (0.6 + 0.4 * duck)
    if musica:
        m = a_np(musica)
        m = np.pad(m, (0, max(0, n - len(m))))[:n]
        y += m / (np.abs(m).max() + 1e-6) * 0.30 * duck * fade
    y = y / max(1.0, np.abs(y).max() / 0.92)
    mezcla = TMP / f"{pid}-mezcla.wav"
    a_wav(y, mezcla)
    video, muda = SALIDA / f"{pid}.mp4", TMP / f"{pid}-muda.mp4"   # muda = el render original, sin audio y sin estirar
    if not muda.exists():
        muda.write_bytes(video.read_bytes())
    extra = total - dur(muda)
    vf = ["-vf", f"tpad=stop_mode=clone:stop_duration={extra:.2f}"] if extra > 0.05 else []
    tmp = video.with_suffix(".tmp.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(muda), "-i", str(mezcla), *vf, "-map", "0:v", "-map", "1:a",
                    "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", "-t", f"{total:.2f}", str(tmp)], check=True)
    tmp.replace(video)
    print(f"ok {pid}: voz {len(v) / SR:.1f} s desde {ini} s · video {vdur} s -> {total:.1f} s", flush=True)


def anotar(musica: Path | None) -> None:
    """Deja en ola2.json la duración final y qué audio lleva cada reel."""
    import json
    import re
    ruta = AQUI / "ola2.json"
    piezas = json.loads(ruta.read_text(encoding="utf-8"))
    for p in piezas:
        if p["id"] in REELS:
            _, _, guion, amb, _, _ = REELS[p["id"]]
            s = round(dur(SALIDA / f"{p['id']}.mp4"))
            if not (TMP / f"{p['id']}-gemini.wav").exists():   # sin voz de Gemini todavía: va el original sin audio (la voz OpenAI se descartó)
                p["formato"] = re.sub(r"· \d+ s · (sin|con) voz", f"· {s} s · sin voz", p["formato"])
                p["audio"] = "Pendiente: voz Gemini «Charon» cuando se renueve la cuota del día (la voz OpenAI se descartó por robótica). Va sin audio."
                continue
            p["formato"] = re.sub(r"· \d+ s · (sin|con) voz", f"· {s} s · con voz", p["formato"])
            p["audio"] = (f"Voz Google Gemini «{VOZ}» (una toma, saneada; 321 = «tres dos uno»)"
                          + (f", música con licencia «{musica.name}»" if musica else ", sin música (no hay pista con licencia en la Biblioteca)")
                          + (f", ambiente real «{amb}» (Sonniss GDC)" if amb else "") + ", efectos Kenney (CC0)" + f". Dice: {guion.strip()}")
    ruta.write_text(json.dumps(piezas, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--solo")
    a.add_argument("--musica", type=Path)
    a.add_argument("--anotar", action="store_true", help="solo actualizar ola2.json")
    a.add_argument("--modelo", help="modelo de voz Gemini (p. ej. gemini-3.8-flash-tts, cuota aparte; los 3.x reciben solo el texto)")
    x = a.parse_args()
    if x.modelo:
        ea.MODELOS_VOZ_GEMINI = [x.modelo]
    if not x.anotar:
        for pid in ([x.solo] if x.solo else list(REELS)):
            hacer(pid, x.musica)
    anotar(x.musica)
